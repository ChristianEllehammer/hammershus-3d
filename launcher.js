import { filterScores, syncLeaderboard, levelLabel, escapeHtml } from './v5/leaderboard.js?v=19';
import { loadPilotProfile, getRankInfo, getLadderTierSpec, UPGRADE_DEFS } from './v5/progression.js?v=21';

const ASSET_VER = '26';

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
  {
    id: 'v6',
    era: 'FLAGSHIP · THREE.JS',
    isNew: true,
    featured: true,
    title: 'v6 FLAGSHIP (Three.js)',
    desc: 'Real HDRI skies, 1K PBR textures, triplanar cliff mapping, volumetric cloud deck, real-time water reflections & GTAO — locked 60 FPS on desktop & mobile. Your XP, Hangar upgrades & global highscores carry over from V5.',
    mechanic: 'Three.js · ULTRA/MOBILE · 60 FPS',
    href: './v6/',
    thumb: './thumbs/v6.jpg',
  },
];

const CAMPAIGN = [
  {
    id: 'v6',
    era: 'LEVEL 1',
    isNew: true,
    featured: true,
    title: 'Hammershus',
    desc: 'The 74m castle ruin, Bornholmslinjen ferry, ceramics studio, and active AA flak — now with real HDRI skies & 1K PBR textures.',
    mechanic: 'Castle · Ferry · AA Flak',
    href: './v6/',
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
    href: './v6/?map=folkemodet',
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
    href: './v6/?map=boss',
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
  { id: 'v5', era: 'V5.9', title: 'V5 Next-Gen Cinematic', desc: '3D Fighter Cockpit, Lidl preflight, AA Flak + flares, 10 Pilot Ranks & 6 Hangar Upgrades.', mechanic: 'Cockpit · Preflight · Leaderboard', href: './v5/', clip: './clips/v5.mp4', thumb: './thumbs/v5.jpg' },
  { id: 'v4', era: 'V4', title: 'Ultimate Sandbox', desc: 'Mach 1 vapor cone, harbor village, and GTA eject.', mechanic: 'Mach 1 · Eject', href: './v4/', clip: './clips/v4.mp4', thumb: './thumbs/v4.jpg' },
  { id: 'v3', era: 'V3', title: 'HDR & PBR', desc: 'Normal maps, UnrealBloom, and sky reflections.', mechanic: 'PBR · Bloom', href: './v3/', clip: './clips/v3.mp4', thumb: './thumbs/v3.jpg' },
  { id: 'v2', era: 'V2', title: '100× Upgrade', desc: 'GLSL waves, 3 aircraft, cockpit cam, and weather.', mechanic: '3 Planes', href: './v2/', clip: './clips/v2.mp4', thumb: './thumbs/v2.jpg' },
  { id: 'v1', era: 'V1', title: 'First Prototype', desc: 'The original zero-altitude Hammershus build.', mechanic: 'Origin', href: './v1/', clip: './clips/v1.mp4', thumb: './thumbs/v1.jpg' },
];

const CHANGELOG = [
  {
    ver: 'v6.2',
    tag: 'LATEST · AAA GRAPHICS OVERHAUL',
    latest: true,
    title: 'v6 FLAGSHIP Graphics Overhaul — 2K HDRI Skies, Real PBR Terrain, Water Reflections & Shadows',
    items: [
      'Replaced flat procedural skies with 2K Poly Haven CC0 pure-sky HDRIs (golden, sunset, storm) rendered as crisp equirect backgrounds with PMREM environment lighting.',
      'New world-space PBR terrain shader: 1K coastal grass/rock, granite cliff, and gravel path sets with triplanar normals/roughness, macro colour variation, wet shoreline and rock outcrops; terrain mesh raised to 300×300 and cliff ribs sculpted in.',
      'Castle and sea stacks now use real medieval-block masonry and coastal granite PBR textures via triplanar mapping, plus keep battlements, darker weathered granite tinting and moss.',
      'Fixed real-time planar Baltic Sea reflections (Reflector now actually loads) with wave-distorted mirror sampling, HDRI Fresnel fallback, fragile glitter fix and shoreline whitewater foam.',
      '2048px shadow maps that follow the action across all three maps, retuned ACES exposure/bloom/contrast, speed-boost radial blur, and a forgiving auto quality governor that recovers after load spikes.',
      'AAA detail pass: 2K WebP PBR textures, mixed spruce/pine + broadleaf forest with wind sway, 4,800 animated grass tufts, granite cliff outcrops, gothic window recesses, creeping ivy on the keep, warm-key/cool-fill lighting and soft shockwave rings.',
    ],
  },
  {
    ver: 'v6.1',
    tag: '4 ENGINE STACKS',
    title: 'Next-Gen Engine Lab Restored — WebGPU, Babylon.js & PlayCanvas',
    items: [
      'Restored the three Next-Gen v6 engine ports removed during the v6.0 cleanup: v6 ULTRA (Babylon.js WebGPU with 4-cascade shadows, volumetric god rays, Gerstner sea, wet runway reflections, GPU particles, SSAO2 & motion blur), v6 Babylon.js and v6 PlayCanvas.',
      'The Engines section now lists all four v6 stacks side by side — WebGPU, Babylon.js, PlayCanvas and Three.js — so you can pick the renderer with the best visuals on your device.',
      'All four share the same progression: Pilot XP, 10 Bornholm Ranks, Coins, Hangar Upgrades, Ladder Tiers 1–50, Rebirths and the hammershus-3d-scores global leaderboard.',
    ],
  },
  {
    ver: 'v6.0',
    tag: 'FLAGSHIP V6',
    title: 'v6 FLAGSHIP — Real HDRI Skies, 1K PBR & Locked 60 FPS',
    items: [
      'New v6 FLAGSHIP (Three.js ES modules): the proven v5.9 architecture upgraded with real Poly Haven CC0 HDRI skies, 1K PBR texture sets, world-space triplanar cliff mapping, a volumetric 3D cloud deck, real-time planar water reflections on the Baltic Sea & wet Runway 09, and GTAO contact shadows.',
      'Butter-smooth 60 FPS frame pacing with an automatic ULTRA/MOBILE performance governor, fixed 1/120s physics timestep, critically damped chase camera, zero per-frame GC allocations, and shader pre-compilation on boot.',
      '100% shared progression with V5: Pilot XP, 10 Bornholm Ranks, Coins, 6 Hangar Upgrades, Ladder Tiers 1–50, Rebirths, and the hammershus-3d-scores Firestore leaderboard — all intact across all 3 Bornholm maps.',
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

// Enhanced card builder with hover effects & stats
function buildCard(item) {
  const a = document.createElement('a');
  a.className = 'game-card' + (item.featured ? ' featured' : '');
  a.href = item.href;
  a.role = 'button';
  a.tabIndex = 0;
  a.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      a.click();
    }
  });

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

// V6 Engine Lab — tabbed engine selector (AAA game-site pattern)
function buildEngineLab(host) {
  host.innerHTML = `
    <div class="el-tabs" role="tablist" aria-label="Choose a V6 engine">
      ${V6_ENGINES.map((item, i) => `
        <button class="el-tab${i === 0 ? ' is-active' : ''}" type="button" role="tab"
          id="el-tab-${i}" aria-controls="el-stage" aria-selected="${i === 0}"
          tabindex="${i === 0 ? '0' : '-1'}" data-i="${i}">
          <span class="el-tab-num">0${i + 1}</span>
          <span class="el-tab-title">${item.title}</span>
          <span class="el-tab-meta">${item.mechanic}</span>
        </button>`).join('')}
    </div>
    <div class="el-stage" id="el-stage" role="tabpanel" aria-labelledby="el-tab-0">
      <div class="el-media" aria-hidden="true">
        <img class="el-img is-current" alt="" />
        <img class="el-img" alt="" />
      </div>
      <div class="el-scrim" aria-hidden="true"></div>
      <div class="el-info" id="el-info">
        <span class="el-badge" id="el-badge"></span>
        <h3 class="el-title" id="el-title"></h3>
        <p class="el-desc" id="el-desc"></p>
        <div class="el-meta">
          <span id="el-mech"></span>
          <span class="el-sep" aria-hidden="true"></span>
          <span>Shared progression</span>
          <span class="el-sep" aria-hidden="true"></span>
          <span>Free in browser</span>
        </div>
        <a class="btn-primary el-play" id="el-play" href="#">
          <svg width="14" height="14" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M3.5 2.3a.8.8 0 0 1 1.2-.7l9 5.7a.8.8 0 0 1 0 1.4l-9 5.7a.8.8 0 0 1-1.2-.7V2.3Z"/></svg>
          Play this engine
        </a>
      </div>
    </div>
  `;

  const tabs = Array.from(host.querySelectorAll('.el-tab'));
  const imgs = Array.from(host.querySelectorAll('.el-img'));
  const badge = host.querySelector('#el-badge');
  const title = host.querySelector('#el-title');
  const desc = host.querySelector('#el-desc');
  const mech = host.querySelector('#el-mech');
  const play = host.querySelector('#el-play');
  const info = host.querySelector('#el-info');
  const stage = host.querySelector('#el-stage');

  let current = -1;
  let front = 0;

  function paint(i) {
    const item = V6_ENGINES[i];
    if (!item) return;

    badge.textContent = item.era;
    title.textContent = item.title;
    desc.textContent = item.desc;
    mech.textContent = item.mechanic;
    play.href = item.href;
    play.setAttribute('aria-label', `Play ${item.title}`);
    stage.setAttribute('aria-labelledby', `el-tab-${i}`);

    /* crossfade engine preview */
    const next = imgs[front ^ 1];
    const url = `${item.thumb}?v=${ASSET_VER}`;
    let revealed = false;
    const reveal = () => {
      if (revealed) return;
      revealed = true;
      imgs[front].classList.remove('is-current');
      next.classList.add('is-current');
      front ^= 1;
    };
    next.onload = reveal;
    next.onerror = reveal;
    if (next.getAttribute('src') !== url) {
      next.src = url;
      if (next.complete && next.naturalWidth > 0) reveal();
    } else {
      reveal();
    }

    /* re-trigger the staggered text entrance */
    info.classList.remove('is-swapping');
    void info.offsetWidth;
    info.classList.add('is-swapping');
  }

  function select(i, focusTab) {
    if (i === current) return;
    current = i;
    tabs.forEach((tab, k) => {
      const on = k === i;
      tab.classList.toggle('is-active', on);
      tab.setAttribute('aria-selected', String(on));
      tab.tabIndex = on ? 0 : -1;
    });
    paint(i);
    if (focusTab) tabs[i].focus();
  }

  tabs.forEach((tab, i) => {
    tab.addEventListener('click', () => select(i));
    tab.addEventListener('keydown', (e) => {
      let next = -1;
      if (e.key === 'ArrowDown' || e.key === 'ArrowRight') next = (i + 1) % tabs.length;
      else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') next = (i - 1 + tabs.length) % tabs.length;
      else if (e.key === 'Home') next = 0;
      else if (e.key === 'End') next = tabs.length - 1;
      if (next >= 0) {
        e.preventDefault();
        select(next, true);
      }
    });
  });

  select(0);
}

// Mount Hero + Grids
const heroMedia = document.getElementById('hero-media');
if (heroMedia) {
  const hv = createLoopVideo('./clips/v5.mp4', './thumbs/v5.jpg');
  heroMedia.appendChild(hv);
  safePlay(hv);
}

const gEngines = document.getElementById('grid-engines');
if (gEngines) buildEngineLab(gEngines);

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
  const podium = document.getElementById('home-lb-podium');
  if (!wrap) return;
  const rows = filterScores(lbPeriod, lbLevel);
  if (!rows.length) {
    if (podium) podium.innerHTML = '';
    wrap.innerHTML = `<div class="hlb-row"><span class="hlb-rank">—</span><span class="hlb-name">${loading ? 'Loading global highscores...' : 'No scores yet for this filter — play a mission!'}</span><span class="hlb-lvl"></span><span class="hlb-grade">-</span><span class="hlb-pts">0</span></div>`;
    return;
  }

  const hasPodium = !!podium;
  const top = hasPodium ? rows.slice(0, 3) : [];
  const rest = hasPodium ? rows.slice(3) : rows;

  if (hasPodium) {
    /* 2nd | 1st | 3rd podium order on desktop, 1st first on mobile (CSS order) */
    const order = [top[1], top[0], top[2]].filter(Boolean);
    podium.innerHTML = order.map((r) => {
      const rank = top.indexOf(r) + 1;
      const tag = rank === 1 ? 'CHAMPION' : rank === 2 ? 'RUNNER-UP' : 'THIRD';
      return `
        <div class="podium-card p${rank}">
          <span class="podium-rank">#${rank} · ${tag}</span>
          <span class="podium-name">${escapeHtml(r.name)}</span>
          <span class="podium-meta">${levelLabel(r.level)} · ${r.destruction}%</span>
          <span class="podium-pts">${r.score.toLocaleString()}</span>
          <span class="podium-grade">${escapeHtml(r.grade)}</span>
        </div>`;
    }).join('');
  }

  const startRank = hasPodium ? 4 : 1;
  wrap.innerHTML = rest.map((r, i) => `
    <div class="hlb-row">
      <span class="hlb-rank">#${i + startRank}</span>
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

// Performance-improved Autoplay
allVideos.forEach((v) => safePlay(v));
if ('IntersectionObserver' in window) {
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) if (e.isIntersecting) safePlay(e.target);
  }, { rootMargin: '160px' });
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

// Smooth scroll for anchor links
document.querySelectorAll('a[href^="#"]').forEach(anchor => {
  anchor.addEventListener('click', function (e) {
    const href = this.getAttribute('href');
    if (!href || href.length < 2) return;
    const target = document.querySelector(href);
    if (target) {
      e.preventDefault();
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  });
});

// Sticky header on scroll
const header = document.querySelector('.site-header');
let ticking = false;
function updateHeader() {
  if (!header) return;
  if (window.scrollY > 40) {
    header.classList.add('scrolled');
  } else {
    header.classList.remove('scrolled');
  }
  ticking = false;
}
window.addEventListener('scroll', () => {
  if (!ticking) {
    window.requestAnimationFrame(updateHeader);
    ticking = true;
  }
});

// Trailer modal (Watch Trailer button → multi-clip lightbox reel)
(() => {
  const modal = document.getElementById('trailer-modal');
  const video = document.getElementById('trailer-video');
  const titleEl = document.getElementById('trailer-title');
  const countEl = document.getElementById('trailer-count');
  if (!modal || !video) return;

  const CLIPS = [
    { src: './clips/v5.mp4', title: 'Hammershus · Level 1' },
    { src: './clips/folkemodet.mp4', title: 'Folkemødet · Level 2' },
    { src: './clips/boss.mp4', title: 'Krøllebølle · Boss' },
    { src: './clips/v4.mp4', title: 'V4 · Ultimate Sandbox' },
    { src: './clips/v3.mp4', title: 'V3 · HDR & PBR' },
    { src: './clips/v2.mp4', title: 'V2 · 100× Upgrade' },
    { src: './clips/minecraft.mp4', title: 'Minecraft TNT · Bonus mode' },
    { src: './clips/cod.mp4', title: 'AC-130 Gunship · Bonus mode' },
    { src: './clips/gameboy.mp4', title: 'Game Boy · Bonus mode' },
    { src: './clips/v1.mp4', title: 'V1 · First prototype' },
  ];

  let idx = 0;
  let returnFocus = null;

  function paint() {
    if (titleEl) titleEl.textContent = CLIPS[idx].title;
    if (countEl) {
      countEl.textContent = `${String(idx + 1).padStart(2, '0')} / ${String(CLIPS.length).padStart(2, '0')}`;
    }
  }

  function playClip(i) {
    idx = (i + CLIPS.length) % CLIPS.length;
    paint();
    video.src = CLIPS[idx].src;
    const p = video.play();
    if (p && typeof p.catch === 'function') p.catch(() => {});
  }

  function openTrailer() {
    returnFocus = document.activeElement;
    modal.hidden = false;
    document.body.classList.add('modal-open');
    playClip(0);
    const closeBtn = modal.querySelector('.trailer-close');
    if (closeBtn) closeBtn.focus();
  }

  function closeTrailer() {
    if (modal.hidden) return;
    video.pause();
    modal.hidden = true;
    document.body.classList.remove('modal-open');
    if (returnFocus && typeof returnFocus.focus === 'function') returnFocus.focus();
  }

  video.addEventListener('ended', () => {
    if (!modal.hidden) playClip(idx + 1);
  });

  document.querySelectorAll('[data-trailer]').forEach((el) => {
    el.addEventListener('click', openTrailer);
  });
  document.querySelectorAll('[data-trailer-close]').forEach((el) => {
    el.addEventListener('click', closeTrailer);
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !modal.hidden) closeTrailer();
  });
  modal.addEventListener('keydown', (e) => {
    if (e.key !== 'Tab' || modal.hidden) return;
    const focusables = modal.querySelectorAll('button, video, [href], [tabindex]:not([tabindex="-1"])');
    if (!focusables.length) return;
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  });
})();
