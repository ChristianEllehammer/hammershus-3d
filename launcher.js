import { filterScores, levelLabel } from './v5/leaderboard.js?v=14';

const ASSET_VER = '14';

const CAMPAIGN = [
  {
    id: 'v5',
    era: 'LEVEL 1 · HAMMERSHUS',
    isNew: true,
    featured: true,
    title: 'Hammershus Fortress',
    desc: '74m granite cliff ruin with Homing Missiles (6-shot cooldown), 5× Carpet Bombs, Bornholmslinjen Ferry, Ceramics Studio, and active AA Flak.',
    mechanic: 'Pitch Ladder · Flak · Ferry',
    href: './v5/',
    clip: './clips/v5.mp4',
    thumb: './thumbs/v5.jpg',
  },
  {
    id: 'folkemodet',
    era: 'LEVEL 2 · ALLINGE HARBOUR',
    isNew: true,
    featured: true,
    title: 'Folkemødet Festival',
    desc: 'Bright June harbour festival in Allinge: Domen geodesic dome, glowing Folkemødet arch, Main Stage, 20 tents, 14 docked ships, Røgeri, and sky balloons.',
    mechanic: 'Domen · Ships · Balloons',
    href: './v5/?map=folkemodet',
    clip: './clips/folkemodet.mp4',
    thumb: './thumbs/folkemodet.jpg',
  },
  {
    id: 'boss',
    era: '👑 LEVEL 3 · SECRET BOSS',
    isNew: true,
    featured: true,
    title: 'Krøllebølle Boss',
    desc: 'Colossal 65m Bornholm troll hurling flaming granite boulders. Hit his glowing belly & curly tail for 2× critical damage!',
    mechanic: 'Boss HP · 2× Crit · Boulders',
    href: './v5/?map=boss',
    clip: './clips/boss.mp4',
    thumb: './thumbs/boss.jpg',
  },
];

const BONUS_MODES = [
  {
    id: 'gameboy',
    era: '1989 · DMG-01',
    title: 'Game Boy Edition',
    desc: 'Authentic 160×144 4-shade olive LCD side-scroller inside a playable handheld shell with 8-bit square-wave synth.',
    mechanic: 'Pixel Bomber · 8-Bit Audio',
    href: './games/gameboy/',
    clip: './clips/gameboy.mp4',
    thumb: './thumbs/gameboy.jpg',
  },
  {
    id: 'minecraft',
    era: 'VOXEL · TNT',
    title: 'Minecraft Voxel',
    desc: 'Block-by-block voxel Hammershus with 16×16 pixel textures, creative flight, chain-reaction TNT, and a Nuclear TNT crater.',
    mechanic: 'Creative Fly · Nuclear TNT',
    href: './games/minecraft/',
    clip: './clips/minecraft.mp4',
    thumb: './thumbs/minecraft.jpg',
  },
  {
    id: 'cod',
    era: 'AC-130 · FLIR',
    title: 'AC-130 Thermal Gunship',
    desc: 'Orbit 235m above Hammershus in WHOT/BHOT thermal optics with 1×/1.8×/3× zoom, 105mm Howitzer, 40mm Bofors, and Tactical Nuke.',
    mechanic: 'FLIR Zoom · Tactical Nuke',
    href: './games/cod/',
    clip: './clips/cod.mp4',
    thumb: './thumbs/cod.jpg',
  },
];

const EVOLUTION = [
  {
    id: 'v4',
    era: 'V4 · SANDBOX',
    title: 'Ultimate Sandbox',
    desc: 'Triplanar cliffs, 5-arch viaduct, Hammerhavn harbor, F-22 Mach 1, missiles & GTA Eject.',
    mechanic: 'Mach 1 · Eject',
    href: './v4/',
    clip: './clips/v4.mp4',
    thumb: './thumbs/v4.jpg',
  },
  {
    id: 'v3',
    era: 'V3 · PBR',
    title: 'HDR & PBR Pass',
    desc: 'Sobel normal maps, ACES HDR UnrealBloom, PMREM sky reflections & rubble physics.',
    mechanic: 'PBR · Bloom',
    href: './v3/',
    clip: './clips/v3.mp4',
    thumb: './thumbs/v3.jpg',
  },
  {
    id: 'v2',
    era: 'V2 · 100×',
    title: '100× Upgrade',
    desc: 'GLSL waves, 3 aircraft, cockpit cam, 3 weather presets, Dannebrog & lighthouse.',
    mechanic: '3 Planes · Weather',
    href: './v2/',
    clip: './clips/v2.mp4',
    thumb: './thumbs/v2.jpg',
  },
  {
    id: 'v1',
    era: 'V1 · ORIGIN',
    title: 'First Prototype',
    desc: 'The original zero-altitude Hammershus build: red-brick keep & raw demolition.',
    mechanic: 'Baseline',
    href: './v1/',
    clip: './clips/v1.mp4',
    thumb: './thumbs/v1.jpg',
  },
];

const CHANGELOG = [
  {
    ver: 'v5.3',
    tag: 'LATEST · POLISH & LEADERBOARD',
    latest: true,
    title: 'True 3D Horizon Pitch Ladder, High Score Leaderboard & Clean HUD',
    items: [
      'True 3D Horizon Pitch Ladder: The cyan 0° bar is now perspective-projected directly onto the real 3D ocean horizon across every pitch, bank, and camera mode.',
      'Zero-overlap mobile HUD: Boss HP bar, slim single-line toasts, compact reticle tags, and unobstructed Fullscreen (⛶) button (with Cinema mode fallback on iOS).',
      'Balanced flight speeds & tactical enemy beacons so Bornholmslinjen Ferry, Keramikerne, and red-beam AA Flak turrets are crystal-clear to spot and dodge.',
      'Upgraded Level 2 (Folkemødet): Bright June summer lighting, glowing harbour arch, colorful bunting flags, and bigger sky balloons.',
      'New skill-based scoring system (S/A/B/C rank) + Name Entry / Skip + live High Score Leaderboard (Today, This Week, This Month, All Time).',
      'Streamlined homepage: removed weaker FPS reskins to spotlight the 3-level campaign + 3 genuinely unique bonus engines.',
    ],
  },
  {
    ver: 'v5.2',
    tag: 'KRØLLEBØLLE & FLAK',
    title: 'Secret Boss Krøllebølle, Antiluftskyts & Touch Overhaul',
    items: [
      'Secret Boss Level 3: 65m Bornholm troll Krøllebølle with curly tail (2× crit), red hat, and thrown granite boulders.',
      'Added Bornholmslinjen Express Ferry, Keramikværksted studio, AA Flak resistance, 6-missile salvo cooldown, low-sensitivity joystick, and primary Missile + secondary Mach/Slow-Mo touch layout.',
    ],
  },
  {
    ver: 'v5.0 → v5.1',
    tag: 'FOLKEMØDET & V5 ENGINE',
    title: 'Level 2 Allinge Harbour, Homing Missiles & Configurable Y-Axis',
    items: [
      'Built Level 2 Folkemødet in Allinge (Domen, Main Stage, 20 tents, 14 docked ships, Røgeri, Kirke, balloons).',
      'Added Homing Missiles, 5× Carpet Bombs, Powder Keg chains, 1-tap Slow-Mo, and configurable Y-axis invert.',
    ],
  },
  {
    ver: 'v1.0 → v4.5',
    tag: 'FOUNDATION',
    title: 'From First Prototype to Standalone Engines',
    items: [
      'Built V1–V4 flight generations plus standalone Game Boy (1989), Minecraft Voxel TNT, and AC-130 Thermal Gunship editions.',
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
  stage.appendChild(createLoopVideo(item.clip, item.thumb));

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

const gCamp = document.getElementById('grid-campaign');
if (gCamp) CAMPAIGN.forEach((item) => gCamp.appendChild(buildCard(item)));

const gBonus = document.getElementById('grid-bonus');
if (gBonus) BONUS_MODES.forEach((item) => gBonus.appendChild(buildCard(item)));

const gEvo = document.getElementById('grid-evolution');
if (gEvo) EVOLUTION.forEach((item) => gEvo.appendChild(buildCard(item)));

// Mount Interactive High Score Leaderboard
let lbPeriod = 'today';
let lbLevel = 'all';
function renderHomeLeaderboard() {
  const wrap = document.getElementById('home-lb-rows');
  if (!wrap) return;
  const rows = filterScores(lbPeriod, lbLevel);
  if (!rows.length) {
    wrap.innerHTML = `<div class="hlb-row"><span class="hlb-rank">—</span><span class="hlb-name">No scores yet for this filter — play a mission!</span><span class="hlb-lvl"></span><span class="hlb-grade">-</span><span class="hlb-pts">0</span></div>`;
    return;
  }
  wrap.innerHTML = rows.map((r, i) => `
    <div class="hlb-row ${i === 0 ? 'top1' : ''}">
      <span class="hlb-rank">#${i + 1}</span>
      <span class="hlb-name">${r.name}</span>
      <span class="hlb-lvl">${levelLabel(r.level)} · ${r.destruction}%</span>
      <span class="hlb-grade">${r.grade}</span>
      <span class="hlb-pts">${r.score.toLocaleString()}</span>
    </div>
  `).join('');
}
renderHomeLeaderboard();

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
