import * as THREE from 'three';
import { SoundEngine } from './audio.js?v=6';

// ============================================================================
// Localization (DA / EN)
// ============================================================================
const I18N = {
  da: {
    noFloor: 'MIN HØJDE: INGEN',
    altLabel: 'HØJDE',
    spdLabel: 'FART',
    ruinLabel: 'HAMMERSHUS',
    autoDive: 'Sigt på borg',
    autoDiveTitle: 'Styr automatisk mod Hammershus',
    resetShort: 'Forfra',
    invertNormal: 'Normal',
    invertFlipped: 'Inverteret',
    hintKeys: 'WASD / Piletaster: Styr · Space/Shift: Turbo · R: Forfra',
    boost: 'TURBO',
    startSub:
      'Flyv lavt over Østersøen direkte mod Bornholms gamle borgruin — <strong>uden minimumshøjde</strong>. Ram Manteltårnet, ringmuren eller Slotsbroen og se Hammershus styrte i grus.',
    chip1: '✈️ Ingen minimumshøjde',
    chip2: '💥 Ødelæggelig borgruin',
    chip3: '📱 Mobil & computer',
    startBtn: 'Start flyvetur',
    controlsSummary: 'Computer: Piletaster / WASD + Space (turbo) · Telefon: Joystick + Turbo',
    impactSpeed: 'ANSLAGSFART',
    destruction: 'ØDELAGT',
    blocksFlung: 'STEN BLÆST VÆK',
    rebuildBtn: 'Genopbyg & flyv igen (R)',
    keepRubbleBtn: 'Flyv igen (behold ruiner)',
    hitBadge: '💥 DIREKTE TRÆFFER',
    hitTitleHuge: 'Hammershus er jævnet med jorden!',
    hitTitleMid: 'Fuldtræffer på Hammershus!',
    hitTitleSmall: 'Du ramte borgmuren!',
    hitDesc: 'Ingen minimumshøjde stod i vejen. Stenblokke fra middelalderborgen regner ned over klipperne og Østersøen.',
    cliffBadge: '🪨 KLIPPEKOLLISION',
    cliffTitle: 'Ramte Bornholms granitklipper!',
    cliffDesc: 'Tæt på! Sig lidt højere mod Manteltårnet eller tryk på "Sigt på borg".',
    seaBadge: '🌊 PLASK I ØSTERSØEN',
    seaTitle: 'Du dykkede ned i havet!',
    seaDesc: 'Lavtflyvning godkendt — men Hammershus ligger oppe på den 74 m høje klippe.',
    speedUnit: 'km/t',
  },
  en: {
    noFloor: 'MIN ALTITUDE: OFF',
    altLabel: 'ALTITUDE',
    spdLabel: 'SPEED',
    ruinLabel: 'HAMMERSHUS',
    autoDive: 'Aim at ruin',
    autoDiveTitle: 'Auto-steer straight toward Hammershus',
    resetShort: 'Reset',
    invertNormal: 'Normal',
    invertFlipped: 'Inverted',
    hintKeys: 'WASD / Arrows: Steer · Space/Shift: Boost · R: Reset',
    boost: 'BOOST',
    startSub:
      'Fly low across the Baltic Sea straight toward Bornholm’s medieval castle ruin — <strong>with zero minimum altitude</strong>. Slam into Manteltårnet, the ramparts or the stone bridge and watch it explode.',
    chip1: '✈️ No altitude limit',
    chip2: '💥 Destructible castle ruin',
    chip3: '📱 Mobile & desktop',
    startBtn: 'Start Flight',
    controlsSummary: 'Desktop: Arrows / WASD + Space (boost) · Mobile: Thumbstick + Boost',
    impactSpeed: 'IMPACT SPEED',
    destruction: 'DESTROYED',
    blocksFlung: 'STONES BLASTED',
    rebuildBtn: 'Rebuild & Fly Again (R)',
    keepRubbleBtn: 'Fly Again (Keep Ruins)',
    hitBadge: '💥 DIRECT HIT',
    hitTitleHuge: 'Hammershus obliterated!',
    hitTitleMid: 'Direct hit on Hammershus!',
    hitTitleSmall: 'Castle wall breached!',
    hitDesc: 'No altitude floor in sight. Medieval granite blocks tumble down the coastal cliffs into the Baltic Sea.',
    cliffBadge: '🪨 CLIFF IMPACT',
    cliffTitle: 'Crashed into the Bornholm cliffs!',
    cliffDesc: 'Close! Aim a little higher toward the central keep or tap "Aim at ruin".',
    seaBadge: '🌊 BALTIC SPLASH',
    seaTitle: 'Splashed into the Baltic Sea!',
    seaDesc: 'Low-altitude flight confirmed — Hammershus sits atop the 74 m granite cliff.',
    speedUnit: 'km/h',
  },
};

let lang = /^da\b/i.test(navigator.language || '') ? 'da' : 'en';
let invertY = (localStorage.getItem('hammershus_invertY') ?? 'true') === 'true';

function t(key) {
  return I18N[lang][key] || key;
}

function applyI18n() {
  document.documentElement.lang = lang;
  document.querySelectorAll('[data-i18n]').forEach((el) => {
    const key = el.getAttribute('data-i18n');
    if (I18N[lang][key] !== undefined) {
      el.innerHTML = I18N[lang][key];
    }
  });
  document.querySelectorAll('[data-i18n-title]').forEach((el) => {
    const key = el.getAttribute('data-i18n-title');
    if (I18N[lang][key] !== undefined) {
      el.title = I18N[lang][key];
    }
  });
  document.getElementById('btn-lang').textContent = lang === 'da' ? 'EN' : 'DA';
  document.getElementById('btn-lang-start').textContent = lang === 'da' ? 'English' : 'Dansk';
  document.getElementById('invert-state').textContent = invertY ? t('invertFlipped') : t('invertNormal');
}

// ============================================================================
// Procedural Textures (Zero external assets needed)
// ============================================================================
function createStoneTexture(baseHex, accentHex, mortarHex) {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d');

  ctx.fillStyle = mortarHex;
  ctx.fillRect(0, 0, 128, 128);

  const rows = 4;
  const rowH = 128 / rows;
  for (let r = 0; r < rows; r++) {
    const cols = 3 + (r % 2);
    const offset = (r % 2) * 18;
    const colW = 128 / cols;
    for (let col = -1; col <= cols; col++) {
      const x = col * colW + offset;
      const y = r * rowH;
      ctx.fillStyle = (r + col) % 3 === 0 ? accentHex : baseHex;
      ctx.fillRect(x + 2, y + 2, colW - 4, rowH - 4);

      // Stone speckle
      for (let s = 0; s < 14; s++) {
        ctx.fillStyle = s % 2 === 0 ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.12)';
        ctx.fillRect(
          x + 3 + Math.random() * Math.max(1, colW - 8),
          y + 3 + Math.random() * Math.max(1, rowH - 8),
          3,
          3
        );
      }
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createSkyTexture() {
  const c = document.createElement('canvas');
  c.width = 32;
  c.height = 256;
  const ctx = c.getContext('2d');
  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0.0, '#2a73b8');
  grad.addColorStop(0.45, '#6cb4e8');
  grad.addColorStop(0.78, '#c8e7fa');
  grad.addColorStop(0.93, '#fdecd2');
  grad.addColorStop(1.0, '#ffe4be');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 32, 256);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// ============================================================================
// Deterministic Northern Bornholm Terrain (Hammershus Headland + Coastline)
// ============================================================================
function hash2(x, z) {
  const n = Math.sin(x * 127.1 + z * 311.7) * 43758.5453123;
  return n - Math.floor(n);
}

function valueNoise(x, z) {
  const ix = Math.floor(x);
  const iz = Math.floor(z);
  const fx = x - ix;
  const fz = z - iz;
  const ux = fx * fx * (3 - 2 * fx);
  const uz = fz * fz * (3 - 2 * fz);
  const a = hash2(ix, iz);
  const b = hash2(ix + 1, iz);
  const c = hash2(ix, iz + 1);
  const d = hash2(ix + 1, iz + 1);
  return a + (b - a) * ux + (c - a) * uz + (a - b - c + d) * ux * uz;
}

function fbm(x, z) {
  let v = 0;
  let amp = 0.5;
  let freq = 1;
  for (let i = 0; i < 4; i++) {
    v += amp * (valueNoise(x * freq, z * freq) * 2 - 1);
    freq *= 2.05;
    amp *= 0.48;
  }
  return v;
}

function smoothstep(edge0, edge1, x) {
  const k = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return k * k * (3 - 2 * k);
}

export function getTerrainHeight(x, z) {
  // 1. Main Hammershus granite cliff plateau centered at (0, 0)
  const dx = x * 0.96;
  const dz = z * 0.92;
  const rCastle = Math.hypot(dx, dz);
  // Steep sheer cliff drop-off around r = 34..54
  const castleMesa = (1 - smoothstep(32, 56, rCastle)) * 70;
  // Extra craggy granite detail on cliff sides
  const crags = fbm(x * 0.032, z * 0.032) * 6.5 * smoothstep(18, 48, rCastle) * (1 - smoothstep(48, 82, rCastle));

  // 2. Mainland Bornholm rolling heathland (East & South of Hammershus)
  // Ravine sits between Hammershus (x~34) and eastern ridge (x~66)
  const eastMask = smoothstep(52, 86, x) * smoothstep(-135, -35, z) * (1 - smoothstep(260, 480, z)) * (1 - smoothstep(340, 560, x));
  const southCoast = smoothstep(-20, 65, z) * smoothstep(-35, 35, x) * (1 - smoothstep(340, 540, z)) * (1 - smoothstep(320, 520, x));
  const mainlandFactor = Math.max(eastMask, southCoast * 0.92);
  const rollingHills = (54 + fbm(x * 0.0085 + 3.1, z * 0.0085 - 1.7) * 22 + fbm(x * 0.025, z * 0.025) * 4.5) * mainlandFactor;

  // 3. Ravine carve under Slotsbroen (around x = 44..58, z = -22..32)
  const ravineDx = (x - 50) / 14;
  const ravineDz = (z - 4) / 36;
  const ravineCarve = Math.exp(-(ravineDx * ravineDx + ravineDz * ravineDz)) * 22;

  // 4. Hammerknuden / Hammerodde northern granite cape (x ~ 165, z ~ -235)
  const rCape = Math.hypot((x - 165) * 0.78, (z + 235) * 0.85);
  const capeHeight = (1 - smoothstep(38, 125, rCape)) * (52 + fbm(x * 0.02, z * 0.02) * 10);

  // Connecting low isthmus (Sandvig / Hammerhavn bay) between mainland and Hammerknuden
  const isthmusDx = (x - 155) / 48;
  const isthmusDz = (z + 120) / 115;
  const isthmus = Math.exp(-(isthmusDx * isthmusDx + isthmusDz * isthmusDz)) * 26;

  // Sea floor baseline (-14m)
  let h = Math.max(castleMesa + crags, rollingHills, capeHeight, isthmus) - ravineCarve;

  // Keep castle plateau top nicely level around 69m so masonry sits cleanly
  const flatTop = 1 - smoothstep(18, 34, rCastle);
  h = h * (1 - flatTop) + (69.5 + fbm(x * 0.04, z * 0.04) * 1.1) * flatTop;

  // Gentle sea floor beneath shoreline
  if (h < 2) {
    h = h - (2 - h) * 0.65;
  }

  return Math.max(-14, h);
}

// ============================================================================
// Three.js Setup
// ============================================================================
const canvas = document.getElementById('scene');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 3));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.24;

const scene = new THREE.Scene();
scene.background = createSkyTexture();
scene.fog = new THREE.FogExp2(0xb6daf0, 0.00068);

const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.5, 2400);

// Lighting (Bright golden-hour Nordic coastal sun over Bornholm)
const hemiLight = new THREE.HemisphereLight(0xeef8ff, 0x5c7558, 1.12);
scene.add(hemiLight);

const sunLight = new THREE.DirectionalLight(0xfff4dd, 2.55);
sunLight.position.set(-220, 260, -140);
sunLight.castShadow = true;
sunLight.shadow.mapSize.set(4096, 4096);
sunLight.shadow.camera.near = 60;
sunLight.shadow.camera.far = 750;
const dShadow = 140;
sunLight.shadow.camera.left = -dShadow;
sunLight.shadow.camera.right = dShadow;
sunLight.shadow.camera.top = dShadow;
sunLight.shadow.camera.bottom = -dShadow;
sunLight.shadow.bias = -0.0005;
scene.add(sunLight);

// Visible sun disc
const sunDisc = new THREE.Mesh(
  new THREE.SphereGeometry(26, 20, 20),
  new THREE.MeshBasicMaterial({ color: 0xfff7e0, fog: false })
);
sunDisc.position.set(-680, 520, -480);
scene.add(sunDisc);

// Dynamic explosion light
const blastLight = new THREE.PointLight(0xff7b29, 0, 240, 1.4);
scene.add(blastLight);

// ============================================================================
// Baltic Sea (Animated Wave Surface)
// ============================================================================
const waterGeo = new THREE.PlaneGeometry(3400, 3400, 96, 96);
waterGeo.rotateX(-Math.PI / 2);
const waterPosAttr = waterGeo.attributes.position;
const waterBaseY = new Float32Array(waterPosAttr.count);
for (let i = 0; i < waterPosAttr.count; i++) {
  waterBaseY[i] = waterPosAttr.getY(i);
}

const waterMat = new THREE.MeshStandardMaterial({
  color: 0x1b6d96,
  roughness: 0.18,
  metalness: 0.28,
  flatShading: true,
});
const waterMesh = new THREE.Mesh(waterGeo, waterMat);
waterMesh.receiveShadow = true;
scene.add(waterMesh);

function updateWater(time) {
  const arr = waterPosAttr.array;
  for (let i = 0; i < waterPosAttr.count; i++) {
    const ix = i * 3;
    const x = arr[ix];
    const z = arr[ix + 2];
    arr[ix + 1] =
      Math.sin(x * 0.025 + time * 1.35) * 0.48 +
      Math.cos(z * 0.031 - time * 1.1) * 0.42;
  }
  waterPosAttr.needsUpdate = true;
}

// ============================================================================
// Bornholm Coastal Terrain Mesh
// ============================================================================
function buildTerrain() {
  const size = 1100;
  const segs = 165;
  const geo = new THREE.PlaneGeometry(size, size, segs, segs);
  geo.rotateX(-Math.PI / 2);
  geo.translate(90, 0, 10);

  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const cTmp = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const y = getTerrainHeight(x, z);
    pos.setY(i, y);
  }
  geo.computeVertexNormals();
  const norm = geo.attributes.normal;

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const ny = norm.getY(i); // 1 = flat, < 0.72 = steep cliff

    const n = hash2(Math.floor(x * 0.25), Math.floor(z * 0.25)) * 0.08 - 0.04;

    if (y < 2.5) {
      // Wet coastal granite / pebble shore
      cTmp.setRGB(0.45 + n, 0.43 + n, 0.39 + n);
    } else if (ny < 0.74) {
      // Dramatic dark Bornholm granite cliff faces
      cTmp.setRGB(0.36 + n, 0.34 + n, 0.33 + n);
    } else if (y > 63 && Math.hypot(x, z) < 42) {
      // Sunlit green-gold fortress plateau grass
      cTmp.setRGB(0.38 + n, 0.5 + n, 0.27 + n);
    } else {
      // Nordic coastal heathland & heather
      cTmp.setRGB(0.3 + n, 0.44 + n, 0.24 + n);
    }
    colors[i * 3] = cTmp.r;
    colors[i * 3 + 1] = cTmp.g;
    colors[i * 3 + 2] = cTmp.b;
  }

  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

  const mat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.92,
    metalness: 0.04,
    flatShading: true,
  });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.receiveShadow = true;
  mesh.castShadow = true;
  scene.add(mesh);
}

buildTerrain();

// ============================================================================
// Scenery: Trees, Hammerodde Lighthouse, Clouds, Seagulls
// ============================================================================
function buildScenery() {
  // Coastal Nordic pines & bushes on eastern hills and ravine edges
  const trunkGeo = new THREE.CylinderGeometry(0.45, 0.7, 3.8, 5);
  const foliageGeo = new THREE.ConeGeometry(2.6, 7.2, 6);
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5c4033, roughness: 0.95 });
  const foliageMat = new THREE.MeshStandardMaterial({ color: 0x284e2a, roughness: 0.9, flatShading: true });

  const treeSpots = [];
  for (let i = 0; i < 160; i++) {
    const x = 68 + hash2(i, 11.3) * 260;
    const z = -95 + hash2(i, 29.7) * 320;
    const y = getTerrainHeight(x, z);
    if (y > 18 && y < 74 && Math.hypot(x - 66, z - 6) > 16) {
      treeSpots.push({ x, y, z, s: 0.75 + hash2(i, 71.1) * 0.7 });
    }
  }

  const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, treeSpots.length);
  const foliages = new THREE.InstancedMesh(foliageGeo, foliageMat, treeSpots.length);
  const dummy = new THREE.Object3D();

  treeSpots.forEach((p, idx) => {
    dummy.position.set(p.x, p.y + 1.6 * p.s, p.z);
    dummy.scale.setScalar(p.s);
    dummy.rotation.y = idx * 1.7;
    dummy.updateMatrix();
    trunks.setMatrixAt(idx, dummy.matrix);

    dummy.position.set(p.x, p.y + 5.8 * p.s, p.z);
    dummy.updateMatrix();
    foliages.setMatrixAt(idx, dummy.matrix);
  });
  trunks.castShadow = true;
  foliages.castShadow = true;
  scene.add(trunks, foliages);

  // Hammerodde Lighthouse on northern granite cape
  const lx = 165;
  const lz = -235;
  const ly = getTerrainHeight(lx, lz);
  const lhGroup = new THREE.Group();
  lhGroup.position.set(lx, ly, lz);

  const lhTower = new THREE.Mesh(
    new THREE.CylinderGeometry(2.4, 3.3, 18, 12),
    new THREE.MeshStandardMaterial({ color: 0xf6f6f4, roughness: 0.65 })
  );
  lhTower.position.y = 9;
  lhGroup.add(lhTower);

  const lhBand = new THREE.Mesh(
    new THREE.CylinderGeometry(2.62, 2.78, 3.2, 12),
    new THREE.MeshStandardMaterial({ color: 0xc82828, roughness: 0.6 })
  );
  lhBand.position.y = 14;
  lhGroup.add(lhBand);

  const lhCap = new THREE.Mesh(
    new THREE.ConeGeometry(2.8, 3.6, 12),
    new THREE.MeshStandardMaterial({ color: 0x222b32, roughness: 0.5 })
  );
  lhCap.position.y = 20.4;
  lhGroup.add(lhCap);

  const lhLantern = new THREE.Mesh(
    new THREE.CylinderGeometry(1.9, 1.9, 2.4, 10),
    new THREE.MeshBasicMaterial({ color: 0xffe49e })
  );
  lhLantern.position.y = 18.2;
  lhGroup.add(lhLantern);
  scene.add(lhGroup);
}

buildScenery();

// Drifting Nordic clouds
const clouds = [];
function buildClouds() {
  const mat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0xdbeafe,
    emissiveIntensity: 0.42,
    roughness: 0.95,
    flatShading: true,
    transparent: true,
    opacity: 0.92,
  });
  const puffGeo = new THREE.DodecahedronGeometry(1, 0);

  for (let i = 0; i < 24; i++) {
    const g = new THREE.Group();
    const count = 3 + (i % 3);
    for (let j = 0; j < count; j++) {
      const m = new THREE.Mesh(puffGeo, mat);
      const sx = 16 + hash2(i, j * 3.1) * 18;
      const sy = 6 + hash2(i, j * 5.7) * 6;
      const sz = 12 + hash2(i, j * 9.3) * 14;
      m.scale.set(sx, sy, sz);
      m.position.set((j - 1) * 14, hash2(j, i) * 4, (hash2(i, j) - 0.5) * 10);
      g.add(m);
    }
    g.position.set(
      (hash2(i, 1.1) - 0.45) * 1100,
      195 + hash2(i, 2.2) * 90,
      (hash2(i, 3.3) - 0.5) * 1100
    );
    scene.add(g);
    clouds.push({ group: g, speed: 1.5 + hash2(i, 4.4) * 2.5 });
  }
}
buildClouds();

// Circling seagulls around the cliff
const seagulls = [];
function buildSeagulls() {
  const mat = new THREE.MeshBasicMaterial({ color: 0xf8fafc, side: THREE.DoubleSide });
  const wingGeo = new THREE.PlaneGeometry(1.5, 0.42);
  for (let i = 0; i < 10; i++) {
    const g = new THREE.Group();
    const lw = new THREE.Mesh(wingGeo, mat);
    lw.position.x = -0.75;
    const rw = new THREE.Mesh(wingGeo, mat);
    rw.position.x = 0.75;
    g.add(lw, rw);
    scene.add(g);
    seagulls.push({
      group: g,
      lw,
      rw,
      radius: 42 + i * 9,
      angle: i * 0.72,
      speed: 0.22 + (i % 3) * 0.08,
      height: 92 + (i % 4) * 11,
      flapOffset: i * 1.3,
    });
  }
}
buildSeagulls();

// ============================================================================
// Destructible Hammershus Castle Ruin
// ============================================================================
const stoneTex1 = createStoneTexture('#9f9482', '#8a7f6f', '#5a5347');
const stoneTex2 = createStoneTexture('#8c7a69', '#796757', '#4d4339');
const stoneTex3 = createStoneTexture('#aba393', '#968e7e', '#655f54');
const brickTex = createStoneTexture('#9e6854', '#865341', '#543c32');

const castleMaterials = [
  new THREE.MeshStandardMaterial({ map: stoneTex1, roughness: 0.9, metalness: 0.04 }),
  new THREE.MeshStandardMaterial({ map: stoneTex2, roughness: 0.92, metalness: 0.04 }),
  new THREE.MeshStandardMaterial({ map: stoneTex3, roughness: 0.88, metalness: 0.04 }),
  new THREE.MeshStandardMaterial({ map: brickTex, roughness: 0.88, metalness: 0.05 }),
];

const castleBlocks = []; // Each block is individually destructible
const castleGroup = new THREE.Group();
scene.add(castleGroup);

const sharedUnitBox = new THREE.BoxGeometry(1, 1, 1);

function addCastleBlock(x, y, z, sx, sy, sz, rotY = 0, matIdx = 0, label = 'wall') {
  const mat = castleMaterials[matIdx % castleMaterials.length];
  const mesh = new THREE.Mesh(sharedUnitBox, mat);
  mesh.scale.set(sx, sy, sz);
  mesh.position.set(x, y, z);
  mesh.rotation.set(0, rotY, 0);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  castleGroup.add(mesh);

  const halfDiag = Math.hypot(sx, sy, sz) * 0.5;
  castleBlocks.push({
    mesh,
    label,
    size: new THREE.Vector3(sx, sy, sz),
    radius: halfDiag,
    homePos: new THREE.Vector3(x, y, z),
    homeRotY: rotY,
    vel: new THREE.Vector3(),
    angVel: new THREE.Vector3(),
    dynamic: false,
    settled: false,
    splashed: false,
  });
}

function buildHammershus() {
  const base = getTerrainHeight(0, 0);

  // 1. MANTELTÅRNET (Iconic tall rectangular central keep, hollow courtyard feel)
  // Footprint ~ 14m x 13m, rising 27m tall in 6 courses of destructible stone blocks
  const keepX = -2;
  const keepZ = -3;
  const keepBase = getTerrainHeight(keepX, keepZ) - 1.2;
  const keepFloors = 6;
  const courseH = 4.3;

  for (let fl = 0; fl < keepFloors; fl++) {
    const y = keepBase + fl * courseH + courseH * 0.5;
    const isTop = fl === keepFloors - 1;
    // North & South walls (4 blocks each)
    for (let i = 0; i < 4; i++) {
      const bx = keepX - 5.4 + i * 3.6;
      // Leave authentic medieval window openings on mid floors & jagged ruin gaps on top
      if (isTop && (i === 1 || i === 3)) continue;
      if ((fl === 2 || fl === 4) && i === 2) {
        // Smaller lintel above window
        addCastleBlock(bx, y + 1.2, keepZ - 6.0, 3.5, 1.8, 2.1, 0, (fl + i) % 3, 'keep');
        addCastleBlock(bx, y + 1.2, keepZ + 6.0, 3.5, 1.8, 2.1, 0, (fl + i + 1) % 3, 'keep');
        continue;
      }
      addCastleBlock(bx, y, keepZ - 6.0, 3.55, courseH - 0.05, 2.2, 0, (fl + i) % 3, 'keep');
      addCastleBlock(bx, y, keepZ + 6.0, 3.55, courseH - 0.05, 2.2, 0, (fl + i + 1) % 3, 'keep');
    }
    // West & East walls (3 blocks each)
    for (let j = 0; j < 3; j++) {
      const bz = keepZ - 3.6 + j * 3.6;
      if (isTop && j === 1) continue;
      const matW = fl === 3 && j === 1 ? 3 : (fl + j) % 3; // reddish medieval brick patch
      addCastleBlock(keepX - 6.6, y, bz, 2.2, courseH - 0.05, 3.55, 0, matW, 'keep');
      addCastleBlock(keepX + 6.6, y, bz, 2.2, courseH - 0.05, 3.55, 0, (fl + j + 2) % 3, 'keep');
    }
  }

  // Ruined inner gable wall inside keep
  addCastleBlock(keepX, keepBase + 7.5, keepZ, 10.5, 15, 1.8, 0, 3, 'keep');

  // 2. INNER RING WALL (Ringmuren) following the cliff edge around the plateau
  const ringNodes = [
    [-25, -18],
    [-12, -28],
    [8, -28],
    [24, -18],
    [29, -3],
    [28, 12],
    [16, 25],
    [-4, 29],
    [-22, 22],
    [-29, 4],
  ];

  for (let i = 0; i < ringNodes.length; i++) {
    const [x1, z1] = ringNodes[i];
    const [x2, z2] = ringNodes[(i + 1) % ringNodes.length];
    // Leave gate gap on East side (between node 4 and 5)
    const isGateGap = i === 4;
    const dist = Math.hypot(x2 - x1, z2 - z1);
    const angle = Math.atan2(x2 - x1, z2 - z1);
    const steps = Math.max(2, Math.round(dist / 4.8));

    for (let s = 0; s < steps; s++) {
      if (isGateGap && s === Math.floor(steps / 2)) continue;
      const frac = (s + 0.5) / steps;
      const wx = x1 + (x2 - x1) * frac;
      const wz = z1 + (z2 - z1) * frac;
      const wy = getTerrainHeight(wx, wz) - 1.4;
      const segLen = dist / steps + 0.2;

      // Lower wall course
      addCastleBlock(wx, wy + 2.6, wz, 2.3, 5.2, segLen, angle, (i + s) % 3, 'wall');
      // Upper ruined wall / battlement course (irregular heights like real Hammershus)
      if ((i + s) % 4 !== 0) {
        const h2 = 3.2 + ((i * 7 + s * 3) % 3) * 0.9;
        addCastleBlock(wx, wy + 5.2 + h2 * 0.5, wz, 2.0, h2, segLen * 0.92, angle, (i + s + 1) % 3, 'wall');
      }
    }
  }

  // 3. SEA-CLIFF CORNER WATCHTOWER (Vesttårnet, perched over the Baltic cliff)
  const wtX = -24;
  const wtZ = -17;
  const wtY = getTerrainHeight(wtX, wtZ) - 1.6;
  for (let fl = 0; fl < 4; fl++) {
    const y = wtY + fl * 4.0 + 2.0;
    addCastleBlock(wtX - 2.4, y, wtZ - 2.4, 3.6, 3.9, 3.6, 0.2, fl % 3, 'tower');
    addCastleBlock(wtX + 2.4, y, wtZ - 2.4, 3.6, 3.9, 3.6, 0.2, (fl + 1) % 3, 'tower');
    addCastleBlock(wtX - 2.4, y, wtZ + 2.4, 3.6, 3.9, 3.6, 0.2, (fl + 2) % 3, 'tower');
    if (fl < 3) {
      addCastleBlock(wtX + 2.4, y, wtZ + 2.4, 3.6, 3.9, 3.6, 0.2, 3, 'tower');
    }
  }

  // 4. EAST GATEHOUSE (Porttårnet) facing the stone bridge
  const gx = 29;
  const gz = 4.5;
  const gy = getTerrainHeight(gx, gz) - 1.5;
  for (let fl = 0; fl < 3; fl++) {
    const y = gy + fl * 4.2 + 2.1;
    addCastleBlock(gx, y, gz - 4.4, 4.4, 4.1, 3.4, 0, fl % 3, 'gate');
    addCastleBlock(gx, y, gz + 4.4, 4.4, 4.1, 3.4, 0, (fl + 1) % 3, 'gate');
  }
  // Arch lintel spanning over the gate
  addCastleBlock(gx, gy + 10.6, gz, 4.2, 3.2, 6.2, 0, 3, 'gate');
  addCastleBlock(gx, gy + 13.8, gz - 2.0, 3.8, 2.8, 3.2, 0, 0, 'gate');
  addCastleBlock(gx, gy + 13.8, gz + 2.2, 3.8, 2.4, 3.0, 0, 1, 'gate');

  // 5. SLOTSBROEN (Iconic arched stone bridge spanning the ravine from x=33 to x=67)
  const deckY = base - 1.0;
  for (let p = 0; p < 5; p++) {
    const bx = 35 + p * 7.6;
    const bz = 4.5 + p * 0.4;
    const groundY = getTerrainHeight(bx, bz) - 2.0;
    const pierH = Math.max(4, deckY - groundY);

    // Tall stone pier rising out of the ravine
    if (pierH > 4.5) {
      addCastleBlock(bx, groundY + pierH * 0.5, bz, 3.2, pierH, 5.2, 0, p % 2, 'bridge');
    }
    // Bridge deck slab
    addCastleBlock(bx, deckY + 0.9, bz, 7.6, 1.8, 5.6, 0, 2, 'bridge');
    // Low stone side parapets
    addCastleBlock(bx, deckY + 2.5, bz - 2.5, 7.2, 1.5, 0.7, 0, 0, 'bridge');
    addCastleBlock(bx, deckY + 2.5, bz + 2.5, 7.2, 1.5, 0.7, 0, 1, 'bridge');
  }

  // 6. RUINED COURTYARD HALL (Borggården)
  const hallSpots = [
    [-14, 12, 8.5, 7.2, 2.2, 0.3],
    [-6, 16, 7.5, 5.5, 2.0, -0.2],
    [12, -13, 8.0, 6.8, 2.2, -0.4],
    [16, 13, 6.5, 8.0, 2.4, 0.15],
  ];
  hallSpots.forEach(([hx, hz, sx, sy, sz, rot], idx) => {
    const hy = getTerrainHeight(hx, hz) - 1.0;
    addCastleBlock(hx, hy + sy * 0.5, hz, sx, sy, sz, rot, idx % 4, 'hall');
  });
}

buildHammershus();

// ============================================================================
// Flyable Prop Plane
// ============================================================================
const planeGroup = new THREE.Group();
let propellerMesh = null;
const planePartsMeta = [];

function buildPlane() {
  const redMat = new THREE.MeshStandardMaterial({ color: 0xd93829, roughness: 0.38, metalness: 0.2 });
  const creamMat = new THREE.MeshStandardMaterial({ color: 0xf4efe6, roughness: 0.42, metalness: 0.12 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.45, metalness: 0.35 });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x93c5fd, roughness: 0.12, metalness: 0.65 });

  // Fuselage (nose points along -Z in local Three.js space)
  const fuselage = new THREE.Mesh(new THREE.BoxGeometry(1.15, 1.05, 5.4), creamMat);
  fuselage.castShadow = true;
  planeGroup.add(fuselage);

  // Nose cowling
  const nose = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.64, 1.15, 10), redMat);
  nose.rotation.x = Math.PI / 2;
  nose.position.z = -3.1;
  planeGroup.add(nose);

  // Cockpit canopy
  const canopy = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.62, 1.8), glassMat);
  canopy.position.set(0, 0.66, -0.35);
  planeGroup.add(canopy);

  // Main wings
  const wing = new THREE.Mesh(new THREE.BoxGeometry(8.8, 0.18, 1.55), redMat);
  wing.position.set(0, 0.08, -0.55);
  wing.castShadow = true;
  planeGroup.add(wing);

  // Wing stripe accents
  const stripeL = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.21, 1.58), creamMat);
  stripeL.position.set(-2.9, 0.08, -0.55);
  const stripeR = stripeL.clone();
  stripeR.position.x = 2.9;
  planeGroup.add(stripeL, stripeR);

  // Tail horizontal stabilizer
  const tailH = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.14, 0.85), redMat);
  tailH.position.set(0, 0.15, 2.35);
  planeGroup.add(tailH);

  // Tail vertical fin
  const tailV = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.55, 1.05), redMat);
  tailV.position.set(0, 0.85, 2.3);
  planeGroup.add(tailV);

  // Spinning propeller
  const propGroup = new THREE.Group();
  propGroup.position.set(0, 0, -3.75);
  const blade1 = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.16, 0.06), darkMat);
  const blade2 = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.3, 0.06), darkMat);
  const hub = new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 8), darkMat);
  propGroup.add(blade1, blade2, hub);
  planeGroup.add(propGroup);
  propellerMesh = propGroup;

  // Navigation wingtip lights
  const leftLight = new THREE.Mesh(new THREE.SphereGeometry(0.13, 6, 6), new THREE.MeshBasicMaterial({ color: 0xef4444 }));
  leftLight.position.set(-4.45, 0.08, -0.55);
  const rightLight = new THREE.Mesh(new THREE.SphereGeometry(0.13, 6, 6), new THREE.MeshBasicMaterial({ color: 0x22c55e }));
  rightLight.position.set(4.45, 0.08, -0.55);
  planeGroup.add(leftLight, rightLight);

  planePartsMeta.push(
    { geo: new THREE.BoxGeometry(4.2, 0.2, 1.5), mat: redMat },
    { geo: new THREE.BoxGeometry(4.2, 0.2, 1.5), mat: redMat },
    { geo: new THREE.BoxGeometry(1.1, 1.0, 2.8), mat: creamMat },
    { geo: new THREE.BoxGeometry(1.1, 0.9, 2.2), mat: darkMat },
    { geo: new THREE.BoxGeometry(0.2, 1.5, 1.0), mat: redMat },
    { geo: new THREE.BoxGeometry(2.2, 0.18, 0.12), mat: darkMat }
  );

  scene.add(planeGroup);
}

buildPlane();

// ============================================================================
// Explosion VFX: Fireball, Smoke Plumes, Embers, Shockwave, Plane Wreckage
// ============================================================================
const fxParticles = [];
const wreckageMeshes = [];
const shockwaves = [];

const puffGeo = new THREE.DodecahedronGeometry(1, 1);
const sparkGeo = new THREE.BoxGeometry(0.55, 0.55, 0.55);
const ringGeo = new THREE.RingGeometry(0.75, 1.0, 36);

function spawnExplosion(origin, impactSpeed, isWater = false) {
  const power = Math.min(1.6, Math.max(0.75, impactSpeed / 65));

  if (isWater) {
    // Huge white Baltic Sea water splash plume
    for (let i = 0; i < 65; i++) {
      const mat = new THREE.MeshStandardMaterial({
        color: i % 3 === 0 ? 0xe0f2fe : 0xffffff,
        roughness: 0.7,
        transparent: true,
        opacity: 0.9,
      });
      const m = new THREE.Mesh(puffGeo, mat);
      m.position.copy(origin).add(new THREE.Vector3((Math.random() - 0.5) * 6, 0.8, (Math.random() - 0.5) * 6));
      const scale = 1.2 + Math.random() * 2.6;
      m.scale.setScalar(scale);
      scene.add(m);
      const angle = Math.random() * Math.PI * 2;
      const spread = 6 + Math.random() * 22;
      fxParticles.push({
        mesh: m,
        vel: new THREE.Vector3(Math.cos(angle) * spread, 16 + Math.random() * 26, Math.sin(angle) * spread),
        gravity: -28,
        drag: 0.985,
        grow: 1.8,
        age: 0,
        maxAge: 1.4 + Math.random() * 1.1,
        type: 'splash',
      });
    }
    return;
  }

  // Intense bright flash light
  blastLight.position.copy(origin).add(new THREE.Vector3(0, 6, 0));
  blastLight.intensity = 180 * power;

  // Expanding shockwave ring
  const ringMat = new THREE.MeshBasicMaterial({
    color: 0xffd180,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.92,
  });
  const ring = new THREE.Mesh(ringGeo, ringMat);
  ring.position.copy(origin);
  ring.rotation.x = -Math.PI / 2;
  ring.scale.setScalar(2);
  scene.add(ring);
  shockwaves.push({ mesh: ring, age: 0, maxAge: 0.75, maxScale: 68 * power });

  // Vertical shockwave ring for 3D punch
  const ring2 = new THREE.Mesh(ringGeo, ringMat.clone());
  ring2.position.copy(origin);
  ring2.lookAt(camera.position);
  ring2.scale.setScalar(2);
  scene.add(ring2);
  shockwaves.push({ mesh: ring2, age: 0, maxAge: 0.6, maxScale: 52 * power });

  // Layered fireball & rising smoke plumes
  const fireCount = Math.round(85 * power);
  for (let i = 0; i < fireCount; i++) {
    const isCore = i < 24;
    const isSmoke = i >= 52;
    const color = isCore ? 0xfff3b0 : isSmoke ? 0x2b2928 : i % 2 === 0 ? 0xff6b1a : 0xef4444;
    const mat = new THREE.MeshStandardMaterial({
      color,
      emissive: isSmoke ? 0x000000 : isCore ? 0xffb703 : 0xd93800,
      emissiveIntensity: isSmoke ? 0 : isCore ? 2.2 : 1.1,
      roughness: 0.9,
      transparent: true,
      opacity: isSmoke ? 0.85 : 0.96,
      flatShading: true,
    });
    const m = new THREE.Mesh(puffGeo, mat);
    m.position.copy(origin).add(
      new THREE.Vector3((Math.random() - 0.5) * 7, (Math.random() - 0.3) * 6, (Math.random() - 0.5) * 7)
    );
    const s = isCore ? 3.0 + Math.random() * 3.5 : 2.2 + Math.random() * 4.2;
    m.scale.setScalar(s);
    scene.add(m);

    const theta = Math.random() * Math.PI * 2;
    const phi = Math.random() * Math.PI * 0.75;
    const spd = (isSmoke ? 10 : 16) + Math.random() * 32 * power;
    fxParticles.push({
      mesh: m,
      vel: new THREE.Vector3(
        Math.sin(phi) * Math.cos(theta) * spd,
        Math.cos(phi) * spd + (isSmoke ? 12 : 8),
        Math.sin(phi) * Math.sin(theta) * spd
      ),
      gravity: isSmoke ? 5.5 : 2.5, // hot fireball & smoke rises!
      drag: 0.962,
      grow: isSmoke ? 4.8 : 3.2,
      age: 0,
      maxAge: isSmoke ? 3.8 + Math.random() * 2.4 : 1.2 + Math.random() * 1.1,
      type: isSmoke ? 'smoke' : 'fire',
    });
  }

  // Bright sparks & embers
  for (let i = 0; i < 65; i++) {
    const mat = new THREE.MeshBasicMaterial({
      color: i % 2 === 0 ? 0xffe066 : 0xff7b00,
      transparent: true,
      opacity: 1,
    });
    const m = new THREE.Mesh(sparkGeo, mat);
    m.position.copy(origin);
    scene.add(m);
    const theta = Math.random() * Math.PI * 2;
    const spd = 24 + Math.random() * 58 * power;
    fxParticles.push({
      mesh: m,
      vel: new THREE.Vector3(
        Math.cos(theta) * spd,
        14 + Math.random() * 38 * power,
        Math.sin(theta) * spd
      ),
      gravity: -28,
      drag: 0.992,
      grow: 0,
      age: 0,
      maxAge: 1.4 + Math.random() * 1.4,
      type: 'spark',
    });
  }

  // Plane wreckage pieces tumbling out of the impact
  planePartsMeta.forEach((part) => {
    const m = new THREE.Mesh(part.geo, part.mat);
    m.position.copy(origin).add(new THREE.Vector3((Math.random() - 0.5) * 3, (Math.random() - 0.5) * 2, (Math.random() - 0.5) * 3));
    m.castShadow = true;
    scene.add(m);
    const theta = Math.random() * Math.PI * 2;
    const spd = 16 + Math.random() * 28 * power;
    wreckageMeshes.push({
      mesh: m,
      vel: new THREE.Vector3(Math.cos(theta) * spd, 14 + Math.random() * 22, Math.sin(theta) * spd),
      angVel: new THREE.Vector3((Math.random() - 0.5) * 10, (Math.random() - 0.5) * 10, (Math.random() - 0.5) * 10),
    });
  });
}

function clearFX() {
  fxParticles.forEach((p) => {
    scene.remove(p.mesh);
    p.mesh.material.dispose();
  });
  fxParticles.length = 0;

  wreckageMeshes.forEach((w) => scene.remove(w.mesh));
  wreckageMeshes.length = 0;

  shockwaves.forEach((s) => {
    scene.remove(s.mesh);
    s.mesh.material.dispose();
  });
  shockwaves.length = 0;
  blastLight.intensity = 0;
}

// ============================================================================
// Blast Physics on Hammershus Blocks
// ============================================================================
function blastCastle(origin, impactSpeed) {
  const power = Math.min(1.8, Math.max(0.85, impactSpeed / 58));
  const blastRadius = 46 * power;
  let newlyBlasted = 0;

  // First pass: direct blast impulse
  for (const b of castleBlocks) {
    const pos = b.mesh.position;
    const delta = pos.clone().sub(origin);
    const dist = delta.length();

    if (dist < blastRadius) {
      if (!b.dynamic) newlyBlasted++;
      b.dynamic = true;
      b.settled = false;

      const falloff = Math.pow(1 - dist / blastRadius, 1.15);
      const dir = dist > 0.2 ? delta.normalize() : new THREE.Vector3(Math.random() - 0.5, 1, Math.random() - 0.5).normalize();
      const impulse = (16 + 56 * falloff) * power;

      b.vel.addScaledVector(dir, impulse);
      b.vel.y += (12 + 28 * falloff) * power + Math.random() * 7;
      b.vel.x += (Math.random() - 0.5) * 10;
      b.vel.z += (Math.random() - 0.5) * 10;

      b.angVel.set(
        (Math.random() - 0.5) * 9 * (0.4 + falloff),
        (Math.random() - 0.5) * 9 * (0.4 + falloff),
        (Math.random() - 0.5) * 9 * (0.4 + falloff)
      );
    }
  }

  // Second pass: unsupported upper blocks above blasted columns collapse too!
  for (const b of castleBlocks) {
    if (b.dynamic) continue;
    const distXZ = Math.hypot(b.mesh.position.x - origin.x, b.mesh.position.z - origin.z);
    if (distXZ < blastRadius * 1.15 && b.mesh.position.y > origin.y - 3) {
      b.dynamic = true;
      b.settled = false;
      newlyBlasted++;
      b.vel.set((Math.random() - 0.5) * 8, 2 + Math.random() * 6, (Math.random() - 0.5) * 8);
      b.angVel.set((Math.random() - 0.5) * 4, (Math.random() - 0.5) * 4, (Math.random() - 0.5) * 4);
    }
  }

  return newlyBlasted;
}

function rebuildCastle() {
  for (const b of castleBlocks) {
    b.mesh.position.copy(b.homePos);
    b.mesh.rotation.set(0, b.homeRotY, 0);
    b.vel.set(0, 0, 0);
    b.angVel.set(0, 0, 0);
    b.dynamic = false;
    b.settled = false;
    b.splashed = false;
  }
}

function getCastleIntegrity() {
  let intact = 0;
  for (const b of castleBlocks) {
    if (!b.dynamic) intact++;
  }
  return Math.round((intact / castleBlocks.length) * 100);
}

// ============================================================================
// Game State & Flight Controller
// ============================================================================
const sound = new SoundEngine();

const STATE = {
  mode: 'menu', // 'menu' | 'flying' | 'crashed'
  pos: new THREE.Vector3(),
  prevPos: new THREE.Vector3(),
  yaw: 0,
  pitch: 0,
  roll: 0,
  speed: 62, // m/s
  boosting: false,
  autoDive: false,
  crashTime: 0,
  crashOrigin: new THREE.Vector3(),
  crashKind: 'castle', // 'castle' | 'cliff' | 'sea'
  shake: 0,
  timeScale: 1,
  resultShown: false,
  lastImpactSpeed: 0,
  lastBlocksBlasted: 0,
  smokeTimer: 0,
};

const START_POS = new THREE.Vector3(-215, 114, -205);
const TARGET_KEEP = new THREE.Vector3(-2, 84, -3);

function resetFlight(rebuild = true) {
  if (rebuild) rebuildCastle();
  clearFX();

  STATE.mode = 'flying';
  STATE.pos.copy(START_POS);
  STATE.prevPos.copy(START_POS);

  // Aim straight toward Hammershus Manteltårnet over the Baltic Sea!
  const toTarget = TARGET_KEEP.clone().sub(START_POS);
  STATE.yaw = Math.atan2(-toTarget.x, -toTarget.z);
  const horiz = Math.hypot(toTarget.x, toTarget.z);
  STATE.pitch = Math.atan2(toTarget.y, horiz);
  STATE.roll = 0;
  STATE.speed = 62;
  STATE.boosting = false;
  STATE.autoDive = false;
  STATE.crashTime = 0;
  STATE.shake = 0;
  STATE.timeScale = 1;
  STATE.resultShown = false;

  planeGroup.visible = true;
  updatePlaneTransform();

  // Snap chase camera cleanly behind the plane on launch/reset
  const cosP = Math.cos(STATE.pitch);
  const initFwd = new THREE.Vector3(-Math.sin(STATE.yaw) * cosP, Math.sin(STATE.pitch), -Math.cos(STATE.yaw) * cosP);
  camera.position.copy(STATE.pos).addScaledVector(initFwd, -16).add(new THREE.Vector3(0, 4.8, 0));
  camera.lookAt(STATE.pos.clone().addScaledVector(initFwd, 34));
  camera.fov = 60;
  camera.updateProjectionMatrix();

  document.getElementById('start-overlay').classList.add('hidden');
  document.getElementById('result-overlay').classList.add('hidden');
  document.getElementById('hud').classList.remove('hidden');
  document.getElementById('reticle').classList.remove('hidden');
  document.getElementById('btn-autodive').classList.remove('active');

  const isCoarse = window.matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window;
  document.getElementById('touch-ui').classList.toggle('hidden', !isCoarse);
  document.getElementById('controls-hint').classList.toggle('hidden', isCoarse);
}

function updatePlaneTransform() {
  planeGroup.position.copy(STATE.pos);
  planeGroup.rotation.order = 'YXZ';
  planeGroup.rotation.set(STATE.pitch, STATE.yaw, STATE.roll);
}

// ============================================================================
// Input Handling (Keyboard + Mobile Virtual Joystick)
// ============================================================================
const keys = {};
const touchInput = { x: 0, y: 0, boost: false };

window.addEventListener('keydown', (e) => {
  keys[e.code] = true;
  if (e.code === 'KeyR' && STATE.mode !== 'menu') {
    resetFlight(true);
  }
  if (e.code === 'Space' && STATE.mode === 'flying') {
    e.preventDefault();
  }
});

window.addEventListener('keyup', (e) => {
  keys[e.code] = false;
});

// Touch thumbstick
const stickZone = document.getElementById('stick-zone');
const stickKnob = document.getElementById('stick-knob');
let stickTouchId = null;
let stickCenter = { x: 0, y: 0 };
const maxRadius = 42;

stickZone.addEventListener(
  'touchstart',
  (e) => {
    e.preventDefault();
    sound.init();
    const touch = e.changedTouches[0];
    stickTouchId = touch.identifier;
    const rect = stickZone.getBoundingClientRect();
    stickCenter = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
    updateStick(touch.clientX, touch.clientY);
  },
  { passive: false }
);

stickZone.addEventListener(
  'touchmove',
  (e) => {
    e.preventDefault();
    for (const touch of e.changedTouches) {
      if (touch.identifier === stickTouchId) {
        updateStick(touch.clientX, touch.clientY);
      }
    }
  },
  { passive: false }
);

function releaseStick(e) {
  for (const touch of e.changedTouches) {
    if (touch.identifier === stickTouchId) {
      stickTouchId = null;
      touchInput.x = 0;
      touchInput.y = 0;
      stickKnob.style.transform = 'translate(0px, 0px)';
    }
  }
}
stickZone.addEventListener('touchend', releaseStick);
stickZone.addEventListener('touchcancel', releaseStick);

function updateStick(cx, cy) {
  let dx = cx - stickCenter.x;
  let dy = cy - stickCenter.y;
  const dist = Math.hypot(dx, dy);
  if (dist > maxRadius) {
    dx = (dx / dist) * maxRadius;
    dy = (dy / dist) * maxRadius;
  }
  touchInput.x = dx / maxRadius;
  touchInput.y = dy / maxRadius;
  stickKnob.style.transform = `translate(${dx}px, ${dy}px)`;
}

const boostTouchBtn = document.getElementById('btn-boost-touch');
boostTouchBtn.addEventListener(
  'touchstart',
  (e) => {
    e.preventDefault();
    sound.init();
    touchInput.boost = true;
    boostTouchBtn.classList.add('pressed');
  },
  { passive: false }
);
boostTouchBtn.addEventListener('touchend', () => {
  touchInput.boost = false;
  boostTouchBtn.classList.remove('pressed');
});
boostTouchBtn.addEventListener('touchcancel', () => {
  touchInput.boost = false;
  boostTouchBtn.classList.remove('pressed');
});

// UI Buttons
document.getElementById('btn-start').addEventListener('click', () => {
  sound.init();
  resetFlight(true);
});

document.getElementById('btn-rebuild').addEventListener('click', () => {
  sound.init();
  resetFlight(true);
});

document.getElementById('btn-keep-rubble').addEventListener('click', () => {
  sound.init();
  resetFlight(false);
});

document.getElementById('btn-reset-hud').addEventListener('click', () => {
  sound.init();
  resetFlight(true);
});

document.getElementById('btn-autodive').addEventListener('click', () => {
  if (STATE.mode !== 'flying') return;
  STATE.autoDive = !STATE.autoDive;
  document.getElementById('btn-autodive').classList.toggle('active', STATE.autoDive);
});

document.getElementById('btn-invert').addEventListener('click', () => {
  invertY = !invertY;
  try { localStorage.setItem('hammershus_invertY', String(invertY)); } catch {}
  document.getElementById('invert-state').textContent = invertY ? t('invertFlipped') : t('invertNormal');
});
window.addEventListener('keydown', (e) => {
  if (e.code === 'KeyI' && !e.repeat) document.getElementById('btn-invert').click();
});

document.getElementById('btn-mute').addEventListener('click', () => {
  sound.init();
  sound.setMuted(!sound.muted);
  document.getElementById('btn-mute').textContent = sound.muted ? '🔇' : '🔊';
});

function toggleLang() {
  lang = lang === 'da' ? 'en' : 'da';
  applyI18n();
}
document.getElementById('btn-lang').addEventListener('click', toggleLang);
document.getElementById('btn-lang-start').addEventListener('click', toggleLang);

applyI18n();

// ============================================================================
// Collision Check (Swept plane segment vs Castle blocks, Cliffs & Baltic Sea)
// ============================================================================
function checkCollisions() {
  const segStart = STATE.prevPos;
  const segEnd = STATE.pos;
  const samples = 4;
  const planeRadius = 3.2;

  for (let s = 1; s <= samples; s++) {
    const frac = s / samples;
    const px = segStart.x + (segEnd.x - segStart.x) * frac;
    const py = segStart.y + (segEnd.y - segStart.y) * frac;
    const pz = segStart.z + (segEnd.z - segStart.z) * frac;

    // 1. Check Hammershus castle blocks first (fast rough bounds filter)
    if (px > -42 && px < 80 && pz > -42 && pz < 42 && py > 40 && py < 120) {
      for (const b of castleBlocks) {
        if (b.dynamic) continue;
        const bp = b.mesh.position;
        const dx = Math.abs(px - bp.x);
        const dy = Math.abs(py - bp.y);
        const dz = Math.abs(pz - bp.z);
        const rx = b.size.x * 0.52 + planeRadius;
        const ry = b.size.y * 0.52 + planeRadius * 0.7;
        const rz = b.size.z * 0.52 + planeRadius;
        if (dx < rx && dy < ry && dz < rz) {
          triggerCrash(new THREE.Vector3(px, py, pz), 'castle');
          return;
        }
      }
    }

    // 2. Check Baltic Sea surface
    if (py <= 1.2) {
      triggerCrash(new THREE.Vector3(px, 0.5, pz), 'sea');
      return;
    }

    // 3. Check Bornholm terrain / cliffs
    const groundY = getTerrainHeight(px, pz);
    if (py <= groundY + 1.6) {
      // If crashing right on the castle plateau within 32m of center, still blast nearby ruins!
      const onPlateau = Math.hypot(px, pz) < 35 && py > 62;
      triggerCrash(new THREE.Vector3(px, groundY + 1.2, pz), onPlateau ? 'castle' : 'cliff');
      return;
    }
  }
}

function triggerCrash(point, kind) {
  STATE.mode = 'crashed';
  STATE.crashKind = kind;
  STATE.crashOrigin.copy(point);
  STATE.crashTime = 0;
  STATE.resultShown = false;
  STATE.lastImpactSpeed = Math.round(STATE.speed * 3.6);
  STATE.autoDive = false;
  planeGroup.visible = false;

  document.getElementById('reticle').classList.add('hidden');
  document.getElementById('btn-autodive').classList.remove('active');
  sound.updateFlight(0, false, false);

  if (kind === 'sea') {
    STATE.shake = 1.6;
    STATE.timeScale = 0.65;
    STATE.lastBlocksBlasted = 0;
    spawnExplosion(point, STATE.speed, true);
    sound.playSplash();
  } else {
    STATE.shake = kind === 'castle' ? 5.2 : 3.4;
    STATE.timeScale = 0.2; // dramatic hit-stop slow-mo on impact!
    STATE.lastBlocksBlasted = kind === 'castle' ? blastCastle(point, STATE.speed) : 0;
    spawnExplosion(point, STATE.speed, false);
    sound.playExplosion(STATE.speed / 65);
  }
}

function showResultOverlay() {
  const intact = getCastleIntegrity();
  const destroyed = 100 - intact;

  const badge = document.getElementById('result-badge');
  const title = document.getElementById('result-title');
  const desc = document.getElementById('result-desc');

  if (STATE.crashKind === 'castle') {
    badge.textContent = t('hitBadge');
    title.textContent = destroyed >= 65 ? t('hitTitleHuge') : destroyed >= 25 ? t('hitTitleMid') : t('hitTitleSmall');
    desc.textContent = t('hitDesc');
  } else if (STATE.crashKind === 'cliff') {
    badge.textContent = t('cliffBadge');
    title.textContent = t('cliffTitle');
    desc.textContent = t('cliffDesc');
  } else {
    badge.textContent = t('seaBadge');
    title.textContent = t('seaTitle');
    desc.textContent = t('seaDesc');
  }

  document.getElementById('res-speed').textContent = `${STATE.lastImpactSpeed} ${t('speedUnit')}`;
  document.getElementById('res-dmg').textContent = `${destroyed}%`;
  document.getElementById('res-blocks').textContent = `${STATE.lastBlocksBlasted}`;
  document.getElementById('val-ruin').textContent = `${intact}%`;

  document.getElementById('result-overlay').classList.remove('hidden');
}

// ============================================================================
// Main Simulation & Render Loop
// ============================================================================
const clock = new THREE.Clock();
const camTargetPos = new THREE.Vector3();
const camLookTarget = new THREE.Vector3();
const projVec = new THREE.Vector3();

function updateFlying(dt) {
  let steerX = 0;
  let steerY = 0;

  if (keys.ArrowLeft || keys.KeyA) steerX -= 1;
  if (keys.ArrowRight || keys.KeyD) steerX += 1;
  if (keys.ArrowUp || keys.KeyW) steerY += 1;
  if (keys.ArrowDown || keys.KeyS) steerY -= 1;

  if (Math.abs(touchInput.x) > 0.05) steerX = touchInput.x;
  if (Math.abs(touchInput.y) > 0.05) steerY = -touchInput.y; // stick up = climb

  // Cancel auto-dive if player manually steers
  if (Math.abs(steerX) > 0.12 || Math.abs(steerY) > 0.12) {
    if (STATE.autoDive) {
      STATE.autoDive = false;
      document.getElementById('btn-autodive').classList.remove('active');
    }
  }

  if (STATE.autoDive) {
    const toKeep = TARGET_KEEP.clone().sub(STATE.pos);
    const desiredYaw = Math.atan2(-toKeep.x, -toKeep.z);
    let yawErr = desiredYaw - STATE.yaw;
    while (yawErr > Math.PI) yawErr -= Math.PI * 2;
    while (yawErr < -Math.PI) yawErr += Math.PI * 2;
    steerX = THREE.MathUtils.clamp(-yawErr * 2.2, -1, 1);

    const horiz = Math.hypot(toKeep.x, toKeep.z);
    const desiredPitch = Math.atan2(toKeep.y, horiz);
    const pitchErr = desiredPitch - STATE.pitch;
    steerY = THREE.MathUtils.clamp(pitchErr * 3.0, -1, 1);
  } else if (invertY) {
    steerY = -steerY;
  }

  STATE.boosting = !!(keys.Space || keys.ShiftLeft || keys.ShiftRight || touchInput.boost || STATE.autoDive);

  // Responsive arcade plane flight physics
  const turnRate = 1.45;
  const pitchRate = 1.28;
  STATE.yaw -= steerX * turnRate * dt;
  STATE.pitch = THREE.MathUtils.clamp(STATE.pitch + steerY * pitchRate * dt, -1.22, 1.05);

  // Smooth visual wing bank into turns
  const targetRoll = -steerX * 0.78;
  STATE.roll += (targetRoll - STATE.roll) * Math.min(1, dt * 7.5);

  // Speed accelerates in a dive and with turbo boost!
  const diveBonus = Math.max(0, -Math.sin(STATE.pitch)) * 28;
  const targetSpeed = (STATE.boosting ? 94 : 60) + diveBonus;
  STATE.speed += (targetSpeed - STATE.speed) * Math.min(1, dt * 3.5);

  // Forward velocity vector
  STATE.prevPos.copy(STATE.pos);
  const cosPitch = Math.cos(STATE.pitch);
  const forward = new THREE.Vector3(
    -Math.sin(STATE.yaw) * cosPitch,
    Math.sin(STATE.pitch),
    -Math.cos(STATE.yaw) * cosPitch
  );
  STATE.pos.addScaledVector(forward, STATE.speed * dt);

  // Soft outer map boundary so you stay near northern Bornholm
  if (STATE.pos.length() > 860) {
    const inward = STATE.pos.clone().negate().normalize();
    STATE.yaw = Math.atan2(-inward.x, -inward.z);
  }
  if (STATE.pos.y > 320) STATE.pos.y = 320;

  updatePlaneTransform();

  // Spin propeller
  if (propellerMesh) {
    propellerMesh.rotation.z += dt * (STATE.boosting ? 56 : 36);
  }

  // Smooth dynamic FOV kick when boosting
  const targetFov = STATE.boosting ? 69 : 60;
  if (Math.abs(camera.fov - targetFov) > 0.05) {
    camera.fov += (targetFov - camera.fov) * Math.min(1, dt * 5);
    camera.updateProjectionMatrix();
  }

  // Chase camera trailing nicely behind the plane
  const behind = forward.clone().multiplyScalar(-15.5);
  camTargetPos.copy(STATE.pos).add(behind).add(new THREE.Vector3(0, 4.6, 0));
  // Never clip camera under water
  camTargetPos.y = Math.max(2.0, camTargetPos.y);
  camera.position.lerp(camTargetPos, Math.min(1, dt * 8.5));

  camLookTarget.copy(STATE.pos).addScaledVector(forward, 34);
  camera.lookAt(camLookTarget);

  // Low-sea spray particles when skimming under 7m above Baltic Sea!
  if (STATE.pos.y < 7.5 && Math.random() < 0.45) {
    const mat = new THREE.MeshBasicMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.7 });
    const m = new THREE.Mesh(puffGeo, mat);
    m.position.set(STATE.pos.x, 0.5, STATE.pos.z);
    m.scale.setScalar(0.9 + Math.random());
    scene.add(m);
    fxParticles.push({
      mesh: m,
      vel: new THREE.Vector3((Math.random() - 0.5) * 6, 4 + Math.random() * 5, (Math.random() - 0.5) * 6),
      gravity: -12,
      drag: 0.96,
      grow: 1.5,
      age: 0,
      maxAge: 0.65,
      type: 'splash',
    });
  }

  // Audio update
  sound.updateFlight(THREE.MathUtils.clamp((STATE.speed - 50) / 60, 0, 1), STATE.boosting, true);

  // HUD readout
  document.getElementById('val-alt').textContent = `${Math.max(0, Math.round(STATE.pos.y))} m`;
  document.getElementById('val-spd').textContent = `${Math.round(STATE.speed * 3.6)} ${t('speedUnit')}`;
  document.getElementById('val-ruin').textContent = `${getCastleIntegrity()}%`;

  // Target reticle tracking Hammershus
  updateReticle();

  // Collision check
  checkCollisions();
}

function updateReticle() {
  const ret = document.getElementById('reticle');
  const dist = Math.round(STATE.pos.distanceTo(TARGET_KEEP));
  document.getElementById('reticle-dist').textContent = `${dist} m`;

  projVec.copy(TARGET_KEEP).project(camera);
  if (projVec.z > 1) {
    ret.style.opacity = '0.2';
    return;
  }
  const x = (projVec.x * 0.5 + 0.5) * window.innerWidth;
  const y = (-projVec.y * 0.5 + 0.5) * window.innerHeight;
  const pad = 42;
  const clampedX = Math.max(pad, Math.min(window.innerWidth - pad, x));
  const clampedY = Math.max(pad + 50, Math.min(window.innerHeight - pad, y));
  ret.style.opacity = '1';
  ret.style.left = `${clampedX}px`;
  ret.style.top = `${clampedY}px`;
}

function updatePhysicsAndFX(dt) {
  // Decay explosion point light
  if (blastLight.intensity > 0.1) {
    blastLight.intensity *= Math.pow(0.08, dt);
  } else {
    blastLight.intensity = 0;
  }

  // Ongoing smoldering smoke rising from crash site
  if (STATE.mode === 'crashed' && STATE.crashKind !== 'sea' && STATE.crashTime < 14) {
    STATE.smokeTimer += dt;
    if (STATE.smokeTimer > 0.16) {
      STATE.smokeTimer = 0;
      const mat = new THREE.MeshStandardMaterial({
        color: Math.random() < 0.25 ? 0xd95b16 : 0x2c2a29,
        emissive: Math.random() < 0.22 ? 0xc2410c : 0x000000,
        emissiveIntensity: 0.7,
        roughness: 0.95,
        transparent: true,
        opacity: 0.72,
        flatShading: true,
      });
      const m = new THREE.Mesh(puffGeo, mat);
      m.position.copy(STATE.crashOrigin).add(new THREE.Vector3((Math.random() - 0.5) * 10, 1.5, (Math.random() - 0.5) * 10));
      m.scale.setScalar(2.4 + Math.random() * 2.5);
      scene.add(m);
      fxParticles.push({
        mesh: m,
        vel: new THREE.Vector3((Math.random() - 0.5) * 4, 9 + Math.random() * 6, (Math.random() - 0.5) * 4),
        gravity: 2.2,
        drag: 0.985,
        grow: 3.4,
        age: 0,
        maxAge: 3.8 + Math.random() * 1.8,
        type: 'smoke',
      });
    }
  }

  // Shockwaves
  for (let i = shockwaves.length - 1; i >= 0; i--) {
    const s = shockwaves[i];
    s.age += dt;
    const p = s.age / s.maxAge;
    if (p >= 1) {
      scene.remove(s.mesh);
      s.mesh.material.dispose();
      shockwaves.splice(i, 1);
      continue;
    }
    const scale = 2 + Math.pow(p, 0.55) * s.maxScale;
    s.mesh.scale.setScalar(scale);
    s.mesh.material.opacity = (1 - p) * 0.85;
  }

  // Fire / Smoke / Sparks / Water Splash particles
  for (let i = fxParticles.length - 1; i >= 0; i--) {
    const p = fxParticles[i];
    p.age += dt;
    const frac = p.age / p.maxAge;
    if (frac >= 1) {
      scene.remove(p.mesh);
      p.mesh.material.dispose();
      fxParticles.splice(i, 1);
      continue;
    }
    p.vel.y += p.gravity * dt;
    p.vel.multiplyScalar(Math.pow(p.drag, dt * 60));
    p.mesh.position.addScaledVector(p.vel, dt);
    if (p.grow > 0) {
      p.mesh.scale.addScalar(p.grow * dt);
    }
    p.mesh.material.opacity = Math.max(0, (1 - frac) * (p.type === 'smoke' ? 0.78 : 0.96));
    if (p.type === 'fire' && frac > 0.45) {
      p.mesh.material.color.lerp(new THREE.Color(0x2a2726), dt * 3.5);
      p.mesh.material.emissiveIntensity = Math.max(0, p.mesh.material.emissiveIntensity - dt * 3.0);
    }
  }

  // Plane wreckage physics
  for (const w of wreckageMeshes) {
    w.vel.y -= 28 * dt;
    w.mesh.position.addScaledVector(w.vel, dt);
    w.mesh.rotation.x += w.angVel.x * dt;
    w.mesh.rotation.y += w.angVel.y * dt;
    w.mesh.rotation.z += w.angVel.z * dt;
    const gy = getTerrainHeight(w.mesh.position.x, w.mesh.position.z);
    if (w.mesh.position.y < gy + 0.6) {
      w.mesh.position.y = gy + 0.6;
      w.vel.y *= -0.35;
      w.vel.x *= 0.65;
      w.vel.z *= 0.65;
      w.angVel.multiplyScalar(0.6);
    }
  }

  // Dynamic Hammershus masonry rubble physics!
  for (const b of castleBlocks) {
    if (!b.dynamic || b.settled) continue;

    b.vel.y -= 30 * dt;
    b.mesh.position.addScaledVector(b.vel, dt);
    b.mesh.rotation.x += b.angVel.x * dt;
    b.mesh.rotation.y += b.angVel.y * dt;
    b.mesh.rotation.z += b.angVel.z * dt;

    // Splash when rubble tumbles down the cliff into the Baltic Sea
    if (!b.splashed && b.mesh.position.y <= 0.4) {
      b.splashed = true;
      b.vel.multiplyScalar(0.25);
      const mat = new THREE.MeshBasicMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.75 });
      const m = new THREE.Mesh(puffGeo, mat);
      m.position.set(b.mesh.position.x, 0.5, b.mesh.position.z);
      m.scale.setScalar(1.8);
      scene.add(m);
      fxParticles.push({
        mesh: m,
        vel: new THREE.Vector3((Math.random() - 0.5) * 4, 9 + Math.random() * 8, (Math.random() - 0.5) * 4),
        gravity: -20,
        drag: 0.96,
        grow: 1.4,
        age: 0,
        maxAge: 0.9,
        type: 'splash',
      });
    }

    const groundY = getTerrainHeight(b.mesh.position.x, b.mesh.position.z);
    const minY = groundY + Math.min(b.size.x, b.size.y, b.size.z) * 0.45;
    if (b.mesh.position.y < minY) {
      b.mesh.position.y = minY;
      // Slide down steep cliffs!
      const gx = getTerrainHeight(b.mesh.position.x + 1.5, b.mesh.position.z) - groundY;
      const gz = getTerrainHeight(b.mesh.position.x, b.mesh.position.z + 1.5) - groundY;
      b.vel.x -= gx * 7.5 * dt;
      b.vel.z -= gz * 7.5 * dt;

      if (Math.abs(b.vel.y) > 4.5) {
        b.vel.y *= -0.32;
        b.vel.x *= 0.74;
        b.vel.z *= 0.74;
        b.angVel.multiplyScalar(0.7);
      } else {
        b.vel.y = 0;
        b.vel.x *= 0.85;
        b.vel.z *= 0.85;
        b.angVel.multiplyScalar(0.8);
        if (b.vel.lengthSq() < 0.25 && Math.hypot(gx, gz) < 0.35) {
          b.settled = true;
        }
      }
    }
  }
}

function animate() {
  requestAnimationFrame(animate);
  const rawDt = Math.min(0.05, clock.getDelta());
  const elapsed = clock.elapsedTime;

  // Smoothly recover from impact slow-motion
  if (STATE.timeScale < 1) {
    STATE.timeScale = Math.min(1, STATE.timeScale + rawDt * 1.15);
  }
  const dt = rawDt * STATE.timeScale;

  // Animate water, clouds & seagulls
  updateWater(elapsed);
  for (const c of clouds) {
    c.group.position.x += c.speed * rawDt;
    if (c.group.position.x > 650) c.group.position.x = -650;
  }
  for (const g of seagulls) {
    g.angle += g.speed * rawDt;
    g.group.position.set(Math.cos(g.angle) * g.radius, g.height + Math.sin(elapsed * 1.4 + g.flapOffset) * 2.5, Math.sin(g.angle) * g.radius);
    g.group.rotation.y = -g.angle;
    const flap = Math.sin(elapsed * 7.5 + g.flapOffset) * 0.45;
    g.lw.rotation.z = flap;
    g.rw.rotation.z = -flap;
  }

  if (STATE.mode === 'menu') {
    // Postcard sunlit preview over the Baltic Sea framing Hammershus proudly above the start card
    const angle = -2.35 + Math.sin(elapsed * 0.16) * 0.35;
    camera.position.set(Math.cos(angle) * 96, 98 + Math.sin(elapsed * 0.35) * 3, Math.sin(angle) * 96);
    camera.lookAt(0, 56, 0);
    planeGroup.visible = false;
  } else if (STATE.mode === 'flying') {
    updateFlying(dt);
  } else if (STATE.mode === 'crashed') {
    STATE.crashTime += rawDt;

    // Cinematic explosion orbit camera with damped screen shake
    const orbitAngle = STATE.yaw + Math.PI * 0.22 + STATE.crashTime * 0.28;
    const orbitDist = STATE.crashKind === 'sea' ? 46 : 74 + Math.min(34, STATE.crashTime * 6);
    const orbitH = STATE.crashKind === 'sea' ? 24 : 32 + Math.min(16, STATE.crashTime * 3);
    camTargetPos.set(
      STATE.crashOrigin.x + Math.sin(orbitAngle) * orbitDist,
      Math.max(6, STATE.crashOrigin.y + orbitH),
      STATE.crashOrigin.z + Math.cos(orbitAngle) * orbitDist
    );
    camera.position.lerp(camTargetPos, Math.min(1, rawDt * 2.4));

    if (STATE.shake > 0.02) {
      camera.position.x += (Math.random() - 0.5) * STATE.shake;
      camera.position.y += (Math.random() - 0.5) * STATE.shake;
      camera.position.z += (Math.random() - 0.5) * STATE.shake;
      STATE.shake *= Math.pow(0.14, rawDt);
    }

    camera.lookAt(STATE.crashOrigin.x, STATE.crashOrigin.y + 4, STATE.crashOrigin.z);

    if (!STATE.resultShown && STATE.crashTime > 1.65) {
      STATE.resultShown = true;
      showResultOverlay();
    }
  }

  updatePhysicsAndFX(dt);
  renderer.render(scene, camera);
}

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

animate();
