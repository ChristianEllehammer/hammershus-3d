// ============================================================================
// HAMMERSHUS 3D · PILOT XP, RANKS, HANGAR UPGRADES, LADDER TIERS & REBIRTHS
// Persisted in localStorage['hammershus_pilot_v1']
// ============================================================================

const PILOT_KEY = 'hammershus_pilot_v1';

export const PILOT_RANKS = [
  { level: 1,  xp: 0,     da: 'Lidl Rekrut',          en: 'Lidl Recruit',         icon: '🧢' },
  { level: 2,  xp: 750,   da: 'Landingsbane-Lærling', en: 'Runway Cadet',         icon: '🛫' },
  { level: 3,  xp: 1850,  da: 'Røgeri-Flyver',        en: 'Smokehouse Flyer',     icon: '🐟' },
  { level: 4,  xp: 3500,  da: 'Allinge Wingman',      en: 'Allinge Wingman',      icon: '⛵' },
  { level: 5,  xp: 5800,  da: 'Slotsbroen Stuntpilot',en: 'Viaduct Stunt Pilot',  icon: '🌉' },
  { level: 6,  xp: 8900,  da: 'Hammershus-Knuser',    en: 'Fortress Breaker',     icon: '🏰' },
  { level: 7,  xp: 13000, da: 'Folkemøde-Kommandør',  en: 'Harbour Commander',    icon: '🎖️' },
  { level: 8,  xp: 18200, da: 'Mach 1 Es',            en: 'Mach 1 Ace',           icon: '⚡' },
  { level: 9,  xp: 24800, da: 'Krøllebølle-Jæger',    en: 'Troll Hunter',         icon: '🔥' },
  { level: 10, xp: 34000, da: 'Østersøens Konge',     en: 'King of the Baltic',   icon: '👑' },
];

const TIER_NAMES = [
  { da: 'Kadet',      en: 'Cadet',      color: '#22c55e' },
  { da: 'Veteran',    en: 'Veteran',    color: '#38bdf8' },
  { da: 'Elite',      en: 'Elite',      color: '#f59e0b' },
  { da: 'Mareridt',   en: 'Nightmare',  color: '#f97316' },
  { da: 'Helvede',    en: 'Hellfire',   color: '#ef4444' },
  { da: 'Apokalypse', en: 'Apocalypse', color: '#ec4899' },
  { da: 'Bornholm X', en: 'Bornholm X', color: '#a855f7' },
];

export function getLadderTierSpec(tier = 1) {
  const t = Math.max(1, Math.min(50, Math.floor(Number(tier) || 1)));
  const idx = t - 1;
  const meta = TIER_NAMES[Math.min(idx, TIER_NAMES.length - 1)];
  return {
    tier: t,
    da: meta.da,
    en: meta.en,
    color: meta.color,
    speedMult: +(1.0 + idx * 0.055).toFixed(2),
    baseAmmo: Math.max(4, 6 - Math.floor(idx / 3)),
    reloadSec: +(3.5 + idx * 0.25).toFixed(1),
    startArmor: Math.max(50, 90 - idx * 6),
    flakDmg: Math.round(18 * Math.pow(1.18, idx)),
    flakFireRate: +(1.0 + idx * 0.16).toFixed(2),      // faster flak fire per tier
    flakShellSpeed: Math.min(220, 138 + idx * 14),     // faster incoming shells
    flakLeadFactor: Math.min(0.92, 0.42 + idx * 0.12), // predictive velocity lead!
    flakThreshold: t >= 2 ? 0 : 8,                     // Tier 2+: AA Flak active IMMEDIATELY!
    extraTurrets: Math.min(3, Math.floor(idx / 2)),    // +1 extra AA battery every 2 tiers
    bossHpMult: +(1.0 + idx * 0.35).toFixed(2),        // Krøllebølle HP scales steeply!
    bossFireRate: +(1.0 + idx * 0.15).toFixed(2),
    bossBurst: t >= 4 ? 3 : t >= 2 ? 2 : 1,            // twin / triple boulder barrages!
    clearPct: Math.min(82, 40 + idx * 8),              // harder destruction % to clear & climb ladder!
    rewardMult: +(1.0 + idx * 0.4 + Math.max(0, idx - 2) * 0.25).toFixed(2),
  };
}

export const UPGRADE_DEFS = [
  {
    id: 'ammo',
    icon: '🚀',
    maxLevel: 5,
    costs: [420, 900, 1750, 3000, 4800],
    da: { name: 'Missil-Magasin', desc: '+1 missil & 10% hurtigere genladning pr. trin' },
    en: { name: 'Missile Rack',   desc: '+1 missile & 10% faster reload per tier' },
    statLabel: (lvl, lang = 'da') => lvl === 0 ? 'Standard' : lang === 'da' ? `+${lvl} Missiler · -${lvl * 10}% reload` : `+${lvl} Missiles · -${lvl * 10}% reload`,
  },
  {
    id: 'blast',
    icon: '💥',
    maxLevel: 5,
    costs: [480, 1050, 1950, 3300, 5200],
    da: { name: 'Sprænghoved',    desc: '+14% eksplosionskraft & boss-skade pr. trin' },
    en: { name: 'Warhead Power',  desc: '+14% blast power & boss damage per tier' },
    statLabel: (lvl, lang = 'da') => `${(1 + lvl * 0.14).toFixed(2)}× ${lang === 'da' ? 'Skade' : 'Damage'}`,
  },
  {
    id: 'engine',
    icon: '⚡',
    maxLevel: 5,
    costs: [380, 820, 1550, 2700, 4300],
    da: { name: 'Mach-Turbiner',  desc: '+7% topfart & +6% smidighed pr. trin' },
    en: { name: 'Mach Turbines',  desc: '+7% top speed & +6% agility per tier' },
    statLabel: (lvl, lang = 'da') => lvl === 0 ? 'Standard' : lang === 'da' ? `+${lvl * 7}% fart · +${lvl * 6}% drej` : `+${lvl * 7}% speed · +${lvl * 6}% turn`,
  },
  {
    id: 'armor',
    icon: '🛡️',
    maxLevel: 5,
    costs: [400, 860, 1650, 2850, 4500],
    da: { name: 'Titan-Skjold',   desc: '+20% skjold mod Flak/Sten & hurtigere Flares' },
    en: { name: 'Titanium Shield',desc: '+20% shield vs Flak/Boulders & faster Flares' },
    statLabel: (lvl, lang = 'da') => lvl === 0 ? 'Standard' : lang === 'da' ? `+${lvl * 20}% skjold · -${(lvl * 0.35).toFixed(1)}s flares` : `+${lvl * 20}% shield · -${(lvl * 0.35).toFixed(1)}s flares`,
  },
  {
    id: 'carpet',
    icon: '💣',
    maxLevel: 5,
    costs: [460, 980, 1850, 3150, 5000],
    da: { name: 'Tæppebombning',  desc: '+1 ekstra bombe pr. salvo & kortere cooldown' },
    en: { name: 'Carpet Bomber',  desc: '+1 extra bomb per salvo & shorter cooldown' },
    statLabel: (lvl, lang = 'da') => lang === 'da' ? `${5 + lvl}× bomber pr. salvo` : `${5 + lvl}× bombs per salvo`,
  },
  {
    id: 'greed',
    icon: '🪙',
    maxLevel: 5,
    costs: [520, 1150, 2100, 3600, 5800],
    da: { name: 'Bonus-Multiplikator', desc: '+15% ekstra Point, XP & Mønter på alt' },
    en: { name: 'Score & XP Boost',    desc: '+15% extra Points, XP & Coins on everything' },
    statLabel: (lvl, lang = 'da') => lvl === 0 ? '1.00× Bonus' : `+${lvl * 15}% ${lang === 'da' ? 'Point / XP / 🪙' : 'Score / XP / 🪙'}`,
  },
];

function defaultProfile() {
  return {
    xp: 0,
    credits: 0,
    runs: 0,
    rebirths: 0,
    highestTier: 1,
    selectedTier: 1,
    bestScores: { 1: 0, 2: 0, 3: 0 },
    clearedLevels: [],
    upgrades: { ammo: 0, blast: 0, engine: 0, armor: 0, carpet: 0, greed: 0 },
  };
}

export function loadPilotProfile() {
  try {
    const raw = localStorage.getItem(PILOT_KEY);
    if (raw) {
      const p = JSON.parse(raw);
      const base = defaultProfile();
      const highestTier = Math.max(1, Number(p.highestTier) || 1);
      const selectedTier = Math.max(1, Math.min(highestTier, Number(p.selectedTier) || highestTier));
      return {
        ...base,
        ...p,
        rebirths: Math.max(0, Number(p.rebirths) || 0),
        highestTier,
        selectedTier,
        bestScores: { ...base.bestScores, ...(p.bestScores || {}) },
        clearedLevels: Array.isArray(p.clearedLevels) ? p.clearedLevels : [],
        upgrades: { ...base.upgrades, ...(p.upgrades || {}) },
      };
    }
  } catch {}
  return defaultProfile();
}

export function savePilotProfile(profile) {
  try {
    localStorage.setItem(PILOT_KEY, JSON.stringify(profile));
  } catch {}
  return profile;
}

export function setSelectedTier(tier) {
  const profile = loadPilotProfile();
  const clamped = Math.max(1, Math.min(profile.highestTier, Math.floor(Number(tier) || 1)));
  profile.selectedTier = clamped;
  savePilotProfile(profile);
  return profile;
}

export function getRankInfo(xp = 0) {
  let current = PILOT_RANKS[0];
  let next = PILOT_RANKS[1] || null;
  for (let i = 0; i < PILOT_RANKS.length; i++) {
    if (xp >= PILOT_RANKS[i].xp) {
      current = PILOT_RANKS[i];
      next = PILOT_RANKS[i + 1] || null;
    }
  }
  const intoLevel = xp - current.xp;
  const span = next ? Math.max(1, next.xp - current.xp) : 1;
  const pct = next ? Math.min(100, Math.round((intoLevel / span) * 100)) : 100;
  return {
    ...current,
    xp,
    next,
    intoLevel,
    neededForNext: next ? Math.max(0, next.xp - xp) : 0,
    pct,
  };
}

export function getRebirthBonuses(rebirths = 0) {
  const r = Math.max(0, Number(rebirths) || 0);
  return {
    rebirths: r,
    rewardMult: +(1 + r * 0.35).toFixed(2),   // +35% permanent Score, XP & Coins per Rebirth!
    blastMult: +(1 + r * 0.15).toFixed(2),    // +15% permanent Warhead & Boss damage per Rebirth!
    extraAmmo: Math.floor(r / 2),             // +1 permanent starting missile every 2 Rebirths!
  };
}

export function getRebirthStatus(profile = loadPilotProfile()) {
  const r = profile.rebirths || 0;
  const rank = getRankInfo(profile.xp);
  const totalUpg = UPGRADE_DEFS.reduce((acc, d) => acc + (profile.upgrades[d.id] || 0), 0);

  const reqLevel = Math.min(10, 4 + r);
  const reqTier = 2 + r;
  const reqUpg = Math.min(24, 6 + r * 3);

  const ready = rank.level >= reqLevel || profile.highestTier >= reqTier || totalUpg >= reqUpg;
  const nextBonus = getRebirthBonuses(r + 1);
  return {
    rebirths: r,
    ready,
    reqLevel,
    reqTier,
    reqUpg,
    currentLevel: rank.level,
    currentTier: profile.highestTier,
    currentUpg: totalUpg,
    nextBonus,
  };
}

export function performRebirth() {
  const profile = loadPilotProfile();
  const status = getRebirthStatus(profile);
  if (!status.ready) return { ok: false, reason: 'requirements', profile, status };

  profile.rebirths = (profile.rebirths || 0) + 1;
  profile.xp = 0;
  profile.credits = 250 * profile.rebirths; // Starter rebirth stipend!
  profile.upgrades = { ammo: 0, blast: 0, engine: 0, armor: 0, carpet: 0, greed: 0 };
  // Keep highestTier unlocked so prestige veterans can push even higher immediately!
  savePilotProfile(profile);
  return { ok: true, rebirths: profile.rebirths, profile };
}

export function getUpgradeMultipliers(profile = loadPilotProfile()) {
  const u = profile.upgrades || {};
  const rb = getRebirthBonuses(profile.rebirths);
  return {
    extraAmmo: (u.ammo || 0) + rb.extraAmmo,
    reloadFactor: Math.max(0.45, 1 - (u.ammo || 0) * 0.1),
    blastMult: +((1 + (u.blast || 0) * 0.14) * rb.blastMult).toFixed(3),
    speedMult: +(1 + (u.engine || 0) * 0.07).toFixed(3),
    turnMult: +(1 + (u.engine || 0) * 0.06).toFixed(3),
    armorMult: +(1 + (u.armor || 0) * 0.2).toFixed(3),
    flareCooldown: Math.max(1.4, 3.6 - (u.armor || 0) * 0.35),
    carpetCount: 5 + (u.carpet || 0),
    carpetCooldown: Math.max(1.1, 2.4 - (u.carpet || 0) * 0.22),
    rewardMult: +((1 + (u.greed || 0) * 0.15) * rb.rewardMult).toFixed(3),
    rebirths: rb.rebirths,
  };
}

export function canAffordAnyUpgrade(profile = loadPilotProfile()) {
  for (const def of UPGRADE_DEFS) {
    const lvl = profile.upgrades[def.id] || 0;
    if (lvl < def.maxLevel && profile.credits >= def.costs[lvl]) return true;
  }
  return false;
}

export function buyUpgrade(upgradeId) {
  const def = UPGRADE_DEFS.find((d) => d.id === upgradeId);
  if (!def) return { ok: false, reason: 'invalid' };
  const profile = loadPilotProfile();
  const lvl = profile.upgrades[upgradeId] || 0;
  if (lvl >= def.maxLevel) return { ok: false, reason: 'maxed', profile };
  const cost = def.costs[lvl];
  if (profile.credits < cost) return { ok: false, reason: 'funds', profile };

  profile.credits -= cost;
  profile.upgrades[upgradeId] = lvl + 1;
  savePilotProfile(profile);
  return { ok: true, newLevel: lvl + 1, cost, profile };
}

// Award XP, Coins, Rank-Ups & Ladder Tier Unlocks after a completed flight run!
export function awardMissionProgress({ finalScore, destroyed, level, cleared, stuntsCount = 0, tier = 1 }) {
  const profile = loadPilotProfile();
  const prevRank = getRankInfo(profile.xp);
  const mults = getUpgradeMultipliers(profile);
  const tierSpec = getLadderTierSpec(tier);

  const baseXP = 130 + Math.round(finalScore / 18) + destroyed * 6 + stuntsCount * 90 + (cleared ? 360 : 0);
  const xpEarned = Math.max(90, Math.round(baseXP * tierSpec.rewardMult * mults.rewardMult));

  const baseCoins = 85 + Math.round(finalScore / 30) + destroyed * 3 + stuntsCount * 50 + (cleared ? 260 : 0);
  let coinsEarned = Math.max(65, Math.round(baseCoins * tierSpec.rewardMult * mults.rewardMult));

  profile.xp += xpEarned;
  profile.runs = (profile.runs || 0) + 1;
  profile.bestScores[level] = Math.max(profile.bestScores[level] || 0, finalScore);

  if (cleared && !profile.clearedLevels.includes(level)) {
    profile.clearedLevels.push(level);
    coinsEarned += 350;
  }

  // Ladder Tier Climb: clearing at your highest unlocked Tier unlocks the next Tier!
  let unlockedTier = 0;
  if (cleared && tier >= profile.highestTier) {
    profile.highestTier = Math.min(50, profile.highestTier + 1);
    profile.selectedTier = profile.highestTier;
    unlockedTier = profile.highestTier;
    coinsEarned += 300 * tier; // Ladder climb bonus!
  }

  const newRank = getRankInfo(profile.xp);
  const levelsGained = Math.max(0, newRank.level - prevRank.level);
  const levelUpCoins = levelsGained * 500;
  coinsEarned += levelUpCoins;

  profile.credits += coinsEarned;
  savePilotProfile(profile);

  return {
    xpEarned,
    coinsEarned,
    levelUpCoins,
    levelsGained,
    unlockedTier,
    prevRank,
    newRank,
    profile,
  };
}
