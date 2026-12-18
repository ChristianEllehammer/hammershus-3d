// ============================================================================
// HAMMERSHUS 3D · PILOT EXPERIENCE (XP), RANKS, COINS & HANGAR UPGRADES
// Persisted in localStorage['hammershus_pilot_v1']
// ============================================================================

const PILOT_KEY = 'hammershus_pilot_v1';

export const PILOT_RANKS = [
  { level: 1,  xp: 0,     da: 'Lidl Rekrut',          en: 'Lidl Recruit',         icon: '🧢' },
  { level: 2,  xp: 600,   da: 'Landingsbane-Lærling', en: 'Runway Cadet',         icon: '🛫' },
  { level: 3,  xp: 1500,  da: 'Røgeri-Flyver',        en: 'Smokehouse Flyer',     icon: '🐟' },
  { level: 4,  xp: 2800,  da: 'Allinge Wingman',      en: 'Allinge Wingman',      icon: '⛵' },
  { level: 5,  xp: 4600,  da: 'Slotsbroen Stuntpilot',en: 'Viaduct Stunt Pilot',  icon: '🌉' },
  { level: 6,  xp: 7000,  da: 'Hammershus-Knuser',    en: 'Fortress Breaker',     icon: '🏰' },
  { level: 7,  xp: 10000, da: 'Folkemøde-Kommandør',  en: 'Harbour Commander',    icon: '🎖️' },
  { level: 8,  xp: 14000, da: 'Mach 1 Es',            en: 'Mach 1 Ace',           icon: '⚡' },
  { level: 9,  xp: 19000, da: 'Krøllebølle-Jæger',    en: 'Troll Hunter',         icon: '🔥' },
  { level: 10, xp: 26000, da: 'Østersøens Konge',     en: 'King of the Baltic',   icon: '👑' },
];

export const UPGRADE_DEFS = [
  {
    id: 'ammo',
    icon: '🚀',
    maxLevel: 5,
    costs: [350, 750, 1400, 2400, 3800],
    da: { name: 'Missil-Magasin', desc: '+1 missil & 10% hurtigere genladning pr. trin' },
    en: { name: 'Missile Rack',   desc: '+1 missile & 10% faster reload per tier' },
    statLabel: (lvl, lang = 'da') => lvl === 0 ? 'Standard' : lang === 'da' ? `+${lvl} Missiler · -${lvl * 10}% reload` : `+${lvl} Missiles · -${lvl * 10}% reload`,
  },
  {
    id: 'blast',
    icon: '💥',
    maxLevel: 5,
    costs: [400, 850, 1550, 2600, 4200],
    da: { name: 'Sprænghoved',    desc: '+14% eksplosionskraft & boss-skade pr. trin' },
    en: { name: 'Warhead Power',  desc: '+14% blast power & boss damage per tier' },
    statLabel: (lvl, lang = 'da') => `${(1 + lvl * 0.14).toFixed(2)}× ${lang === 'da' ? 'Skade' : 'Damage'}`,
  },
  {
    id: 'engine',
    icon: '⚡',
    maxLevel: 5,
    costs: [300, 680, 1250, 2100, 3400],
    da: { name: 'Mach-Turbiner',  desc: '+7% topfart & +6% smidighed pr. trin' },
    en: { name: 'Mach Turbines',  desc: '+7% top speed & +6% agility per tier' },
    statLabel: (lvl, lang = 'da') => lvl === 0 ? 'Standard' : lang === 'da' ? `+${lvl * 7}% fart · +${lvl * 6}% drej` : `+${lvl * 7}% speed · +${lvl * 6}% turn`,
  },
  {
    id: 'armor',
    icon: '🛡️',
    maxLevel: 5,
    costs: [320, 700, 1300, 2200, 3500],
    da: { name: 'Titan-Skjold',   desc: '+20% skjold mod Flak/Sten & hurtigere Flares' },
    en: { name: 'Titanium Shield',desc: '+20% shield vs Flak/Boulders & faster Flares' },
    statLabel: (lvl, lang = 'da') => lvl === 0 ? 'Standard' : lang === 'da' ? `+${lvl * 20}% skjold · -${(lvl * 0.35).toFixed(1)}s flares` : `+${lvl * 20}% shield · -${(lvl * 0.35).toFixed(1)}s flares`,
  },
  {
    id: 'carpet',
    icon: '💣',
    maxLevel: 5,
    costs: [380, 820, 1500, 2500, 4000],
    da: { name: 'Tæppebombning',  desc: '+1 ekstra bombe pr. salvo & kortere cooldown' },
    en: { name: 'Carpet Bomber',  desc: '+1 extra bomb per salvo & shorter cooldown' },
    statLabel: (lvl, lang = 'da') => lang === 'da' ? `${5 + lvl}× bomber pr. salvo` : `${5 + lvl}× bombs per salvo`,
  },
  {
    id: 'greed',
    icon: '🪙',
    maxLevel: 5,
    costs: [450, 950, 1750, 2900, 4600],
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
      return {
        ...base,
        ...p,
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

export function getUpgradeMultipliers(profile = loadPilotProfile()) {
  const u = profile.upgrades || {};
  return {
    extraAmmo: u.ammo || 0,
    reloadFactor: Math.max(0.45, 1 - (u.ammo || 0) * 0.1),
    blastMult: 1 + (u.blast || 0) * 0.14,
    speedMult: 1 + (u.engine || 0) * 0.07,
    turnMult: 1 + (u.engine || 0) * 0.06,
    armorMult: 1 + (u.armor || 0) * 0.2,
    flareCooldown: Math.max(1.5, 3.6 - (u.armor || 0) * 0.35),
    carpetCount: 5 + (u.carpet || 0),
    carpetCooldown: Math.max(1.1, 2.4 - (u.carpet || 0) * 0.22),
    rewardMult: 1 + (u.greed || 0) * 0.15,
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

// Award XP & Coins after a completed flight run and compute rank-up!
export function awardMissionProgress({ finalScore, destroyed, level, cleared, stuntsCount = 0, diffMult = 1.0 }) {
  const profile = loadPilotProfile();
  const prevRank = getRankInfo(profile.xp);
  const mults = getUpgradeMultipliers(profile);

  // Generous, fun progression curve: even a quick crash earns XP/coins, big clears rain coins!
  const baseXP = 140 + Math.round(finalScore / 16) + destroyed * 6 + stuntsCount * 85 + (cleared ? 320 : 0);
  const xpEarned = Math.max(100, Math.round(baseXP * diffMult * mults.rewardMult));

  const baseCoins = 90 + Math.round(finalScore / 28) + destroyed * 3 + stuntsCount * 45 + (cleared ? 240 : 0);
  let coinsEarned = Math.max(75, Math.round(baseCoins * diffMult * mults.rewardMult));

  profile.xp += xpEarned;
  profile.runs = (profile.runs || 0) + 1;
  profile.bestScores[level] = Math.max(profile.bestScores[level] || 0, finalScore);
  if (cleared && !profile.clearedLevels.includes(level)) {
    profile.clearedLevels.push(level);
    coinsEarned += 350; // First-time map clear bonus!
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
    prevRank,
    newRank,
    profile,
  };
}
