import { filterScores, syncLeaderboard, levelLabel, escapeHtml } from './v5/leaderboard.js?v=19';
import { loadPilotProfile, getRankInfo, getLadderTierSpec, UPGRADE_DEFS } from './v5/progression.js?v=21';

const ASSET_VER = '22';

const V6_ENGINES = [
  {
    id: 'v6-ultra',
    era: '⚡ WEBGPU ULTRA',
    isNew: true,
    featured: true,
    title: 'v6 ULTRA (WebGPU)',
    desc: 'Babylon.js WebGPU showcase: 4-cascade shadows, volumetric god rays, Gerstner Baltic Sea + shoreline & ferry wake foam, wet runway mirror reflections, GPU particles, SSAO2 & Mach motion blur.',
    mechanic: 'WebGPU · ULTRA/MOBILE · 60 FPS',
    href: './v6-ultra/',
    thumb: './thumbs/v6-ultra.jpg',
  },
  {
    id: 'v6-babylon',
    era: 'BABYLON.JS',
    isNew: true,
    featured: true,
    title: 'v6 Babylon.js',
    desc: 'Full zero-build Babylon.js 7.39 WebGPU/WebGL2 port with ACES tone mapping, 2048px cascaded shadows, sun god rays, TrailMesh vortices & Shift+I Inspector.',
    mechanic: 'Babylon 7 · ACES · Inspector',
    href: './v6-babylon/',
    thumb: './thumbs/v6-babylon.jpg',
  },
  {
    id: 'v6-playcanvas',
    era: 'PLAYCANVAS',
    isNew: true,
    featured: true,
    title: 'v6 PlayCanvas',
    desc: 'Code-first PlayCanvas Engine 2.5 port with clustered dynamic lighting, PMREM env atlas, hardware-instanced debris & silky 60 FPS mobile flight.',
    mechanic: 'PlayCanvas 2.5 · Clustered Lights',
    href: './v6-playcanvas/',
    thumb: './thumbs/v6-playcanvas.jpg',
  },
];

const CAMPAIGN = [
  {
    id: 'v5',
    era: 'LEVEL 1',
    isNew: true,
    featured: true,
    title: 'Hammershus',
    desc: 'The 74m castle ruin, Bornholmslinjen ferry, ceramics studio, and active AA flak.',
    mechanic: 'Castle · Ferry · AA Flak',
    href: './v5/',
    clip: './clips/v5.mp4',
    thumb: './thumbs/v5.jpg',
  },
  {
    id: 'folkemodet',
    era: 'LEVEL 2',
    isNew: true,
    featured: true,
    title: 'Folkemødet',
    desc: 'Allinge Harbour in June: Domen, main stage, 20 tents, docked ships, and sky balloons.',
    mechanic: 'Domen · Ships · Balloons',
    href: './v5/?map=folkemodet',
    clip: './clips/folkemodet.mp4',
    thumb: './thumbs/folkemodet.jpg',
  },
  {
    id: 'boss',
    era: '👑 BOSS',
    isNew: true,
    featured: true,
    title: 'Krøllebølle',
    desc: 'A 65m Bornholm troll hurling granite boulders. Aim for his curly tail for 2× damage.',
    mechanic: 'Boss Fight · 2× Crit',
    href: './v5/?map=boss',
    clip: './clips/boss.mp4',
    thumb: './thumbs/boss.jpg',
  },
];

const BONUS_MODES = [
  {
    id: 'gameboy',
    era: '1989',
    title: 'Game Boy',
    desc: '160×144 olive LCD handheld with 8-bit synth audio.',
    mechanic: 'DMG-01 · 8-Bit',
    href: './games/gameboy/',
    clip: './clips/gameboy.mp4',
    thumb: './thumbs/gameboy.jpg',
  },
  {
    id: 'minecraft',
    era: 'VOXEL',
    title: 'Minecraft TNT',
    desc: 'Blocky voxel Hammershus with creative flight and chain-reaction TNT.',
    mechanic: 'Voxels · Nuclear TNT',
    href: './games/minecraft/',
    clip: './clips/minecraft.mp4',
    thumb: './thumbs/minecraft.jpg',
  },
  {
    id: 'cod',
    era: 'FLIR',
    title: 'AC-130 Gunship',
    desc: 'Thermal overhead optics with 105mm howitzer, zoom, and Tactical Nuke.',
    mechanic: 'Thermal · Zoom',
    href: './games/cod/',
    clip: './clips/cod.mp4',
    thumb: './thumbs/cod.jpg',
  },
];

const EVOLUTION = [
  { id: 'v4', era: 'V4', title: 'Ultimate Sandbox', desc: 'Mach 1 vapor cone, harbor village, and GTA eject.', mechanic: 'Mach 1 · Eject', href: './v4/', clip: './clips/v4.mp4', thumb: './thumbs/v4.jpg' },
  { id: 'v3', era: 'V3', title: 'HDR & PBR', desc: 'Normal maps, UnrealBloom, and sky reflections.', mechanic: 'PBR · Bloom', href: './v3/', clip: './clips/v3.mp4', thumb: './thumbs/v3.jpg' },
  { id: 'v2', era: 'V2', title: '100× Upgrade', desc: 'GLSL waves, 3 aircraft, cockpit cam, and weather.', mechanic: '3 Planes', href: './v2/', clip: './clips/v2.mp4', thumb: './thumbs/v2.jpg' },
  { id: 'v1', era: 'V1', title: 'First Prototype', desc: 'The original zero-altitude Hammershus build.', mechanic: 'Origin', href: './v1/', clip: './clips/v1.mp4', thumb: './thumbs/v1.jpg' },
];

const CHANGELOG = [
  {
    ver: 'v6.0',
    tag: 'LATEST · 3 NEXT-GEN ENGINES',
    latest: true,
    title: 'v6 ULTRA (WebGPU), Babylon.js & PlayCanvas Ports',
    items: [
      'New v6 ULTRA (WebGPU): adaptive ULTRA/MOBILE Babylon.js WebGPU showcase with 4-cascade shadows, volumetric sun god rays, Gerstner wave Baltic Sea with shoreline & Færgen foam wake, wet Runway 09 mirror reflections, GPU particles, SSAO2, and Mach motion blur.',
      'New v6 Babylon.js & v6 PlayCanvas: complete zero-build ESM engine ports featuring all 3 aircraft, 3D Fighter Cockpit w/ Lidl freshener, all 3 Bornholm maps, Lidl runway preflight, predictive AA Flak, and 60 FPS mobile support.',
      '100% shared progression: your Pilot XP, 10 Bornholm Ranks, Coins, Hangar Upgrades, Ladder Tiers, Rebirths, and Global Cloud Highscores sync seamlessly across V5 and all three V6 engines.',
    ],
  },
  {
    ver: 'v5.9',
    tag: 'LADDER & REBIRTHS',
    title: 'Harder Combat, Infinite Ladder Tiers & Rebirth Prestige',
    items: [
      'Infinite Ladder Difficulty Progression (Tier 1 Kadet → Veteran → Elite → Mareridt → Helvede → Apokalypse → Tier 50): clearing your highest tier unlocks the next with bigger score/XP/coin multipliers.',
      'Much harder enemy defenses: AA Flak turrets now lead your flight velocity, spawn extra batteries on higher tiers, and fire faster from takeoff (Tier 2+); Krøllebølle scales Boss HP and hurls predictive multi-boulder barrages.',
      '♻️ Rebirth (Prestige) system in the Hangar: reset XP, coins & upgrades for permanent stacking +35% Score/XP/Coins, +15% Warhead/Boss damage, bonus missiles every 2 Rebirths, and a global [R#] Leaderboard badge — while keeping unlocked Ladder Tiers!',
    ],
  },
  {
    ver: 'v5.8',
    tag: 'XP & UPGRADES',
    title: 'Pilot Experience (XP), 10 Bornholm Ranks & Hangar Upgrades',
    items: [
      'Earn XP and Bornholm Coins (🪙) on every flight from destruction, combat combos, stunts (Mach 1, Slotsbroen, Wave Skim, Eject), shield survival, and map clears.',
      'Climb 10 Bornholm Pilot Ranks from Lidl Rekrut to Østersøens Konge with animated XP bars and +500 🪙 Level-Up bonuses.',
      'New Hangar Upgrades modal (6 upgrades × 5 tiers): Missile Rack, Warhead Power, Mach Turbines, Titanium Shield, Carpet Bomber (up to 10× bombs!), and Score/XP Multiplier.',
      'Live zero-overlap Score, Destruction %, and Combo HUD pill during flight plus live Pilot Progress bar on the homepage.',
    ],
  },
  {
    ver: 'v5.7',
    tag: 'GLOBAL HIGHSCORES',
    title: 'Shared Global Cloud Leaderboard for All Players',
    items: [
      'Every player’s highscores are now saved permanently to a shared European cloud database (Google Cloud Firestore, append-only) and synced live across all phones and browsers.',
      'Press Enter or click Save to post your name immediately — and hitting Play Again or Next Level auto-saves your run so no highscore is ever lost.',
      'Homepage and in-game Leaderboards show live global Top 20 rankings across Today, This Week, This Month, and All Time, filterable by map.',
    ],
  },
  {
    ver: 'v5.6',
    tag: 'COMBAT JUICE & COCKPIT',
    title: 'Hollywood Pyro, 3D Fighter Cockpit, Countermeasure Flares & Boss Phase 2',
    items: [
      'Removed "Fortsæt på ruiner" for a cleaner, faster Result Screen with direct Play Again & Lidl Runway replay.',
      'Rebuilt explosions into layered molten-orange fireballs + rolling dark smoke (eliminating additive whiteout), plus universal Hitmarkers, 3D floating score popups, and forward-cone lock-on tone.',
      'Added F-22 Countermeasure Flares (Q / ✨) that burst magnesium decoys to deflect incoming AA Flak & Krøllebølle boulders mid-air, plus directional red incoming-threat arrows.',
      'New 3D Fighter Cockpit view (C) with dual MFDs, holographic HUD glass, and a G-force swinging Lidl air freshener; Krøllebølle Phase 2 (<50% HP enrage + twin boulders + Boss Roar); live sweeping stage spotlights & bobbing ships at Folkemødet.',
    ],
  },
  {
    ver: 'v5.5',
    tag: 'GRAPHICS & 60 FPS',
    title: 'Next-Gen Graphics Overhaul & Faster Frame Rate',
    items: [
      'Upgraded Baltic Sea shader: 6 rotated analytic wave octaves (4× fewer GPU ops, zero grid artifacts), GGX sparkling sun glitter, Schlick Fresnel reflections, and backlit wave crests.',
      'Photorealistic Nordic golden-hour sky with cirrus clouds, Rayleigh haze, brushed aerospace panel-line rivets on the F-22, and specular wet runway tarmac.',
      'Contrast-Adaptive Sharpening (CAS), half-res silky bloom, anti-banding dither, 2048px tight shadows, and smart 2× DPR cap for faster 60 FPS performance.',
    ],
  },
  {
    ver: 'v5.4',
    tag: 'LIDL & DIFFICULTY',
    title: 'Full Lidl Pre-Flight, Difficulty Levels & Clean Copy',
    items: [
      '3rd-person runway start in full Lidl kit (beanie, jumpsuit, striped socks, clogs): walk to your parked plane, unbolt wheel chocks, board, and take off.',
      '3 difficulty levels (Let 0.8×, Normal 1×, Svær 1.5×) tuning flight speed, missile ammo, reload time, and AA flak intensity.',
      'Tightened all copy across menus, HUD, and homepage.',
    ],
  },
  {
    ver: 'v5.3',
    tag: 'HUD & LEADERBOARD',
    title: 'True 3D Horizon, High Scores & Clean Mobile HUD',
    items: [
      'Perspective-projected 0° Pitch Ladder locked to the real 3D ocean horizon.',
      'High Score Leaderboard (Today / Week / Month / All Time) with name entry and S/A/B/C ranks.',
      'Zero-overlap mobile layout, Fullscreen button (⛶), tactical enemy pins, and brighter June Folkemødet.',
    ],
  },
  {
    ver: 'v5.2',
    tag: 'BOSS & FLAK',
    title: 'Krøllebølle, Færgen, Keramikerne & AA Flak',
    items: [
      'Secret Boss Krøllebølle, Bornholmslinjen ferry, ceramics studio, active AA flak, and 6-missile reload cooldown.',
      'Smoother joystick curve and Missile primary + Mach/Slow-Mo secondary touch controls.',
    ],
  },
  {
    ver: 'v1.0 → v5.1',
    tag: 'ARCHIVE',
    title: 'Hammershus V1–V5, Folkemødet & Bonus Modes',
    items: [
      'Built V1–V5 flight builds, Level 2 Folkemødet (Allinge Harbour), Game Boy, Minecraft Voxel, and AC-130 Gunship.',
    ],
  },
];

let arcadeStats = {};
try { arcadeStats = JSON.parse(localStorage.getItem('hammershus_arcade_stats') || '{}'); } catch {}

const allVideos = [];
function safePlay(v) {
  v.muted = true;
  v.defaultMuted = true;
  const p = v.play();
  if (p && typeof p.catch === 'function') p.catch(() => {});
}

function createLoopVideo(clipPath, thumbPath) {
  const v = document.createElement('video');
  v.muted = true;
  v.defaultMuted = true;
  v.loop = true;
  v.autoplay = true;
  v.playsInline = true;
  v.preload = 'auto';
  v.setAttribute('muted', '');
  v.setAttribute('playsinline', '');
  v.setAttribute('webkit-playsinline', '');
  v.setAttribute('loop', '');
  v.setAttribute('autoplay', '');
  v.setAttribute('aria-hidden', 'true');
  v.poster = `${thumbPath}?v=${ASSET_VER}`;
  v.src = `${clipPath}?v=${ASSET_VER}`;
  v.addEventListener('loadeddata', () => safePlay(v), { once: true });
  v.addEventListener('canplay', () => safePlay(v));
  allVideos.push(v);
  return v;
}

function buildCard(item) {
  const a = document.createElement('a');
  a.className = 'game-card' + (item.featured ? ' featured' : '');
  a.href = item.href;

  const stage = document.createElement('div');
  stage.className = 'card-stage';
  if (item.clip) {
    stage.appendChild(createLoopVideo(item.clip, item.thumb));
  } else {
    const img = document.createElement('img');
    img.src = `${item.thumb}?v=${ASSET_VER}`;
    img.alt = item.title;
    img.loading = 'lazy';
    stage.appendChild(img);
  }

  const era = document.createElement('span');
  era.className = 'era-pill' + (item.isNew ? ' is-new' : '');
  era.textContent = item.era;
  stage.appendChild(era);

  const st = arcadeStats[item.id];
  if (st && st.bestPct > 0) {
    const done = document.createElement('span');
    done.className = 'done-badge';
    done.textContent = `✓ ${st.bestPct}%`;
    stage.appendChild(done);
  }

  const chip = document.createElement('span');
  chip.className = 'play-chip';
  chip.textContent = '▶ PLAY';
  stage.appendChild(chip);

  const body = document.createElement('div');
  body.className = 'card-body';
  const title = document.createElement('h3');
  title.className = 'card-title';
  title.textContent = item.title;
  const desc = document.createElement('p');
  desc.className = 'card-desc';
  desc.textContent = item.desc;
  const meta = document.createElement('div');
  meta.className = 'card-meta';
  const mech = document.createElement('span');
  mech.textContent = item.mechanic;
  const arrow = document.createElement('span');
  arrow.className = 'launch-arrow';
  arrow.textContent = 'Play →';
  meta.append(mech, arrow);

  body.append(title, desc, meta);
  a.append(stage, body);
  return a;
}

// Mount Hero + Grids
const heroMedia = document.getElementById('hero-media');
if (heroMedia) {
  const hv = createLoopVideo('./clips/v5.mp4', './thumbs/v5.jpg');
  heroMedia.appendChild(hv);
  safePlay(hv);
}

const gEngines = document.getElementById('grid-engines');
if (gEngines) V6_ENGINES.forEach((item) => gEngines.appendChild(buildCard(item)));

const gCamp = document.getElementById('grid-campaign');
if (gCamp) CAMPAIGN.forEach((item) => gCamp.appendChild(buildCard(item)));

// Mount Pilot XP, Rank, Ladder Tier & Rebirth Progress Bar on Homepage
const pilotBar = document.getElementById('home-pilot-bar');
if (pilotBar) {
  const prof = loadPilotProfile();
  const r = getRankInfo(prof.xp);
  const tierSpec = getLadderTierSpec(prof.highestTier);
  const totalUpg = UPGRADE_DEFS.reduce((acc, d) => acc + (prof.upgrades[d.id] || 0), 0);
  const maxUpg = UPGRADE_DEFS.length * 5;
  const clearedCount = (prof.clearedLevels || []).length;
  const rbPill = prof.rebirths > 0 ? `<span class="hpb-pill rebirth">♻️ R${prof.rebirths}</span>` : '';
  pilotBar.innerHTML = `
    <div class="hpb-left">
      <div class="hpb-top">
        <span>${r.icon} LVL ${r.level} · ${escapeHtml(r.en)}</span>
        <span class="hpb-xp-txt">${r.next ? `${r.xp.toLocaleString()} / ${r.next.xp.toLocaleString()} XP` : `${r.xp.toLocaleString()} XP · MAX`}</span>
      </div>
      <div class="hpb-track"><div class="hpb-fill" style="width:${r.pct}%"></div></div>
    </div>
    <div class="hpb-right">
      ${rbPill}
      <span class="hpb-pill tier">🔥 Tier ${tierSpec.tier} · ${escapeHtml(tierSpec.en)}</span>
      <span class="hpb-pill coins">🪙 ${prof.credits.toLocaleString()}</span>
      <span class="hpb-pill">🛠️ ${totalUpg}/${maxUpg}</span>
      <span class="hpb-pill ${clearedCount === 3 ? 'done' : ''}">🗺️ ${clearedCount}/3</span>
    </div>
  `;
}

const gBonus = document.getElementById('grid-bonus');
if (gBonus) BONUS_MODES.forEach((item) => gBonus.appendChild(buildCard(item)));

const gEvo = document.getElementById('grid-evolution');
if (gEvo) EVOLUTION.forEach((item) => gEvo.appendChild(buildCard(item)));

// Mount Interactive Live Global High Score Leaderboard
let lbPeriod = 'all';
let lbLevel = 'all';
function renderHomeLeaderboard(loading = false) {
  const wrap = document.getElementById('home-lb-rows');
  if (!wrap) return;
  const rows = filterScores(lbPeriod, lbLevel);
  if (!rows.length) {
    wrap.innerHTML = `<div class="hlb-row"><span class="hlb-rank">—</span><span class="hlb-name">${loading ? 'Loading global highscores...' : 'No scores yet for this filter — play a mission!'}</span><span class="hlb-lvl"></span><span class="hlb-grade">-</span><span class="hlb-pts">0</span></div>`;
    return;
  }
  wrap.innerHTML = rows.map((r, i) => `
    <div class="hlb-row ${i === 0 ? 'top1' : ''}">
      <span class="hlb-rank">#${i + 1}</span>
      <span class="hlb-name">${escapeHtml(r.name)}</span>
      <span class="hlb-lvl">${levelLabel(r.level)} · ${r.destruction}%</span>
      <span class="hlb-grade">${escapeHtml(r.grade)}</span>
      <span class="hlb-pts">${r.score.toLocaleString()}</span>
    </div>
  `).join('');
}
renderHomeLeaderboard(true);
syncLeaderboard(true).then(() => renderHomeLeaderboard(false)).catch(() => renderHomeLeaderboard(false));

document.querySelectorAll('#home-lb-period .f-pill').forEach((b) => {
  b.addEventListener('click', () => {
    document.querySelectorAll('#home-lb-period .f-pill').forEach((x) => x.classList.remove('active'));
    b.classList.add('active');
    lbPeriod = b.dataset.period;
    renderHomeLeaderboard();
  });
});
document.querySelectorAll('#home-lb-level .f-pill').forEach((b) => {
  b.addEventListener('click', () => {
    document.querySelectorAll('#home-lb-level .f-pill').forEach((x) => x.classList.remove('active'));
    b.classList.add('active');
    lbLevel = b.dataset.lvl;
    renderHomeLeaderboard();
  });
});

// Mount Changelog
const clList = document.getElementById('changelog-list');
if (clList) {
  CHANGELOG.forEach((c) => {
    const card = document.createElement('article');
    card.className = 'cl-entry' + (c.latest ? ' is-latest' : '');
    card.innerHTML = `
      <div class="cl-head">
        <span class="cl-ver">${c.ver}</span>
        <span class="cl-tag">${c.tag}</span>
      </div>
      <h3 class="cl-title">${c.title}</h3>
      <ul class="cl-ul">${c.items.map((it) => `<li>${it}</li>`).join('')}</ul>
    `;
    clList.appendChild(card);
  });
}

// Enforce Autoplay
allVideos.forEach((v) => safePlay(v));
if ('IntersectionObserver' in window) {
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) if (e.isIntersecting) safePlay(e.target);
  }, { rootMargin: '120px' });
  allVideos.forEach((v) => io.observe(v));
}
const resumeAll = () => allVideos.forEach((v) => { if (v.paused) safePlay(v); });
window.addEventListener('pointerdown', resumeAll, { once: true, passive: true });
window.addEventListener('touchstart', resumeAll, { once: true, passive: true });
document.addEventListener('visibilitychange', () => { if (!document.hidden) resumeAll(); });

// Global Y-Axis Invert Toggle (Default: Inverted = true)
const yBtn = document.getElementById('global-invert-y');
const yLbl = document.getElementById('global-invert-label');
let invertY = (localStorage.getItem('hammershus_invertY') ?? 'true') === 'true';
function renderInvertY() {
  if (!yBtn || !yLbl) return;
  yBtn.classList.toggle('is-inverted', invertY);
  yLbl.textContent = invertY ? 'Y-Axis: Inverted' : 'Y-Axis: Normal';
}
renderInvertY();
yBtn?.addEventListener('click', () => {
  invertY = !invertY;
  try { localStorage.setItem('hammershus_invertY', String(invertY)); } catch {}
  renderInvertY();
});
