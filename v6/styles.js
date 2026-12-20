import * as THREE from 'three';

// Playable Game-Style Overhaul Engine for V4
// Transforms shaders (pixelation, color quantization, CRT/VHS scanlines, Game Boy 4-shade LCD,
// Synthwave wireframe grid ocean), lighting/sky, HUD overlays, mechanics & audio per classic/modern game!

export const GAME_STYLES = {
  ultimate: {
    id: 'ultimate',
    nameDa: 'Ultimativ Sandkasse',
    nameEn: 'Ultimate Sandbox',
    era: '2026',
    badge: 'V4 · ULTIMATE',
    shader: { pixelSize: 1.0, mode: 0, scanlines: 0.0, contrast: 1.08, saturation: 1.16, bloomStrength: 0.24 },
    audioMode: 'modern',
    speedMult: 1.0,
    blastMult: 1.0,
  },
  wolf3d: {
    id: 'wolf3d',
    nameDa: 'Wolfenstein 3D',
    nameEn: 'Wolfenstein 3D',
    era: '1992',
    badge: 'WOLF 3D · 1992',
    shader: { pixelSize: 1.0, mode: 1, scanlines: 0.08, contrast: 1.18, saturation: 1.28, bloomStrength: 0.14 },
    skyTop: 0x383838,
    skyMid: 0x4c4c4c,
    skyHorizon: 0x707070,
    fogColor: 0x505050,
    fogDensity: 0.00085,
    waterDeep: 0x002888,
    waterShallow: 0x0050cc,
    sunColor: 0xffffff,
    sunIntensity: 2.8,
    audioMode: 'retro',
    speedMult: 1.05,
    blastMult: 1.0,
    hudClass: 'skin-wolf3d',
  },
  quake: {
    id: 'quake',
    nameDa: 'Quake',
    nameEn: 'Quake',
    era: '1996',
    badge: 'QUAKE · 1996',
    shader: { pixelSize: 1.0, mode: 2, scanlines: 0.04, contrast: 1.24, saturation: 0.76, bloomStrength: 0.36 },
    skyTop: 0x261a24,
    skyMid: 0x4a3428,
    skyHorizon: 0x735238,
    fogColor: 0x453125,
    fogDensity: 0.00115,
    waterDeep: 0x1a1c14,
    waterShallow: 0x3b3522,
    sunColor: 0xffb36b,
    sunIntensity: 2.4,
    audioMode: 'quake',
    speedMult: 1.32, // Fast Quake rocket-arena pacing!
    blastMult: 1.35,
    hudClass: 'skin-quake',
  },
  cs16: {
    id: 'cs16',
    nameDa: 'Counter-Strike 1.6',
    nameEn: 'Counter-Strike 1.6',
    era: '2000',
    badge: 'CS 1.6 · de_hammershus',
    shader: { pixelSize: 1.0, mode: 0, scanlines: 0.0, contrast: 1.1, saturation: 0.95, bloomStrength: 0.12 },
    skyTop: 0x5c8ab5,
    skyMid: 0x9bb8cf,
    skyHorizon: 0xdccbb2,
    fogColor: 0xc9beaa,
    fogDensity: 0.00062,
    waterDeep: 0x2a4f66,
    waterShallow: 0x4b7485,
    sunColor: 0xfff0d4,
    sunIntensity: 2.6,
    audioMode: 'modern',
    speedMult: 1.0,
    blastMult: 1.1,
    hudClass: 'skin-cs16',
  },
  cs2: {
    id: 'cs2',
    nameDa: 'Counter-Strike 2',
    nameEn: 'Counter-Strike 2',
    era: 'Source 2',
    badge: 'CS2 · SOURCE 2',
    shader: { pixelSize: 1.0, mode: 0, scanlines: 0.0, contrast: 1.09, saturation: 1.12, bloomStrength: 0.42 },
    skyTop: 0x1d68b8,
    skyMid: 0x67b2ea,
    skyHorizon: 0xfef0d5,
    fogColor: 0xdcebf7,
    fogDensity: 0.00042,
    waterDeep: 0x0b4c73,
    waterShallow: 0x2299b0,
    sunColor: 0xfff8e7,
    sunIntensity: 3.6,
    audioMode: 'modern',
    speedMult: 1.05,
    blastMult: 1.15,
    hudClass: 'skin-cs2',
  },
  cod: {
    id: 'cod',
    nameDa: 'Call of Duty',
    nameEn: 'Call of Duty',
    era: 'Modern Warfare',
    badge: 'COD · KILLSTREAK',
    shader: { pixelSize: 1.0, mode: 3, scanlines: 0.04, contrast: 1.2, saturation: 0.84, bloomStrength: 0.52 },
    skyTop: 0x1a2634,
    skyMid: 0x586978,
    skyHorizon: 0xd4b28c,
    fogColor: 0x8f9088,
    fogDensity: 0.00078,
    waterDeep: 0x0e1f2b,
    waterShallow: 0x243f4d,
    sunColor: 0xffd5a6,
    sunIntensity: 3.2,
    audioMode: 'cod',
    speedMult: 1.12,
    blastMult: 1.45,
    hudClass: 'skin-cod',
  },
  minecraft: {
    id: 'minecraft',
    nameDa: 'Minecraft Voxel',
    nameEn: 'Minecraft Voxel',
    era: 'Sandbox',
    badge: 'MINECRAFT · VOXEL',
    shader: { pixelSize: 1.0, mode: 0, scanlines: 0.0, contrast: 1.08, saturation: 1.32, bloomStrength: 0.18 },
    skyTop: 0x5596ff,
    skyMid: 0x88baff,
    skyHorizon: 0xcce4ff,
    fogColor: 0xb8d8ff,
    fogDensity: 0.0005,
    waterDeep: 0x1a4fd6,
    waterShallow: 0x2f79f5,
    sunColor: 0xffffff,
    sunIntensity: 3.0,
    audioMode: 'retro',
    speedMult: 0.95,
    blastMult: 1.15,
    hudClass: 'skin-minecraft',
  },
  synthwave: {
    id: 'synthwave',
    nameDa: 'Vice City / Synthwave',
    nameEn: 'Vice City / Synthwave',
    era: '1986 Neon',
    badge: 'OUTRUN · 1986',
    shader: { pixelSize: 1.0, mode: 4, scanlines: 0.22, contrast: 1.18, saturation: 1.45, bloomStrength: 0.88 },
    skyTop: 0x0b0524,
    skyMid: 0x4c1169,
    skyHorizon: 0xff2e93,
    fogColor: 0x3b0c54,
    fogDensity: 0.00072,
    waterDeep: 0x09041c,
    waterShallow: 0x1d0b42,
    sunColor: 0xff47b5,
    sunIntensity: 3.3,
    neonGrid: true,
    audioMode: 'synthwave',
    speedMult: 1.18,
    blastMult: 1.25,
    hudClass: 'skin-synthwave',
  },
  gameboy: {
    id: 'gameboy',
    nameDa: 'Game Boy (1989)',
    nameEn: 'Game Boy (1989)',
    era: 'DMG-01',
    badge: 'GAME BOY · 1989',
    shader: { pixelSize: 1.0, mode: 5, scanlines: 0.1, contrast: 1.2, saturation: 0.0, bloomStrength: 0.05 },
    skyTop: 0x9bbc0f,
    skyMid: 0x8bac0f,
    skyHorizon: 0x9bbc0f,
    fogColor: 0x8bac0f,
    fogDensity: 0.0006,
    waterDeep: 0x306230,
    waterShallow: 0x8bac0f,
    sunColor: 0x9bbc0f,
    sunIntensity: 2.8,
    audioMode: 'retro',
    speedMult: 0.95,
    blastMult: 1.0,
    hudClass: 'skin-gameboy',
  },
};

export function getActiveStyleId() {
  const p = new URLSearchParams(window.location.search).get('style');
  return p && GAME_STYLES[p] ? p : 'ultimate';
}

// Inject style-specific world overrides (sky, sea, fog, Synthwave neon grid, Minecraft square sun)
export function applyStyleToWorld(styleId, scene, world, bloomPass, cinematicPass) {
  const cfg = GAME_STYLES[styleId] || GAME_STYLES.ultimate;

  if (cfg.hudClass) {
    document.body.classList.add(cfg.hudClass);
  }
  document.body.dataset.style = cfg.id;

  // Update post-processing shader uniforms
  bloomPass.strength = cfg.shader.bloomStrength;
  cinematicPass.uniforms.uPixelSize.value = cfg.shader.pixelSize;
  cinematicPass.uniforms.uStyleMode.value = cfg.shader.mode;
  cinematicPass.uniforms.uScanlines.value = cfg.shader.scanlines;
  cinematicPass.uniforms.uContrast.value = cfg.shader.contrast;
  cinematicPass.uniforms.uSaturation.value = cfg.shader.saturation;

  if (styleId === 'ultimate') {
    if (world.sky) world.sky.mesh.visible = false;
    return cfg;
  }

  // Retro / stylized skins use the procedural sky dome instead of HDRI skies
  if (world.sky) world.sky.mesh.visible = true;

  // Override sky, fog, sun & Baltic Sea palette cleanly
  const skyTop = new THREE.Color(cfg.skyTop);
  const skyMid = new THREE.Color(cfg.skyMid);
  const skyHorizon = new THREE.Color(cfg.skyHorizon);
  const fogCol = new THREE.Color(cfg.fogColor);
  const sunCol = new THREE.Color(cfg.sunColor);

  world.sky.uniforms.uTopColor.value.copy(skyTop);
  world.sky.uniforms.uMidColor.value.copy(skyMid);
  world.sky.uniforms.uHorizonColor.value.copy(skyHorizon);
  world.sky.uniforms.uSunColor.value.copy(sunCol);

  world.sunLight.color.copy(sunCol);
  world.sunLight.intensity = cfg.sunIntensity;
  world.hemiLight.color.copy(skyMid);

  scene.fog = new THREE.FogExp2(fogCol.getHex(), cfg.fogDensity);

  world.sea.uniforms.uDeepColor.value.setHex(cfg.waterDeep);
  world.sea.uniforms.uShallowColor.value.setHex(cfg.waterShallow);
  world.sea.uniforms.uSkyColor.value.copy(skyMid);
  world.sea.uniforms.uHorizonColor.value.copy(skyHorizon);
  world.sea.uniforms.uFogColor.value.copy(fogCol);
  world.sea.uniforms.uFogDensity.value = cfg.fogDensity;
  world.sea.uniforms.uSunColor.value.copy(sunCol);

  // Special 3D scene additions for Synthwave & Minecraft!
  if (cfg.neonGrid) {
    // Glowing cyan/magenta Synthwave laser grid hovering right over the Baltic Sea!
    const grid = new THREE.GridHelper(2400, 96, 0x00f5ff, 0xff2e93);
    grid.position.y = 1.1;
    grid.material.transparent = true;
    grid.material.opacity = 0.42;
    scene.add(grid);

    // Giant Outrun striped neon sun on the horizon!
    const sunC = document.createElement('canvas');
    sunC.width = 256;
    sunC.height = 256;
    const sctx = sunC.getContext('2d');
    const sg = sctx.createLinearGradient(0, 0, 0, 256);
    sg.addColorStop(0, '#fff04d');
    sg.addColorStop(0.5, '#ff4791');
    sg.addColorStop(1, '#9b1cff');
    sctx.fillStyle = sg;
    sctx.beginPath();
    sctx.arc(128, 128, 120, 0, Math.PI * 2);
    sctx.fill();
    // Classic retro horizon slices
    sctx.globalCompositeOperation = 'destination-out';
    for (let y = 140; y < 250; y += 18) {
      sctx.fillRect(0, y, 256, 5 + (y - 140) * 0.08);
    }
    const sunTex = new THREE.CanvasTexture(sunC);
    sunTex.colorSpace = THREE.SRGBColorSpace;
    const outrunSun = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: sunTex, transparent: true, fog: false, depthWrite: false })
    );
    outrunSun.position.set(-850, 210, -340);
    outrunSun.scale.set(360, 360, 1);
    scene.add(outrunSun);
    world.sunFlare.visible = false;
  }

  if (styleId === 'minecraft') {
    // Classic bright yellow square Minecraft sun!
    const sqSun = new THREE.Mesh(
      new THREE.BoxGeometry(110, 110, 110),
      new THREE.MeshBasicMaterial({ color: 0xfff9c4, fog: false })
    );
    sqSun.position.set(-760, 360, -340);
    scene.add(sqSun);
    world.sunFlare.visible = false;
    world.godRays.forEach((gr) => (gr.visible = false));
  }

  if (styleId === 'gameboy' || styleId === 'wolf3d' || styleId === 'quake') {
    world.godRays.forEach((gr) => (gr.visible = false));
    world.sunFlare.visible = false;
  }

  return cfg;
}

// Create Authentic Game-Specific HUD Elements (CS 1.6 green HUD + killfeed, CoD hitmarker + compass + XP,
// Wolf3D VGA status bar with animated pilot face, Quake gothic bar, Minecraft hotbar, Game Boy LCD bezel)
export function initStyleHUD(styleId) {
  const mount = document.getElementById('style-hud');
  if (!mount) return { onHit() {}, onUpdate() {} };

  mount.innerHTML = '';

  if (styleId === 'cod') {
    mount.innerHTML = `
      <div class="cod-compass">NW · 315 · N · <b>HAMMERSHUS 005</b> · NE · 045 · E</div>
      <div id="cod-hitmarker" class="cod-hitmarker">✕</div>
      <div id="cod-xp-feed" class="cod-xp-feed"></div>
      <div id="cod-radio" class="cod-radio hidden">OVERLORD: Direct hit on Hammershus — good effect on target.</div>
    `;
    let hmTimer = null;
    return {
      onHit(points, label) {
        const hm = document.getElementById('cod-hitmarker');
        if (hm) {
          hm.classList.add('show');
          clearTimeout(hmTimer);
          hmTimer = setTimeout(() => hm.classList.remove('show'), 180);
        }
        const feed = document.getElementById('cod-xp-feed');
        if (feed) {
          const item = document.createElement('div');
          item.className = 'cod-xp-item';
          item.textContent = `+${points} ${label}`;
          feed.appendChild(item);
          setTimeout(() => item.remove(), 1900);
        }
      },
      onCrash() {
        const r = document.getElementById('cod-radio');
        if (r) {
          r.classList.remove('hidden');
          setTimeout(() => r.classList.add('hidden'), 5000);
        }
      },
      onUpdate() {},
    };
  }

  if (styleId === 'cs16') {
    mount.innerHTML = `
      <div class="cs16-top-map">de_hammershus · 01:55</div>
      <div id="cs16-killfeed" class="cs16-killfeed"></div>
      <div class="cs16-bottom">
        <span class="cs16-stat">✚ 100</span>
        <span class="cs16-stat">🛡 100</span>
        <span class="cs16-money">$16000</span>
      </div>
    `;
    return {
      onHit(_pts, label) {
        const kf = document.getElementById('cs16-killfeed');
        if (!kf) return;
        const row = document.createElement('div');
        row.className = 'cs16-kill';
        row.innerHTML = `<span class="cs-ct">Pilot</span> ✈️ <span class="cs-t">${label}</span>`;
        kf.appendChild(row);
        setTimeout(() => row.remove(), 3500);
      },
      onCrash() {
        const kf = document.getElementById('cs16-killfeed');
        if (!kf) return;
        const row = document.createElement('div');
        row.className = 'cs16-kill cs16-win';
        row.textContent = 'HAMMERSHUS HAS BEEN PLANTED & DETONATED';
        kf.appendChild(row);
        setTimeout(() => row.remove(), 4500);
      },
      onUpdate() {},
    };
  }

  if (styleId === 'cs2') {
    mount.innerHTML = `
      <div class="cs2-top-bar"><span>DE_HAMMERSHUS</span><b>SOURCE 2</b></div>
      <div id="cs16-killfeed" class="cs16-killfeed cs2-killfeed"></div>
      <div class="cs2-bottom-card">
        <div class="cs2-hp"><span>HP</span><strong>100</strong></div>
        <div class="cs2-ammo"><span>ROCKETS</span><strong>∞</strong></div>
      </div>
    `;
    return {
      onHit(_pts, label) {
        const kf = document.getElementById('cs16-killfeed');
        if (!kf) return;
        const row = document.createElement('div');
        row.className = 'cs2-kill';
        row.innerHTML = `<b>Pilot</b> 🚀 <span>${label}</span>`;
        kf.appendChild(row);
        setTimeout(() => row.remove(), 3200);
      },
      onCrash() {},
      onUpdate() {},
    };
  }

  if (styleId === 'wolf3d') {
    mount.innerHTML = `
      <div class="wolf-bar">
        <div class="wolf-cell"><small>FLOOR</small><strong>0</strong></div>
        <div class="wolf-cell"><small>SCORE</small><strong id="wolf-score">000000</strong></div>
        <div class="wolf-face" id="wolf-face">😎</div>
        <div class="wolf-cell"><small>HEALTH</small><strong>100%</strong></div>
        <div class="wolf-cell"><small>AMMO</small><strong>99</strong></div>
      </div>
    `;
    let score = 0;
    return {
      onHit(pts) {
        score += pts;
        const sc = document.getElementById('wolf-score');
        if (sc) sc.textContent = String(score).padStart(6, '0');
        const face = document.getElementById('wolf-face');
        if (face) {
          face.textContent = '😈';
          setTimeout(() => (face.textContent = '😎'), 600);
        }
      },
      onCrash() {
        const face = document.getElementById('wolf-face');
        if (face) face.textContent = '🤯';
      },
      onUpdate(boosting) {
        const face = document.getElementById('wolf-face');
        if (face && face.textContent !== '😈' && face.textContent !== '🤯') {
          face.textContent = boosting ? '😤' : '😎';
        }
      },
    };
  }

  if (styleId === 'quake') {
    mount.innerHTML = `
      <div class="quake-bar">
        <div class="quake-cell"><span>ARMOR</span><strong>200</strong></div>
        <div class="quake-cell quake-face">👹</div>
        <div class="quake-cell"><span>HEALTH</span><strong>100</strong></div>
        <div class="quake-cell"><span>ROCKETS</span><strong>∞</strong></div>
      </div>
    `;
    return { onHit() {}, onCrash() {}, onUpdate() {} };
  }

  if (styleId === 'minecraft') {
    mount.innerHTML = `
      <div class="mc-hud">
        <div class="mc-hearts">❤️❤️❤️❤️❤️❤️❤️❤️❤️❤️</div>
        <div class="mc-hotbar">
          <div class="mc-slot active">✈️</div>
          <div class="mc-slot">🧨</div>
          <div class="mc-slot">🚀</div>
          <div class="mc-slot">🪂</div>
          <div class="mc-slot">🧱</div>
        </div>
      </div>
    `;
    return { onHit() {}, onCrash() {}, onUpdate() {} };
  }

  if (styleId === 'gameboy') {
    mount.innerHTML = `
      <div class="gb-frame">
        <div class="gb-tag">DOT MATRIX WITH STEREO SOUND · HAMMERSHUS DMG-01</div>
      </div>
    `;
    return { onHit() {}, onCrash() {}, onUpdate() {} };
  }

  if (styleId === 'synthwave') {
    mount.innerHTML = `
      <div class="synth-badge">BORNHOLM VICE · 1986</div>
    `;
    return { onHit() {}, onCrash() {}, onUpdate() {} };
  }

  return { onHit() {}, onCrash() {}, onUpdate() {} };
}
