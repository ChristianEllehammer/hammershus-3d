(() => {
  const ASSET_VER = '10';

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
      desc: 'True 320×200 2.5D DDA column raycaster inside Castle Hammershus with a centered pixel bazooka and VGA face bar.',
      mechanic: 'DDA Raycaster · Bazooka',
      href: './games/wolf3d/',
      clip: './clips/wolf3d.mp4',
      thumb: './thumbs/wolf3d.jpg',
    },
    {
      id: 'cod',
      era: 'AC-130 · FLIR',
      title: 'Call of Duty: Gunship',
      desc: 'Orbit 235m above the ruin in white-hot / black-hot thermal vision with 105mm Howitzer, 40mm Bofors, and 25mm Gatling.',
      mechanic: 'Thermal Shader · Hitmarkers',
      href: './games/cod/',
      clip: './clips/cod.mp4',
      thumb: './thumbs/cod.jpg',
    },
    {
      id: 'cs16',
      era: '1999 · GOLDSRC',
      title: 'Counter-Strike 1.6',
      desc: 'Run across Slotsbroen into Bombsite A with AK-47 & knife viewmodels, plant C4 on Manteltårnet, and sprint clear.',
      mechanic: 'de_hammershus · C4 Plant',
      href: './games/cs/',
      clip: './clips/cs16.mp4',
      thumb: './thumbs/cs16.jpg',
    },
    {
      id: 'cs2',
      era: '2023 · SOURCE 2',
      title: 'Counter-Strike 2',
      desc: 'Bright sunlit Source 2 lighting, crisp cyan crosshair, modern HUD, and high-blast C4 demolition on Bombsite A.',
      mechanic: 'Modern HUD · C4 Demolition',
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
      desc: 'Block-by-block voxel Hammershus built from 16×16 pixel textures. Mine bricks, fly, and trigger chain-reaction TNT craters.',
      mechanic: 'Creative Fly · Chain TNT',
      href: './games/minecraft/',
      clip: './clips/minecraft.mp4',
      thumb: './thumbs/minecraft.jpg',
    },
  ];

  const EVOLUTION = [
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
      id: 'v3',
      era: 'V3 · REALISM PASS',
      title: 'HDR & PBR Pass',
      desc: 'Procedural Sobel normal maps, ACES HDR UnrealBloom, PMREM sky reflections, and grounded rubble.',
      mechanic: 'PBR · HDR Bloom',
      href: './v3/',
      clip: './clips/v3.mp4',
      thumb: './thumbs/v3.jpg',
    },
    {
      id: 'v4',
      era: 'V4 · FLAGSHIP',
      title: 'Ultimate Sandbox',
      desc: 'Triplanar Bornholm cliffs, 5-arch viaduct, Hammerhavn harbor, F-22 Mach 1, missiles, and GTA Eject.',
      mechanic: 'Mach 1 · Eject · Missiles',
      href: './v4/',
      clip: './clips/v4.mp4',
      thumb: './thumbs/v4.jpg',
    },
  ];

  const allVideos = [];

  function safePlay(video) {
    video.muted = true;
    video.defaultMuted = true;
    const p = video.play();
    if (p && typeof p.catch === 'function') p.catch(() => {});
  }

  function createLoopVideo(clipPath, thumbPath, eager = false) {
    const v = document.createElement('video');
    v.muted = true;
    v.defaultMuted = true;
    v.loop = true;
    v.autoplay = true;
    v.playsInline = true;
    v.preload = eager ? 'auto' : 'auto';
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
    a.className = 'game-card';
    a.href = item.href;

    const stage = document.createElement('div');
    stage.className = 'card-stage';
    const video = createLoopVideo(item.clip, item.thumb);
    stage.appendChild(video);

    const era = document.createElement('span');
    era.className = 'era-pill';
    era.textContent = item.era;
    stage.appendChild(era);

    const chip = document.createElement('span');
    chip.className = 'play-chip';
    chip.textContent = '▶ PLAY';
    stage.appendChild(chip);

    const body = document.createElement('div');
    body.className = 'card-body';

    const top = document.createElement('div');
    top.className = 'card-top';
    const title = document.createElement('h3');
    title.className = 'card-title';
    title.textContent = item.title;
    top.appendChild(title);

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

    body.append(top, desc, meta);
    a.append(stage, body);
    return a;
  }

  // Mount Hero Video
  const heroMedia = document.getElementById('hero-media');
  if (heroMedia) {
    const hv = createLoopVideo('./clips/v4.mp4', './thumbs/v4.jpg', true);
    heroMedia.appendChild(hv);
    safePlay(hv);
  }

  // Mount Game Grids
  const gamesGrid = document.getElementById('grid-games');
  if (gamesGrid) {
    STANDALONE_GAMES.forEach((item) => gamesGrid.appendChild(buildCard(item)));
  }

  const evoGrid = document.getElementById('grid-evolution');
  if (evoGrid) {
    EVOLUTION.forEach((item) => evoGrid.appendChild(buildCard(item)));
  }

  // Kick playback for all videos now + when intersecting + on visibility/first gesture
  allVideos.forEach((v) => safePlay(v));

  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        const v = entry.target;
        if (entry.isIntersecting) safePlay(v);
      }
    }, { rootMargin: '120px' });
    allVideos.forEach((v) => io.observe(v));
  }

  const resumeAll = () => allVideos.forEach((v) => { if (v.paused) safePlay(v); });
  window.addEventListener('pointerdown', resumeAll, { once: true, passive: true });
  window.addEventListener('touchstart', resumeAll, { once: true, passive: true });
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) resumeAll();
  });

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
