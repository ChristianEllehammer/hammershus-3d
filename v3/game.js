import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { SoundEngine } from './audio.js?v=6';
import { createWorld, getTerrainHeight } from './world.js';
import { createHammershus } from './castle.js';
import { createAircraftManager } from './aircraft.js';
import { createSmokeFireTexture } from './pbr.js';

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
    autoDiveTitle: 'Styr automatisk mod Manteltårnet',
    planeCycleTitle: 'Skift fly (1-3)',
    camTitle: 'Skift kamera (C)',
    weatherTitle: 'Skift vejr',
    resetTitle: 'Start forfra (R)',
    invertTitle: 'Invertér højde',
    resetShort: 'Forfra',
    invertNormal: 'Normal',
    invertFlipped: 'Inverteret',
    camChase: 'Bagfra',
    camCockpit: 'Cockpit',
    camWing: 'Vinge',
    planeProp: 'Sportsfly',
    planePropDesc: 'Adræt · Klassisk',
    planeJet: 'F-16 Jet',
    planeJetDesc: '640 km/t · Efterbrænder',
    planeHeavy: 'Tungt Fly',
    planeHeavyDesc: 'Maks. ødelæggelse',
    hintKeys: 'WASD / Piletaster: Styr · Space/Shift: Turbo · C: Kamera · 1-3: Fly · R: Forfra',
    boost: 'TURBO',
    startSub:
      'Flyv lavt over Østersøen direkte mod Bornholms gamle borgruin — <strong>uden minimumshøjde</strong>. Vælg dit fly og se Manteltårnet, ringmuren og Slotsbroen styrte i grus.',
    startBtn: 'Start flyvetur',
    controlsSummary: 'Computer: Piletaster / WASD + Space (turbo) + C (cockpit) · Mobil: Joystick + Turbo',
    impactSpeed: 'ANSLAGSFART',
    destruction: 'ØDELAGT',
    blocksFlung: 'STEN BLÆST VÆK',
    orbitTip: 'Tip: Træk på skærmen for at dreje kameraet rundt om ruinerne',
    rebuildBtn: 'Genopbyg & flyv igen (R)',
    keepRubbleBtn: 'Flyv igen (behold ruiner)',
    zone_keep: '💥 MANTELTÅRNET RAMT!',
    zone_wall: '💥 RINGMUREN GENNEMBRUDT!',
    zone_tower: '💥 VESTTÅRNET FALDT!',
    zone_gate: '💥 PORTTÅRNET SPRÆNGT!',
    zone_bridge: '💥 SLOTSBROEN STYRTEDE SAMMEN!',
    zone_hall: '💥 BORGGÅRDEN RAMT!',
    hitTitleHuge: 'Hammershus er jævnet med jorden!',
    hitTitleMid: 'Fuldtræffer på Hammershus!',
    hitTitleSmall: 'Du ramte borgruinen!',
    hitDesc: 'Ingen minimumshøjde stod i vejen. Hundredvis af granit- og teglsten vælter ned ad klipperne og plasker i Østersøen.',
    cliffBadge: '🪨 KLIPPEKOLLISION',
    cliffTitle: 'Ramte Bornholms granitklipper!',
    cliffDesc: 'Tæt på! Sig lidt højere mod Manteltårnet eller tryk på "Sigt på borg".',
    seaBadge: '🌊 PLASK I ØSTERSØEN',
    seaTitle: 'Du dykkede ned i havet!',
    seaDesc: 'Lavtflyvning godkendt — men Hammershus ligger oppe på den 74 m høje klippe.',
    achRecord: '🏆 NY REKORD!',
    achTotal: '🔥 TOTAL JÆVNING!',
    achSonic: '⚡ SUPERSONISK TRÆFFER!',
    speedUnit: 'km/t',
  },
  en: {
    noFloor: 'MIN ALTITUDE: OFF',
    altLabel: 'ALTITUDE',
    spdLabel: 'SPEED',
    ruinLabel: 'HAMMERSHUS',
    autoDive: 'Aim at ruin',
    autoDiveTitle: 'Auto-steer straight toward Manteltårnet',
    planeCycleTitle: 'Switch aircraft (1-3)',
    camTitle: 'Switch camera (C)',
    weatherTitle: 'Switch weather',
    resetTitle: 'Reset (R)',
    invertTitle: 'Invert pitch',
    resetShort: 'Reset',
    invertNormal: 'Normal',
    invertFlipped: 'Inverted',
    camChase: 'Chase',
    camCockpit: 'Cockpit',
    camWing: 'Wing',
    planeProp: 'Prop Plane',
    planePropDesc: 'Nimble · Classic',
    planeJet: 'F-16 Jet',
    planeJetDesc: '640 km/h · Afterburner',
    planeHeavy: 'Heavy Cargo',
    planeHeavyDesc: 'Max demolition',
    hintKeys: 'WASD / Arrows: Steer · Space/Shift: Boost · C: Camera · 1-3: Aircraft · R: Reset',
    boost: 'BOOST',
    startSub:
      'Fly low across the Baltic Sea straight toward Bornholm’s medieval castle ruin — <strong>with zero minimum altitude</strong>. Pick your aircraft and watch Manteltårnet, the ramparts & stone bridge collapse.',
    startBtn: 'Start Flight',
    controlsSummary: 'Desktop: Arrows / WASD + Space (boost) + C (cockpit) · Mobile: Thumbstick + Boost',
    impactSpeed: 'IMPACT SPEED',
    destruction: 'DESTROYED',
    blocksFlung: 'STONES BLASTED',
    orbitTip: 'Tip: Drag anywhere on screen to orbit around the smoking ruins',
    rebuildBtn: 'Rebuild & Fly Again (R)',
    keepRubbleBtn: 'Fly Again (Keep Ruins)',
    zone_keep: '💥 MANTELTÅRNET HIT!',
    zone_wall: '💥 RAMPART BREACHED!',
    zone_tower: '💥 CLIFF TOWER DOWN!',
    zone_gate: '💥 GATEHOUSE OBLITERATED!',
    zone_bridge: '💥 STONE BRIDGE COLLAPSED!',
    zone_hall: '💥 COURTYARD HIT!',
    hitTitleHuge: 'Hammershus obliterated!',
    hitTitleMid: 'Direct hit on Hammershus!',
    hitTitleSmall: 'Castle ruin breached!',
    hitDesc: 'No altitude floor in sight. Hundreds of medieval granite and brick blocks cascade down the cliffs into the Baltic Sea.',
    cliffBadge: '🪨 CLIFF IMPACT',
    cliffTitle: 'Crashed into Bornholm’s cliffs!',
    cliffDesc: 'Close! Aim a little higher toward the central keep or tap "Aim at ruin".',
    seaBadge: '🌊 BALTIC SPLASH',
    seaTitle: 'Splashed into the Baltic Sea!',
    seaDesc: 'Low-altitude flight confirmed — Hammershus sits atop the 74 m granite cliff.',
    achRecord: '🏆 NEW RECORD!',
    achTotal: '🔥 TOTAL DEMOLITION!',
    achSonic: '⚡ SUPERSONIC HIT!',
    speedUnit: 'km/h',
  },
};

let lang = /^da\b/i.test(navigator.language || '') ? 'da' : 'en';
let invertY = (localStorage.getItem('hammershus_invertY') ?? 'true') === 'true';
const PLANE_ORDER = ['prop', 'jet', 'heavy'];
const WEATHER_ORDER = ['golden', 'sunset', 'storm'];
const WEATHER_ICONS = { golden: '☀️', sunset: '🌅', storm: '⛈️' };
const CAM_MODES = ['chase', 'cockpit', 'wing'];

function t(key) {
  return I18N[lang][key] || key;
}

// ============================================================================
// Renderer, Scene & World Initialization
// ============================================================================
const canvas = document.getElementById('scene');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 3));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.18;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.4, 2800);

// ============================================================================
// GTA 6 Post-Processing Pipeline: HDR UnrealBloom + Cinematic Grading + CA
// ============================================================================
const composer = new EffectComposer(renderer);
composer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 3));
const renderPass = new RenderPass(scene, camera);
composer.addPass(renderPass);

const bloomPass = new UnrealBloomPass(
  new THREE.Vector2(window.innerWidth, window.innerHeight),
  0.42, // subtle cinematic HDR glow strength
  0.55, // soft bloom radius
  0.92  // only true HDR highlights (sun, glints, afterburner, fireball core) bloom
);
composer.addPass(bloomPass);

const CinematicShader = {
  uniforms: {
    tDiffuse: { value: null },
    uTime: { value: 0 },
    uChromatic: { value: 0.0008 },
    uVignette: { value: 0.28 },
    uSaturation: { value: 1.12 },
    uContrast: { value: 1.06 },
  },
  vertexShader: `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: `
    uniform sampler2D tDiffuse;
    uniform float uTime;
    uniform float uChromatic;
    uniform float uVignette;
    uniform float uSaturation;
    uniform float uContrast;
    varying vec2 vUv;

    float rand(vec2 co) {
      return fract(sin(dot(co.xy, vec2(12.9898, 78.233))) * 43758.5453);
    }

    void main() {
      vec2 dir = vUv - 0.5;
      float dist = length(dir);
      vec2 offset = dir * uChromatic * (0.6 + dist * 2.4);

      float r = texture2D(tDiffuse, vUv + offset).r;
      float g = texture2D(tDiffuse, vUv).g;
      float b = texture2D(tDiffuse, vUv - offset).b;
      vec3 col = vec3(r, g, b);

      // Filmic saturation & subtle warm-highlight / cool-shadow split tone
      float luma = dot(col, vec3(0.2126, 0.7152, 0.0722));
      col = mix(vec3(luma), col, uSaturation);
      col = (col - 0.5) * uContrast + 0.5;
      col += vec3(0.018, 0.008, -0.012) * smoothstep(0.45, 1.0, luma);
      col += vec3(-0.008, 0.004, 0.016) * (1.0 - smoothstep(0.0, 0.45, luma));

      // Cinematic lens vignette
      float vig = smoothstep(0.95, 0.25, dist * (1.0 + uVignette));
      col *= mix(1.0 - uVignette, 1.0, vig);

      // Ultra-subtle organic 35mm film grain
      float grain = (rand(vUv + fract(uTime)) - 0.5) * 0.016;
      col += grain;

      gl_FragColor = vec4(max(col, 0.0), 1.0);
    }
  `,
};

const cinematicPass = new ShaderPass(CinematicShader);
composer.addPass(cinematicPass);
composer.addPass(new OutputPass());

const world = createWorld(scene, renderer);
const castle = createHammershus(scene);
const aircraft = createAircraftManager(scene);
const sound = new SoundEngine();

const smokeFireTex = createSmokeFireTexture();

// Dynamic explosion PointLight
const blastLight = new THREE.PointLight(0xff7b29, 0, 280, 1.35);
scene.add(blastLight);

// ============================================================================
// Explosion VFX & Persistent Ruin Fire Columns
// ============================================================================
const fxParticles = [];
const wreckageMeshes = [];
const shockwaves = [];
const activeFires = []; // Persistent burning spots on the cliff when choosing "Keep Ruins"!

const puffGeo = new THREE.DodecahedronGeometry(1, 1);
const sparkGeo = new THREE.BoxGeometry(0.55, 0.55, 0.55);
const ringGeo = new THREE.RingGeometry(0.72, 1.0, 40);

function spawnWaterSplash(origin, count = 8, scaleMult = 1.0) {
  for (let i = 0; i < count; i++) {
    const mat = new THREE.MeshStandardMaterial({
      color: i % 3 === 0 ? 0xe0f2fe : 0xffffff,
      roughness: 0.65,
      transparent: true,
      opacity: 0.88,
    });
    const m = new THREE.Mesh(puffGeo, mat);
    m.position.set(origin.x + (Math.random() - 0.5) * 4 * scaleMult, 0.6, origin.z + (Math.random() - 0.5) * 4 * scaleMult);
    m.scale.setScalar((1.1 + Math.random() * 2.2) * scaleMult);
    scene.add(m);
    const angle = Math.random() * Math.PI * 2;
    const spread = (5 + Math.random() * 19) * scaleMult;
    fxParticles.push({
      mesh: m,
      vel: new THREE.Vector3(Math.cos(angle) * spread, (12 + Math.random() * 24) * scaleMult, Math.sin(angle) * spread),
      gravity: -28,
      drag: 0.985,
      grow: 1.7 * scaleMult,
      age: 0,
      maxAge: 1.1 + Math.random() * 0.9,
      type: 'splash',
    });
  }
}

function spawnExplosion(origin, impactSpeed, blastMult = 1.0, isWater = false, isSecondary = false) {
  const power = Math.min(2.0, Math.max(0.8, (impactSpeed / 65) * blastMult)) * (isSecondary ? 0.68 : 1.0);

  if (isWater) {
    spawnWaterSplash(origin, 72, 1.35);
    return;
  }

  blastLight.position.copy(origin).add(new THREE.Vector3(0, 8, 0));
  blastLight.intensity = Math.max(blastLight.intensity, 220 * power);

  // Expanding horizontal & camera-facing shockwaves
  const ringMat = new THREE.MeshBasicMaterial({
    color: 0xffd79a,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.95,
  });
  const ring = new THREE.Mesh(ringGeo, ringMat);
  ring.position.copy(origin);
  ring.rotation.x = -Math.PI / 2;
  ring.scale.setScalar(2);
  scene.add(ring);
  shockwaves.push({ mesh: ring, age: 0, maxAge: 0.85, maxScale: 78 * power });

  const ring2 = new THREE.Mesh(ringGeo, ringMat.clone());
  ring2.position.copy(origin);
  ring2.lookAt(camera.position);
  ring2.scale.setScalar(2);
  scene.add(ring2);
  shockwaves.push({ mesh: ring2, age: 0, maxAge: 0.65, maxScale: 58 * power });

  // Volumetric HDR plasma fireball + soft painted billowing smoke sprites!
  const fireCount = Math.round((isSecondary ? 48 : 98) * power);
  for (let i = 0; i < fireCount; i++) {
    const isCore = i < fireCount * 0.3;
    const isSmoke = i > fireCount * 0.58;

    const mat = new THREE.SpriteMaterial({
      map: smokeFireTex,
      color: isCore ? new THREE.Color(2.8, 2.2, 1.1) : isSmoke ? new THREE.Color(0.16, 0.15, 0.14) : new THREE.Color(2.2, 0.72, 0.12),
      transparent: true,
      opacity: isSmoke ? 0.78 : 0.96,
      blending: isSmoke ? THREE.NormalBlending : THREE.AdditiveBlending,
      depthWrite: false,
    });
    const m = new THREE.Sprite(mat);
    m.position.copy(origin).add(
      new THREE.Vector3((Math.random() - 0.5) * 10, (Math.random() - 0.25) * 8, (Math.random() - 0.5) * 10)
    );
    const s = (isCore ? 11 + Math.random() * 10 : isSmoke ? 12 + Math.random() * 14 : 10 + Math.random() * 11) * Math.sqrt(power);
    m.scale.set(s, s, 1);
    scene.add(m);

    const theta = Math.random() * Math.PI * 2;
    const phi = Math.random() * Math.PI * 0.78;
    const spd = (isSmoke ? 12 : 18) + Math.random() * 36 * power;
    fxParticles.push({
      mesh: m,
      vel: new THREE.Vector3(
        Math.sin(phi) * Math.cos(theta) * spd,
        Math.cos(phi) * spd + (isSmoke ? 13 : 9),
        Math.sin(phi) * Math.sin(theta) * spd
      ),
      gravity: isSmoke ? 6.2 : 3.2,
      drag: 0.96,
      grow: isSmoke ? 12.0 : 8.5,
      age: 0,
      maxAge: isSmoke ? 4.4 + Math.random() * 2.5 : 1.15 + Math.random() * 1.0,
      type: isSmoke ? 'smoke' : 'fire',
    });
  }

  // HDR glowing sparks & molten embers (bloom brilliantly!)
  const sparkCount = isSecondary ? 40 : 90;
  for (let i = 0; i < sparkCount; i++) {
    const mat = new THREE.MeshBasicMaterial({
      color: i % 2 === 0 ? new THREE.Color(3.2, 2.4, 0.6) : new THREE.Color(2.8, 0.9, 0.1),
      transparent: true,
      opacity: 1,
    });
    const m = new THREE.Mesh(sparkGeo, mat);
    m.position.copy(origin);
    scene.add(m);
    const theta = Math.random() * Math.PI * 2;
    const spd = 28 + Math.random() * 68 * power;
    fxParticles.push({
      mesh: m,
      vel: new THREE.Vector3(Math.cos(theta) * spd, 16 + Math.random() * 44 * power, Math.sin(theta) * spd),
      gravity: -28,
      drag: 0.992,
      grow: 0,
      age: 0,
      maxAge: 1.5 + Math.random() * 1.5,
      type: 'spark',
    });
  }

  // Aircraft wreckage pieces on primary impact
  if (!isSecondary) {
    const parts = aircraft.getWreckageParts();
    parts.forEach((part) => {
      const m = new THREE.Mesh(part.geo, part.mat);
      m.position.copy(origin).add(
        new THREE.Vector3((Math.random() - 0.5) * 4, (Math.random() - 0.5) * 2.5, (Math.random() - 0.5) * 4)
      );
      m.castShadow = true;
      scene.add(m);
      const theta = Math.random() * Math.PI * 2;
      const spd = 18 + Math.random() * 32 * power;
      wreckageMeshes.push({
        mesh: m,
        vel: new THREE.Vector3(Math.cos(theta) * spd, 15 + Math.random() * 24, Math.sin(theta) * spd),
        angVel: new THREE.Vector3((Math.random() - 0.5) * 11, (Math.random() - 0.5) * 11, (Math.random() - 0.5) * 11),
      });
    });

    activeFires.push({ pos: origin.clone(), age: 0, timer: 0 });
    if (activeFires.length > 5) activeFires.shift();
  }
}

function clearFX(clearPersistentFires = true) {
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

  if (clearPersistentFires) {
    activeFires.length = 0;
  }
}

// ============================================================================
// Game State, Flight Model & Persistence
// ============================================================================
const START_POS = new THREE.Vector3(-225, 116, -215);
const TARGET_KEEP = new THREE.Vector3(-2, 85, -3);

let bestDestruction = 0;
try {
  bestDestruction = parseInt(localStorage.getItem('hammershus3d.best') || '0', 10) || 0;
} catch {}

const STATE = {
  mode: 'menu', // 'menu' | 'flying' | 'crashed'
  camModeIdx: 0,
  pos: new THREE.Vector3(),
  prevPos: new THREE.Vector3(),
  yaw: 0,
  pitch: 0,
  roll: 0,
  speed: 62,
  boosting: false,
  autoDive: false,
  crashTime: 0,
  crashOrigin: new THREE.Vector3(),
  crashKind: 'castle',
  hitZone: 'keep',
  secondaryBoomPending: false,
  secondaryBoomPos: new THREE.Vector3(),
  shake: 0,
  flashAlpha: 0,
  timeScale: 1,
  resultShown: false,
  lastImpactSpeed: 0,
  lastBlocksBlasted: 0,
  orbitYawOffset: 0,
  orbitPitchOffset: 0,
};

function updateRecordUI() {
  const badge = document.getElementById('badge-record');
  if (bestDestruction > 0) {
    badge.classList.remove('hidden');
    document.getElementById('val-record').textContent = `${bestDestruction}%`;
  }
}

function applyI18n() {
  document.documentElement.lang = lang;
  document.querySelectorAll('[data-i18n]').forEach((el) => {
    const key = el.getAttribute('data-i18n');
    if (I18N[lang][key] !== undefined) el.innerHTML = I18N[lang][key];
  });
  document.querySelectorAll('[data-i18n-title]').forEach((el) => {
    const key = el.getAttribute('data-i18n-title');
    if (I18N[lang][key] !== undefined) el.title = I18N[lang][key];
  });
  document.getElementById('btn-lang').textContent = lang === 'da' ? 'EN' : 'DA';
  document.getElementById('btn-lang-start').textContent = lang === 'da' ? 'English' : 'Dansk';
  document.getElementById('invert-state').textContent = invertY ? t('invertFlipped') : t('invertNormal');
  updateHudLabels();
}

function updateHudLabels() {
  const type = aircraft.getType();
  const planeKey = type === 'jet' ? 'planeJet' : type === 'heavy' ? 'planeHeavy' : 'planeProp';
  document.getElementById('hud-plane-name').textContent = t(planeKey);

  const cam = CAM_MODES[STATE.camModeIdx];
  const camKey = cam === 'cockpit' ? 'camCockpit' : cam === 'wing' ? 'camWing' : 'camChase';
  document.getElementById('hud-cam-name').textContent = t(camKey);
  document.getElementById('hud-weather-icon').textContent = WEATHER_ICONS[world.weather];
}

function selectAircraft(id) {
  aircraft.setType(id);
  document.querySelectorAll('.plane-card').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.plane === id);
  });
  updateHudLabels();
}

function selectWeather(w) {
  world.applyWeather(w);
  document.querySelectorAll('.w-pill').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.weather === w);
  });
  updateHudLabels();
}

function resetFlight(rebuild = true) {
  if (rebuild) castle.rebuild();
  clearFX(rebuild);

  const spec = aircraft.getSpec();
  STATE.mode = 'flying';
  STATE.pos.copy(START_POS);
  STATE.prevPos.copy(START_POS);

  const toTarget = TARGET_KEEP.clone().sub(START_POS);
  STATE.yaw = Math.atan2(-toTarget.x, -toTarget.z);
  const horiz = Math.hypot(toTarget.x, toTarget.z);
  STATE.pitch = Math.atan2(toTarget.y, horiz);
  STATE.roll = 0;
  STATE.speed = spec.cruiseSpeed;
  STATE.boosting = false;
  STATE.autoDive = false;
  STATE.crashTime = 0;
  STATE.shake = 0;
  STATE.flashAlpha = 0;
  STATE.timeScale = 1;
  STATE.resultShown = false;
  STATE.secondaryBoomPending = false;
  STATE.orbitYawOffset = 0;
  STATE.orbitPitchOffset = 0;

  aircraft.resetTrails();
  updatePlaneTransform();

  const cosP = Math.cos(STATE.pitch);
  const initFwd = new THREE.Vector3(-Math.sin(STATE.yaw) * cosP, Math.sin(STATE.pitch), -Math.cos(STATE.yaw) * cosP);
  camera.position.copy(STATE.pos).addScaledVector(initFwd, -spec.camDist).add(new THREE.Vector3(0, spec.camHeight, 0));
  camera.lookAt(STATE.pos.clone().addScaledVector(initFwd, 36));
  camera.fov = 60;
  camera.updateProjectionMatrix();

  document.getElementById('start-overlay').classList.add('hidden');
  document.getElementById('result-overlay').classList.add('hidden');
  document.getElementById('hud').classList.remove('hidden');
  document.getElementById('reticle').classList.remove('hidden');
  document.getElementById('flight-hud-center').classList.remove('hidden');
  document.getElementById('btn-autodive').classList.remove('active');
  document.getElementById('impact-flash').style.opacity = '0';

  const isCoarse = window.matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window;
  document.getElementById('touch-ui').classList.toggle('hidden', !isCoarse);
  document.getElementById('controls-hint').classList.toggle('hidden', isCoarse);
  updateRecordUI();
}

function updatePlaneTransform() {
  aircraft.root.position.copy(STATE.pos);
  aircraft.root.rotation.order = 'YXZ';
  aircraft.root.rotation.set(STATE.pitch, STATE.yaw, STATE.roll);
}

// ============================================================================
// Controls: Keyboard + Touch Stick + Post-Crash Drag Orbit
// ============================================================================
const keys = {};
const touchInput = { x: 0, y: 0, boost: false };

window.addEventListener('keydown', (e) => {
  keys[e.code] = true;
  if (e.code === 'KeyR' && STATE.mode !== 'menu') {
    resetFlight(true);
  }
  if (e.code === 'KeyC' && STATE.mode === 'flying') {
    STATE.camModeIdx = (STATE.camModeIdx + 1) % CAM_MODES.length;
    updateHudLabels();
  }
  if (e.code === 'Digit1') selectAircraft('prop');
  if (e.code === 'Digit2') selectAircraft('jet');
  if (e.code === 'Digit3') selectAircraft('heavy');
  if (e.code === 'Space' && STATE.mode === 'flying') {
    e.preventDefault();
  }
});

window.addEventListener('keyup', (e) => {
  keys[e.code] = false;
});

// Post-crash free drag orbit around the smoking ruins!
let orbitDrag = false;
let lastPointer = { x: 0, y: 0 };
canvas.addEventListener('pointerdown', (e) => {
  if (STATE.mode === 'crashed') {
    orbitDrag = true;
    lastPointer = { x: e.clientX, y: e.clientY };
  }
});
window.addEventListener('pointermove', (e) => {
  if (!orbitDrag || STATE.mode !== 'crashed') return;
  const dx = e.clientX - lastPointer.x;
  const dy = e.clientY - lastPointer.y;
  lastPointer = { x: e.clientX, y: e.clientY };
  STATE.orbitYawOffset -= dx * 0.0065;
  STATE.orbitPitchOffset = THREE.MathUtils.clamp(STATE.orbitPitchOffset + dy * 0.14, -22, 55);
});
window.addEventListener('pointerup', () => {
  orbitDrag = false;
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
      if (touch.identifier === stickTouchId) updateStick(touch.clientX, touch.clientY);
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

// Buttons
document.querySelectorAll('.plane-card').forEach((btn) => {
  btn.addEventListener('click', () => selectAircraft(btn.dataset.plane));
});

document.querySelectorAll('.w-pill').forEach((btn) => {
  btn.addEventListener('click', () => selectWeather(btn.dataset.weather));
});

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

document.getElementById('btn-plane-cycle').addEventListener('click', () => {
  const idx = (PLANE_ORDER.indexOf(aircraft.getType()) + 1) % PLANE_ORDER.length;
  selectAircraft(PLANE_ORDER[idx]);
});

document.getElementById('btn-cam').addEventListener('click', () => {
  STATE.camModeIdx = (STATE.camModeIdx + 1) % CAM_MODES.length;
  updateHudLabels();
});

document.getElementById('btn-weather').addEventListener('click', () => {
  const idx = (WEATHER_ORDER.indexOf(world.weather) + 1) % WEATHER_ORDER.length;
  selectWeather(WEATHER_ORDER[idx]);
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
updateRecordUI();

// ============================================================================
// Swept Collision Detection & Multi-Stage Demolition
// ============================================================================
function checkCollisions() {
  const spec = aircraft.getSpec();
  const segStart = STATE.prevPos;
  const segEnd = STATE.pos;
  const samples = 5;

  for (let s = 1; s <= samples; s++) {
    const frac = s / samples;
    const px = segStart.x + (segEnd.x - segStart.x) * frac;
    const py = segStart.y + (segEnd.y - segStart.y) * frac;
    const pz = segStart.z + (segEnd.z - segStart.z) * frac;

    const hitBlock = castle.checkHit(px, py, pz, spec.radius);
    if (hitBlock) {
      triggerCrash(new THREE.Vector3(px, py, pz), 'castle', hitBlock.zone);
      return;
    }

    if (py <= 1.2) {
      triggerCrash(new THREE.Vector3(px, 0.5, pz), 'sea', 'sea');
      return;
    }

    const groundY = getTerrainHeight(px, pz);
    if (py <= groundY + 1.6) {
      const onPlateau = Math.hypot(px, pz) < 38 && py > 60;
      triggerCrash(new THREE.Vector3(px, groundY + 1.2, pz), onPlateau ? 'castle' : 'cliff', onPlateau ? 'wall' : 'cliff');
      return;
    }
  }
}

function triggerCrash(point, kind, zone) {
  const spec = aircraft.getSpec();
  STATE.mode = 'crashed';
  STATE.crashKind = kind;
  STATE.hitZone = zone;
  STATE.crashOrigin.copy(point);
  STATE.crashTime = 0;
  STATE.resultShown = false;
  STATE.lastImpactSpeed = Math.round(STATE.speed * 3.6);
  STATE.autoDive = false;

  document.getElementById('reticle').classList.add('hidden');
  document.getElementById('flight-hud-center').classList.add('hidden');
  document.getElementById('speed-vignette').style.opacity = '0';
  document.getElementById('btn-autodive').classList.remove('active');
  aircraft.updateVisuals(0, false, false, false);
  sound.updateFlight(0, false, false, aircraft.getType(), point.y);

  if (kind === 'sea') {
    STATE.shake = 1.8;
    STATE.timeScale = 0.65;
    STATE.lastBlocksBlasted = 0;
    spawnExplosion(point, STATE.speed, spec.blastMult, true, false);
    sound.playSplash();
  } else {
    STATE.shake = (kind === 'castle' ? 5.8 : 3.6) * Math.sqrt(spec.blastMult);
    STATE.flashAlpha = kind === 'castle' ? 0.72 : 0.4;
    STATE.timeScale = 0.14; // Cinematic hit-stop slow-motion impact!
    STATE.lastBlocksBlasted = kind === 'castle' ? castle.blast(point, STATE.speed, spec.blastMult) : 0;
    spawnExplosion(point, STATE.speed, spec.blastMult, false, false);
    sound.playExplosion((STATE.speed / 65) * spec.blastMult, false);

    // Schedule secondary chain-reaction detonation inside the crumbling fortress!
    if (kind === 'castle') {
      STATE.secondaryBoomPending = true;
      STATE.secondaryBoomPos.copy(point).add(new THREE.Vector3((Math.random() - 0.5) * 14, 4, (Math.random() - 0.5) * 14));
    }
  }
}

function showResultOverlay() {
  const intact = castle.getIntegrity();
  const destroyed = 100 - intact;
  let isNewRecord = false;

  if (destroyed > bestDestruction) {
    bestDestruction = destroyed;
    isNewRecord = destroyed >= 10;
    try {
      localStorage.setItem('hammershus3d.best', String(bestDestruction));
    } catch {}
    updateRecordUI();
  }

  const badge = document.getElementById('result-badge');
  const ach = document.getElementById('result-ach');
  const title = document.getElementById('result-title');
  const desc = document.getElementById('result-desc');

  ach.classList.add('hidden');

  if (STATE.crashKind === 'castle') {
    badge.textContent = t(`zone_${STATE.hitZone}`);
    title.textContent = destroyed >= 70 ? t('hitTitleHuge') : destroyed >= 25 ? t('hitTitleMid') : t('hitTitleSmall');
    desc.textContent = t('hitDesc');

    if (destroyed >= 85) {
      ach.textContent = t('achTotal');
      ach.classList.remove('hidden');
    } else if (STATE.lastImpactSpeed >= 520) {
      ach.textContent = t('achSonic');
      ach.classList.remove('hidden');
    } else if (isNewRecord) {
      ach.textContent = t('achRecord');
      ach.classList.remove('hidden');
    }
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
  document.getElementById('ruin-bar-fill').style.width = `${intact}%`;

  document.getElementById('result-overlay').classList.remove('hidden');
}

// ============================================================================
// Flight Update & Main Loop
// ============================================================================
const clock = new THREE.Clock();
const camTargetPos = new THREE.Vector3();
const camLookTarget = new THREE.Vector3();
const projVec = new THREE.Vector3();
const horizonEl = document.getElementById('horizon-bars');
const flashEl = document.getElementById('impact-flash');
const vignetteEl = document.getElementById('speed-vignette');

function updateFlying(dt) {
  const spec = aircraft.getSpec();
  let steerX = 0;
  let steerY = 0;

  if (keys.ArrowLeft || keys.KeyA) steerX -= 1;
  if (keys.ArrowRight || keys.KeyD) steerX += 1;
  if (keys.ArrowUp || keys.KeyW) steerY += 1;
  if (keys.ArrowDown || keys.KeyS) steerY -= 1;

  if (Math.abs(touchInput.x) > 0.05) steerX = touchInput.x;
  if (Math.abs(touchInput.y) > 0.05) steerY = -touchInput.y;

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
    steerX = THREE.MathUtils.clamp(-yawErr * 2.4, -1, 1);

    const horiz = Math.hypot(toKeep.x, toKeep.z);
    const desiredPitch = Math.atan2(toKeep.y, horiz);
    steerY = THREE.MathUtils.clamp((desiredPitch - STATE.pitch) * 3.2, -1, 1);
  } else if (invertY) {
    steerY = -steerY;
  }

  STATE.boosting = !!(keys.Space || keys.ShiftLeft || keys.ShiftRight || touchInput.boost || STATE.autoDive);

  STATE.yaw -= steerX * spec.turnRate * dt;
  STATE.pitch = THREE.MathUtils.clamp(STATE.pitch + steerY * spec.pitchRate * dt, -1.25, 1.08);

  const targetRoll = -steerX * (aircraft.getType() === 'jet' ? 1.05 : 0.78);
  STATE.roll += (targetRoll - STATE.roll) * Math.min(1, dt * 8.0);

  const diveBonus = Math.max(0, -Math.sin(STATE.pitch)) * (aircraft.getType() === 'jet' ? 48 : 28);
  const targetSpeed = (STATE.boosting ? spec.boostSpeed : spec.cruiseSpeed) + diveBonus;
  STATE.speed += (targetSpeed - STATE.speed) * Math.min(1, dt * 3.6);

  STATE.prevPos.copy(STATE.pos);
  const cosPitch = Math.cos(STATE.pitch);
  const forward = new THREE.Vector3(
    -Math.sin(STATE.yaw) * cosPitch,
    Math.sin(STATE.pitch),
    -Math.cos(STATE.yaw) * cosPitch
  );
  STATE.pos.addScaledVector(forward, STATE.speed * dt);

  if (STATE.pos.length() > 920) {
    const inward = STATE.pos.clone().negate().normalize();
    STATE.yaw = Math.atan2(-inward.x, -inward.z);
  }
  if (STATE.pos.y > 360) STATE.pos.y = 360;

  updatePlaneTransform();

  const camMode = CAM_MODES[STATE.camModeIdx];
  const isCockpit = camMode === 'cockpit';
  aircraft.updateVisuals(dt, STATE.boosting, true, isCockpit);

  // Camera placement per selected mode
  const targetFov = STATE.boosting ? (aircraft.getType() === 'jet' ? 76 : 69) : 60;
  if (Math.abs(camera.fov - targetFov) > 0.05) {
    camera.fov += (targetFov - camera.fov) * Math.min(1, dt * 5.2);
    camera.updateProjectionMatrix();
  }

  if (isCockpit) {
    aircraft.root.updateMatrixWorld(true);
    const eyeWorld = spec.cockpitOffset.clone().applyMatrix4(aircraft.root.matrixWorld);
    camera.position.copy(eyeWorld);
    camera.quaternion.copy(aircraft.root.quaternion);
  } else if (camMode === 'wing') {
    aircraft.root.updateMatrixWorld(true);
    const wingCamPos = new THREE.Vector3(spec.camDist * 0.45, spec.camHeight * 0.65, spec.camDist * 0.55).applyMatrix4(
      aircraft.root.matrixWorld
    );
    wingCamPos.y = Math.max(2.0, wingCamPos.y);
    camera.position.lerp(wingCamPos, Math.min(1, dt * 10));
    camera.lookAt(STATE.pos.clone().addScaledVector(forward, 26));
  } else {
    const behind = forward.clone().multiplyScalar(-spec.camDist);
    camTargetPos.copy(STATE.pos).add(behind).add(new THREE.Vector3(0, spec.camHeight, 0));
    camTargetPos.y = Math.max(2.2, camTargetPos.y);
    camera.position.lerp(camTargetPos, Math.min(1, dt * 9.0));
    // Subtle high-speed rumble on fighter jet boost!
    if (STATE.boosting) {
      const rumble = aircraft.getType() === 'jet' ? 0.24 : 0.1;
      camera.position.x += (Math.random() - 0.5) * rumble;
      camera.position.y += (Math.random() - 0.5) * rumble;
    }
    camLookTarget.copy(STATE.pos).addScaledVector(forward, 38);
    camera.lookAt(camLookTarget);
  }

  // Speed vignette & horizon bars
  vignetteEl.style.opacity = STATE.boosting ? '0.85' : '0';
  const rollDeg = THREE.MathUtils.radToDeg(STATE.roll);
  const pitchPx = THREE.MathUtils.clamp(STATE.pitch * 36, -34, 34);
  horizonEl.style.transform = `translateY(${pitchPx}px) rotate(${rollDeg}deg)`;

  // Low-altitude sea wake spray when skimming below 8m!
  if (STATE.pos.y < 8.5 && Math.random() < 0.55) {
    spawnWaterSplash(new THREE.Vector3(STATE.pos.x, 0.4, STATE.pos.z), 2, 0.65);
  }

  const speedNorm = THREE.MathUtils.clamp((STATE.speed - 48) / 115, 0, 1);
  sound.updateFlight(speedNorm, STATE.boosting, true, aircraft.getType(), STATE.pos.y);

  // HUD readouts
  const intact = castle.getIntegrity();
  document.getElementById('val-alt').textContent = `${Math.max(0, Math.round(STATE.pos.y))} m`;
  document.getElementById('val-spd').textContent = `${Math.round(STATE.speed * 3.6)} ${t('speedUnit')}`;
  document.getElementById('val-ruin').textContent = `${intact}%`;
  document.getElementById('ruin-bar-fill').style.width = `${intact}%`;

  updateReticle();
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
  ret.style.opacity = '1';
  ret.style.left = `${Math.max(pad, Math.min(window.innerWidth - pad, x))}px`;
  ret.style.top = `${Math.max(pad + 50, Math.min(window.innerHeight - pad, y))}px`;
}

function updateFX(dt, rawDt) {
  // Screen impact flash decay
  if (STATE.flashAlpha > 0.005) {
    STATE.flashAlpha *= Math.pow(0.015, rawDt);
    flashEl.style.opacity = String(STATE.flashAlpha.toFixed(3));
  } else if (STATE.flashAlpha > 0) {
    STATE.flashAlpha = 0;
    flashEl.style.opacity = '0';
  }

  // Dynamic explosion light decay
  if (blastLight.intensity > 0.1) {
    blastLight.intensity *= Math.pow(0.06, dt);
  } else {
    blastLight.intensity = 0;
  }

  // Persistent smoldering fire & rising smoke columns on damaged ruins
  for (const fire of activeFires) {
    fire.age += rawDt;
    if (fire.age > 35) continue;
    fire.timer += rawDt;
    if (fire.timer > 0.18) {
      fire.timer = 0;
      const isEmber = Math.random() < 0.28;
      const mat = new THREE.SpriteMaterial({
        map: smokeFireTex,
        color: isEmber ? new THREE.Color(2.1, 0.65, 0.1) : new THREE.Color(0.16, 0.15, 0.14),
        transparent: true,
        opacity: isEmber ? 0.72 : 0.65,
        blending: isEmber ? THREE.AdditiveBlending : THREE.NormalBlending,
        depthWrite: false,
      });
      const m = new THREE.Sprite(mat);
      m.position.copy(fire.pos).add(new THREE.Vector3((Math.random() - 0.5) * 11, 2.0, (Math.random() - 0.5) * 11));
      const sz = 9 + Math.random() * 8;
      m.scale.set(sz, sz, 1);
      scene.add(m);
      fxParticles.push({
        mesh: m,
        vel: new THREE.Vector3((Math.random() - 0.5) * 4.5, 9 + Math.random() * 6.5, (Math.random() - 0.5) * 4.5),
        gravity: 2.3,
        drag: 0.985,
        grow: 7.5,
        age: 0,
        maxAge: 3.6 + Math.random() * 1.8,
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
    s.mesh.scale.setScalar(2 + Math.pow(p, 0.52) * s.maxScale);
    s.mesh.material.opacity = (1 - p) * 0.9;
  }

  // Particles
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
    if (p.grow > 0) p.mesh.scale.addScalar(p.grow * dt);
    p.mesh.material.opacity = Math.max(0, (1 - frac) * (p.type === 'smoke' ? 0.72 : 0.96));
    if (p.type === 'fire' && frac > 0.45) {
      p.mesh.material.color.lerp(new THREE.Color(0.4, 0.12, 0.04), dt * 3.5);
    }
  }

  // Aircraft wreckage
  for (const w of wreckageMeshes) {
    w.vel.y -= 29 * dt;
    w.mesh.position.addScaledVector(w.vel, dt);
    w.mesh.rotation.x += w.angVel.x * dt;
    w.mesh.rotation.y += w.angVel.y * dt;
    w.mesh.rotation.z += w.angVel.z * dt;
    const gy = getTerrainHeight(w.mesh.position.x, w.mesh.position.z);
    if (w.mesh.position.y < gy + 0.6) {
      w.mesh.position.y = gy + 0.6;
      w.vel.y *= -0.34;
      w.vel.x *= 0.64;
      w.vel.z *= 0.64;
      w.angVel.multiplyScalar(0.58);
    }
  }
}

function animate() {
  requestAnimationFrame(animate);
  const rawDt = Math.min(0.05, clock.getDelta());
  const elapsed = clock.elapsedTime;

  if (STATE.timeScale < 1) {
    STATE.timeScale = Math.min(1, STATE.timeScale + rawDt * 0.95);
  }
  const dt = rawDt * STATE.timeScale;

  world.update(elapsed, rawDt, STATE.mode === 'flying' ? STATE.pos : TARGET_KEEP);

  if (STATE.mode === 'menu') {
    const angle = -2.35 + Math.sin(elapsed * 0.16) * 0.36;
    camera.position.set(Math.cos(angle) * 98, 99 + Math.sin(elapsed * 0.35) * 3, Math.sin(angle) * 98);
    camera.lookAt(0, 56, 0);
    aircraft.updateVisuals(rawDt, false, false, false);
    sound.updateFlight(0, false, false, aircraft.getType(), 100);
  } else if (STATE.mode === 'flying') {
    updateFlying(dt);
  } else if (STATE.mode === 'crashed') {
    STATE.crashTime += rawDt;

    // Trigger dramatic secondary explosion!
    if (STATE.secondaryBoomPending && STATE.crashTime > 0.45) {
      STATE.secondaryBoomPending = false;
      const spec = aircraft.getSpec();
      castle.blast(STATE.secondaryBoomPos, STATE.speed * 0.72, spec.blastMult * 0.75);
      spawnExplosion(STATE.secondaryBoomPos, STATE.speed, spec.blastMult, false, true);
      sound.playExplosion((STATE.speed / 65) * spec.blastMult, true);
      STATE.shake = Math.max(STATE.shake, 3.2);
    }

    const orbitAngle = STATE.yaw + Math.PI * 0.22 + STATE.crashTime * 0.24 + STATE.orbitYawOffset;
    const orbitDist = STATE.crashKind === 'sea' ? 48 : 76 + Math.min(34, STATE.crashTime * 5.5);
    const orbitH = (STATE.crashKind === 'sea' ? 24 : 34 + Math.min(16, STATE.crashTime * 2.5)) + STATE.orbitPitchOffset;

    camTargetPos.set(
      STATE.crashOrigin.x + Math.sin(orbitAngle) * orbitDist,
      Math.max(5, STATE.crashOrigin.y + orbitH),
      STATE.crashOrigin.z + Math.cos(orbitAngle) * orbitDist
    );
    camera.position.lerp(camTargetPos, Math.min(1, rawDt * 2.8));

    if (STATE.shake > 0.02) {
      camera.position.x += (Math.random() - 0.5) * STATE.shake;
      camera.position.y += (Math.random() - 0.5) * STATE.shake;
      camera.position.z += (Math.random() - 0.5) * STATE.shake;
      STATE.shake *= Math.pow(0.12, rawDt);
    }

    camera.lookAt(STATE.crashOrigin.x, STATE.crashOrigin.y + 4, STATE.crashOrigin.z);

    if (!STATE.resultShown && STATE.crashTime > 1.75) {
      STATE.resultShown = true;
      showResultOverlay();
    }
  }

  castle.updatePhysics(dt, (pos) => spawnWaterSplash(pos, 5, 0.75));
  updateFX(dt, rawDt);

  // Dynamic GTA 6 post-processing uniforms (impact chromatic aberration + boost punch)
  cinematicPass.uniforms.uTime.value = elapsed;
  const targetCA =
    STATE.shake > 0.1
      ? 0.001 + STATE.shake * 0.0022
      : STATE.mode === 'flying' && STATE.boosting
        ? 0.0022
        : 0.0006;
  cinematicPass.uniforms.uChromatic.value += (targetCA - cinematicPass.uniforms.uChromatic.value) * Math.min(1, rawDt * 8);
  cinematicPass.uniforms.uVignette.value = STATE.mode === 'flying' && STATE.boosting ? 0.36 : 0.24;

  composer.render();
}

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  composer.setSize(window.innerWidth, window.innerHeight);
  bloomPass.resolution.set(window.innerWidth, window.innerHeight);
});

animate();
