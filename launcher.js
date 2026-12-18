(() => {
  const ASSET_VER = '12';

  const STANDALONE_GAMES = [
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
      id: 'wolf3d',
      era: '1992 · RAYCASTER',
      title: 'Wolfenstein 3D',
      desc: '320×200 2.5D DDA raycaster inside Hammershus with Bazooka & Rapid Chaingun, explosive TNT barrels, and VGA face HUD.',
      mechanic: 'Bazooka + Chaingun · Barrels',
      href: './games/wolf3d/',
      clip: './clips/wolf3d.mp4',
      thumb: './thumbs/wolf3d.jpg',
    },
    {
      id: 'cod',
      era: 'AC-130 · FLIR',
      title: 'Call of Duty: Gunship',
      desc: 'Thermal gunship with 1×/2×/3× optical zoom, 105mm Howitzer, 40mm Bofors, 25mm Gatling, and a Tactical Nuke killstreak.',
      mechanic: 'FLIR Zoom · Tactical Nuke',
      href: './games/cod/',
      clip: './clips/cod.mp4',
      thumb: './thumbs/cod.jpg',
    },
    {
      id: 'cs16',
      era: '1999 · GOLDSRC',
      title: 'Counter-Strike 1.6',
      desc: 'Rush across Slotsbroen into Bombsite A with AK-47, bouncing HE grenades, live killfeed, and C4 plant on Manteltårnet.',
      mechanic: 'AK-47 · HE Nade · C4 Plant',
      href: './games/cs/',
      clip: './clips/cs16.mp4',
      thumb: './thumbs/cs16.jpg',
    },
    {
      id: 'cs2',
      era: '2023 · SOURCE 2',
      title: 'Counter-Strike 2',
      desc: 'Bright sunlit Source 2 lighting, crisp cyan crosshair, modern HUD, bouncing HE grenades, and high-blast C4 demolition.',
      mechanic: 'Source 2 · Killfeed · C4',
      href: './games/cs/?ver=cs2',
      clip: './clips/cs2.mp4',
      thumb: './thumbs/cs2.jpg',
    },
    {
      id: 'quake',
      era: '1996 · ID TECH 2',
      title: 'Quake Arena',
      desc: '90° FOV gothic fortress arena with working Rocket Jumping, air control, and a glowing blue Quad Damage (4×) rune.',
      mechanic: 'Rocket Jump · Quad Damage',
      href: './games/quake/',
      clip: './clips/quake.mp4',
      thumb: './thumbs/quake.jpg',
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
  ];

  const EVOLUTION = [
    {
      id: 'folkemodet',
      era: 'LVL 2 · ALLINGE HARBOUR',
      isNew: true,
      featured: true,
      title: 'Folkemødet (Map 2)',
      desc: 'Bornholm’s annual harbour festival: Domen geodesic dome, Kæmpestranden Main Stage, 20 tents, 14 docked ships, Røgeri, and sky balloons.',
      mechanic: 'Combo ×5 · Pyro · Balloons',
      href: './v5/?map=folkemodet',
      clip: './clips/folkemodet.mp4',
      thumb: './thumbs/folkemodet.jpg',
    },
    {
      id: 'v5',
      era: 'LVL 1 · V5 NEXT-GEN',
      isNew: true,
      featured: true,
      title: 'Hammershus Sunset (V5)',
      desc: 'Level 1 campaign: Homing wing missiles with 3D target-lock, 5× carpet bomb salvo, 1-tap Slow-Mo, and 8 chain-reaction powder kegs.',
      mechanic: 'Homing · Carpet 5× · Slow-Mo',
      href: './v5/',
      clip: './clips/v5.mp4',
      thumb: './thumbs/v5.jpg',
    },
    {
      id: 'v4',
      era: 'V4 · SANDBOX',
      title: 'Ultimate Sandbox',
      desc: 'Triplanar Bornholm cliffs, 5-arch viaduct, Hammerhavn harbor, F-22 Mach 1 vapor cone, missiles, and GTA Eject.',
      mechanic: 'Mach 1 · Eject · Missiles',
      href: './v4/',
      clip: './clips/v4.mp4',
      thumb: './thumbs/v4.jpg',
    },
    {
      id: 'v3',
      era: 'V3 · REALISM PASS',
      title: 'HDR & PBR Pass',
      desc: 'Procedural Sobel normal maps, ACES HDR UnrealBloom, PMREM sky reflections, and grounded rubble physics.',
      mechanic: 'PBR · HDR Bloom',
      href: './v3/',
      clip: './clips/v3.mp4',
      thumb: './thumbs/v3.jpg',
    },
    {
      id: 'v2',
      era: 'V2 · 100× UPGRADE',
      title: '100× Upgrade',
      desc: 'Added GLSL waves, 3 aircraft, cockpit cam, 3 weather presets, Dannebrog, and Hammerodde Lighthouse.',
      mechanic: '3 Aircraft · Weather',
      href: './v2/',
      clip: './clips/v2.mp4',
      thumb: './thumbs/v2.jpg',
    },
    {
      id: 'v1',
      era: 'V1 · FIRST SHOT',
      title: 'Original Prototype',
      desc: 'The first zero-altitude build: red-brick keep, simple ocean, and raw block destruction.',
      mechanic: 'Baseline Build',
      href: './v1/',
      clip: './clips/v1.mp4',
      thumb: './thumbs/v1.jpg',
    },
  ];

  let arcadeStats = {};
  try {
    arcadeStats = JSON.parse(localStorage.getItem('hammershus_arcade_stats') || '{}');
  } catch {}

  const allVideos = [];

  function safePlay(video) {
    video.muted = true;
    video.defaultMuted = true;
    const p = video.play();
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
    arrow.textContent = 'Launch →';
    meta.append(mech, arrow);

    body.append(title, desc, meta);
    a.append(stage, body);
    return a;
  }

  // Mount Hero Video (V5 Next-Gen Sunset)
  const heroMedia = document.getElementById('hero-media');
  if (heroMedia) {
    const hv = createLoopVideo('./clips/v5.mp4', './thumbs/v5.jpg');
    heroMedia.appendChild(hv);
    safePlay(hv);
  }

  const gamesGrid = document.getElementById('grid-games');
  if (gamesGrid) STANDALONE_GAMES.forEach((item) => gamesGrid.appendChild(buildCard(item)));

  const evoGrid = document.getElementById('grid-evolution');
  if (evoGrid) EVOLUTION.forEach((item) => evoGrid.appendChild(buildCard(item)));

  // Populate Live Arcade Tracker Bar
  const allIds = [...STANDALONE_GAMES, ...EVOLUTION].map((x) => x.id);
  let playedCount = 0, peakPct = 0, totalDKK = 0;
  for (const id of allIds) {
    const s = arcadeStats[id];
    if (s && s.plays > 0) {
      playedCount++;
      peakPct = Math.max(peakPct, s.bestPct || 0);
      totalDKK += s.bestDKK || 0;
    }
  }
  const elPlayed = document.getElementById('stat-played');
  const elPeak = document.getElementById('stat-peak');
  const elDkk = document.getElementById('stat-dkk');
  if (elPlayed) elPlayed.textContent = `${playedCount} / ${allIds.length}`;
  if (elPeak) elPeak.textContent = `${peakPct}%`;
  if (elDkk) elDkk.textContent = totalDKK >= 1e6 ? `${(totalDKK / 1e6).toFixed(1)}M KR.` : `${totalDKK.toLocaleString()} KR.`;

  // Category Filters
  const secGames = document.getElementById('editions');
  const secEvo = document.getElementById('evolution');
  document.querySelectorAll('.f-pill').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.f-pill').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      const f = btn.dataset.filter;
      secGames?.classList.toggle('is-hidden', f === 'evo');
      secEvo?.classList.toggle('is-hidden', f === 'games');
      allVideos.forEach((v) => { if (v.paused) safePlay(v); });
    });
  });

  // Random Edition launcher
  document.getElementById('btn-random')?.addEventListener('click', () => {
    const pool = [...STANDALONE_GAMES, ...EVOLUTION];
    const pick = pool[Math.floor(Math.random() * pool.length)];
    window.location.href = pick.href;
  });

  // Video Autoplay Enforcement
  allVideos.forEach((v) => safePlay(v));
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      for (const entry of entries) if (entry.isIntersecting) safePlay(entry.target);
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
})();
