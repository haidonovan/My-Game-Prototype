import {
  EnergizeType,
  EquippedLoadout,
  GearItem,
  GunItem,
  HordeWaveSpec,
  MutationCore,
  OperationStageDef,
  OwnedWeapon,
  RecipeItem,
  ResourceItem,
  ShopTab,
  WeaponAffix,
  WeaponEdition,
  ZombieKind,
} from '../types/game';

export const SHOP_SUBCATEGORIES: Record<ShopTab, string[]> = {
  guns: [
    'All',
    'Assault Rifles',
    'SMGs',
    'Shotguns',
    'Sniper Rifles',
    'Pistols & Dualies',
    'Bows & Crossbows',
    'Heavy & Evolved',
    'Melee & Shields',
    'Ammo & Kits',
  ],
  gear: [
    'All',
    'Body Armor & Helmets',
    'Tactical Drones',
    'Pendants & Charms',
    'Flying Bags & Jetpacks',
  ],
  upgrades: ['All', 'Formula & Chips', 'Upgrade Parts', 'Coatings & Fabrics'],
  wood: ['All', 'Timber & Logs', 'Branches & Twigs', 'Leaves & Foliage', 'Sap, Resin & Seeds'],
  mining: [
    'All',
    'Stone & Raw Rock',
    'Common & Base Ores',
    'Precious & Rare Ores',
    'Crystals & Sulfur',
    'Drill Bits',
  ],
  hemp: ['All', 'Plant Fibers & Stems', 'Leaves & Herbs', 'Roots & Seeds'],
  creature: [
    'All',
    'Bones, Claws & Horns',
    'Hides, Fur & Scales',
    'Tendons, Blood & Cores',
    'Wild Fruits & Veg',
    'Mushrooms, Honey & Spices',
    'Meat, Dairy & Fish',
  ],
  workables: [
    'All',
    'Gunsmith Metals',
    'Gunpowder & Hardware',
    'Armorer Fabrics',
    'Polymers & Composites',
    'Armor & Medical',
    'Drone & Jetpack Tech',
  ],
  sell: ['All'],
};

export const GEAR_DB: GearItem[] = [
  // ================= BODY ARMOR & HELMETS =================
  {
    id: 'police_jacket',
    name: 'Police Kevlar Jacket',
    slot: 'armor',
    subType: 'Body Armor & Helmets',
    rarity: 'common',
    currency: 'ND',
    price: 650,
    hpBonus: 80,
    armorDef: 10,
    desc: 'Standard Hope 101 patrol vest boosting max HP and absorbing light zombie scratches.',
  },
  {
    id: 'crimson_armor',
    name: 'Crimson Tactical Armor',
    slot: 'armor',
    subType: 'Body Armor & Helmets',
    rarity: 'rare',
    currency: 'GB',
    price: 2800,
    hpBonus: 160,
    armorDef: 18,
    desc: 'Reinforced crimson combat vest engineered for early Area Operations.',
  },
  {
    id: 'black_devil_armor',
    name: 'Black Devil Armor',
    slot: 'armor',
    subType: 'Body Armor & Helmets',
    rarity: 'epic',
    currency: 'GB',
    price: 5200,
    hpBonus: 260,
    armorDef: 26,
    desc: 'Classic LifeAfter ceramic-lined stealth coat with strong melee mitigation.',
  },
  {
    id: 'blue_assault_armor',
    name: 'Blue Assault Armor',
    slot: 'armor',
    subType: 'Body Armor & Helmets',
    rarity: 'epic',
    currency: 'GB',
    price: 7400,
    hpBonus: 360,
    armorDef: 32,
    desc: 'Heavy riot-plated exo-vest built to endure Armored Infected charges.',
  },
  {
    id: 'horizon_armor',
    name: 'Horizon Bio-Armor',
    slot: 'armor',
    subType: 'Body Armor & Helmets',
    rarity: 'gold',
    currency: 'GB',
    price: 11500,
    hpBonus: 500,
    armorDef: 40,
    desc: 'High-tier Bio-Tech tactical suit providing major survivability in Horde Boss waves.',
  },
  {
    id: 'flame_shadow_armor',
    name: 'Flame Shadow Armor',
    slot: 'armor',
    subType: 'Body Armor & Helmets',
    rarity: 'gold',
    currency: 'GB',
    price: 15800,
    hpBonus: 680,
    armorDef: 48,
    dmgBonusPct: 8,
    desc: 'Apex vanguard warplate combining 48% damage reduction with +8% Attack boost.',
  },

  // ================= TACTICAL DRONES =================
  {
    id: 'pack_drone',
    name: 'Supply Pack Drone',
    slot: 'drone',
    subType: 'Tactical Drones',
    rarity: 'uncommon',
    currency: 'ND',
    price: 1200,
    droneDps: 22,
    backpackBonus: 25,
    droneColor: '#38bdf8',
    desc: 'Autonomous wingman hovering beside you, firing pulse bolts and boosting crate ND/GB loot by +25%.',
  },
  {
    id: 'medical_drone',
    name: 'Bio-Med Rescue Drone',
    slot: 'drone',
    subType: 'Tactical Drones',
    rarity: 'rare',
    currency: 'GB',
    price: 3600,
    droneDps: 26,
    droneHealPerTick: 35,
    droneColor: '#10b981',
    desc: 'Hovers overhead and deploys green nano-repair beams (+35 HP every 4s) during combat.',
  },
  {
    id: 'combat_falcon',
    name: 'Falcon Combat Drone',
    slot: 'drone',
    subType: 'Tactical Drones',
    rarity: 'epic',
    currency: 'GB',
    price: 6800,
    droneDps: 62,
    critBonus: 4,
    droneColor: '#f59e0b',
    desc: 'Heavy twin-barrel assault drone locking onto nearby infected with rapid tracer bursts.',
  },
  {
    id: 'arc_sentinel',
    name: 'Arc Sentinel Drone',
    slot: 'drone',
    subType: 'Tactical Drones',
    rarity: 'gold',
    currency: 'GB',
    price: 11200,
    hpBonus: 120,
    droneDps: 98,
    critBonus: 6,
    droneColor: '#22d3ee',
    desc: 'Electromagnetic defense drone projecting a +120 HP shield and firing high-voltage arc bolts.',
  },
  {
    id: 'cyber_dragon_drone',
    name: 'Cyber Dragon Apex Drone',
    slot: 'drone',
    subType: 'Tactical Drones',
    rarity: 'gold',
    currency: 'GB',
    price: 16500,
    droneDps: 145,
    droneHealPerTick: 30,
    critBonus: 8,
    droneColor: '#a855f7',
    desc: 'Elite plasma-core dragon drone delivering 145-DMG bolts while regenerating +30 HP.',
  },

  // ================= PENDANTS & CHARMS =================
  {
    id: 'wolf_fang_pendant',
    name: 'Wolf Fang Pendant',
    slot: 'pendant',
    subType: 'Pendants & Charms',
    rarity: 'uncommon',
    currency: 'ND',
    price: 800,
    dmgBonusPct: 6,
    critBonus: 4,
    desc: 'Carved hunter talisman sharpening weapon focus (+6% DMG, +4% Crit).',
  },
  {
    id: 'iron_heart_pendant',
    name: 'Iron Heart Pendant',
    slot: 'pendant',
    subType: 'Pendants & Charms',
    rarity: 'rare',
    currency: 'GB',
    price: 2600,
    hpBonus: 100,
    armorDef: 10,
    dmgBonusPct: 8,
    desc: 'Reinforced vanguard medallion boosting vitality, armor defense, and weapon impact.',
  },
  {
    id: 'crimson_jade_pendant',
    name: 'Crimson Jade Pendant',
    slot: 'pendant',
    subType: 'Pendants & Charms',
    rarity: 'epic',
    currency: 'GB',
    price: 5900,
    hpBonus: 180,
    dmgBonusPct: 14,
    critBonus: 8,
    desc: 'Glowing ruby bio-charm amplifying critical headshots (+14% DMG, +8% Crit).',
  },
  {
    id: 'bio_shield_pendant',
    name: 'Bio-Shield Relic Pendant',
    slot: 'pendant',
    subType: 'Pendants & Charms',
    rarity: 'gold',
    currency: 'GB',
    price: 9800,
    hpBonus: 280,
    armorDef: 14,
    dmgBonusPct: 18,
    critBonus: 10,
    desc: 'Bio-resonant relic projecting an active defense aura around the survivor.',
  },
  {
    id: 'sovereign_pendant',
    name: 'Ark Sovereign Pendant',
    slot: 'pendant',
    subType: 'Pendants & Charms',
    rarity: 'gold',
    currency: 'GB',
    price: 14800,
    hpBonus: 360,
    dmgBonusPct: 25,
    critBonus: 14,
    desc: 'Mythic Hope 101 relic granting +25% Weapon DMG, +14% Crit, and +360 Max HP.',
  },

  // ================= FLYING BAGS & JETPACKS =================
  {
    id: 'survival_pack',
    name: 'Expandable Survival Bag',
    slot: 'flying_bag',
    subType: 'Flying Bags & Jetpacks',
    rarity: 'common',
    currency: 'ND',
    price: 500,
    speedMult: 1.12,
    backpackBonus: 20,
    desc: 'Lightweight field rucksack granting +12% sprint speed and +20% crate loot yield.',
  },
  {
    id: 'thruster_jetpack',
    name: 'Thruster Jet-Pack Bag',
    slot: 'flying_bag',
    subType: 'Flying Bags & Jetpacks',
    rarity: 'rare',
    currency: 'GB',
    price: 3400,
    speedMult: 1.18,
    jumpBonus: 2.0,
    hasJetpack: true,
    backpackBonus: 30,
    desc: 'Twin-nozzle jetpack! Hold [Space] in mid-air to hover & fly above zombie swarms.',
  },
  {
    id: 'aero_hover_bag',
    name: 'Aero-Glider Hover Bag',
    slot: 'flying_bag',
    subType: 'Flying Bags & Jetpacks',
    rarity: 'epic',
    currency: 'GB',
    price: 7200,
    hpBonus: 150,
    speedMult: 1.26,
    jumpBonus: 2.8,
    hasJetpack: true,
    backpackBonus: 45,
    desc: 'Aerodynamic winged flying bag with sustained [Space] flight thrusters & +26% speed.',
  },
  {
    id: 'void_wing_bag',
    name: 'Void-Wing Flying Bag',
    slot: 'flying_bag',
    subType: 'Flying Bags & Jetpacks',
    rarity: 'gold',
    currency: 'GB',
    price: 12800,
    hpBonus: 220,
    dmgBonusPct: 10,
    speedMult: 1.35,
    jumpBonus: 3.6,
    hasJetpack: true,
    backpackBonus: 60,
    desc: 'Apex anti-gravity jetpack wing-pack granting fast air-hover flight, +35% speed, and +10% DMG.',
  },
];

export const GUNS_DB: GunItem[] = [
  // ================= AMMO & KITS =================
  { id: 'ammo_box', name: 'Ammo Box (+60 Ammo)', type: 'Supply', subType: 'Ammo & Kits', rarity: 'uncommon', currency: 'ND', price: 150, desc: 'Standard military ammo crate containing 60 rounds for all firearms.' },
  { id: 'fine_ammo_box', name: 'Heavy Ammo Crate (+240)', type: 'Supply', subType: 'Ammo & Kits', rarity: 'rare', currency: 'ND', price: 520, desc: 'Bulk Camp Armory crate replenishing 240 reserve rounds.' },
  { id: 'repair_kit', name: 'Fine Repair Kit', type: 'Supply', subType: 'Ammo & Kits', rarity: 'rare', currency: 'ND', price: 250, desc: 'Precision maintenance kit restoring equipped weapon durability to 100%.' },
  { id: 'adv_repair_kit', name: 'Deluxe Overhaul Kit', type: 'Supply', subType: 'Ammo & Kits', rarity: 'epic', currency: 'GB', price: 400, desc: 'Restores 100% durability across all firearms in your arsenal.' },

  // ================= ASSAULT RIFLES =================
  { id: 'mondragon', name: 'Mondragon Rifle', type: 'Rifle', subType: 'Assault Rifles', rarity: 'common', currency: 'ND', price: 600, dmg: 38, mag: 10, rate: 420, spread: 0.012, color: 0x7c4a2d, desc: 'Early semi-auto wooden rifle. Reliable accuracy for Manor 1-3.' },
  { id: 'ak47', name: 'AK-47 Assault Rifle', type: 'Assault Rifle', subType: 'Assault Rifles', rarity: 'rare', currency: 'GB', price: 3800, dmg: 34, mag: 30, rate: 125, spread: 0.024, color: 0x78350f, desc: 'Iconic 7.62mm assault rifle with hard-hitting stopping power.' },
  { id: 'm416', name: 'M416 Assault Rifle', type: 'Assault Rifle', subType: 'Assault Rifles', rarity: 'epic', currency: 'GB', price: 4800, dmg: 36, mag: 30, rate: 120, spread: 0.02, color: 0x475569, desc: 'Modular quad-rail assault rifle with balanced recoil and holographic optic.' },
  { id: 'type95', name: 'Type 95 Assault Rifle', type: 'Assault Rifle', subType: 'Assault Rifles', rarity: 'epic', currency: 'GB', price: 5200, dmg: 39, mag: 30, rate: 118, spread: 0.019, color: 0x1e293b, desc: 'Compact bullpup rifle engineered for sustained Area Ops firefights.' },
  { id: 'tavor', name: 'Tavor Assault Rifle', type: 'Assault Rifle', subType: 'Assault Rifles', rarity: 'epic', currency: 'GB', price: 5600, dmg: 40, mag: 32, rate: 115, spread: 0.018, color: 0x365314, desc: 'Olive bullpup assault rifle with high armor penetration.' },
  { id: 'an94', name: 'AN-94 Assault Rifle', type: 'Assault Rifle', subType: 'Assault Rifles', rarity: 'epic', currency: 'GB', price: 6200, dmg: 42, mag: 30, rate: 114, spread: 0.017, color: 0x334155, desc: 'Two-round hyperburst tactical rifle prized in mid-tier manors.' },
  { id: 'famas', name: 'FAMAS Assault Rifle', type: 'Assault Rifle', subType: 'Assault Rifles', rarity: 'gold', currency: 'GB', price: 6800, dmg: 41, mag: 30, rate: 98, spread: 0.019, color: 0x1f2937, desc: 'High-RPM French bullpup assault rifle built for rapid DPS.' },
  { id: 'aug', name: 'AUG Assault Rifle', type: 'Assault Rifle', subType: 'Assault Rifles', rarity: 'gold', currency: 'GB', price: 7000, dmg: 43, mag: 32, rate: 114, spread: 0.015, color: 0x3f6212, desc: 'Integrated-scope bullpup rifle with surgical mid-range control.' },
  { id: 'g36c', name: 'G36C Assault Rifle', type: 'Assault Rifle', subType: 'Assault Rifles', rarity: 'gold', currency: 'GB', price: 7600, dmg: 45, mag: 32, rate: 110, spread: 0.016, color: 0x27272a, desc: 'Compact polymer carbine built for rapid camp defense.' },
  { id: 'scarl', name: 'SCAR-L Assault Rifle', type: 'Assault Rifle', subType: 'Assault Rifles', rarity: 'gold', currency: 'GB', price: 8200, dmg: 46, mag: 34, rate: 110, spread: 0.015, color: 0xa16207, desc: 'Desert-tan modular battle rifle with crisp recoil stabilization.' },
  { id: 'electric_arc', name: 'Electric Arc Rifle', type: 'Assault Rifle', subType: 'Assault Rifles', rarity: 'gold', currency: 'GB', price: 9800, dmg: 49, mag: 35, rate: 108, spread: 0.014, color: 0x0284c7, desc: 'High-voltage arc-charge assault rifle favored in high-level Area Ops.' },
  { id: 'l25', name: 'L25 Assault Rifle', type: 'Assault Rifle', subType: 'Assault Rifles', rarity: 'gold', currency: 'GB', price: 11400, dmg: 54, mag: 36, rate: 105, spread: 0.013, color: 0x0f172a, desc: 'Manor 22+ heavy tactical rifle with high armor-shredding power.' },
  { id: 'a2_grenade', name: 'A2 Grenade Assault Rifle', type: 'Assault Rifle', subType: 'Assault Rifles', rarity: 'gold', currency: 'GB', price: 8600, dmg: 47, mag: 34, rate: 112, spread: 0.016, color: 0x334155, desc: 'Tactical rifle fitted with an underbarrel grenade tube for crowd burst.' },
  { id: 'g3_auto', name: 'G3 Automatic Rifle', type: 'Assault Rifle', subType: 'Assault Rifles', rarity: 'gold', currency: 'GB', price: 9400, dmg: 50, mag: 30, rate: 116, spread: 0.014, color: 0x475569, desc: 'High-caliber automatic battle rifle built for sustained boss DPS.' },
  { id: 'spider_venom', name: 'BioT Spider Venom', type: 'Assault Rifle', subType: 'Assault Rifles', rarity: 'gold', currency: 'GB', price: 13800, dmg: 58, mag: 38, rate: 102, spread: 0.013, color: 0x7c3aed, desc: 'Evolved bio-organic assault rifle firing neuro-venom rounds.' },
  { id: 'venomfang', name: 'Bionic Venomfang Rifle', type: 'Assault Rifle', subType: 'Assault Rifles', rarity: 'gold', currency: 'GB', price: 16200, dmg: 64, mag: 40, rate: 98, spread: 0.012, color: 0x10b981, desc: 'Next-gen evolved bionic assault rifle scaling to Manor 30.' },

  // ================= SMGs =================
  { id: 'uzi', name: 'UZI SMG', type: 'SMG', subType: 'SMGs', rarity: 'uncommon', currency: 'GB', price: 800, dmg: 16, mag: 32, rate: 95, spread: 0.04, color: 0x27272a, desc: 'Compact rapid-fire submachine gun for early survivors.' },
  { id: 'ump9', name: 'UMP9 SMG', type: 'SMG', subType: 'SMGs', rarity: 'rare', currency: 'GB', price: 1600, dmg: 22, mag: 30, rate: 115, spread: 0.03, color: 0x334155, desc: 'Tactical polymer SMG with balanced recoil and red-dot rail.' },
  { id: 'thompson', name: 'Thompson SMG', type: 'SMG', subType: 'SMGs', rarity: 'rare', currency: 'GB', price: 2400, dmg: 26, mag: 40, rate: 110, spread: 0.035, color: 0x78350f, desc: 'Classic 40-round drum submachine gun with wood furniture.' },
  { id: 'mp5', name: 'MP5 SMG', type: 'SMG', subType: 'SMGs', rarity: 'rare', currency: 'GB', price: 3200, dmg: 29, mag: 30, rate: 105, spread: 0.025, color: 0x1e293b, desc: 'Precision roller-delayed SMG favored by Camp veterans.' },
  { id: 'vector', name: 'Vector SMG', type: 'SMG', subType: 'SMGs', rarity: 'epic', currency: 'GB', price: 4600, dmg: 28, mag: 38, rate: 80, spread: 0.028, color: 0x475569, desc: 'Ultra-high cyclic rate SMG that shreds close-range infected.' },
  { id: 'bizon', name: 'PP-19 Bizon SMG', type: 'SMG', subType: 'SMGs', rarity: 'epic', currency: 'GB', price: 5100, dmg: 30, mag: 53, rate: 98, spread: 0.027, color: 0x334155, desc: 'Helical-drum SMG built for sustained suppression without reloads.' },
  { id: 'mp7', name: 'MP7 Tactical SMG', type: 'SMG', subType: 'SMGs', rarity: 'epic', currency: 'GB', price: 5750, dmg: 31, mag: 40, rate: 84, spread: 0.024, color: 0x262f3b, desc: 'Compact PDW chambered in high-velocity armor-piercing rounds.' },
  { id: 'p90', name: 'P90 Tactical SMG', type: 'SMG', subType: 'SMGs', rarity: 'gold', currency: 'GB', price: 6500, dmg: 33, mag: 50, rate: 85, spread: 0.022, color: 0x1f2937, desc: '50-round top-fed bullpup SMG with high-velocity armor piercing.' },

  // ================= SHOTGUNS =================
  { id: 'double_barrel', name: 'Coach Double-Barrel', type: 'Shotgun', subType: 'Shotguns', rarity: 'common', currency: 'ND', price: 680, dmg: 20, pellets: 6, mag: 2, rate: 480, spread: 0.088, color: 0x6b4423, desc: 'Break-action woodsman shotgun delivering twin buckshot blasts up close.' },
  { id: 'm870', name: 'Remington M870', type: 'Shotgun', subType: 'Shotguns', rarity: 'uncommon', currency: 'ND', price: 950, dmg: 18, pellets: 6, mag: 6, rate: 750, spread: 0.08, color: 0x3f3f46, desc: 'Pump-action shotgun firing 6 buckshot pellets per blast.' },
  { id: 'm590', name: '590M Shotgun', type: 'Shotgun', subType: 'Shotguns', rarity: 'rare', currency: 'GB', price: 3400, dmg: 21, pellets: 6, mag: 10, rate: 680, spread: 0.075, color: 0x1e293b, desc: 'Magazine-fed tactical shotgun for fast combat reloads.' },
  { id: 'spas12', name: 'SPAS-12 Combat', type: 'Shotgun', subType: 'Shotguns', rarity: 'epic', currency: 'GB', price: 5400, dmg: 23, pellets: 7, mag: 8, rate: 640, spread: 0.072, color: 0x334155, desc: 'Semi-auto combat shotgun with folding steel stock.' },
  { id: 'sam_tactical', name: 'Sam Tactical Shotgun', type: 'Shotgun', subType: 'Shotguns', rarity: 'epic', currency: 'GB', price: 6800, dmg: 24, pellets: 7, mag: 10, rate: 610, spread: 0.07, color: 0x475569, desc: 'High-maneuverability tactical shotgun built for Area Operations.' },
  { id: 'aa12', name: 'AA-12 Auto Shotgun', type: 'Shotgun', subType: 'Shotguns', rarity: 'gold', currency: 'GB', price: 8900, dmg: 22, pellets: 6, mag: 20, rate: 250, spread: 0.078, color: 0x3b424c, desc: 'Full-auto drum shotgun engineered to mow down close-range swarms.' },
  { id: 'ksg', name: 'KSG Shotgun', type: 'Shotgun', subType: 'Shotguns', rarity: 'gold', currency: 'GB', price: 7500, dmg: 25, pellets: 7, mag: 12, rate: 620, spread: 0.07, color: 0xca8a04, desc: 'Dual-tube bullpup shotgun dominating mid-high manor PvE.' },
  { id: 'rds', name: 'Red Dot Shotgun', type: 'Shotgun', subType: 'Shotguns', rarity: 'gold', currency: 'GB', price: 9200, dmg: 27, pellets: 7, mag: 10, rate: 590, spread: 0.065, color: 0x0f172a, desc: 'Optic-mounted combat shotgun with devastating pellet density.' },
  { id: 'lss', name: 'Lead-Shove Shotgun', type: 'Shotgun', subType: 'Shotguns', rarity: 'gold', currency: 'GB', price: 11000, dmg: 29, pellets: 8, mag: 8, rate: 580, spread: 0.065, color: 0x991b1b, desc: 'Evolved crimson shotgun scaling through every manor tier.' },
  { id: 'serpent_lss', name: 'BioT Serpent LSS', type: 'Shotgun', subType: 'Shotguns', rarity: 'gold', currency: 'GB', price: 14500, dmg: 33, pellets: 8, mag: 10, rate: 560, spread: 0.06, color: 0x059669, desc: 'Evolved BioT Serpent shotgun with massive Death High boss burst.' },
  { id: 'bionic_basilisk', name: 'Bionic Basilisk Shotgun', type: 'Shotgun', subType: 'Shotguns', rarity: 'gold', currency: 'GB', price: 17200, dmg: 36, pellets: 8, mag: 10, rate: 540, spread: 0.058, color: 0x7c3aed, desc: 'Bionic apex shotgun firing high-impact bio-slug buckshot.' },

  // ================= SNIPER RIFLES =================
  { id: 'kar98k', name: 'Kar98k Sniper Rifle', type: 'Sniper', subType: 'Sniper Rifles', rarity: 'rare', currency: 'GB', price: 3200, dmg: 98, mag: 5, rate: 1120, spread: 0.0035, color: 0x6b4423, desc: 'Classic bolt-action service rifle prized for reliable Fall Forest headshots.' },
  { id: 'mosin', name: 'Mosin-Nagant Rifle', type: 'Sniper', subType: 'Sniper Rifles', rarity: 'rare', currency: 'GB', price: 2800, dmg: 92, mag: 5, rate: 1150, spread: 0.004, color: 0x78350f, desc: 'Classic bolt-action wooden marksman rifle.' },
  { id: 'svd', name: 'SVD Dragunov DMR', type: 'Sniper', subType: 'Sniper Rifles', rarity: 'epic', currency: 'GB', price: 5800, dmg: 88, mag: 10, rate: 420, spread: 0.0045, color: 0x4b5563, desc: 'Semi-auto designated marksman rifle for rapid precision follow-up shots.' },
  { id: 'sv98', name: 'SV-98 Sniper Rifle', type: 'Sniper', subType: 'Sniper Rifles', rarity: 'epic', currency: 'GB', price: 5200, dmg: 108, mag: 8, rate: 1080, spread: 0.0025, color: 0x15803d, desc: 'Green-chassis tactical sniper rifle with 8-round detachable mag.' },
  { id: 'm24', name: 'M24 Sniper Rifle', type: 'Sniper', subType: 'Sniper Rifles', rarity: 'epic', currency: 'GB', price: 6400, dmg: 118, mag: 5, rate: 1050, spread: 0.002, color: 0x3f6212, desc: 'Long-range bolt-action sniper with 8x optics & bipod.' },
  { id: 'awm', name: 'AWM Sniper Rifle', type: 'Sniper', subType: 'Sniper Rifles', rarity: 'epic', currency: 'GB', price: 8900, dmg: 142, mag: 5, rate: 1020, spread: 0.0015, color: 0x365314, desc: 'Heavy magnum bolt-action sniper built for armor piercing.' },
  { id: 'as50', name: 'AS50 Sniper Rifle', type: 'Sniper', subType: 'Sniper Rifles', rarity: 'gold', currency: 'GB', price: 10200, dmg: 158, mag: 5, rate: 960, spread: 0.0014, color: 0x475569, desc: 'Semi-automatic .50-caliber sniper rifle for rapid weak-spot hits.' },
  { id: 'dsr1', name: 'DSR-1 Sniper Rifle', type: 'Sniper', subType: 'Sniper Rifles', rarity: 'gold', currency: 'GB', price: 10800, dmg: 152, mag: 6, rate: 980, spread: 0.0012, color: 0x334155, desc: 'Bullpup precision sniper rifle with rapid follow-up shots.' },
  { id: 'steyr', name: 'Steyr Sniper Rifle', type: 'Sniper', subType: 'Sniper Rifles', rarity: 'gold', currency: 'GB', price: 12500, dmg: 165, mag: 6, rate: 950, spread: 0.001, color: 0x1e3a8a, desc: 'Manor 26+ heavy sniper rifle with fluted barrel.' },
  { id: 'heliconia', name: 'Bionic Heliconia Sniper', type: 'Sniper', subType: 'Sniper Rifles', rarity: 'gold', currency: 'GB', price: 18500, dmg: 225, mag: 8, rate: 920, spread: 0.0007, color: 0x10b981, desc: 'Evolved bionic sniper rifle with extreme headshot scaling.' },
  { id: 'barrett', name: 'Barrett M82A1', type: 'Sniper', subType: 'Sniper Rifles', rarity: 'gold', currency: 'GB', price: 16500, dmg: 215, mag: 10, rate: 1180, spread: 0.0008, color: 0x1e293b, desc: '.50-cal anti-materiel sniper rifle with extreme headshot impact.' },

  // ================= PISTOLS & DUALIES =================
  { id: 'stroke_pistol', name: 'Stroke Pistol', type: 'Pistol', subType: 'Pistols & Dualies', rarity: 'common', currency: 'ND', price: 420, dmg: 24, mag: 12, rate: 260, spread: 0.018, color: 0x475569, desc: 'Classic lightweight survival sidearm for quick backup shots.' },
  { id: 'm9', name: 'M9 Beretta Pistol', type: 'Pistol', subType: 'Pistols & Dualies', rarity: 'common', currency: 'ND', price: 540, dmg: 25, mag: 15, rate: 230, spread: 0.016, color: 0x334155, desc: 'Balanced 9mm military sidearm with crisp sight picture.' },
  { id: 'revolver', name: 'Tactical Revolver', type: 'Pistol', subType: 'Pistols & Dualies', rarity: 'uncommon', currency: 'ND', price: 750, dmg: 34, mag: 6, rate: 360, spread: 0.015, color: 0x64748b, desc: 'Six-shot heavy magnum sidearm with crisp iron sights.' },
  { id: 'p226', name: 'P226 Sidearm', type: 'Pistol', subType: 'Pistols & Dualies', rarity: 'rare', currency: 'GB', price: 1800, dmg: 28, mag: 15, rate: 210, spread: 0.014, color: 0x1e293b, desc: 'Reliable tactical semi-auto pistol with 15-round capacity.' },
  { id: 'usp45', name: 'USP-45 Tactical', type: 'Pistol', subType: 'Pistols & Dualies', rarity: 'rare', currency: 'GB', price: 2300, dmg: 36, mag: 12, rate: 255, spread: 0.013, color: 0x27272a, desc: 'Suppressor-ready .45 ACP pistol prized for steady stopping power.' },
  { id: 'g18', name: 'G18 Auto Pistol', type: 'Pistol', subType: 'Pistols & Dualies', rarity: 'epic', currency: 'GB', price: 3600, dmg: 21, mag: 24, rate: 95, spread: 0.032, color: 0x334155, desc: 'Full-auto machine pistol delivering rapid close-quarters bursts.' },
  { id: 'desert_eagle', name: 'Desert Eagle', type: 'Pistol', subType: 'Pistols & Dualies', rarity: 'epic', currency: 'GB', price: 4900, dmg: 64, mag: 7, rate: 390, spread: 0.012, color: 0xcbd5e1, desc: 'High-caliber chrome hand cannon with massive single-shot punch.' },
  { id: 'crimson_dualies', name: 'Crimson Eagle Dualies', type: 'Special', subType: 'Pistols & Dualies', rarity: 'gold', currency: 'GB', price: 13500, dmg: 42, mag: 20, rate: 145, spread: 0.022, color: 0xdc2626, desc: 'Twin high-caliber pistols engraved with crimson battle markings.' },
  { id: 'shadowfly', name: 'Shadowfly Dualies', type: 'Special', subType: 'Pistols & Dualies', rarity: 'gold', currency: 'GB', price: 20000, dmg: 48, mag: 24, rate: 135, spread: 0.02, color: 0x9333ea, desc: 'Evolved twin pistols wielded in both hands simultaneously.' },

  // ================= BOWS & CROSSBOWS =================
  { id: 'simple_bow', name: 'Simple Survival Bow', type: 'Bow', subType: 'Bows & Crossbows', rarity: 'common', currency: 'ND', price: 350, dmg: 52, mag: 1, rate: 620, spread: 0.008, color: 0x78350f, desc: 'Silent wooden hunting bow crafted for early-game stealth.' },
  { id: 'recurve_bow', name: 'Hunter Recurve Bow', type: 'Bow', subType: 'Bows & Crossbows', rarity: 'uncommon', currency: 'ND', price: 1100, dmg: 74, mag: 1, rate: 580, spread: 0.006, color: 0x5c3e26, desc: 'Laminated recurve hunting bow favored in misty Fall Forest patrols.' },
  { id: 'compound_bow', name: 'Expert Compound Bow', type: 'Bow', subType: 'Bows & Crossbows', rarity: 'rare', currency: 'GB', price: 3200, dmg: 96, mag: 1, rate: 560, spread: 0.004, color: 0x334155, desc: 'High-tension pulley bow delivering lethal silent headshots.' },
  { id: 'carbon_crossbow', name: 'Carbon Tactical Crossbow', type: 'Bow', subType: 'Bows & Crossbows', rarity: 'epic', currency: 'GB', price: 6800, dmg: 128, mag: 4, rate: 680, spread: 0.003, color: 0x1e293b, desc: 'Four-bolt magazine repeating crossbow with reflex sight.' },
  { id: 'tidebreaker_bow', name: 'Tidebreaker Bow', type: 'Bow', subType: 'Bows & Crossbows', rarity: 'gold', currency: 'GB', price: 11800, dmg: 162, mag: 1, rate: 500, spread: 0.002, color: 0x0284c7, desc: 'Evolved tactical bow firing high-velocity armor-piercing arrows.' },

  // ================= HEAVY & EVOLVED =================
  { id: 'm249', name: 'M249 SAW LMG', type: 'Heavy / Evo', subType: 'Heavy & Evolved', rarity: 'epic', currency: 'GB', price: 9100, dmg: 38, mag: 100, rate: 92, spread: 0.028, color: 0x3f4a3c, desc: 'Belt-fed light machine gun laying down relentless Horde suppression fire.' },
  { id: 'howitzer', name: 'Howitzer Launcher', type: 'Heavy / Evo', subType: 'Heavy & Evolved', rarity: 'epic', currency: 'GB', price: 8400, dmg: 145, mag: 6, rate: 920, spread: 0.025, color: 0x4d7c0f, desc: 'Rotary explosive grenade launcher for clearing infected hordes.' },
  { id: 'assault_gl', name: 'Assault Grenade Launcher', type: 'Heavy / Evo', subType: 'Heavy & Evolved', rarity: 'gold', currency: 'GB', price: 11800, dmg: 175, mag: 8, rate: 840, spread: 0.022, color: 0x334155, desc: 'Rapid-feed 8-round heavy launcher built for Death High waves.' },
  { id: 'flamethrower', name: 'Flamethrower', type: 'Heavy / Evo', subType: 'Heavy & Evolved', rarity: 'epic', currency: 'GB', price: 9600, dmg: 38, mag: 60, rate: 95, spread: 0.05, color: 0xdc2626, desc: 'Pressurized napalm projector scorching everything in front.' },
  { id: 'bionic_flame', name: 'Bionic Flamethrower', type: 'Heavy / Evo', subType: 'Heavy & Evolved', rarity: 'gold', currency: 'GB', price: 13800, dmg: 46, mag: 75, rate: 90, spread: 0.045, color: 0xea580c, desc: 'Evolved bionic flamethrower scaling with Manor level.' },
  { id: 'fungus_flame', name: 'Bionic Fungus Flamethrower', type: 'Heavy / Evo', subType: 'Heavy & Evolved', rarity: 'gold', currency: 'GB', price: 16800, dmg: 52, mag: 80, rate: 88, spread: 0.042, color: 0xa855f7, desc: 'Spore-infused bionic flamethrower melting entire infected swarms.' },
  { id: 'bazooka', name: 'RPG Bazooka', type: 'Heavy / Evo', subType: 'Heavy & Evolved', rarity: 'gold', currency: 'GB', price: 13200, dmg: 225, mag: 3, rate: 1300, spread: 0.018, color: 0x3f6212, desc: 'Anti-armor rocket launcher dealing catastrophic single-hit blasts.' },
  { id: 'acid_gun', name: 'BioT Acid Cannon', type: 'Heavy / Evo', subType: 'Heavy & Evolved', rarity: 'gold', currency: 'GB', price: 14600, dmg: 55, mag: 36, rate: 120, spread: 0.022, color: 0x84cc16, desc: 'Corrosive bio-launcher dissolving enemy armor plating.' },
  { id: 'biot', name: 'BioT Heavy Cannon', type: 'Heavy / Evo', subType: 'Heavy & Evolved', rarity: 'gold', currency: 'GB', price: 15500, dmg: 62, mag: 40, rate: 112, spread: 0.018, color: 0x10b981, desc: 'Biomechanical heavy rifle firing emerald plasma rounds.' },
  { id: 'scorpion_tail', name: 'Bionic Scorpion Tail', type: 'Heavy / Evo', subType: 'Heavy & Evolved', rarity: 'gold', currency: 'GB', price: 19200, dmg: 68, mag: 45, rate: 105, spread: 0.016, color: 0xf59e0b, desc: 'Bionic heavy plasma cannon with devastating continuous fire.' },
  { id: 'donar', name: 'Donar Electromagnetic', type: 'Heavy / Evo', subType: 'Heavy & Evolved', rarity: 'gold', currency: 'GB', price: 18000, dmg: 54, mag: 50, rate: 98, spread: 0.015, color: 0x06b6d4, desc: 'High-tech electromagnetic rail machine gun.' },

  // ================= MELEE & SHIELDS =================
  { id: 'baseball_bat', name: 'Baseball Bat', type: 'Melee', subType: 'Melee & Shields', rarity: 'common', currency: 'ND', price: 420, dmg: 38, rate: 480, color: 0x92623a, isMelee: true, desc: 'Reinforced hardwood slugger ideal for fending off early shamblers.' },
  { id: 'kukri', name: 'Kukri Machete', type: 'Melee', subType: 'Melee & Shields', rarity: 'uncommon', currency: 'ND', price: 980, dmg: 48, rate: 390, color: 0x64748b, isMelee: true, desc: 'Curved steel bush blade crafted for fast Fall Forest skirmishes.' },
  { id: 'stun_baton', name: 'Stun Baton', type: 'Melee', subType: 'Melee & Shields', rarity: 'rare', currency: 'GB', price: 2200, dmg: 55, rate: 420, color: 0x0284c7, isMelee: true, desc: 'Electrified baton delivering rapid shock strikes in close combat.' },
  { id: 'sawblade', name: 'Sawblade', type: 'Melee', subType: 'Melee & Shields', rarity: 'epic', currency: 'GB', price: 4800, dmg: 85, rate: 520, color: 0x94a3b8, isMelee: true, desc: 'Serrated heavy blade built for warrior melee combos.' },
  { id: 'katana', name: 'Steel Katana', type: 'Melee', subType: 'Melee & Shields', rarity: 'epic', currency: 'GB', price: 6400, dmg: 98, rate: 460, color: 0xe2e8f0, isMelee: true, desc: 'Razor-sharp folded blade favored for fast warrior slashes.' },
  { id: 'zanbato', name: 'Zanbato Greatsword', type: 'Melee', subType: 'Melee & Shields', rarity: 'gold', currency: 'GB', price: 11500, dmg: 145, rate: 640, color: 0xf59e0b, isMelee: true, desc: 'Iconic heavy LifeAfter greatsword with massive melee reach.' },
  { id: 'steel_shield', name: 'Steel Combat Shield', type: 'Shield', subType: 'Melee & Shields', rarity: 'gold', currency: 'GB', price: 8200, dmg: 68, rate: 550, color: 0x475569, isMelee: true, desc: 'Reinforced ballistic shield for front-line vanguard defense.' },
];

export const RESOURCES_DB: ResourceItem[] = [
  // ================= UPGRADES & MODS =================
  { id: 'formula_shard', name: 'Formula Shard', cat: 'upgrades', subCat: 'Formula & Chips', tier: 5, price: 120, currency: 'GB', hex: '#facc15' },
  { id: 'upgrade_chip', name: 'Tactical Upgrade Chip', cat: 'upgrades', subCat: 'Formula & Chips', tier: 6, price: 420, currency: 'GB', hex: '#22d3ee' },
  { id: 'recal_core', name: 'Recalibration Core', cat: 'upgrades', subCat: 'Formula & Chips', tier: 7, price: 650, currency: 'GB', hex: '#f43f5e' },
  { id: 'manor_blueprint', name: 'Manor Blueprint', cat: 'upgrades', subCat: 'Formula & Chips', tier: 6, price: 500, currency: 'ND', hex: '#f59e0b' },
  { id: 'blueprint_rare', name: 'Rare Formula Research Data', cat: 'upgrades', subCat: 'Formula & Chips', tier: 8, price: 890, currency: 'GB', hex: '#a855f7' },
  { id: 'mech_material', name: 'Mechanical Materials', cat: 'upgrades', subCat: 'Upgrade Parts', tier: 3, price: 85, currency: 'GB', hex: '#38bdf8' },
  { id: 'weapon_part', name: 'Weapon Parts', cat: 'upgrades', subCat: 'Upgrade Parts', tier: 4, price: 110, currency: 'GB', hex: '#fb923c' },
  { id: 'armor_material', name: 'Armor Material', cat: 'upgrades', subCat: 'Upgrade Parts', tier: 3, price: 80, currency: 'GB', hex: '#60a5fa' },
  { id: 'special_resistor', name: 'Special Resistor', cat: 'upgrades', subCat: 'Upgrade Parts', tier: 4, price: 165, currency: 'GB', hex: '#34d399' },
  { id: 'precision_gear', name: 'Precision Gears', cat: 'upgrades', subCat: 'Upgrade Parts', tier: 5, price: 240, currency: 'GB', hex: '#cbd5e1' },
  { id: 'reagent_vial', name: 'Modification Reagent', cat: 'upgrades', subCat: 'Upgrade Parts', tier: 6, price: 310, currency: 'GB', hex: '#38bdf8' },
  { id: 'film_fabric', name: 'Film Fabric', cat: 'upgrades', subCat: 'Coatings & Fabrics', tier: 5, price: 320, currency: 'GB', hex: '#a855f7' },
  { id: 'coatings', name: 'Tactical Coatings', cat: 'upgrades', subCat: 'Coatings & Fabrics', tier: 4, price: 180, currency: 'GB', hex: '#e879f9' },
  { id: 'coating_crystal', name: 'Crystal Coating', cat: 'upgrades', subCat: 'Coatings & Fabrics', tier: 7, price: 540, currency: 'GB', hex: '#22d3ee' },
  { id: 'paint_can', name: 'Weapon Paint Spray', cat: 'upgrades', subCat: 'Coatings & Fabrics', tier: 5, price: 210, currency: 'GB', hex: '#f43f5e' },

  // ================= WOOD / LOGGING =================
  { id: 'wood', name: 'Wood', cat: 'wood', subCat: 'Timber & Logs', tier: 1, price: 8, currency: 'ND', hex: '#8b5a2b' },
  { id: 'pine_wood', name: 'Pine Wood', cat: 'wood', subCat: 'Timber & Logs', tier: 2, price: 12, currency: 'GB', hex: '#92400e' },
  { id: 'old_cypress', name: 'Old Cypress', cat: 'wood', subCat: 'Timber & Logs', tier: 3, price: 14, currency: 'GB', hex: '#78350f' },
  { id: 'boxwood', name: 'Boxwood', cat: 'wood', subCat: 'Timber & Logs', tier: 4, price: 18, currency: 'GB', hex: '#b45309' },
  { id: 'cedar_wood', name: 'Cedar Wood', cat: 'wood', subCat: 'Timber & Logs', tier: 4, price: 22, currency: 'GB', hex: '#854d0e' },
  { id: 'old_oak', name: 'Old Oak', cat: 'wood', subCat: 'Timber & Logs', tier: 5, price: 26, currency: 'GB', hex: '#5c3a21' },
  { id: 'redwood', name: 'Redwood', cat: 'wood', subCat: 'Timber & Logs', tier: 5, price: 32, currency: 'GB', hex: '#991b1b' },
  { id: 'hardwood', name: 'Hardwood Log', cat: 'wood', subCat: 'Timber & Logs', tier: 6, price: 44, currency: 'GB', hex: '#713f12' },
  { id: 'nanmu', name: 'Nanmu', cat: 'wood', subCat: 'Timber & Logs', tier: 6, price: 58, currency: 'GB', hex: '#d97706' },
  { id: 'camphor', name: 'Camphor', cat: 'wood', subCat: 'Timber & Logs', tier: 7, price: 85, currency: 'GB', hex: '#a16207' },
  { id: 'teak', name: 'Teak Timber', cat: 'wood', subCat: 'Timber & Logs', tier: 8, price: 165, currency: 'GB', hex: '#92400e' },
  { id: 'mahogany', name: 'Mahogany Log', cat: 'wood', subCat: 'Timber & Logs', tier: 8, price: 220, currency: 'GB', hex: '#7f1d1d' },
  { id: 'ironwood', name: 'Ironwood Core', cat: 'wood', subCat: 'Timber & Logs', tier: 8, price: 280, currency: 'GB', hex: '#475569' },
  { id: 'sandalwood', name: 'Sandalwood Log', cat: 'wood', subCat: 'Timber & Logs', tier: 8, price: 310, currency: 'GB', hex: '#d97706' },

  { id: 'twig', name: 'Twig', cat: 'wood', subCat: 'Branches & Twigs', tier: 1, price: 13, currency: 'GB', hex: '#a16207' },
  { id: 'hardwood_vine', name: 'Hardwood Vine', cat: 'wood', subCat: 'Branches & Twigs', tier: 1, price: 14, currency: 'GB', hex: '#65a30d' },
  { id: 'little_branch', name: 'Little Branch', cat: 'wood', subCat: 'Branches & Twigs', tier: 2, price: 22, currency: 'GB', hex: '#92400e' },
  { id: 'cracked_tough_hide', name: 'Cracked Tough Hide', cat: 'wood', subCat: 'Branches & Twigs', tier: 3, price: 25, currency: 'GB', hex: '#713f12' },
  { id: 'birch_root', name: 'Birch Root', cat: 'wood', subCat: 'Branches & Twigs', tier: 5, price: 65, currency: 'GB', hex: '#e2e8f0' },
  { id: 'elm_bark', name: 'Elm Bark', cat: 'wood', subCat: 'Branches & Twigs', tier: 6, price: 145, currency: 'GB', hex: '#6b4423' },
  { id: 'willow_bark', name: 'Willow Bark', cat: 'wood', subCat: 'Branches & Twigs', tier: 7, price: 115, currency: 'GB', hex: '#78350f' },
  { id: 'bamboo', name: 'Bamboo', cat: 'wood', subCat: 'Branches & Twigs', tier: 7, price: 105, currency: 'GB', hex: '#65a30d' },
  { id: 'redwood_bark', name: 'Redwood Bark', cat: 'wood', subCat: 'Branches & Twigs', tier: 6, price: 150, currency: 'GB', hex: '#991b1b' },

  { id: 'cypress_leaf', name: 'Cypress Leaf', cat: 'wood', subCat: 'Leaves & Foliage', tier: 3, price: 22, currency: 'GB', hex: '#15803d' },
  { id: 'broadleaf', name: 'Broadleaf', cat: 'wood', subCat: 'Leaves & Foliage', tier: 4, price: 51, currency: 'GB', hex: '#16a34a' },
  { id: 'cedar_leaves', name: 'Cedar Leaves', cat: 'wood', subCat: 'Leaves & Foliage', tier: 5, price: 185, currency: 'GB', hex: '#059669' },
  { id: 'elm_leaves', name: 'Elm Leaves', cat: 'wood', subCat: 'Leaves & Foliage', tier: 6, price: 28, currency: 'GB', hex: '#22c55e' },
  { id: 'camphor_leaves', name: 'Camphor Leaves', cat: 'wood', subCat: 'Leaves & Foliage', tier: 7, price: 140, currency: 'GB', hex: '#10b981' },
  { id: 'ginkgo_leaf', name: 'Ginkgo Leaf', cat: 'wood', subCat: 'Leaves & Foliage', tier: 8, price: 195, currency: 'GB', hex: '#facc15' },
  { id: 'maple_leaf', name: 'Maple Leaf', cat: 'wood', subCat: 'Leaves & Foliage', tier: 7, price: 155, currency: 'GB', hex: '#ea580c' },
  { id: 'eucalyptus_leaf', name: 'Eucalyptus Leaf', cat: 'wood', subCat: 'Leaves & Foliage', tier: 8, price: 205, currency: 'GB', hex: '#34d399' },

  { id: 'sapling', name: 'Sapling', cat: 'wood', subCat: 'Sap, Resin & Seeds', tier: 1, price: 16, currency: 'ND', hex: '#4ade80' },
  { id: 'resin', name: 'Resin', cat: 'wood', subCat: 'Sap, Resin & Seeds', tier: 2, price: 13, currency: 'GB', hex: '#f59e0b' },
  { id: 'wood_core', name: 'Wood Core', cat: 'wood', subCat: 'Sap, Resin & Seeds', tier: 2, price: 19, currency: 'GB', hex: '#d97706' },
  { id: 'tree_oil', name: 'Tree Oil', cat: 'wood', subCat: 'Sap, Resin & Seeds', tier: 3, price: 29, currency: 'GB', hex: '#eab308' },
  { id: 'pinecone', name: 'Pinecone', cat: 'wood', subCat: 'Sap, Resin & Seeds', tier: 6, price: 106, currency: 'GB', hex: '#78350f' },
  { id: 'wood_ash', name: 'Wood Ash', cat: 'wood', subCat: 'Sap, Resin & Seeds', tier: 7, price: 95, currency: 'GB', hex: '#94a3b8' },
  { id: 'pine_sap', name: 'Pine Sap', cat: 'wood', subCat: 'Sap, Resin & Seeds', tier: 5, price: 78, currency: 'GB', hex: '#fbbf24' },
  { id: 'oak_sapling', name: 'Oak Sapling', cat: 'wood', subCat: 'Sap, Resin & Seeds', tier: 4, price: 42, currency: 'ND', hex: '#22c55e' },
  { id: 'tree_amber', name: 'Fossil Tree Amber', cat: 'wood', subCat: 'Sap, Resin & Seeds', tier: 8, price: 260, currency: 'GB', hex: '#f59e0b' },

  // ================= MINING / ORES =================
  { id: 'stone', name: 'Stone', cat: 'mining', subCat: 'Stone & Raw Rock', tier: 1, price: 6, currency: 'ND', hex: '#94a3b8' },
  { id: 'flint', name: 'Flint', cat: 'mining', subCat: 'Stone & Raw Rock', tier: 1, price: 20, currency: 'GB', hex: '#334155' },
  { id: 'coal', name: 'Coal', cat: 'mining', subCat: 'Stone & Raw Rock', tier: 2, price: 14, currency: 'ND', hex: '#1e293b' },
  { id: 'granite_block', name: 'Granite Block', cat: 'mining', subCat: 'Stone & Raw Rock', tier: 4, price: 48, currency: 'GB', hex: '#64748b' },
  { id: 'volcanic_rock', name: 'Volcanic Rock', cat: 'mining', subCat: 'Stone & Raw Rock', tier: 7, price: 90, currency: 'GB', hex: '#b91c1c' },
  { id: 'obsidian', name: 'Obsidian Shard', cat: 'mining', subCat: 'Stone & Raw Rock', tier: 8, price: 245, currency: 'GB', hex: '#4c1d95' },

  { id: 'iron_ore', name: 'Iron Ore', cat: 'mining', subCat: 'Common & Base Ores', tier: 1, price: 12, currency: 'GB', hex: '#64748b' },
  { id: 'tin_ore', name: 'Tin Ore', cat: 'mining', subCat: 'Common & Base Ores', tier: 2, price: 17, currency: 'GB', hex: '#cbd5e1' },
  { id: 'aluminum_ore', name: 'Aluminum Ore', cat: 'mining', subCat: 'Common & Base Ores', tier: 3, price: 15, currency: 'GB', hex: '#e2e8f0' },
  { id: 'copper_ore', name: 'Copper Ore', cat: 'mining', subCat: 'Common & Base Ores', tier: 4, price: 20, currency: 'GB', hex: '#ea580c' },
  { id: 'lead_ore', name: 'Lead Ore', cat: 'mining', subCat: 'Common & Base Ores', tier: 4, price: 32, currency: 'GB', hex: '#475569' },
  { id: 'zinc_ore', name: 'Zinc Ore', cat: 'mining', subCat: 'Common & Base Ores', tier: 5, price: 42, currency: 'GB', hex: '#cbd5e1' },
  { id: 'nickel_ore', name: 'Nickel Ore', cat: 'mining', subCat: 'Common & Base Ores', tier: 5, price: 46, currency: 'GB', hex: '#94a3b8' },
  { id: 'bauxite', name: 'Bauxite Ore', cat: 'mining', subCat: 'Common & Base Ores', tier: 5, price: 54, currency: 'GB', hex: '#d97706' },

  { id: 'silver_ore', name: 'Silver Ore', cat: 'mining', subCat: 'Precious & Rare Ores', tier: 5, price: 28, currency: 'GB', hex: '#f1f5f9' },
  { id: 'gold_ore', name: 'Gold Ore', cat: 'mining', subCat: 'Precious & Rare Ores', tier: 5, price: 42, currency: 'GB', hex: '#facc15' },
  { id: 'rare_earth_ore', name: 'Rare-earth Ore', cat: 'mining', subCat: 'Precious & Rare Ores', tier: 5, price: 171, currency: 'GB', hex: '#a855f7' },
  { id: 'tungsten_ore', name: 'Tungsten Ore', cat: 'mining', subCat: 'Precious & Rare Ores', tier: 7, price: 155, currency: 'GB', hex: '#94a3b8' },
  { id: 'chromium_ore', name: 'Chromium Ore', cat: 'mining', subCat: 'Precious & Rare Ores', tier: 7, price: 175, currency: 'GB', hex: '#38bdf8' },
  { id: 'cobalt_ore', name: 'Cobalt Ore', cat: 'mining', subCat: 'Precious & Rare Ores', tier: 7, price: 195, currency: 'GB', hex: '#2563eb' },
  { id: 'titanium_ore', name: 'Titanium Ore', cat: 'mining', subCat: 'Precious & Rare Ores', tier: 8, price: 260, currency: 'GB', hex: '#22d3ee' },
  { id: 'platinum_ore', name: 'Platinum Ore', cat: 'mining', subCat: 'Precious & Rare Ores', tier: 8, price: 340, currency: 'GB', hex: '#e2e8f0' },
  { id: 'mithril_ore', name: 'Deep Mithril Ore', cat: 'mining', subCat: 'Precious & Rare Ores', tier: 8, price: 410, currency: 'GB', hex: '#38bdf8' },

  { id: 'sulfur', name: 'Sulfur', cat: 'mining', subCat: 'Crystals & Sulfur', tier: 2, price: 19, currency: 'GB', hex: '#fde047' },
  { id: 'potassium_nitrate', name: 'Potassium Nitrate', cat: 'mining', subCat: 'Crystals & Sulfur', tier: 2, price: 74, currency: 'GB', hex: '#f8fafc' },
  { id: 'kyanite', name: 'Kyanite', cat: 'mining', subCat: 'Crystals & Sulfur', tier: 3, price: 22, currency: 'GB', hex: '#3b82f6' },
  { id: 'malachite', name: 'Malachite', cat: 'mining', subCat: 'Crystals & Sulfur', tier: 3, price: 49, currency: 'GB', hex: '#10b981' },
  { id: 'silicon', name: 'Silicon', cat: 'mining', subCat: 'Crystals & Sulfur', tier: 4, price: 68, currency: 'GB', hex: '#6366f1' },
  { id: 'galena', name: 'Galena', cat: 'mining', subCat: 'Crystals & Sulfur', tier: 4, price: 45, currency: 'GB', hex: '#475569' },
  { id: 'quartz', name: 'Quartz Crystal', cat: 'mining', subCat: 'Crystals & Sulfur', tier: 4, price: 58, currency: 'GB', hex: '#f8fafc' },
  { id: 'pyrargyrite', name: 'Pyrargyrite', cat: 'mining', subCat: 'Crystals & Sulfur', tier: 5, price: 77, currency: 'GB', hex: '#dc2626' },
  { id: 'quicksilver', name: 'Quicksilver', cat: 'mining', subCat: 'Crystals & Sulfur', tier: 6, price: 63, currency: 'GB', hex: '#e2e8f0' },
  { id: 'spinel', name: 'Spinel', cat: 'mining', subCat: 'Crystals & Sulfur', tier: 6, price: 105, currency: 'GB', hex: '#ec4899' },
  { id: 'kamacite', name: 'Kamacite', cat: 'mining', subCat: 'Crystals & Sulfur', tier: 6, price: 39, currency: 'GB', hex: '#38bdf8' },
  { id: 'pyrite', name: 'Pyrite', cat: 'mining', subCat: 'Crystals & Sulfur', tier: 6, price: 315, currency: 'GB', hex: '#eab308' },
  { id: 'bornite', name: 'Bornite', cat: 'mining', subCat: 'Crystals & Sulfur', tier: 7, price: 210, currency: 'GB', hex: '#7c3aed' },
  { id: 'fluorite', name: 'Fluorite Crystal', cat: 'mining', subCat: 'Crystals & Sulfur', tier: 7, price: 230, currency: 'GB', hex: '#22d3ee' },
  { id: 'jade', name: 'Raw Jade', cat: 'mining', subCat: 'Crystals & Sulfur', tier: 8, price: 285, currency: 'GB', hex: '#10b981' },

  { id: 'cast_iron_drill', name: 'Cast Iron Drill Bit', cat: 'mining', subCat: 'Drill Bits', tier: 1, price: 45, currency: 'ND', hex: '#475569' },
  { id: 'alloy_drill', name: 'Alloy Drill Bit', cat: 'mining', subCat: 'Drill Bits', tier: 2, price: 90, currency: 'ND', hex: '#38bdf8' },
  { id: 'diamond_drill', name: 'Diamond Drill Bit', cat: 'mining', subCat: 'Drill Bits', tier: 4, price: 180, currency: 'ND', hex: '#22d3ee' },
  { id: 'titanium_drill', name: 'Titanium Drill Bit', cat: 'mining', subCat: 'Drill Bits', tier: 6, price: 340, currency: 'ND', hex: '#a855f7' },
  { id: 'crystal_drill', name: 'Crystal Core Drill Bit', cat: 'mining', subCat: 'Drill Bits', tier: 8, price: 520, currency: 'ND', hex: '#facc15' },

  // ================= HEMP & PLANTS =================
  { id: 'hemp', name: 'Hemp', cat: 'hemp', subCat: 'Plant Fibers & Stems', tier: 1, price: 10, currency: 'ND', hex: '#22c55e' },
  { id: 'hemp_stem', name: 'Hemp Stem', cat: 'hemp', subCat: 'Plant Fibers & Stems', tier: 2, price: 20, currency: 'GB', hex: '#4ade80' },
  { id: 'hemp_bast', name: 'Hemp Bast', cat: 'hemp', subCat: 'Plant Fibers & Stems', tier: 2, price: 28, currency: 'GB', hex: '#84cc16' },
  { id: 'flax_fiber', name: 'Flax Fiber', cat: 'hemp', subCat: 'Plant Fibers & Stems', tier: 3, price: 36, currency: 'GB', hex: '#a3e635' },
  { id: 'kenaf_bast', name: 'Kenaf Bast', cat: 'hemp', subCat: 'Plant Fibers & Stems', tier: 4, price: 48, currency: 'GB', hex: '#65a30d' },
  { id: 'jute_stem', name: 'Jute Stem', cat: 'hemp', subCat: 'Plant Fibers & Stems', tier: 4, price: 54, currency: 'GB', hex: '#84cc16' },
  { id: 'cotton', name: 'Wild Cotton', cat: 'hemp', subCat: 'Plant Fibers & Stems', tier: 5, price: 72, currency: 'GB', hex: '#f8fafc' },
  { id: 'sisal_bast', name: 'Sisal Bast', cat: 'hemp', subCat: 'Plant Fibers & Stems', tier: 5, price: 82, currency: 'GB', hex: '#22c55e' },
  { id: 'dogbane_stalk', name: 'Dogbane Stalk', cat: 'hemp', subCat: 'Plant Fibers & Stems', tier: 6, price: 110, currency: 'GB', hex: '#c084fc' },
  { id: 'ramie_bast', name: 'Ramie Bast', cat: 'hemp', subCat: 'Plant Fibers & Stems', tier: 6, price: 125, currency: 'GB', hex: '#4ade80' },
  { id: 'bugbane_stem', name: 'Bugbane Stem', cat: 'hemp', subCat: 'Plant Fibers & Stems', tier: 7, price: 160, currency: 'GB', hex: '#a855f7' },

  { id: 'flax_leaf', name: 'Flax Leaf', cat: 'hemp', subCat: 'Leaves & Herbs', tier: 3, price: 26, currency: 'GB', hex: '#10b981' },
  { id: 'kenaf_leaf', name: 'Kenaf Leaf', cat: 'hemp', subCat: 'Leaves & Herbs', tier: 3, price: 34, currency: 'GB', hex: '#16a34a' },
  { id: 'jute_leaf', name: 'Jute Leaf', cat: 'hemp', subCat: 'Leaves & Herbs', tier: 4, price: 35, currency: 'GB', hex: '#15803d' },
  { id: 'sisal_leaf', name: 'Sisal Leaf', cat: 'hemp', subCat: 'Leaves & Herbs', tier: 5, price: 62, currency: 'GB', hex: '#059669' },
  { id: 'nettle_leaf', name: 'Nettle Leaf', cat: 'hemp', subCat: 'Leaves & Herbs', tier: 5, price: 78, currency: 'GB', hex: '#22c55e' },
  { id: 'kendir', name: 'Kendir', cat: 'hemp', subCat: 'Leaves & Herbs', tier: 6, price: 88, currency: 'GB', hex: '#34d399' },
  { id: 'bugbane', name: 'Bugbane', cat: 'hemp', subCat: 'Leaves & Herbs', tier: 7, price: 130, currency: 'GB', hex: '#f472b6' },
  { id: 'aloe_vera', name: 'Aloe Vera', cat: 'hemp', subCat: 'Leaves & Herbs', tier: 8, price: 185, currency: 'GB', hex: '#10b981' },
  { id: 'mint', name: 'Wild Mint', cat: 'hemp', subCat: 'Leaves & Herbs', tier: 5, price: 64, currency: 'GB', hex: '#34d399' },
  { id: 'lavender', name: 'Wild Lavender', cat: 'hemp', subCat: 'Leaves & Herbs', tier: 7, price: 145, currency: 'GB', hex: '#a855f7' },

  { id: 'plant_root', name: 'Plant Root', cat: 'hemp', subCat: 'Roots & Seeds', tier: 1, price: 15, currency: 'GB', hex: '#a16207' },
  { id: 'castor_seed', name: 'Castor Seed', cat: 'hemp', subCat: 'Roots & Seeds', tier: 2, price: 24, currency: 'GB', hex: '#ca8a04' },
  { id: 'flax_petal', name: 'Flax Petal', cat: 'hemp', subCat: 'Roots & Seeds', tier: 3, price: 42, currency: 'GB', hex: '#60a5fa' },
  { id: 'wild_yam', name: 'Wild Yam', cat: 'hemp', subCat: 'Roots & Seeds', tier: 4, price: 46, currency: 'GB', hex: '#b45309' },
  { id: 'ginseng', name: 'Wild Ginseng', cat: 'hemp', subCat: 'Roots & Seeds', tier: 7, price: 210, currency: 'GB', hex: '#fde047' },
  { id: 'lotus_seed', name: 'Lotus Seed', cat: 'hemp', subCat: 'Roots & Seeds', tier: 8, price: 240, currency: 'GB', hex: '#f472b6' },
  { id: 'lotus_root', name: 'Lotus Root', cat: 'hemp', subCat: 'Roots & Seeds', tier: 8, price: 255, currency: 'GB', hex: '#fca5a5' },

  // ================= CREATURE & FOOD =================
  { id: 'bone', name: 'Bone', cat: 'creature', subCat: 'Bones, Claws & Horns', tier: 1, price: 14, currency: 'GB', hex: '#f1f5f9' },
  { id: 'claw', name: 'Claw', cat: 'creature', subCat: 'Bones, Claws & Horns', tier: 2, price: 22, currency: 'GB', hex: '#cbd5e1' },
  { id: 'wolf_fang', name: 'Wolf Fang', cat: 'creature', subCat: 'Bones, Claws & Horns', tier: 3, price: 34, currency: 'GB', hex: '#e2e8f0' },
  { id: 'beast_horn', name: 'Beast Horn', cat: 'creature', subCat: 'Bones, Claws & Horns', tier: 3, price: 42, currency: 'GB', hex: '#d6d3d1' },
  { id: 'beast_tooth', name: 'Beast Tooth', cat: 'creature', subCat: 'Bones, Claws & Horns', tier: 4, price: 48, currency: 'GB', hex: '#fef9c3' },
  { id: 'bear_claw', name: 'Bear Claw', cat: 'creature', subCat: 'Bones, Claws & Horns', tier: 5, price: 82, currency: 'GB', hex: '#94a3b8' },
  { id: 'infected_bone', name: 'Infected Bone', cat: 'creature', subCat: 'Bones, Claws & Horns', tier: 5, price: 85, currency: 'GB', hex: '#991b1b' },
  { id: 'beast_spine', name: 'Beast Spine', cat: 'creature', subCat: 'Bones, Claws & Horns', tier: 6, price: 120, currency: 'GB', hex: '#e2e8f0' },
  { id: 'beast_hoof', name: 'Beast Hoof', cat: 'creature', subCat: 'Bones, Claws & Horns', tier: 6, price: 135, currency: 'GB', hex: '#57534e' },
  { id: 'beast_antler', name: 'Beast Antler', cat: 'creature', subCat: 'Bones, Claws & Horns', tier: 7, price: 190, currency: 'GB', hex: '#d97706' },

  { id: 'hide', name: 'Hide', cat: 'creature', subCat: 'Hides, Fur & Scales', tier: 1, price: 18, currency: 'GB', hex: '#92400e' },
  { id: 'rugged_leather', name: 'Rugged Leather', cat: 'creature', subCat: 'Hides, Fur & Scales', tier: 3, price: 55, currency: 'GB', hex: '#78350f' },
  { id: 'beast_fur', name: 'Beast Fur', cat: 'creature', subCat: 'Hides, Fur & Scales', tier: 4, price: 64, currency: 'GB', hex: '#a8a29e' },
  { id: 'snake_skin', name: 'Reptile Skin', cat: 'creature', subCat: 'Hides, Fur & Scales', tier: 5, price: 96, currency: 'GB', hex: '#15803d' },
  { id: 'scale', name: 'Scale', cat: 'creature', subCat: 'Hides, Fur & Scales', tier: 6, price: 145, currency: 'GB', hex: '#14b8a6' },
  { id: 'dorsal_fin', name: 'Dorsal Fin', cat: 'creature', subCat: 'Hides, Fur & Scales', tier: 7, price: 170, currency: 'GB', hex: '#0ea5e9' },
  { id: 'hard_shell', name: 'Hard Shell', cat: 'creature', subCat: 'Hides, Fur & Scales', tier: 7, price: 160, currency: 'GB', hex: '#64748b' },

  { id: 'beast_tendon', name: 'Beast Tendon', cat: 'creature', subCat: 'Tendons, Blood & Cores', tier: 2, price: 28, currency: 'GB', hex: '#f87171' },
  { id: 'grease', name: 'Grease', cat: 'creature', subCat: 'Tendons, Blood & Cores', tier: 3, price: 36, currency: 'GB', hex: '#fde047' },
  { id: 'beast_blood', name: 'Beast Blood', cat: 'creature', subCat: 'Tendons, Blood & Cores', tier: 5, price: 95, currency: 'GB', hex: '#dc2626' },
  { id: 'infected_blood', name: 'Infected Blood', cat: 'creature', subCat: 'Tendons, Blood & Cores', tier: 5, price: 110, currency: 'GB', hex: '#991b1b' },
  { id: 'beast_marrow', name: 'Beast Marrow', cat: 'creature', subCat: 'Tendons, Blood & Cores', tier: 6, price: 135, currency: 'GB', hex: '#f43f5e' },
  { id: 'mutant_core', name: 'Mutant Core', cat: 'creature', subCat: 'Tendons, Blood & Cores', tier: 8, price: 290, currency: 'GB', hex: '#a855f7' },

  { id: 'berries', name: 'Berries', cat: 'creature', subCat: 'Wild Fruits & Veg', tier: 1, price: 10, currency: 'ND', hex: '#e11d48' },
  { id: 'strawberry', name: 'Strawberry', cat: 'creature', subCat: 'Wild Fruits & Veg', tier: 2, price: 24, currency: 'ND', hex: '#f43f5e' },
  { id: 'blueberry', name: 'Blueberry', cat: 'creature', subCat: 'Wild Fruits & Veg', tier: 2, price: 26, currency: 'ND', hex: '#3b82f6' },
  { id: 'carrot', name: 'Carrot', cat: 'creature', subCat: 'Wild Fruits & Veg', tier: 1, price: 18, currency: 'ND', hex: '#f97316' },
  { id: 'corn', name: 'Sweet Corn', cat: 'creature', subCat: 'Wild Fruits & Veg', tier: 2, price: 22, currency: 'ND', hex: '#facc15' },
  { id: 'apple', name: 'Wild Apple', cat: 'creature', subCat: 'Wild Fruits & Veg', tier: 2, price: 24, currency: 'ND', hex: '#ef4444' },
  { id: 'pineapple', name: 'Pineapple', cat: 'creature', subCat: 'Wild Fruits & Veg', tier: 3, price: 38, currency: 'ND', hex: '#eab308' },
  { id: 'pumpkin', name: 'Pumpkin', cat: 'creature', subCat: 'Wild Fruits & Veg', tier: 3, price: 35, currency: 'ND', hex: '#ea580c' },
  { id: 'watermelon', name: 'Watermelon', cat: 'creature', subCat: 'Wild Fruits & Veg', tier: 3, price: 40, currency: 'ND', hex: '#22c55e' },
  { id: 'coconut', name: 'Coconut', cat: 'creature', subCat: 'Wild Fruits & Veg', tier: 4, price: 44, currency: 'ND', hex: '#a16207' },

  { id: 'mushroom', name: 'Mushroom', cat: 'creature', subCat: 'Mushrooms, Honey & Spices', tier: 1, price: 15, currency: 'ND', hex: '#fb923c' },
  { id: 'honey', name: 'Honey', cat: 'creature', subCat: 'Mushrooms, Honey & Spices', tier: 1, price: 45, currency: 'ND', hex: '#facc15' },
  { id: 'flour', name: 'Flour', cat: 'creature', subCat: 'Mushrooms, Honey & Spices', tier: 1, price: 25, currency: 'ND', hex: '#f8fafc' },
  { id: 'rice', name: 'Rice', cat: 'creature', subCat: 'Mushrooms, Honey & Spices', tier: 1, price: 28, currency: 'ND', hex: '#e2e8f0' },
  { id: 'chili', name: 'Wild Chili Pepper', cat: 'creature', subCat: 'Mushrooms, Honey & Spices', tier: 3, price: 32, currency: 'ND', hex: '#dc2626' },
  { id: 'matsutake', name: 'Matsutake Mushroom', cat: 'creature', subCat: 'Mushrooms, Honey & Spices', tier: 6, price: 140, currency: 'GB', hex: '#d97706' },
  { id: 'truffle', name: 'Black Truffle', cat: 'creature', subCat: 'Mushrooms, Honey & Spices', tier: 7, price: 185, currency: 'GB', hex: '#475569' },

  { id: 'rib_meat', name: 'Rib Meat', cat: 'creature', subCat: 'Meat, Dairy & Fish', tier: 2, price: 35, currency: 'ND', hex: '#ef4444' },
  { id: 'tenderloin', name: 'Tenderloin', cat: 'creature', subCat: 'Meat, Dairy & Fish', tier: 2, price: 45, currency: 'ND', hex: '#f43f5e' },
  { id: 'beef', name: 'Prime Beef', cat: 'creature', subCat: 'Meat, Dairy & Fish', tier: 3, price: 52, currency: 'ND', hex: '#dc2626' },
  { id: 'poultry', name: 'Poultry', cat: 'creature', subCat: 'Meat, Dairy & Fish', tier: 1, price: 26, currency: 'ND', hex: '#fca5a5' },
  { id: 'milk', name: 'Fresh Milk', cat: 'creature', subCat: 'Meat, Dairy & Fish', tier: 1, price: 30, currency: 'ND', hex: '#e2e8f0' },
  { id: 'egg', name: 'Bird Egg', cat: 'creature', subCat: 'Meat, Dairy & Fish', tier: 1, price: 20, currency: 'ND', hex: '#fef3c7' },
  { id: 'fish_oil', name: 'Fish Oil', cat: 'creature', subCat: 'Meat, Dairy & Fish', tier: 2, price: 60, currency: 'ND', hex: '#38bdf8' },
  { id: 'salmon', name: 'Fresh Salmon', cat: 'creature', subCat: 'Meat, Dairy & Fish', tier: 3, price: 68, currency: 'ND', hex: '#fb7185' },
  { id: 'eel', name: 'Fresh Eel', cat: 'creature', subCat: 'Meat, Dairy & Fish', tier: 3, price: 65, currency: 'ND', hex: '#0284c7' },
  { id: 'shrimp', name: 'River Shrimp', cat: 'creature', subCat: 'Meat, Dairy & Fish', tier: 3, price: 58, currency: 'ND', hex: '#f97316' },

  // ================= WORKABLES =================
  { id: 'pig_iron', name: 'Pig Iron', cat: 'workables', subCat: 'Gunsmith Metals', tier: 1, price: 65, currency: 'GB', hex: '#64748b' },
  { id: 'iron_casting', name: 'Iron Casting', cat: 'workables', subCat: 'Gunsmith Metals', tier: 2, price: 135, currency: 'GB', hex: '#475569' },
  { id: 'hard_alu', name: 'Hard Aluminum Alloy', cat: 'workables', subCat: 'Gunsmith Metals', tier: 3, price: 240, currency: 'GB', hex: '#e2e8f0' },
  { id: 'steel_pipe', name: 'Steel Pipe', cat: 'workables', subCat: 'Gunsmith Metals', tier: 3, price: 320, currency: 'GB', hex: '#38bdf8' },
  { id: 'titanium_alloy', name: 'Titanium Alloy', cat: 'workables', subCat: 'Gunsmith Metals', tier: 5, price: 540, currency: 'GB', hex: '#22d3ee' },
  { id: 'low_temp_steel', name: 'Low-Temp Steel', cat: 'workables', subCat: 'Gunsmith Metals', tier: 5, price: 620, currency: 'GB', hex: '#60a5fa' },
  { id: 'special_cast_iron', name: 'Special Cast Iron', cat: 'workables', subCat: 'Gunsmith Metals', tier: 6, price: 720, currency: 'GB', hex: '#f43f5e' },
  { id: 'med_carbon_steel', name: 'Medium-Carbon Steel', cat: 'workables', subCat: 'Gunsmith Metals', tier: 6, price: 780, currency: 'GB', hex: '#818cf8' },
  { id: 'carbon_steel', name: 'Carbon Steel', cat: 'workables', subCat: 'Gunsmith Metals', tier: 7, price: 960, currency: 'GB', hex: '#facc15' },
  { id: 'tungsten_alloy', name: 'Tungsten Alloy', cat: 'workables', subCat: 'Gunsmith Metals', tier: 8, price: 1240, currency: 'GB', hex: '#38bdf8' },
  { id: 'obsidian_alloy', name: 'Obsidian Alloy', cat: 'workables', subCat: 'Gunsmith Metals', tier: 8, price: 1480, currency: 'GB', hex: '#a855f7' },

  { id: 'black_powder', name: 'Black Powder', cat: 'workables', subCat: 'Gunpowder & Hardware', tier: 1, price: 55, currency: 'GB', hex: '#334155' },
  { id: 'smokeless_gp', name: 'Smokeless Gunpowder', cat: 'workables', subCat: 'Gunpowder & Hardware', tier: 2, price: 140, currency: 'GB', hex: '#f59e0b' },
  { id: 'hex_nail', name: 'Hexagonal Nail', cat: 'workables', subCat: 'Gunpowder & Hardware', tier: 2, price: 120, currency: 'GB', hex: '#cbd5e1' },
  { id: 'screw', name: 'Screw', cat: 'workables', subCat: 'Gunpowder & Hardware', tier: 2, price: 160, currency: 'GB', hex: '#94a3b8' },
  { id: 'spring', name: 'Recoil Spring', cat: 'workables', subCat: 'Gunpowder & Hardware', tier: 4, price: 290, currency: 'GB', hex: '#cbd5e1' },
  { id: 'steel_sheet', name: 'Steel Sheet', cat: 'workables', subCat: 'Gunpowder & Hardware', tier: 5, price: 460, currency: 'GB', hex: '#64748b' },

  { id: 'rag', name: 'Rag', cat: 'workables', subCat: 'Armorer Fabrics', tier: 1, price: 50, currency: 'GB', hex: '#cbd5e1' },
  { id: 'nylon_cloth', name: 'Nylon Cloth', cat: 'workables', subCat: 'Armorer Fabrics', tier: 2, price: 130, currency: 'GB', hex: '#38bdf8' },
  { id: 'polyester_cloth', name: 'Polyester Cloth', cat: 'workables', subCat: 'Armorer Fabrics', tier: 3, price: 260, currency: 'GB', hex: '#818cf8' },
  { id: 'flannel', name: 'Flannel Cloth', cat: 'workables', subCat: 'Armorer Fabrics', tier: 4, price: 390, currency: 'GB', hex: '#ef4444' },
  { id: 'nanofiber', name: 'Nanofiber', cat: 'workables', subCat: 'Armorer Fabrics', tier: 6, price: 890, currency: 'GB', hex: '#c084fc' },
  { id: 'coated_fabric', name: 'Coated Fabric', cat: 'workables', subCat: 'Armorer Fabrics', tier: 7, price: 1150, currency: 'GB', hex: '#facc15' },
  { id: 'kevlar', name: 'Kevlar Weave', cat: 'workables', subCat: 'Armorer Fabrics', tier: 8, price: 1420, currency: 'GB', hex: '#f59e0b' },

  { id: 'eng_plastic', name: 'Engineering Plastic', cat: 'workables', subCat: 'Polymers & Composites', tier: 4, price: 380, currency: 'GB', hex: '#3b82f6' },
  { id: 'polymer_coating', name: 'Polymer Coating', cat: 'workables', subCat: 'Polymers & Composites', tier: 4, price: 450, currency: 'GB', hex: '#a855f7' },
  { id: 'silica_gel', name: 'Inorganic Silica Gel', cat: 'workables', subCat: 'Polymers & Composites', tier: 5, price: 580, currency: 'GB', hex: '#67e8f9' },
  { id: 'ceramic_plate', name: 'Ceramic Plate', cat: 'workables', subCat: 'Polymers & Composites', tier: 7, price: 920, currency: 'GB', hex: '#f8fafc' },
  { id: 'carbon_fiber', name: 'Carbon Fiber', cat: 'workables', subCat: 'Polymers & Composites', tier: 8, price: 1280, currency: 'GB', hex: '#334155' },

  { id: 'armor_layer', name: 'Basic Armor Layer', cat: 'workables', subCat: 'Armor & Medical', tier: 2, price: 190, currency: 'GB', hex: '#64748b' },
  { id: 'tactical_fender', name: 'Tactical Fender Plate', cat: 'workables', subCat: 'Armor & Medical', tier: 5, price: 520, currency: 'GB', hex: '#38bdf8' },
  { id: 'kevlar_plate', name: 'Kevlar Armor Plate', cat: 'workables', subCat: 'Armor & Medical', tier: 7, price: 980, currency: 'GB', hex: '#facc15' },
  { id: 'ballistic_lining', name: 'Ballistic Ceramic Lining', cat: 'workables', subCat: 'Armor & Medical', tier: 8, price: 1320, currency: 'GB', hex: '#f43f5e' },
  { id: 'med_serum', name: 'Bio-Antiseptic Serum', cat: 'workables', subCat: 'Armor & Medical', tier: 3, price: 160, currency: 'ND', hex: '#10b981' },

  { id: 'drone_chip', name: 'Drone AI Core Chip', cat: 'workables', subCat: 'Drone & Jetpack Tech', tier: 4, price: 320, currency: 'GB', hex: '#38bdf8' },
  { id: 'drone_rotor', name: 'Carbon Propeller Rotor', cat: 'workables', subCat: 'Drone & Jetpack Tech', tier: 5, price: 410, currency: 'GB', hex: '#94a3b8' },
  { id: 'pendant_relic', name: 'Bio-Pendant Relic Stone', cat: 'workables', subCat: 'Drone & Jetpack Tech', tier: 6, price: 620, currency: 'GB', hex: '#f43f5e' },
  { id: 'jet_nozzle', name: 'Jetpack Thruster Nozzle', cat: 'workables', subCat: 'Drone & Jetpack Tech', tier: 5, price: 480, currency: 'GB', hex: '#fb923c' },
  { id: 'antigrav_cell', name: 'Anti-Gravity Fuel Cell', cat: 'workables', subCat: 'Drone & Jetpack Tech', tier: 8, price: 1180, currency: 'GB', hex: '#a855f7' },
];

export const RECIPES_DB: RecipeItem[] = [
  { id: 'pig_iron', cat: 'workables', outType: 'resource', outQty: 1, xp: 20, time: 800, desc: 'Smelted iron bar for Mondragon, M870 & Nails.', ings: { iron_ore: 2, twig: 4 } },
  { id: 'iron_casting', cat: 'workables', outType: 'resource', outQty: 1, xp: 25, time: 900, desc: 'Refined casting for UZI, MP5 & Screws.', ings: { tin_ore: 4, iron_ore: 4, wood_core: 4 } },
  { id: 'black_powder', cat: 'workables', outType: 'resource', outQty: 1, xp: 18, time: 750, desc: 'Propellant powder for ammo crafting.', ings: { sulfur: 2, wood: 4, flint: 1 } },
  { id: 'smokeless_gp', cat: 'workables', outType: 'resource', outQty: 1, xp: 30, time: 1000, desc: 'High-grade gunpowder for KSG & LSS.', ings: { black_powder: 2, potassium_nitrate: 2, wood_core: 2 } },
  { id: 'hex_nail', cat: 'workables', outType: 'resource', outQty: 1, xp: 24, time: 850, desc: 'Heavy steel nail for M870, UZI & UMP9.', ings: { pig_iron: 2, hardwood_vine: 4, bone: 2 } },
  { id: 'screw', cat: 'workables', outType: 'resource', outQty: 1, xp: 28, time: 900, desc: 'Precision fastener for MP5, M416 & M24.', ings: { iron_casting: 2, tin_ore: 2, little_branch: 4 } },
  { id: 'hard_alu', cat: 'workables', outType: 'resource', outQty: 1, xp: 35, time: 1000, desc: 'Lightweight alloy for UMP9, Thompson & MP5.', ings: { aluminum_ore: 4, tree_oil: 2, old_cypress: 4 } },
  { id: 'steel_pipe', cat: 'workables', outType: 'resource', outQty: 1, xp: 45, time: 1100, desc: 'Precision barrel tubing for M416, Tavor & KSG.', ings: { copper_ore: 4, silicon: 2, boxwood: 4 } },
  { id: 'eng_plastic', cat: 'workables', outType: 'resource', outQty: 1, xp: 50, time: 1100, desc: 'High-strength polymer frame for assault rifles.', ings: { birch_root: 7, hemp_stem: 2, resin: 8, silver_ore: 6 } },
  { id: 'titanium_alloy', cat: 'workables', outType: 'resource', outQty: 1, xp: 65, time: 1200, desc: 'Aerospace alloy for LSS, Steyr & Donar.', ings: { cedar_leaves: 7, rare_earth_ore: 4 } },
  { id: 'special_cast_iron', cat: 'workables', outType: 'resource', outQty: 1, xp: 75, time: 1300, desc: 'Endgame alloy for evolved firearms.', ings: { bornite: 6, camphor_leaves: 6, wood_ash: 6 } },
  { id: 'carbon_steel', cat: 'workables', outType: 'resource', outQty: 1, xp: 85, time: 1350, desc: 'Ultra-hardened steel for Donar & Shadowfly.', ings: { titanium_alloy: 1, volcanic_rock: 4, camphor: 4 } },
  { id: 'tungsten_alloy', cat: 'workables', outType: 'resource', outQty: 1, xp: 95, time: 1400, desc: 'Armor-piercing alloy for high-end gun upgrades.', ings: { tungsten_ore: 4, chromium_ore: 4, teak: 4 } },
  { id: 'rag', cat: 'workables', outType: 'resource', outQty: 1, xp: 15, time: 700, desc: 'Woven cloth for repair kits & wraps.', ings: { hemp: 4, plant_root: 2 } },
  { id: 'nylon_cloth', cat: 'workables', outType: 'resource', outQty: 1, xp: 28, time: 900, desc: 'Synthetic weave for Thompson & gear.', ings: { hemp_stem: 4, flax_leaf: 3 } },
  { id: 'polyester_cloth', cat: 'workables', outType: 'resource', outQty: 1, xp: 40, time: 1000, desc: 'Reinforced fiber fabric for Tavor.', ings: { kenaf_bast: 4, beast_fur: 2 } },
  { id: 'nanofiber', cat: 'workables', outType: 'resource', outQty: 1, xp: 80, time: 1250, desc: 'Nano-weave for Steyr & Donar.', ings: { dogbane_stalk: 4, bugbane_stem: 4 } },
  { id: 'coated_fabric', cat: 'workables', outType: 'resource', outQty: 1, xp: 90, time: 1300, desc: 'Top-tier fabric for Shadowfly Dualies.', ings: { nanofiber: 1, beast_antler: 2, dorsal_fin: 2 } },
  { id: 'mech_material', cat: 'workables', outType: 'resource', outQty: 2, xp: 30, time: 850, desc: 'Craft Mechanical Materials for upgrading gun attachments.', ings: { pig_iron: 2, screw: 1, iron_ore: 4 } },
  { id: 'armor_layer', cat: 'workables', outType: 'resource', outQty: 1, xp: 28, time: 900, desc: 'Craft Basic Armor Layer for vests & packs.', ings: { rag: 2, pig_iron: 2, hide: 2 } },
  { id: 'drone_chip', cat: 'workables', outType: 'resource', outQty: 1, xp: 45, time: 1050, desc: 'Craft Drone AI Core Chip for Drones & Flying Bags.', ings: { iron_casting: 2, silicon: 2, copper_ore: 3 } },
  { id: 'jet_nozzle', cat: 'workables', outType: 'resource', outQty: 1, xp: 52, time: 1100, desc: 'Craft Thruster Nozzle for Flying Bags & Jetpacks.', ings: { hard_alu: 2, steel_pipe: 1, sulfur: 2 } },

  { id: 'mondragon', cat: 'weapons', outType: 'weapon', xp: 40, time: 1200, desc: 'Craft semi-auto Mondragon Rifle.', ings: { pig_iron: 6, wood: 12, iron_ore: 4 } },
  { id: 'm870', cat: 'weapons', outType: 'weapon', xp: 55, time: 1300, desc: 'Craft pump-action Remington M870.', ings: { pig_iron: 12, hex_nail: 6 } },
  { id: 'uzi', cat: 'weapons', outType: 'weapon', xp: 70, time: 1350, desc: 'Craft rapid-fire UZI SMG.', ings: { iron_casting: 8, hex_nail: 8, bone: 10 } },
  { id: 'ump9', cat: 'weapons', outType: 'weapon', xp: 90, time: 1450, desc: 'Craft tactical UMP9 SMG.', ings: { hard_alu: 6, hex_nail: 8, resin: 12, polymer_coating: 2 } },
  { id: 'thompson', cat: 'weapons', outType: 'weapon', xp: 105, time: 1500, desc: 'Craft 40-round drum Thompson SMG.', ings: { hard_alu: 8, screw: 6, nylon_cloth: 6, polymer_coating: 3 } },
  { id: 'mp5', cat: 'weapons', outType: 'weapon', xp: 120, time: 1550, desc: 'Craft precision MP5 SMG.', ings: { hard_alu: 8, iron_casting: 10, screw: 8, polymer_coating: 4 } },
  { id: 'ak47', cat: 'weapons', outType: 'weapon', xp: 135, time: 1600, desc: 'Craft 7.62mm AK-47 Assault Rifle.', ings: { steel_pipe: 6, iron_casting: 10, old_oak: 6, polymer_coating: 4 } },
  { id: 'm416', cat: 'weapons', outType: 'weapon', xp: 150, time: 1650, desc: 'Craft modular M416 Assault Rifle.', ings: { steel_pipe: 8, eng_plastic: 8, screw: 8, polymer_coating: 4 } },
  { id: 'tavor', cat: 'weapons', outType: 'weapon', xp: 165, time: 1700, desc: 'Craft bullpup Tavor Assault Rifle.', ings: { steel_pipe: 8, eng_plastic: 8, polyester_cloth: 6, polymer_coating: 4 } },
  { id: 'm24', cat: 'weapons', outType: 'weapon', xp: 180, time: 1750, desc: 'Craft bolt-action M24 Sniper Rifle.', ings: { steel_pipe: 10, titanium_alloy: 6, screw: 8, polymer_coating: 4 } },
  { id: 'ksg', cat: 'weapons', outType: 'weapon', xp: 200, time: 1800, desc: 'Craft KSG Shotgun.', ings: { steel_pipe: 10, eng_plastic: 10, smokeless_gp: 8, polymer_coating: 5 } },
  { id: 'lss', cat: 'weapons', outType: 'weapon', xp: 240, time: 1900, desc: 'Craft evolved Lead-Shove Shotgun.', ings: { titanium_alloy: 10, special_cast_iron: 8, smokeless_gp: 8, polymer_coating: 6 } },
  { id: 'steyr', cat: 'weapons', outType: 'weapon', xp: 280, time: 2000, desc: 'Craft Manor 26+ Steyr Sniper Rifle.', ings: { titanium_alloy: 10, special_cast_iron: 8, nanofiber: 6, polymer_coating: 6 } },
  { id: 'donar', cat: 'weapons', outType: 'weapon', xp: 340, time: 2100, desc: 'Craft Donar Electromagnetic Gun.', ings: { titanium_alloy: 12, carbon_steel: 10, nanofiber: 8, polymer_coating: 8 } },
  { id: 'shadowfly', cat: 'weapons', outType: 'weapon', xp: 380, time: 2150, desc: 'Craft evolved Shadowfly Dualies.', ings: { special_cast_iron: 10, carbon_steel: 10, coated_fabric: 8, polymer_coating: 8 } },
  // Newly audited LifeAfter weapon crafting formulas
  { id: 'baseball_bat', cat: 'weapons', outType: 'weapon', xp: 30, time: 950, desc: 'Craft hardwood Baseball Bat melee weapon.', ings: { wood: 14, pig_iron: 2, bone: 4 } },
  { id: 'kukri', cat: 'weapons', outType: 'weapon', xp: 45, time: 1100, desc: 'Craft curved Kukri Machete bush blade.', ings: { pig_iron: 6, wood: 8, hide: 4 } },
  { id: 'double_barrel', cat: 'weapons', outType: 'weapon', xp: 48, time: 1200, desc: 'Craft break-action Coach Double-Barrel shotgun.', ings: { pig_iron: 8, wood: 10, hex_nail: 4 } },
  { id: 'm9', cat: 'weapons', outType: 'weapon', xp: 42, time: 1100, desc: 'Craft M9 Beretta 9mm sidearm.', ings: { pig_iron: 7, hex_nail: 4, iron_ore: 4 } },
  { id: 'recurve_bow', cat: 'weapons', outType: 'weapon', xp: 52, time: 1150, desc: 'Craft silent Hunter Recurve Bow.', ings: { wood: 16, hemp_stem: 6, bone: 4 } },
  { id: 'usp45', cat: 'weapons', outType: 'weapon', xp: 78, time: 1350, desc: 'Craft tactical USP-45 sidearm.', ings: { iron_casting: 6, hard_alu: 4, screw: 4 } },
  { id: 'kar98k', cat: 'weapons', outType: 'weapon', xp: 115, time: 1550, desc: 'Craft bolt-action Kar98k Sniper Rifle.', ings: { hard_alu: 6, steel_pipe: 4, old_cypress: 6, screw: 6 } },
  { id: 'mp7', cat: 'weapons', outType: 'weapon', xp: 155, time: 1650, desc: 'Craft compact MP7 Tactical PDW SMG.', ings: { steel_pipe: 6, eng_plastic: 8, screw: 8, polymer_coating: 4 } },
  { id: 'svd', cat: 'weapons', outType: 'weapon', xp: 175, time: 1720, desc: 'Craft semi-auto SVD Dragunov DMR.', ings: { steel_pipe: 8, eng_plastic: 8, titanium_alloy: 4, screw: 8 } },
  { id: 'aa12', cat: 'weapons', outType: 'weapon', xp: 215, time: 1850, desc: 'Craft full-auto AA-12 Drum Shotgun.', ings: { steel_pipe: 10, eng_plastic: 10, smokeless_gp: 10, polymer_coating: 5 } },
  { id: 'm249', cat: 'weapons', outType: 'weapon', xp: 235, time: 1950, desc: 'Craft belt-fed M249 SAW LMG.', ings: { steel_pipe: 12, titanium_alloy: 6, eng_plastic: 10, polymer_coating: 6 } },

  // ================= ARMOR, DRONES, PENDANTS & FLYING BAGS =================
  { id: 'police_jacket', cat: 'gear', outType: 'gear', xp: 35, time: 1000, desc: 'Craft Police Kevlar Jacket (+80 HP, 10% DEF).', ings: { armor_layer: 2, pig_iron: 2, rag: 4 } },
  { id: 'crimson_armor', cat: 'gear', outType: 'gear', xp: 75, time: 1300, desc: 'Craft Crimson Tactical Armor (+160 HP, 18% DEF).', ings: { armor_layer: 4, nylon_cloth: 4, hard_alu: 3 } },
  { id: 'black_devil_armor', cat: 'gear', outType: 'gear', xp: 120, time: 1550, desc: 'Craft Black Devil Armor (+260 HP, 26% DEF).', ings: { tactical_fender: 3, polyester_cloth: 4, eng_plastic: 4 } },
  { id: 'blue_assault_armor', cat: 'gear', outType: 'gear', xp: 165, time: 1750, desc: 'Craft Blue Assault Armor (+360 HP, 32% DEF).', ings: { kevlar_plate: 3, nanofiber: 4, titanium_alloy: 4 } },
  { id: 'pack_drone', cat: 'gear', outType: 'gear', xp: 55, time: 1200, desc: 'Craft Supply Pack Drone (+25% Crate Loot & 22 Laser DPS).', ings: { drone_chip: 1, pig_iron: 4, hard_alu: 2 } },
  { id: 'medical_drone', cat: 'gear', outType: 'gear', xp: 95, time: 1450, desc: 'Craft Bio-Med Rescue Drone (Auto-heal +35 HP / 4s).', ings: { drone_chip: 2, drone_rotor: 2, med_serum: 4 } },
  { id: 'combat_falcon', cat: 'gear', outType: 'gear', xp: 145, time: 1650, desc: 'Craft Falcon Combat Drone (62 DPS twin laser).', ings: { drone_chip: 2, drone_rotor: 4, steel_pipe: 4 } },
  { id: 'wolf_fang_pendant', cat: 'gear', outType: 'gear', xp: 40, time: 950, desc: 'Craft Wolf Fang Pendant (+6% DMG, +4% Crit).', ings: { wolf_fang: 4, bone: 4, hemp: 4 } },
  { id: 'crimson_jade_pendant', cat: 'gear', outType: 'gear', xp: 130, time: 1500, desc: 'Craft Crimson Jade Pendant (+180 HP, +14% DMG, +8% Crit).', ings: { pendant_relic: 2, film_fabric: 2, formula_shard: 4 } },
  { id: 'thruster_jetpack', cat: 'gear', outType: 'gear', xp: 110, time: 1450, desc: 'Craft Thruster Jet-Pack Bag (Mid-air flight +18% Speed).', ings: { jet_nozzle: 2, nylon_cloth: 4, drone_chip: 1 } },
  { id: 'aero_hover_bag', cat: 'gear', outType: 'gear', xp: 185, time: 1750, desc: 'Craft Aero-Glider Hover Bag (Flight thrusters +26% Speed).', ings: { jet_nozzle: 4, titanium_alloy: 4, antigrav_cell: 1 } },

  { id: 'ammo_box', cat: 'supplies', outType: 'ammo', outQty: 60, xp: 15, time: 750, desc: 'Craft +60 Reserve Bullets.', ings: { black_powder: 2, iron_ore: 3, wood: 4 } },
  { id: 'repair_kit', cat: 'supplies', outType: 'repair', outQty: 1, xp: 20, time: 800, desc: 'Craft & apply Fine Repair (100% Durability).', ings: { pig_iron: 2, rag: 2, resin: 2 } },
];

// Complete crafting coverage for every remaining LifeAfter weapon in GUNS_DB without duplicating handcrafted formulas
(() => {
  const existing = new Set(RECIPES_DB.map((r) => r.id));
  GUNS_DB.forEach((g) => {
    if (g.subType === 'Ammo & Kits' || existing.has(g.id)) return;
    let ings: Record<string, number>;
    let xp = 60;
    let time = 1300;
    if (g.rarity === 'common') {
      ings = { pig_iron: 6, wood: 12, bone: 4 };
      xp = 38; time = 1100;
    } else if (g.rarity === 'uncommon') {
      ings = { pig_iron: 8, hex_nail: 6, wood: 10 };
      xp = 56; time = 1250;
    } else if (g.rarity === 'rare') {
      ings = { iron_casting: 8, hard_alu: 6, screw: 6, wood_core: 6 };
      xp = 95; time = 1480;
    } else if (g.rarity === 'epic') {
      ings = { steel_pipe: 8, eng_plastic: 8, screw: 8, polymer_coating: 4 };
      xp = 155; time = 1680;
    } else {
      const highTier = (g.price || 0) >= 13000;
      ings = highTier
        ? { titanium_alloy: 10, special_cast_iron: 8, carbon_steel: 6, polymer_coating: 6 }
        : { titanium_alloy: 8, steel_pipe: 8, eng_plastic: 8, polymer_coating: 5 };
      xp = highTier ? 280 : 210;
      time = highTier ? 1980 : 1800;
    }
    if (g.isMelee) {
      ings.hide = 4;
    } else if (g.type === 'Bow') {
      ings.hemp_stem = 6;
    } else if (g.type === 'Shotgun') {
      ings.smokeless_gp = 4;
    }
    RECIPES_DB.push({
      id: g.id,
      cat: 'weapons',
      outType: 'weapon',
      xp,
      time,
      desc: `Craft ${g.name}.`,
      ings,
    });
  });
})();

export interface EditionMeta {
  id: WeaponEdition;
  label: string;
  shortLabel: string;
  dmgMult: number;
  magBonus: number;
  priceMult: number;
  colorHex: number;
  bodyHex: string;
  accentHex: string;
  lensHex: string;
  swatchHex: string;
  badgeClass: string;
  desc: string;
}

export const EDITION_ORDER: WeaponEdition[] = [
  'standard',
  'snow',
  'sand',
  'rain',
  'crimson',
  'cyber',
  'collector',
];

export const EDITION_INFO: Record<WeaponEdition, EditionMeta> = {
  standard: {
    id: 'standard',
    label: 'Standard Edition',
    shortLabel: 'Standard',
    dmgMult: 1,
    magBonus: 0,
    priceMult: 1,
    colorHex: 0x334155,
    bodyHex: '#334155',
    accentHex: '#64748b',
    lensHex: '#38bdf8',
    swatchHex: '#475569',
    badgeClass: 'text-slate-300',
    desc: 'Factory steel & tactical finish.',
  },
  snow: {
    id: 'snow',
    label: 'Snow Edition',
    shortLabel: 'Snow',
    dmgMult: 1.12,
    magBonus: 2,
    priceMult: 1.15,
    colorHex: 0xe2e8f0,
    bodyHex: '#e2e8f0',
    accentHex: '#38bdf8',
    lensHex: '#0ea5e9',
    swatchHex: '#f1f5f9',
    badgeClass: 'text-sky-300',
    desc: 'Arctic white camo + ice-blue trim (+12% DMG, +2 Mag).',
  },
  sand: {
    id: 'sand',
    label: 'Sandstorm Camo',
    shortLabel: 'Sandstorm',
    dmgMult: 1.16,
    magBonus: 3,
    priceMult: 1.2,
    colorHex: 0xd97706,
    bodyHex: '#d4a359',
    accentHex: '#78350f',
    lensHex: '#fbbf24',
    swatchHex: '#d4a359',
    badgeClass: 'text-amber-200',
    desc: 'Desert sand chassis + bronze rails (+16% DMG, +3 Mag).',
  },
  rain: {
    id: 'rain',
    label: 'Rain Battle Edition',
    shortLabel: 'Rain',
    dmgMult: 1.2,
    magBonus: 4,
    priceMult: 1.25,
    colorHex: 0x2563eb,
    bodyHex: '#1d4ed8',
    accentHex: '#93c5fd',
    lensHex: '#22d3ee',
    swatchHex: '#2563eb',
    badgeClass: 'text-indigo-300',
    desc: 'Cobalt blue rain-ops coating (+20% DMG, +4 Mag).',
  },
  crimson: {
    id: 'crimson',
    label: 'Crimson Flame',
    shortLabel: 'Crimson',
    dmgMult: 1.26,
    magBonus: 5,
    priceMult: 1.32,
    colorHex: 0xdc2626,
    bodyHex: '#b91c1c',
    accentHex: '#fb7185',
    lensHex: '#ef4444',
    swatchHex: '#dc2626',
    badgeClass: 'text-rose-400',
    desc: 'Ruby-red & dark carbon finish (+26% DMG, +5 Mag).',
  },
  cyber: {
    id: 'cyber',
    label: 'Neon Bio-Tech',
    shortLabel: 'Bio-Tech',
    dmgMult: 1.3,
    magBonus: 5,
    priceMult: 1.38,
    colorHex: 0x06b6d4,
    bodyHex: '#0f172a',
    accentHex: '#10b981',
    lensHex: '#22d3ee',
    swatchHex: '#10b981',
    badgeClass: 'text-emerald-400',
    desc: 'Obsidian & glowing bio-energy trim (+30% DMG, +5 Mag).',
  },
  collector: {
    id: 'collector',
    label: 'Collector Edition',
    shortLabel: 'Collector',
    dmgMult: 1.34,
    magBonus: 6,
    priceMult: 1.45,
    colorHex: 0xeab308,
    bodyHex: '#eab308',
    accentHex: '#fef08a',
    lensHex: '#facc15',
    swatchHex: '#facc15',
    badgeClass: 'text-amber-300',
    desc: '24K Gold & obsidian luxury finish (+34% DMG, +6 Mag).',
  },
};

export const PAINT_SWATCHES: { name: string; hex: string }[] = [
  { name: 'Edition Default', hex: '' },
  { name: 'Obsidian', hex: '#1e293b' },
  { name: 'Arctic White', hex: '#f1f5f9' },
  { name: 'Cobalt Blue', hex: '#2563eb' },
  { name: 'Emerald Bio', hex: '#10b981' },
  { name: 'Crimson Red', hex: '#dc2626' },
  { name: '24K Gold', hex: '#eab308' },
  { name: 'Violet Plasma', hex: '#9333ea' },
  { name: 'Desert Tan', hex: '#d97706' },
];

export const AFFIX_LIST: {
  name: WeaponAffix;
  dmgMult: number;
  critBonus: number;
  bonusDesc: string;
}[] = [
  { name: 'Devastate', dmgMult: 1.12, critBonus: 3, bonusDesc: '+12% DMG & Armor Break' },
  { name: 'Bloodbath', dmgMult: 1.16, critBonus: 5, bonusDesc: '+16% DMG & +5% Crit' },
  { name: 'Unparalleled', dmgMult: 1.18, critBonus: 4, bonusDesc: '+18% Burst DMG' },
  { name: 'Infected Slayer', dmgMult: 1.15, critBonus: 6, bonusDesc: '+15% Bio DMG & +6% Crit' },
  { name: 'Precision', dmgMult: 1.1, critBonus: 12, bonusDesc: '+10% DMG & +12% Crit' },
];

export const MUTATION_CORES: {
  id: MutationCore;
  label: string;
  dmgMult: number;
  critBonus: number;
  tracerHex: number;
  swatchHex: string;
  badgeClass: string;
  desc: string;
}[] = [
  {
    id: 'None',
    label: 'No Core',
    dmgMult: 1,
    critBonus: 0,
    tracerHex: 0xfde047,
    swatchHex: '#475569',
    badgeClass: 'text-slate-400',
    desc: 'Standard ballistic rounds.',
  },
  {
    id: 'Acid Venom',
    label: 'Acid Venom Core',
    dmgMult: 1.16,
    critBonus: 4,
    tracerHex: 0x84cc16,
    swatchHex: '#84cc16',
    badgeClass: 'text-lime-400',
    desc: '+16% Corrosive DMG & +4% Crit · Green bio-acid rounds.',
  },
  {
    id: 'Blazing Fire',
    label: 'Blazing Fire Core',
    dmgMult: 1.18,
    critBonus: 5,
    tracerHex: 0xf97316,
    swatchHex: '#f97316',
    badgeClass: 'text-orange-400',
    desc: '+18% Incendiary DMG & +5% Crit · Blazing tracer rounds.',
  },
  {
    id: 'Cryo Frost',
    label: 'Cryo Frost Core',
    dmgMult: 1.15,
    critBonus: 8,
    tracerHex: 0x38bdf8,
    swatchHex: '#38bdf8',
    badgeClass: 'text-sky-400',
    desc: '+15% Frost DMG & +8% Crit · Cryo-shard tracers.',
  },
  {
    id: 'Arc Lightning',
    label: 'Arc Lightning Core',
    dmgMult: 1.2,
    critBonus: 6,
    tracerHex: 0x22d3ee,
    swatchHex: '#22d3ee',
    badgeClass: 'text-cyan-300',
    desc: '+20% Arc DMG & +6% Crit · High-voltage electric bolts.',
  },
  {
    id: 'Spore Fungus',
    label: 'Spore Fungus Core',
    dmgMult: 1.22,
    critBonus: 7,
    tracerHex: 0xc084fc,
    swatchHex: '#c084fc',
    badgeClass: 'text-purple-400',
    desc: '+22% Spore DMG & +7% Crit · Mutated purple bio-spores.',
  },
];

export const ENERGIZE_LIST: {
  id: EnergizeType;
  label: string;
  dmgMult: number;
  critBonus: number;
  rateMult: number;
  desc: string;
}[] = [
  { id: 'None', label: 'No Energize', dmgMult: 1, critBonus: 0, rateMult: 1, desc: 'No temporary weapon energize active.' },
  { id: 'Concentration', label: 'Concentration', dmgMult: 1.15, critBonus: 2, rateMult: 1, desc: '+15% Weapon Damage · +2% Crit.' },
  { id: 'Laceration', label: 'Laceration', dmgMult: 1.08, critBonus: 14, rateMult: 1, desc: '+14% Crit Chance & +8% Bleed Damage.' },
  { id: 'Heraldic', label: 'Heraldic', dmgMult: 1.1, critBonus: 4, rateMult: 0.88, desc: '+12% Fire Rate & +10% Damage.' },
  { id: 'Chaos', label: 'Chaos Core', dmgMult: 1.18, critBonus: 8, rateMult: 0.94, desc: '+18% Damage, +8% Crit & +6% Rate.' },
];

export function getEffectiveWeaponStats(w: OwnedWeapon, manorLv = 1) {
  const baseDmg = w.dmg || 0;
  const pellets = w.pellets || 1;
  const starMult = 1 + ((w.stars || 1) - 1) * 0.1;
  const enhMult = 1 + (w.enhanceLv || 0) * 0.04;
  const resLv = w.researchLv || 1;
  const researchMult = 1 + (resLv - 1) * 0.025;
  const manorMult = 1 + Math.max(0, manorLv - 1) * 0.02;
  const att = w.attachments || { muzzle: 1, stock: 1, sight: 1 };
  const muzzleMult = 1 + (att.muzzle - 1) * 0.04;
  const ed = EDITION_INFO[w.edition || 'standard'] || EDITION_INFO.standard;
  const affixObj = AFFIX_LIST.find((a) => a.name === w.affix);
  const affixMult = affixObj ? affixObj.dmgMult : 1;
  const coreObj = MUTATION_CORES.find((c) => c.id === w.mutationCore) || MUTATION_CORES[0];
  const engObj = ENERGIZE_LIST.find((e) => e.id === w.energize) || ENERGIZE_LIST[0];

  const perPelletDmg = Math.round(
    baseDmg *
      starMult *
      enhMult *
      researchMult *
      manorMult *
      muzzleMult *
      ed.dmgMult *
      affixMult *
      coreObj.dmgMult *
      engObj.dmgMult,
  );
  const totalDmg = perPelletDmg * pellets;
  const effectiveMag = w.mag ? w.mag + ed.magBonus + ((w.stars || 1) - 1) : 0;
  const effectiveRate = w.rate
    ? Math.max(60, Math.round(w.rate * (1 - (att.sight - 1) * 0.025) * engObj.rateMult))
    : 150;
  const effectiveSpread = w.spread
    ? Math.max(0.0005, w.spread * (1 - (att.stock - 1) * 0.06))
    : 0.02;
  const critChance = Math.min(
    90,
    10 +
      (att.stock - 1) * 2 +
      (att.sight - 1) * 2 +
      Math.floor((resLv - 1) / 3) +
      (affixObj ? affixObj.critBonus : 0) +
      coreObj.critBonus +
      engObj.critBonus,
  );
  const attackPower = Math.round(
    totalDmg * 0.65 +
      (w.enhanceLv || 0) * 3 +
      (resLv - 1) * 2 +
      (att.muzzle - 1) * 4 +
      Math.max(0, manorLv - 1) * 3,
  );
  const gearScore = Math.round(
    attackPower * 4.2 +
      (w.stars || 1) * 65 +
      (w.enhanceLv || 0) * 35 +
      (resLv - 1) * 18 +
      (att.muzzle + att.stock + att.sight) * 22 +
      (coreObj.id !== 'None' ? 180 : 0) +
      (engObj.id !== 'None' ? 120 : 0),
  );

  const effectiveRange = w.range
    ? Math.round(w.range * (1 + (att.sight - 1) * 0.035))
    : undefined;
  const effectiveRecoil = w.recoil !== undefined
    ? Math.max(5, Math.round(w.recoil * (1 - (att.stock - 1) * 0.045)))
    : undefined;

  return {
    perPelletDmg,
    totalDmg,
    effectiveMag,
    effectiveRate,
    effectiveSpread,
    effectiveRange,
    effectiveRecoil,
    critChance,
    attackPower,
    gearScore,
    tracerHex: coreObj.tracerHex,
  };
}

export function getManorRequirements(manorLv: number) {
  const nextLv = manorLv + 1;
  // Smooth LifeAfter curve: Lv.1 -> Lv.2 only requires Lv.1 Masteries so players can upgrade right away!
  const reqMastery = manorLv === 1 ? 1 : manorLv * 2 - 1;
  const reqWood = manorLv * 10;
  const reqStone = manorLv * 8;
  const reqIron = manorLv >= 3 ? (manorLv - 2) * 3 : 0;
  const reqBlueprint = manorLv >= 5 ? Math.floor(manorLv / 3) : 0;
  const reqNd = manorLv * 500;
  return { nextLv, reqMastery, reqWood, reqStone, reqIron, reqBlueprint, reqNd };
}

export function getLoadoutBonuses(
  loadout?: EquippedLoadout,
  gearEnhances?: Record<string, number>,
  gearDurability?: Record<string, number>,
) {
  const armor = loadout?.armorId ? GEAR_DB.find((g) => g.id === loadout.armorId) : undefined;
  const drone = loadout?.droneId ? GEAR_DB.find((g) => g.id === loadout.droneId) : undefined;
  const pendant = loadout?.pendantId ? GEAR_DB.find((g) => g.id === loadout.pendantId) : undefined;
  const bag = loadout?.bagId ? GEAR_DB.find((g) => g.id === loadout.bagId) : undefined;
  const items = [armor, drone, pendant, bag].filter((x): x is GearItem => Boolean(x));

  const enhLv = (g?: GearItem) => (g && gearEnhances ? Math.max(0, Math.min(10, gearEnhances[g.id] || 0)) : 0);
  const armorDur = armor && gearDurability ? (gearDurability[armor.id] ?? 100) : 100;
  const armorBrokenMult = armor && armorDur <= 0 ? 0.5 : 1.0;

  const hpBonus = Math.round(
    items.reduce((s, x) => s + (x.hpBonus || 0) * (1 + enhLv(x) * 0.06), 0),
  );
  const rawDef = items.reduce(
    (s, x) => s + (x.armorDef ? x.armorDef + enhLv(x) * 2 : 0),
    0,
  );
  const armorDef = Math.min(72, Math.round(rawDef * armorBrokenMult));
  const dmgBonusPct = Math.round(
    items.reduce((s, x) => s + (x.dmgBonusPct || 0) + (x.slot === 'pendant' ? enhLv(x) : 0), 0),
  );
  const critBonus = Math.round(
    items.reduce((s, x) => s + (x.critBonus || 0) + (x.slot === 'pendant' ? enhLv(x) * 0.6 : 0), 0),
  );
  const backpackBonus = items.reduce((s, x) => s + (x.backpackBonus || 0), 0);
  const speedMult = bag ? +(bag.speedMult ? bag.speedMult + enhLv(bag) * 0.015 : 1).toFixed(3) : 1;
  const jumpBonus = bag ? (bag.jumpBonus || 0) + enhLv(bag) * 0.12 : 0;
  const hasJetpack = Boolean(bag?.hasJetpack);
  const droneDps = drone?.droneDps ? Math.round(drone.droneDps * (1 + enhLv(drone) * 0.08)) : 0;
  const droneHealPerTick = drone?.droneHealPerTick
    ? Math.round(drone.droneHealPerTick * (1 + enhLv(drone) * 0.06))
    : 0;
  const droneColor = drone?.droneColor || '#38bdf8';

  return {
    armor,
    drone,
    pendant,
    bag,
    hpBonus,
    armorDef,
    armorDur,
    dmgBonusPct,
    critBonus,
    backpackBonus,
    speedMult,
    jumpBonus,
    hasJetpack,
    droneDps,
    droneHealPerTick,
    droneColor,
  };
}

export function getItemDisplayName(id: string): string {
  const r = RESOURCES_DB.find((x) => x.id === id);
  if (r) return r.name;
  const g = GUNS_DB.find((x) => x.id === id);
  if (g) return g.name;
  const gear = GEAR_DB.find((x) => x.id === id);
  return gear ? gear.name : id;
}

export function getSurvivorRankTitle(manorLv: number): string {
  if (manorLv >= 25) return 'Ark Sovereign';
  if (manorLv >= 16) return 'Hope 101 Legend';
  if (manorLv >= 12) return 'Revenant Vanguard';
  if (manorLv >= 8) return 'Elite Gunsmith';
  if (manorLv >= 5) return 'Camp Veteran';
  if (manorLv >= 3) return 'Seasoned Gatherer';
  return 'Rookie Survivor';
}

export const ZOMBIE_STATS: Record<
  ZombieKind,
  {
    name: string;
    hp: number;
    speed: number;
    dmg: number;
    scale: number;
    bodyHex: number;
    eyeHex: number;
    ndDrop: number;
    gbDrop: number;
    xp: number;
  }
> = {
  walker: {
    name: 'Infected Shambler',
    hp: 150,
    speed: 2.35,
    dmg: 14,
    scale: 1,
    bodyHex: 0x4d6b53,
    eyeHex: 0xef4444,
    ndDrop: 120,
    gbDrop: 85,
    xp: 28,
  },
  sprinter: {
    name: 'Venom Screecher',
    hp: 210,
    speed: 3.9,
    dmg: 18,
    scale: 0.96,
    bodyHex: 0x4c1d95,
    eyeHex: 0xa3e635,
    ndDrop: 180,
    gbDrop: 140,
    xp: 38,
  },
  armored: {
    name: 'Riot Heavy Infected',
    hp: 420,
    speed: 2.1,
    dmg: 24,
    scale: 1.24,
    bodyHex: 0x334155,
    eyeHex: 0xf97316,
    ndDrop: 260,
    gbDrop: 220,
    xp: 55,
  },
  boss: {
    name: 'Mutant Tyrant Overlord',
    hp: 1850,
    speed: 2.65,
    dmg: 32,
    scale: 2.05,
    bodyHex: 0x7f1d1d,
    eyeHex: 0xfacc15,
    ndDrop: 1400,
    gbDrop: 1600,
    xp: 180,
  },
};

export const OPERATION_CHAPTER = {
  id: 'black_mire_signal',
  title: 'Operation: Black Mire Signal',
  subtitle: '4-Stage Story Rescue & Bio-Vault Raid',
  lore:
    'A Hope 101 recon chopper went down near the Black Mire Beacon. Fight through 4 escalating waves of infected, crack the Bio-Tech Relic Crates, and defeat the Mutant Tyrant Overlord to secure rare Formula Shards, Titanium, and Gold Bars.',
  stages: [
    {
      stage: 1,
      title: 'Stage 1 · Breach at the North Docks',
      radioMsg:
        'Aleksey: "Infected shamblers broke our shore perimeter! Clear all 4 Walkers to secure the Dock Crate."',
      enemies: [{ kind: 'walker', count: 4 }],
      clearNd: 500,
      clearGb: 350,
      clearDrops: [
        { id: 'wood', qty: 12 },
        { id: 'iron_ore', qty: 8 },
        { id: 'pig_iron', qty: 3 },
        { id: 'formula_shard', qty: 3 },
      ],
    },
    {
      stage: 2,
      title: 'Stage 2 · Screecher Ambush in the Pines',
      radioMsg:
        'Aleksey: "Watch out—fast Venom Screechers are flanking from the trees! Keep moving and aim for the head!"',
      enemies: [
        { kind: 'walker', count: 2 },
        { kind: 'sprinter', count: 4 },
      ],
      clearNd: 800,
      clearGb: 600,
      clearDrops: [
        { id: 'mech_material', qty: 4 },
        { id: 'weapon_part', qty: 3 },
        { id: 'smokeless_gp', qty: 3 },
        { id: 'med_serum', qty: 2 },
      ],
    },
    {
      stage: 3,
      title: 'Stage 3 · Defend the Bio-Tech Vault Crate',
      radioMsg:
        'Aleksey: "We located the Black Box Vault! Armored Riot Infected are charging in—hold the beach and break their armor!"',
      enemies: [
        { kind: 'armored', count: 3 },
        { kind: 'sprinter', count: 3 },
      ],
      clearNd: 1200,
      clearGb: 950,
      clearDrops: [
        { id: 'polymer_coating', qty: 2 },
        { id: 'film_fabric', qty: 2 },
        { id: 'steel_pipe', qty: 3 },
        { id: 'formula_shard', qty: 5 },
      ],
    },
    {
      stage: 4,
      title: 'Stage 4 · Boss: Mutant Tyrant Overlord',
      radioMsg:
        'ALERT: "Seismic spike! The Mutant Tyrant Overlord is emerging from the fog—focus fire on its glowing head core!"',
      enemies: [
        { kind: 'boss', count: 1 },
        { kind: 'walker', count: 2 },
      ],
      clearNd: 2500,
      clearGb: 2500,
      clearDrops: [
        { id: 'titanium_alloy', qty: 4 },
        { id: 'carbon_steel', qty: 2 },
        { id: 'mutant_core', qty: 2 },
        { id: 'upgrade_chip', qty: 2 },
        { id: 'manor_blueprint', qty: 2 },
        { id: 'formula_shard', qty: 10 },
      ],
    },
  ] as OperationStageDef[],
};

export const OPERATION_FALL_FOREST = {
  id: 'fall_forest_adventure',
  title: 'Operation: Fall Forest Adventure',
  subtitle: '4-Stage Misty Fall Forest Expedition & Boss Hunt (LifeAfter Style)',
  lore:
    'Welcome to Fall Forest, the misty timberland filled with towering pines, rushing rivers, and infected scouts. Team up with Aleksey, chop cedar logs, rescue trapped survivors in the fog, clear the logger camp, and defeat the mutated alpha Bear Boss in the deep forest clearing for rare formula shards, titanium, and gold bars.',
  stages: [
    {
      stage: 1,
      title: 'Stage 1 · Misty River Scout & Logging Trail',
      radioMsg:
        'Aleksey: "Watch your step in the fog! Fall Forest infected are swarming the river trail. Clear all 4 Walker scouts to secure the path."',
      enemies: [{ kind: 'walker', count: 4 }],
      clearNd: 600,
      clearGb: 400,
      clearDrops: [
        { id: 'wood', qty: 20 },
        { id: 'resin', qty: 4 },
        { id: 'pig_iron', qty: 3 },
        { id: 'formula_shard', qty: 3 },
      ],
    },
    {
      stage: 2,
      title: 'Stage 2 · Logger Camp Ambush',
      radioMsg:
        'Aleksey: "The abandoned logging camp is overrun by agile Venom Sprinters! Eliminate them before they flank our position."',
      enemies: [
        { kind: 'walker', count: 2 },
        { kind: 'sprinter', count: 4 },
      ],
      clearNd: 950,
      clearGb: 700,
      clearDrops: [
        { id: 'mech_material', qty: 5 },
        { id: 'weapon_part', qty: 3 },
        { id: 'hemp_stem', qty: 4 },
        { id: 'med_serum', qty: 3 },
      ],
    },
    {
      stage: 3,
      title: 'Stage 3 · Rescue Trapped Survivors at the Cabin',
      radioMsg:
        'Aleksey: "Survivors are barricaded in the timber cabin! Armored Riot Infected are trying to bash the doors down—hold the line!"',
      enemies: [
        { kind: 'armored', count: 3 },
        { kind: 'sprinter', count: 3 },
      ],
      clearNd: 1400,
      clearGb: 1100,
      clearDrops: [
        { id: 'polymer_coating', qty: 3 },
        { id: 'film_fabric', qty: 2 },
        { id: 'steel_pipe', qty: 3 },
        { id: 'formula_shard', qty: 6 },
      ],
    },
    {
      stage: 4,
      title: 'Stage 4 · Boss: Mutated Alpha Bear Overlord',
      radioMsg:
        'ALERT: "Massive roar in the canopy! The Mutated Alpha Bear Overlord has emerged from the fog—focus fire on its glowing head core!"',
      enemies: [
        { kind: 'boss', count: 1 },
        { kind: 'sprinter', count: 2 },
      ],
      clearNd: 3000,
      clearGb: 3000,
      clearDrops: [
        { id: 'titanium_alloy', qty: 5 },
        { id: 'carbon_steel', qty: 3 },
        { id: 'mutant_core', qty: 3 },
        { id: 'upgrade_chip', qty: 3 },
        { id: 'manor_blueprint', qty: 2 },
        { id: 'formula_shard', qty: 12 },
      ],
    },
  ] as OperationStageDef[],
};

export function rollZombieCrateDrop(kind: ZombieKind): {
  nd: number;
  gb: number;
  ammo: number;
  itemId: string;
  qty: number;
} {
  const poolWalker = [
    { id: 'bone', qty: 2 },
    { id: 'infected_blood', qty: 1 },
    { id: 'iron_ore', qty: 3 },
    { id: 'wood', qty: 4 },
    { id: 'black_powder', qty: 1 },
    { id: 'med_serum', qty: 1 },
  ];
  const poolSprinter = [
    { id: 'beast_tendon', qty: 2 },
    { id: 'sulfur', qty: 3 },
    { id: 'hard_alu', qty: 1 },
    { id: 'mech_material', qty: 2 },
    { id: 'formula_shard', qty: 2 },
  ];
  const poolArmored = [
    { id: 'weapon_part', qty: 2 },
    { id: 'steel_pipe', qty: 1 },
    { id: 'polymer_coating', qty: 1 },
    { id: 'silver_ore', qty: 3 },
    { id: 'formula_shard', qty: 3 },
  ];
  const poolBoss = [
    { id: 'mutant_core', qty: 2 },
    { id: 'titanium_alloy', qty: 2 },
    { id: 'recal_core', qty: 1 },
    { id: 'polymer_coating', qty: 2 },
    { id: 'formula_shard', qty: 6 },
  ];

  const pool =
    kind === 'boss'
      ? poolBoss
      : kind === 'armored'
      ? poolArmored
      : kind === 'sprinter'
      ? poolSprinter
      : poolWalker;
  const pick = pool[Math.floor(Math.random() * pool.length)];
  const stats = ZOMBIE_STATS[kind];
  return {
    nd: stats.ndDrop,
    gb: stats.gbDrop,
    ammo: kind === 'boss' ? 90 : kind === 'armored' ? 30 : 15,
    itemId: pick.id,
    qty: pick.qty,
  };
}

export function generateHordeWave(wave: number): HordeWaveSpec {
  const safeWave = Math.max(1, Math.floor(wave));
  const isBossWave = safeWave % 5 === 0;
  const hpMult = +(1 + (safeWave - 1) * 0.22).toFixed(2);
  const speedMult = +(1 + Math.min(0.65, (safeWave - 1) * 0.045)).toFixed(2);
  const dmgMult = +(1 + (safeWave - 1) * 0.14).toFixed(2);

  const enemies: { kind: ZombieKind; count: number }[] = [];
  if (isBossWave) {
    const bossCount = Math.min(3, Math.floor(safeWave / 5));
    const escorts = Math.min(10, 2 + Math.floor(safeWave / 2));
    enemies.push({ kind: 'boss', count: bossCount });
    enemies.push({ kind: 'armored', count: Math.max(1, Math.floor(escorts / 2)) });
    enemies.push({ kind: 'sprinter', count: Math.max(2, Math.ceil(escorts / 2)) });
  } else if (safeWave === 1) {
    enemies.push({ kind: 'walker', count: 4 }, { kind: 'sprinter', count: 1 });
  } else if (safeWave === 2) {
    enemies.push({ kind: 'walker', count: 5 }, { kind: 'sprinter', count: 3 });
  } else {
    const walkers = Math.min(10, 3 + Math.floor(safeWave * 0.7));
    const sprinters = Math.min(8, 1 + Math.floor(safeWave * 0.6));
    const armored = Math.min(6, Math.floor((safeWave - 1) / 2));
    if (walkers > 0) enemies.push({ kind: 'walker', count: walkers });
    if (sprinters > 0) enemies.push({ kind: 'sprinter', count: sprinters });
    if (armored > 0) enemies.push({ kind: 'armored', count: armored });
  }

  const clearNd = 350 + safeWave * 180 + (isBossWave ? 900 : 0);
  const clearGb = 250 + safeWave * 150 + (isBossWave ? 850 : 0);

  const clearDrops: { id: string; qty: number }[] = [
    { id: 'formula_shard', qty: 1 + Math.floor(safeWave / 2) },
    { id: 'mech_material', qty: 1 + Math.floor(safeWave / 3) },
    { id: 'med_serum', qty: isBossWave ? 2 : 1 },
  ];
  if (safeWave >= 3) {
    clearDrops.push({ id: 'weapon_part', qty: 1 + Math.floor(safeWave / 4) });
  }
  if (isBossWave) {
    clearDrops.push(
      { id: 'titanium_alloy', qty: 2 + Math.floor(safeWave / 5) },
      { id: 'mutant_core', qty: 1 + Math.floor(safeWave / 5) },
      { id: 'manor_blueprint', qty: 1 },
    );
  }

  return {
    wave: safeWave,
    title: isBossWave
      ? `Wave ${safeWave} · Boss Siege Assault`
      : `Wave ${safeWave} · Infected Swarm`,
    isBossWave,
    hpMult,
    speedMult,
    dmgMult,
    enemies,
    clearNd,
    clearGb,
    clearDrops,
  };
}



