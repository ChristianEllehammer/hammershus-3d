import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { SoundEngine } from './audio.js?v=46';
import { createWorld, getTerrainHeight } from './world.js?v=46';
import { createHammershus } from './castle.js';
import { createFolkemodet, getFolkemodetTerrainHeight } from './folkemodet.js?v=46';
import { createKrollebolleBoss, getBossTerrainHeight } from './krollebolle.js?v=46';
import { createBornholmExtras } from './extras.js?v=46';
import { createRunwayPreFlight } from './runway.js?v=46';
import { saveScore, syncLeaderboard, filterScores, getSavedPlayerName, levelLabel, computeGrade, escapeHtml } from './leaderboard.js?v=46';
import {
  UPGRADE_DEFS, loadPilotProfile, setSelectedTier, getLadderTierSpec,
  getRankInfo, getRebirthBonuses, getRebirthStatus, performRebirth,
  getUpgradeMultipliers, canAffordAnyUpgrade, buyUpgrade, awardMissionProgress,
} from './progression.js?v=46';
import { createAircraftManager } from './aircraft.js?v=46';
import { createSmokeFireTexture } from './pbr.js?v=46';
import { preloadPBR, getPBRSet } from './pbr.js?v=46';
import { getActiveStyleId, applyStyleToWorld, initStyleHUD, GAME_STYLES } from './styles.js?v=46';

// ============================================================================
// Localization (DA / EN) — identical to v5
// ============================================================================
const I18N = {
  da: {
    noFloor: 'MIN HØJDE: INGEN', altLabel: 'HØJDE', spdLabel: 'FART',
    ruinLabel: 'HAMMERSHUS', autoDive: 'Auto-sigt på borg', planeLabel: 'Fly',
    camLabel: 'Kamera (C)', weatherLabel: 'Vejr', langLabel: 'Sprog',
    fireLbl: 'Homing', carpetLbl: 'Tæppe 5×', flareLbl: 'Flares', ejectBtn: 'Eject',
    slomoBtn: 'Slow-Mo (T)', invertYLabel: 'Y-akse (I)', invertOn: 'Inverteret',
    invertOff: 'Normal', allEditions: 'Alle versioner', camChase: 'Bagfra',
    camCockpit: 'Cockpit', camWing: 'Vinge', planeJet: 'F-22 Stealth',
    planeJetDesc: 'Mach 1 · Missiler', planeProp: 'Sportsfly',
    planePropDesc: 'Adræt · Stunts', planeHeavy: 'Tungt Fly',
    planeHeavyDesc: 'Maks. skade', hintKeys: 'WASD/Pile: Styr · Space: Mach · C: Cockpit',
    boost: 'MACH', startSub: 'Ingen minimumshøjde. Vælg bane, sværhedsgrad og fly — og let fra Bornholms landingsbane.',
    startBtn: '▶ Start', impactSpeed: 'FART', destruction: 'ØDELAGT', damageCost: 'SKADE',
    orbitTip: 'Træk for at dreje kameraet · Tryk R for ny tur', rebuildBtn: 'Spil igen (R)',
    runwayBtn: '🚶 Bane', hangarBtn: 'Hangar',
    zone_keep: '💥 MANTELTÅRNET', zone_wall: '💥 RINGMUREN', zone_tower: '💥 BASTIONSTÅRNET',
    zone_gate: '💥 PORTTÅRNET', zone_bridge: '💥 SLOTSBROEN', zone_hall: '💥 BORGGÅRDEN',
    zone_domen: '💥 DOMEN', zone_stage: '🎸 HOVEDSCENEN', zone_tent: '🎪 FOLKEMØDE-TELT',
    zone_ship: '⛵ HAVNESKIB', zone_pier: '🪵 HAVNEKAJ', zone_rogeri: '🐟 ALLINGE RØGERI',
    zone_kirke: '⛪ ALLINGE KIRKE', zone_town: '🏘️ ALLINGE',
    hitTitleHuge: 'Hammershus jævnet!', hitTitleMid: 'Fuldtræffer!', hitTitleSmall: 'Borgen ramt!',
    hitDesc: 'Granit og teglsten vælter ud over Bornholms klipper.',
    cliffBadge: '🪨 KLIPPE', cliffTitle: 'Ramte klipperne', cliffDesc: 'Prøv en højere vinkel ind over borgen.',
    seaBadge: '🌊 ØSTERSØEN', seaTitle: 'I vandet', seaDesc: 'Hammershus ligger 74 m oppe på klippen.',
    achRecord: '🏆 NY REKORD!', achTotal: '🔥 TOTAL JÆVNING!', achSonic: '⚡ MACH 1 TRÆFFER!',
    achEject: '🪂 GTA EJECT KILL!', stuntMach: '⚡ MACH 1 SONIC BOOM!',
    stuntBridge: '🌉 FLØJ UNDER SLOTSBROEN!', stuntSkim: '🌊 BALTIC WAVE SKIMMER!',
    stuntEject: '🪂 PILOT EJECTED — SE SHOWET!', speedUnit: 'km/t',
  },
  en: {
    noFloor: 'MIN ALTITUDE: OFF', altLabel: 'ALTITUDE', spdLabel: 'SPEED',
    ruinLabel: 'HAMMERSHUS', autoDive: 'Auto-aim at ruin', planeLabel: 'Aircraft',
    camLabel: 'Camera (C)', weatherLabel: 'Weather', langLabel: 'Language',
    fireLbl: 'Homing', carpetLbl: 'Carpet 5×', flareLbl: 'Flares', ejectBtn: 'Eject',
    slomoBtn: 'Slow-Mo (T)', invertYLabel: 'Y-Axis (I)', invertOn: 'Inverted',
    invertOff: 'Normal', allEditions: 'All Editions', camChase: 'Chase',
    camCockpit: 'Cockpit', camWing: 'Wing', planeJet: 'F-22 Stealth',
    planeJetDesc: 'Mach 1 · Missiles', planeProp: 'Prop Racer',
    planePropDesc: 'Nimble · Stunts', planeHeavy: 'Heavy Cargo',
    planeHeavyDesc: 'Max damage', hintKeys: 'WASD/Arrows: Steer · Space: Mach · C: Cockpit',
    boost: 'MACH', startSub: 'Zero altitude floor. Pick a map, difficulty, and aircraft — then take off from Bornholm.',
    startBtn: '▶ Launch', impactSpeed: 'SPEED', destruction: 'DESTROYED', damageCost: 'DAMAGE',
    orbitTip: 'Drag to orbit · Press R to fly again', rebuildBtn: 'Play Again (R)',
    runwayBtn: '🚶 Runway', hangarBtn: 'Hangar',
    zone_keep: '💥 MANTELTÅRNET', zone_wall: '💥 CURTAIN WALL', zone_tower: '💥 BASTION TOWER',
    zone_gate: '💥 GATEHOUSE', zone_bridge: '💥 VIADUCT', zone_hall: '💥 COURTYARD',
    zone_domen: '💥 DOMEN', zone_stage: '🎸 MAIN STAGE', zone_tent: '🎪 FESTIVAL TENT',
    zone_ship: '⛵ HARBOUR SHIP', zone_pier: '🪵 ALLINGE PIER', zone_rogeri: '🐟 SMOKEHOUSE',
    zone_kirke: '⛪ ALLINGE CHURCH', zone_town: '🏘️ ALLINGE',
    hitTitleHuge: 'Hammershus leveled!', hitTitleMid: 'Direct hit!', hitTitleSmall: 'Fortress damaged!',
    hitDesc: 'Granite and brick tumble down the cliffs into the Baltic.',
    cliffBadge: '🪨 CLIFF', cliffTitle: 'Hit the cliffs', cliffDesc: 'Pull up slightly higher on your next pass.',
    seaBadge: '🌊 BALTIC SEA', seaTitle: 'Splashed down', seaDesc: 'Hammershus sits 74m up on the headland.',
    achRecord: '🏆 NEW RECORD!', achTotal: '🔥 TOTAL DEMOLITION!', achSonic: '⚡ MACH 1 IMPACT!',
    achEject: '🪂 GTA EJECT KILL!', stuntMach: '⚡ MACH 1 SONIC BOOM!',
    stuntBridge: '🌉 THREADED SLOTSBROEN!', stuntSkim: '🌊 BALTIC WAVE SKIMMER!',
    stuntEject: '🪂 PILOT EJECTED — WATCH IMPACT!', speedUnit: 'km/h',
  },
};

let lang = /^da\b/i.test(navigator.language || '') ? 'da' : 'en';
const PLANE_ORDER = ['jet', 'prop', 'heavy'];
const WEATHER_ORDER = ['golden', 'sunset', 'storm'];
const WEATHER_ICONS = { golden: '☀️', sunset: '🌅', storm: '⛈️' };
const CAM_MODES = ['chase', 'cockpit', 'wing'];

function t(key) { return I18N[lang][key] || key; }

function formatDKK(val) {
  if (val >= 1_000_000) return `${(val / 1_000_000).toFixed(1).replace('.', ',')} M KR.`;
  if (val >= 1_000) return `${Math.round(val / 1_000)} K KR.`;
  return `${val} KR.`;
}

// One small toast at a time. Important toasts (level unlocks, boss phases, damage)
// are not overwritten by minor ones for a moment, and repeats are dropped.
let toastLast = { text: '', at: 0, important: false };
function showStuntToast(text, important = false) {
  const feed = document.getElementById('stunt-feed');
  if (!feed) return;
  const now = performance.now();
  const age = now - toastLast.at;
  if (text === toastLast.text && age < 1500) return;
  if (!important && toastLast.important && age < 1200) return;
  toastLast = { text, at: now, important };
  while (feed.children.length >= 1) feed.firstElementChild.remove();
  const el = document.createElement('div');
  el.className = `stunt-toast${important ? ' important' : ''}`;
  el.textContent = text;
  feed.appendChild(el);
  setTimeout(() => el.remove(), important ? 2000 : 1300);
}

let hitmarkerTimer = null;
function triggerHitmarker(isCrit = false) {
  const hm = document.getElementById('hitmarker');
  if (!hm) return;
  hm.classList.remove('show', 'crit');
  void hm.offsetWidth;
  if (isCrit) hm.classList.add('crit');
  hm.classList.add('show');
  clearTimeout(hitmarkerTimer);
  hitmarkerTimer = setTimeout(() => hm.classList.remove('show', 'crit'), isCrit ? 220 : 140);
  sound.playHitmarker(isCrit);
}

const popupProj = new THREE.Vector3();
function spawnScorePopup(worldPos, text, kind = '') {
  const layer = document.getElementById('fx-popups');
  if (!layer || !worldPos) return;
  popupProj.copy(worldPos).project(camera);
  if (popupProj.z > 1) return;
  const vw = window.visualViewport?.width || window.innerWidth;
  const vh = window.visualViewport?.height || window.innerHeight;
  const x = (popupProj.x * 0.5 + 0.5) * vw;
  const y = (-popupProj.y * 0.5 + 0.5) * vh;
  if (x < 16 || x > vw - 16 || y < 56 || y > vh - 70) return;
  while (layer.children.length >= 3) layer.firstElementChild.remove();
  const el = document.createElement('div');
  el.className = `fx-pop${kind ? ' ' + kind : ''}`;
  el.textContent = text;
  el.style.left = `${x.toFixed(0)}px`;
  el.style.top = `${y.toFixed(0)}px`;
  layer.appendChild(el);
  setTimeout(() => el.remove(), 800);
}

// ============================================================================
// Zero-GC scratch objects (module scope — zero allocations inside animate())
// ============================================================================
const S = {
  v3a: new THREE.Vector3(), v3b: new THREE.Vector3(), v3c: new THREE.Vector3(), v3d: new THREE.Vector3(),
  q: new THREE.Quaternion(), m4: new THREE.Matrix4(), euler: new THREE.Euler(),
  color: new THREE.Color(),
};

// ============================================================================
// Renderer, Scene & Post-Processing Stack (GTAO + half-res Bloom + Cinematic)
// ============================================================================
const canvas = document.getElementById('scene');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
// Retina at 2x through the full post stack is 4x the pixels; 1.5x looks nearly identical.
const maxDPR = Math.min(window.devicePixelRatio || 1, 1.5);
renderer.setPixelRatio(maxDPR);
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.08;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.4, 2900);

const composer = new EffectComposer(renderer);
composer.setPixelRatio(maxDPR);
composer.addPass(new RenderPass(scene, camera));

const bloomPass = new UnrealBloomPass(
  new THREE.Vector2(Math.max(256, Math.floor(window.innerWidth * 0.5)), Math.max(256, Math.floor(window.innerHeight * 0.5))),
  0.24, 0.5, 1.45
);
composer.addPass(bloomPass);

const CinematicShader = {
  uniforms: {
    tDiffuse: { value: null }, uResolution: { value: new THREE.Vector2(window.innerWidth, window.innerHeight) },
    uTime: { value: 0 }, uChromatic: { value: 0.0007 }, uVignette: { value: 0.25 },
    uSaturation: { value: 1.15 }, uContrast: { value: 1.07 }, uPixelSize: { value: 1.0 },
    uStyleMode: { value: 0.0 }, uScanlines: { value: 0.0 }, uSpeedBlur: { value: 0.0 },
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
    uniform vec2 uResolution;
    uniform float uTime;
    uniform float uChromatic;
    uniform float uVignette;
    uniform float uSaturation;
    uniform float uContrast;
    uniform float uPixelSize;
    uniform float uStyleMode;
    uniform float uScanlines;
    uniform float uSpeedBlur;
    varying vec2 vUv;
    float rand(vec2 co) { return fract(sin(dot(co.xy, vec2(12.9898, 78.233))) * 43758.5453); }
    void main() {
      vec2 uv = vUv;
      if (uPixelSize > 1.05) {
        vec2 grid = max(vec2(64.0), uResolution / uPixelSize);
        uv = (floor(uv * grid) + 0.5) / grid;
      }
      vec2 dir = uv - 0.5;
      float dist = length(dir);
      vec2 offset = dir * uChromatic * (0.6 + dist * 2.5);
      float r = texture2D(tDiffuse, uv + offset).r;
      float g = texture2D(tDiffuse, uv).g;
      float b = texture2D(tDiffuse, uv - offset).b;
      vec3 sharpCol = vec3(r, g, b);
      vec3 col = sharpCol;
      if (uSpeedBlur > 0.002) {
        vec3 acc = vec3(0.0);
        float tot = 0.0;
        for (int i = 0; i < 8; i++) {
          float f = float(i) / 7.0;
          vec2 suv = clamp(uv - dir * (f * uSpeedBlur * 0.085), 0.001, 0.999);
          float w = 1.0 - f * 0.55;
          acc += texture2D(tDiffuse, suv).rgb * w;
          tot += w;
        }
        col = mix(sharpCol, acc / tot, clamp(uSpeedBlur * 0.7, 0.0, 0.7));
      }
      if (uPixelSize <= 1.05) {
        vec2 px = 1.0 / max(uResolution, vec2(1.0));
        vec3 n = texture2D(tDiffuse, uv + vec2(0.0, px.y)).rgb;
        vec3 s = texture2D(tDiffuse, uv - vec2(0.0, px.y)).rgb;
        vec3 e = texture2D(tDiffuse, uv + vec2(px.x, 0.0)).rgb;
        vec3 w = texture2D(tDiffuse, uv - vec2(px.x, 0.0)).rgb;
        vec3 blur = (n + s + e + w) * 0.25;
        vec3 detail = col - blur;
        col = clamp(col + detail * 0.42, 0.0, 1.5);
      }
      float luma = dot(col, vec3(0.2126, 0.7152, 0.0722));
      col = mix(vec3(luma), col, uSaturation);
      col = (col - 0.5) * uContrast + 0.5;
      if (uStyleMode < 0.5) {
        col += vec3(0.018, 0.008, -0.008) * smoothstep(0.42, 1.0, luma);
        col += vec3(-0.006, 0.006, 0.016) * (1.0 - smoothstep(0.0, 0.45, luma));
        col += (rand(uv * uResolution + fract(uTime)) - 0.5) * 0.008;
      } else if (uStyleMode < 1.5) {
        col = floor(col * 10.0 + 0.5) / 10.0;
      } else if (uStyleMode < 2.5) {
        col = floor(col * 14.0 + 0.5) / 14.0;
        col *= vec3(1.08, 0.94, 0.76);
      } else if (uStyleMode < 3.5) {
        col = mix(col, vec3(luma * 1.04, luma * 1.0, luma * 0.9), 0.22);
        col += vec3(0.03, 0.01, -0.02) * smoothstep(0.5, 1.0, luma);
        col += vec3(-0.02, 0.01, 0.03) * (1.0 - smoothstep(0.0, 0.45, luma));
      } else if (uStyleMode < 4.5) {
        col.r = pow(max(col.r, 0.0), 0.92) * 1.12;
        col.b = pow(max(col.b, 0.0), 0.9) * 1.18;
        col += vec3(0.08, -0.02, 0.09) * smoothstep(0.2, 0.85, luma);
      } else {
        float q = floor(clamp(luma, 0.0, 0.999) * 4.0);
        if (q < 0.5) col = vec3(0.059, 0.220, 0.059);
        else if (q < 1.5) col = vec3(0.188, 0.384, 0.188);
        else if (q < 2.5) col = vec3(0.545, 0.675, 0.059);
        else col = vec3(0.608, 0.737, 0.059);
      }
      if (uScanlines > 0.01) {
        float sl = sin(vUv.y * uResolution.y * 1.45) * 0.5 + 0.5;
        col *= 1.0 - uScanlines * (1.0 - sl);
      }
      float vig = smoothstep(0.95, 0.24, dist * (1.0 + uVignette));
      col *= mix(1.0 - uVignette, 1.0, vig);
      float grain = (rand(vUv + fract(uTime)) - 0.5) * 0.014;
      col += grain;
      gl_FragColor = vec4(max(col, 0.0), 1.0);
    }
  `,
};
const cinematicPass = new ShaderPass(CinematicShader);
composer.addPass(cinematicPass);
composer.addPass(new OutputPass());


// ============================================================================
// Automatic FPS Governor (ULTRA vs MOBILE + live fallback)
// ============================================================================
const isTouch = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
const isMobileViewport = window.innerWidth <= 768;
const GOV = {
  mode: (isTouch || isMobileViewport) ? 'MOBILE' : 'ULTRA',
  level: 0, // 0=full, 1=no sea reflector, 2=lower render scale + bloom, 3=shadow 1536, 4=shadow 1024 + scale 1.0
  frames: 0, t: 0, fps: 60, samples: [],
  lowSince: null, highSince: null,
  warmup: 3.5, // ignore startup/streaming hitches right after boot
  manualOverride: null, // 'ULTRA' | 'MOBILE' | null
  get activeMode() { return this.manualOverride || this.mode; },
};
function governorSetMode(m) {
  GOV.manualOverride = m;
  document.getElementById('gov-mode')?.textContent && (document.getElementById('gov-mode').textContent = m);
  governorApplyLevel(GOV.level);
}
// Quality levels, cheapest cut first:
// 0 full · 1 sea mirror off · 2 render scale 1.25 + low bloom · 3 shadow 1536 · 4 shadow 1024 + scale 1.0
const GOV_MAX = 4;
function governorPixelRatio() {
  if (GOV.level >= 4) return 1;
  if (GOV.level >= 2) return Math.min(maxDPR, 1.25);
  return maxDPR;
}
function governorApplyLevel(level) {
  GOV.level = Math.max(0, Math.min(GOV_MAX, level));
  const m = GOV.activeMode;
  const desktop = m === 'ULTRA';
  if (world.sea) {
    const useRefl = desktop && GOV.level < 1;
    if (typeof world.sea.setReflectionEnabled === 'function') world.sea.setReflectionEnabled(useRefl);
    else if (world.sea.reflector) world.sea.reflector.visible = useRefl;
  }
  // Shadow map size: crisp 2048 on ULTRA, stepped down by the governor
  const shadowSize = (GOV.level >= 4 || m === 'MOBILE') ? 1024 : (GOV.level >= 3 ? 1536 : 2048);
  if (world.sunLight && world.sunLight.shadow && world.sunLight.shadow.mapSize.x !== shadowSize) {
    world.sunLight.shadow.mapSize.set(shadowSize, shadowSize);
    world.sunLight.shadow.map?.dispose();
    world.sunLight.shadow.map = null;
    world.sunLight.shadow.needsUpdate = true;
  }
  const pr = (m === 'MOBILE') ? Math.min(maxDPR, 1.25) : governorPixelRatio();
  if (renderer.getPixelRatio() !== pr) {
    renderer.setPixelRatio(pr);
    composer.setPixelRatio(pr);
    handleViewportResize();
  }
  // Bloom resolution lower on mobile
  const bRes = (m === 'MOBILE' || GOV.level >= 2) ? 0.35 : 0.5;
  bloomPass.resolution.set(
    Math.max(256, Math.floor(window.innerWidth * bRes)),
    Math.max(256, Math.floor(window.innerHeight * bRes))
  );
}
function governorTick(dt) {
  // The runway mirror re-renders the whole scene every frame: only worth it on the ground.
  if (runwayReflector) {
    runwayReflector.visible = GOV.activeMode === 'ULTRA' && GOV.level < 1 && STATE.mode !== 'flying' && STATE.mode !== 'crashed';
  }
  GOV.frames++;
  GOV.t += dt;
  if (GOV.t < 0.5) return;
  const sampleDt = GOV.t;
  GOV.fps = GOV.frames / GOV.t;
  GOV.frames = 0;
  GOV.t = 0;
  if (GOV.warmup > 0) {
    GOV.warmup -= sampleDt;
    return;
  }
  GOV.samples.push(GOV.fps);
  if (GOV.samples.length > 8) GOV.samples.shift(); // ~4 s rolling window
  const avg = GOV.samples.reduce((a, b) => a + b, 0) / GOV.samples.length;
  const now = Date.now();
  // Sustained sub-45 FPS for ~3.5s steps quality down (ignore brief dips).
  if (avg < 44 && GOV.samples.length >= 6) {
    GOV.highSince = null;
    if (!GOV.lowSince) GOV.lowSince = now;
    else if (now - GOV.lowSince > 2500 && GOV.level < GOV_MAX) {
      GOV.lowSince = null;
      GOV.samples.length = 0;
      governorApplyLevel(GOV.level + 1);
      console.info('[governor] quality level', GOV.level, 'to sustain 60 FPS');
    }
  } else {
    GOV.lowSince = null;
  }
  // Recover one quality step after ~10s of smooth 58+ FPS.
  if (avg > 58 && GOV.level > 0 && GOV.samples.length >= 8) {
    if (!GOV.highSince) GOV.highSince = now;
    else if (now - GOV.highSince > 9000) {
      GOV.highSince = null;
      GOV.samples.length = 0;
      governorApplyLevel(GOV.level - 1);
      console.info('[governor] restored quality level', GOV.level);
    }
  } else {
    GOV.highSince = null;
  }
}

// ============================================================================
// Loading overlay (Bornholm boot screen)
// ============================================================================
function showLoading(progress, text) {
  const el = document.getElementById('v6-loading');
  if (!el) return;
  const bar = document.getElementById('v6-loading-bar');
  const txt = document.getElementById('v6-loading-text');
  if (bar) bar.style.width = Math.min(100, Math.max(0, progress)) + '%';
  if (txt) txt.textContent = text || '';
  el.classList.remove('hidden');
}
function hideLoading() {
  const el = document.getElementById('v6-loading');
  if (el) el.classList.add('hidden');
}

// ============================================================================
// World / maps / aircraft / sound
// ============================================================================
let world, hammershusMap, folkemodetMap, krollebolleMap, extras, runway, aircraft, sound;
let smokeFireTex, blastLight;
let runwayReflector = null;

// ============================================================================
// Gameplay state (all v5 systems preserved)
// ============================================================================
let currentLevel = 1;
let castle, START_POS, TARGET_KEEP;
let arcadeScore = 0, comboCount = 1, maxCombo = 1, comboTimer = 0, runStunts = 0, nextLevelUnlockedToast = false;
let jetArmor = 100, damageFlashAlpha = 0;
const bonusKills = new Set();
let TIER = getLadderTierSpec(loadPilotProfile().selectedTier);
let UPG = getUpgradeMultipliers();
let MAX_MISSILES = TIER.baseAmmo + UPG.extraAmmo;
let MISSILE_RELOAD_TIME = +(TIER.reloadSec * UPG.reloadFactor).toFixed(1);
let missileAmmo = MAX_MISSILES, missileReloadTimer = 0;

function renderLadderBar(profile = loadPilotProfile()) {
  TIER = getLadderTierSpec(profile.selectedTier);
  const titleEl = document.getElementById('ladder-title');
  const multEl = document.getElementById('ladder-mult');
  const metaEl = document.getElementById('ladder-meta');
  const prevBtn = document.getElementById('btn-tier-prev');
  const nextBtn = document.getElementById('btn-tier-next');
  if (titleEl) {
    titleEl.textContent = `🔥 TIER ${TIER.tier} · ${(lang === 'da' ? TIER.da : TIER.en).toUpperCase()}`;
    titleEl.style.color = TIER.color;
  }
  if (multEl) multEl.textContent = `${TIER.rewardMult.toFixed(1)}× SCORE`;
  if (metaEl) {
    const nextHint = profile.selectedTier >= profile.highestTier
      ? (lang === 'da' ? `Clear ${TIER.clearPct}% → Lås Tier ${TIER.tier + 1} op` : `Clear ${TIER.clearPct}% → Unlock Tier ${TIER.tier + 1}`)
      : (lang === 'da' ? `Højeste låst op: Tier ${profile.highestTier}` : `Highest unlocked: Tier ${profile.highestTier}`);
    metaEl.textContent = `Flak ${TIER.flakDmg} dmg · Boss ${TIER.bossHpMult.toFixed(1)}× · ${nextHint}`;
  }
  if (prevBtn) prevBtn.disabled = profile.selectedTier <= 1;
  if (nextBtn) nextBtn.disabled = profile.selectedTier >= profile.highestTier;
  const tag = document.getElementById('hud-tier-tag');
  if (tag) {
    tag.textContent = profile.rebirths > 0 ? `T${TIER.tier}·R${profile.rebirths}` : `T${TIER.tier}`;
    tag.style.color = TIER.color;
  }
}

function refreshUpgradesFromProfile() {
  const profile = loadPilotProfile();
  TIER = getLadderTierSpec(profile.selectedTier);
  UPG = getUpgradeMultipliers(profile);
  MAX_MISSILES = TIER.baseAmmo + UPG.extraAmmo;
  MISSILE_RELOAD_TIME = +(TIER.reloadSec * UPG.reloadFactor).toFixed(1);
  if (STATE && STATE.mode !== 'flying') missileAmmo = MAX_MISSILES;
  syncAmmoUI();
  const cLbl = document.querySelector('#btn-carpet-desk [data-i18n="carpetLbl"]');
  if (cLbl) cLbl.textContent = lang === 'da' ? `Tæppe ${UPG.carpetCount}×` : `Carpet ${UPG.carpetCount}×`;
  renderLadderBar(profile);
  renderPilotStrips(profile);
}

function renderPilotStrips(profile = loadPilotProfile()) {
  const r = getRankInfo(profile.xp);
  const rbTag = profile.rebirths > 0 ? ` ♻️R${profile.rebirths}` : '';
  const rankText = `${r.icon} LVL ${r.level}${rbTag} · ${lang === 'da' ? r.da : r.en}`;
  const coinText = `🪙 ${profile.credits.toLocaleString()}`;
  const rbStatus = getRebirthStatus(profile);
  const afford = canAffordAnyUpgrade(profile) || rbStatus.ready;
  const sRank = document.getElementById('start-rank-lbl');
  const sCoins = document.getElementById('start-coins-lbl');
  const sXp = document.getElementById('start-xp-fill');
  if (sRank) sRank.textContent = rankText;
  if (sCoins) sCoins.textContent = coinText;
  if (sXp) sXp.style.width = `${r.pct}%`;
  document.getElementById('hangar-dot-start')?.classList.toggle('hidden', !afford);
  document.getElementById('hangar-dot-res')?.classList.toggle('hidden', !afford);
}

function renderHangarModal() {
  const profile = loadPilotProfile();
  const r = getRankInfo(profile.xp);
  const rbTag = profile.rebirths > 0 ? ` ♻️R${profile.rebirths}` : '';
  const hRank = document.getElementById('hangar-rank-lbl');
  const hXp = document.getElementById('hangar-xp-fill');
  const hCoins = document.getElementById('hangar-coins-lbl');
  const hTitle = document.getElementById('hangar-title');
  const hDone = document.getElementById('btn-hangar-done');
  if (hRank) hRank.textContent = `${r.icon} LVL ${r.level}${rbTag} · ${lang === 'da' ? r.da : r.en} (${r.xp.toLocaleString()} XP)`;
  if (hXp) hXp.style.width = `${r.pct}%`;
  if (hCoins) hCoins.textContent = `🪙 ${profile.credits.toLocaleString()}`;
  if (hTitle) hTitle.textContent = lang === 'da' ? '🛠️ Fly-Opgraderinger' : '🛠️ Aircraft Upgrades';
  if (hDone) hDone.textContent = lang === 'da' ? '✓ Tilbage' : '✓ Back';
  const grid = document.getElementById('upgrade-grid');
  if (grid) {
    grid.innerHTML = UPGRADE_DEFS.map((def) => {
      const lvl = profile.upgrades[def.id] || 0;
      const isMax = lvl >= def.maxLevel;
      const cost = isMax ? 0 : def.costs[lvl];
      const canBuy = !isMax && profile.credits >= cost;
      const copy = lang === 'da' ? def.da : def.en;
      const pips = Array.from({ length: def.maxLevel }, (_, idx) => `<i class="${idx < lvl ? 'on' : ''}"></i>`).join('');
      const btnText = isMax ? (lang === 'da' ? '✓ MAKS TRIN' : '✓ MAXED') : `${lang === 'da' ? 'Opgrader' : 'Upgrade'} · 🪙 ${cost.toLocaleString()}`;
      return `
        <div class="upg-card ${isMax ? 'maxed' : canBuy ? 'can-buy' : ''}">
          <div class="upg-top"><span class="upg-ico">${def.icon}</span><span class="upg-title">${copy.name}</span><span class="upg-lvl">${lvl}/${def.maxLevel}</span></div>
          <div class="upg-desc">${copy.desc}</div><div class="upg-stat">${def.statLabel(lvl, lang)}</div><div class="upg-pips">${pips}</div>
          <button class="upg-buy ${isMax ? 'max' : canBuy ? 'afford' : ''}" data-upg="${def.id}" type="button" ${canBuy ? '' : 'disabled'}>${btnText}</button>
        </div>
      `;
    }).join('');
    grid.querySelectorAll('.upg-buy.afford').forEach((btn) => {
      btn.addEventListener('click', () => {
        sound.init();
        const res = buyUpgrade(btn.dataset.upg);
        if (res.ok) { sound.playUpgradeChime(); refreshUpgradesFromProfile(); renderHangarModal(); }
      });
    });
  }
  const rbStatus = getRebirthStatus(profile);
  const rbCur = getRebirthBonuses(profile.rebirths);
  const rbBox = document.getElementById('hangar-rebirth-box');
  const rbBadge = document.getElementById('rb-count-badge');
  const rbPerm = document.getElementById('rb-perm-lbl');
  const rbDesc = document.getElementById('rb-desc');
  const rbBtn = document.getElementById('btn-do-rebirth');
  if (rbBox) rbBox.classList.toggle('ready', rbStatus.ready);
  if (rbBadge) rbBadge.textContent = `R${rbStatus.rebirths}`;
  if (rbPerm) {
    const ammoTxt = rbCur.extraAmmo > 0 ? ` · +${rbCur.extraAmmo} 🚀` : '';
    rbPerm.textContent = `Permanent: ${rbCur.rewardMult.toFixed(2)}× Bonus · ${rbCur.blastMult.toFixed(2)}× ${lang === 'da' ? 'Skade' : 'Dmg'}${ammoTxt}`;
  }
  if (rbDesc) {
    rbDesc.textContent = lang === 'da'
      ? `Nulstil XP, mønter & opgraderinger for ${rbStatus.nextBonus.rewardMult.toFixed(2)}× permanent Score/XP/🪙 og ${rbStatus.nextBonus.blastMult.toFixed(2)}× skade for evigt (beholder Ladder Tier ${profile.highestTier}!).`
      : `Reset XP, coins & upgrades for ${rbStatus.nextBonus.rewardMult.toFixed(2)}× permanent Score/XP/🪙 and ${rbStatus.nextBonus.blastMult.toFixed(2)}× damage forever (keeps Ladder Tier ${profile.highestTier}!).`;
  }
  if (rbBtn) {
    rbBtn.disabled = !rbStatus.ready;
    rbBtn.classList.toggle('ready', rbStatus.ready);
    rbBtn.textContent = rbStatus.ready
      ? (lang === 'da' ? `♻️ GENFØD NU → PRESTIGE R${rbStatus.rebirths + 1} (+${250 * (rbStatus.rebirths + 1)} 🪙 start)` : `♻️ REBIRTH NOW → PRESTIGE R${rbStatus.rebirths + 1} (+${250 * (rbStatus.rebirths + 1)} 🪙 start)`)
      : (lang === 'da'
        ? `🔒 Kræver LVL ${rbStatus.reqLevel} (${rbStatus.currentLevel}/${rbStatus.reqLevel}), Tier ${rbStatus.reqTier} (${rbStatus.currentTier}/${rbStatus.reqTier}) el. ${rbStatus.reqUpg} opgr.`
        : `🔒 Needs LVL ${rbStatus.reqLevel} (${rbStatus.currentLevel}/${rbStatus.reqLevel}), Tier ${rbStatus.reqTier} (${rbStatus.currentTier}/${rbStatus.reqTier}), or ${rbStatus.reqUpg} upg.`);
    rbBtn.onclick = () => {
      if (!rbStatus.ready) return;
      sound.init();
      const res = performRebirth();
      if (res.ok) { sound.playVictoryFanfare(); refreshUpgradesFromProfile(); renderHangarModal(); showStuntToast(`♻️ REBIRTH R${res.rebirths} ACTIVATED!`, true); }
    };
  }
}

function openHangar() { sound.init(); renderHangarModal(); document.getElementById('hangar-overlay')?.classList.remove('hidden'); }
function closeHangar() { document.getElementById('hangar-overlay')?.classList.add('hidden'); }

function stepLadderTier(delta) {
  const cur = loadPilotProfile();
  const updated = setSelectedTier(cur.selectedTier + delta);
  refreshUpgradesFromProfile();
  return updated;
}

function activeTerrainHeight(x, z) {
  if (currentLevel === 3) return getBossTerrainHeight(x, z);
  if (currentLevel === 2) return getFolkemodetTerrainHeight(x, z);
  return getTerrainHeight(x, z);
}

function syncAmmoUI() {
  const tLbl = document.getElementById('touch-ammo-lbl');
  const dLbl = document.getElementById('desk-ammo-lbl');
  const tBtn = document.getElementById('btn-fire-touch');
  const dBtn = document.getElementById('btn-fire-desk');
  const reloading = missileReloadTimer > 0;
  if (tLbl) tLbl.textContent = reloading ? `${missileReloadTimer.toFixed(1)}s` : `${missileAmmo}/${MAX_MISSILES}`;
  if (dLbl) dLbl.textContent = reloading ? `Genlader ${missileReloadTimer.toFixed(1)}s` : `Missil (${missileAmmo}/${MAX_MISSILES})`;
  tBtn?.classList.toggle('reloading', reloading);
  dBtn?.classList.toggle('reloading', reloading);
}

function onPlayerDamage(hitPos, amount = 22, sourceLabel = 'ANTILUFTSKYTS') {
  if (STATE.mode !== 'flying') return;
  jetArmor = Math.max(0, jetArmor - amount);
  damageFlashAlpha = 0.95;
  STATE.shake = Math.max(STATE.shake, 2.8);
  sound.playExplosion(0.6, true);
  const aEl = document.getElementById('val-armor');
  if (aEl) aEl.textContent = `${jetArmor}%`;
  showStuntToast(`⚠️ RAMT · SKJOLD ${jetArmor}%`, true);
  if (jetArmor <= 0) triggerCrash(S.v3a.copy(STATE.pos), 'cliff', 'flak');
}

function handleExtraEvent(ev) {
  bonusKills.add(ev.label);
  addArcadePoints(ev.pts, ev.label);
  triggerHitmarker(true);
  spawnScorePopup(ev.pos, `${ev.label} +${ev.pts.toLocaleString()}`, 'bonus');
  spawnExplosion(ev.pos, 110, 1.15, ev.kind === 'ferry', false, false);
  sound.playExplosion(1.0, true);
  STATE.shake = Math.max(STATE.shake, 2.4);
  triggerFlakIfReady();
}

function triggerFlakIfReady() {
  if (extras.activateFlak()) {
    document.getElementById('badge-flak')?.classList.remove('hidden');
    showStuntToast('⚠️ ANTILUFTSKYTS AKTIV', true);
  }
}

function addArcadePoints(basePts, label) {
  comboCount = Math.min(5, comboCount + 1);
  maxCombo = Math.max(maxCombo, comboCount);
  comboTimer = 5.0;
  const mult = 1 + (comboCount - 1) * 0.5;
  const pts = Math.round(basePts * mult * UPG.rewardMult);
  arcadeScore += pts;
  const sEl = document.getElementById('hud-live-score');
  if (sEl) sEl.textContent = arcadeScore.toLocaleString();
  const cEl = document.getElementById('badge-combo');
  if (cEl) {
    cEl.classList.toggle('hidden', comboCount < 2);
    cEl.textContent = `×${mult.toFixed(1)}`;
  }
  checkLevelAdvanceUnlock();
}

function checkLevelAdvanceUnlock() {
  const destroyed = 100 - castle.getIntegrity();
  if (destroyed >= TIER.flakThreshold || bonusKills.size >= 1) triggerFlakIfReady();
  if (currentLevel >= 3) return;
  if (destroyed >= 35 || arcadeScore >= 15000) {
    const hudAdv = document.getElementById('btn-next-level-hud');
    if (hudAdv) {
      hudAdv.textContent = currentLevel === 1 ? '▶ LEVEL 2: FOLKEMØDET' : '👑 SECRET BOSS: KRØLLEBØLLE';
      if (hudAdv.classList.contains('hidden')) {
        hudAdv.classList.remove('hidden');
        if (!nextLevelUnlockedToast) {
          nextLevelUnlockedToast = true;
          showStuntToast(currentLevel === 1 ? '🎉 LEVEL 2 LÅST OP: FOLKEMØDET!' : '👑 SECRET BOSS LÅST OP: KRØLLEBØLLE!', true);
        }
      }
    }
  }
}

function selectLevel(lvl, restartIfFlying = false) {
  currentLevel = lvl === 3 ? 3 : lvl === 2 ? 2 : 1;
  world.landGroup.visible = (currentLevel === 1);
  hammershusMap.root.visible = (currentLevel === 1);
  folkemodetMap.root.visible = (currentLevel === 2);
  krollebolleMap.root.visible = (currentLevel === 3);
  castle = currentLevel === 3 ? krollebolleMap : currentLevel === 2 ? folkemodetMap : hammershusMap;
  START_POS = castle.startPos.clone();
  TARGET_KEEP = castle.defaultTarget.clone();
  nextLevelUnlockedToast = false;
  extras.resetAll(currentLevel, activeTerrainHeight);
  if (currentLevel === 3) world.applyWeather('storm');
  else world.applyWeather('golden');
  document.querySelectorAll('.map-card').forEach((b) => b.classList.toggle('active', Number(b.dataset.level) === currentLevel));
  const valLvl = document.getElementById('val-level');
  if (valLvl) valLvl.textContent = currentLevel === 3 ? '👑 BOSS · KRØLLEBØLLE' : currentLevel === 2 ? 'LVL 2 · FOLKEMØDET' : 'LVL 1 · HAMMERSHUS';
  const retName = document.querySelector('.reticle-name');
  if (retName) retName.textContent = currentLevel === 3 ? 'KRØLLEBØLLE' : currentLevel === 2 ? 'ALLINGE · DOMEN' : 'HAMMERSHUS';
  const stTitle = document.getElementById('start-title');
  if (stTitle) stTitle.innerHTML = currentLevel === 3 ? 'Krøllebølle <span>BOSS</span>' : currentLevel === 2 ? 'Folkemødet <span>Allinge</span>' : 'Hammershus <span>3D</span>';
  document.getElementById('btn-next-level-hud')?.classList.add('hidden');
  document.getElementById('boss-bar')?.classList.toggle('hidden', currentLevel !== 3 || STATE.mode === 'menu');
  if (restartIfFlying && STATE.mode !== 'menu') resetFlight(true);
}

const missiles = [];
const fxParticles = [];
const wreckageMeshes = [];
const shockwaves = [];
const activeFires = [];
const puffGeo = new THREE.DodecahedronGeometry(1, 1);
const sparkGeo = new THREE.BoxGeometry(0.55, 0.55, 0.55);
const ringGeo = new THREE.PlaneGeometry(2, 2);
let shockwaveTex = null;
function createShockwaveTexture() {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 256;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(128, 128, 88, 128, 128, 124);
  g.addColorStop(0.0, 'rgba(255, 255, 255, 0)');
  g.addColorStop(0.55, 'rgba(255, 244, 224, 0.06)');
  g.addColorStop(0.80, 'rgba(255, 236, 205, 0.55)');
  g.addColorStop(0.93, 'rgba(255, 248, 235, 0.9)');
  g.addColorStop(1.0, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
const missileGeo = new THREE.CylinderGeometry(0.14, 0.16, 2.2, 8);
missileGeo.rotateX(Math.PI / 2);
const missileMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, metalness: 0.6, roughness: 0.3 });
const missileFlameMat = new THREE.MeshStandardMaterial({ color: 0xffd166, emissive: 0xff6b00, emissiveIntensity: 6.0 });
let missileCooldown = 0, missileSide = 0, carpetCooldown = 0, flareCooldown = 0;
const bombs = [];
const pendingKegs = [];
let lockedTarget = { pos: new THREE.Vector3(-2, 86, -3), label: 'MANTELTÅRNET', isKeg: false };
let lastLockedLabel = '';
const flareGeo = new THREE.SphereGeometry(0.36, 6, 6);
function deployFlares() {
  if (STATE.mode !== 'flying' || STATE.ejected || flareCooldown > 0) return;
  sound.init();
  flareCooldown = UPG.flareCooldown;
  document.getElementById('btn-flare-desk')?.classList.add('cooling');
  document.getElementById('btn-flare-touch')?.classList.add('cooling');
  sound.playFlarePop();
  const cosP = Math.cos(STATE.pitch);
  const fwd = new THREE.Vector3(-Math.sin(STATE.yaw) * cosP, Math.sin(STATE.pitch), -Math.cos(STATE.yaw) * cosP);
  const right = new THREE.Vector3(Math.cos(STATE.yaw), 0, -Math.sin(STATE.yaw));
  for (let i = 0; i < 8; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const mat = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.8, 2.2, 1.0), transparent: true, opacity: 1 });
    const fm = new THREE.Mesh(flareGeo, mat);
    const sp = STATE.pos.clone().addScaledVector(fwd, -3.5 - i * 0.4).addScaledVector(right, side * 1.4);
    fm.position.copy(sp);
    scene.add(fm);
    const vel = fwd.clone().multiplyScalar(STATE.speed * 0.25).addScaledVector(right, side * (16 + Math.random() * 14)).add(new THREE.Vector3((Math.random() - 0.5) * 6, -6 - Math.random() * 8, (Math.random() - 0.5) * 6));
    fxParticles.push({ mesh: fm, vel, gravity: -16, drag: 0.965, grow: 0, age: 0, maxAge: 1.85 + Math.random() * 0.45, type: 'flare', smokeTick: 0 });
  }
  let deflected = extras.deflectNear(STATE.pos, 82);
  if (currentLevel === 3 && krollebolleMap.deflectNear) deflected += krollebolleMap.deflectNear(STATE.pos, 82);
  if (deflected > 0) {
    const pts = deflected * 500;
    addArcadePoints(pts, 'FLARE DEFLECT');
    triggerHitmarker(false);
    spawnScorePopup(STATE.pos.clone().addScaledVector(fwd, 18), `✨ FLARE DEFLECT +${pts}`, 'bonus');
  }
}

function recordArcadeProgress(editionId, pct, dkk) {
  try {
    const raw = localStorage.getItem('hammershus_arcade_stats');
    const data = raw ? JSON.parse(raw) : {};
    const prev = data[editionId] || { bestPct: 0, bestDKK: 0, plays: 0 };
    data[editionId] = { bestPct: Math.max(prev.bestPct || 0, Math.round(pct || 0)), bestDKK: Math.max(prev.bestDKK || 0, Math.round(dkk || 0)), plays: (prev.plays || 0) + 1, lastPlayed: Date.now() };
    localStorage.setItem('hammershus_arcade_stats', JSON.stringify(data));
  } catch {}
}

function queueTriggeredKegs(res) {
  if (!res || !res.triggeredKegs || !res.triggeredKegs.length) return;
  res.triggeredKegs.forEach((k, idx) => { pendingKegs.push({ pos: k.pos, label: k.label, delay: 0.16 + idx * 0.22 }); });
}

function updatePendingKegs(dt) {
  for (let i = pendingKegs.length - 1; i >= 0; i--) {
    const k = pendingKegs[i];
    k.delay -= dt;
    if (k.delay <= 0) {
      pendingKegs.splice(i, 1);
      const res = castle.blast(k.pos, 155, 1.95 * activeStyle.blastMult * UPG.blastMult, 44);
      queueTriggeredKegs(res);
      spawnExplosion(k.pos, 150, 1.65, false, false, false);
      sound.playExplosion(1.45, true);
      STATE.shake = Math.max(STATE.shake, 3.6);
      STATE.flashAlpha = Math.max(STATE.flashAlpha, 0.45);
      addArcadePoints(4500, k.label);
      triggerHitmarker(true);
      spawnScorePopup(k.pos, `🔥 CHAIN +4,500`, 'crit');
      styleHUD.onHit(500, k.label);
      recordArcadeProgress(currentLevel === 2 ? 'folkemodet' : 'v5', 100 - castle.getIntegrity(), castle.getTotalDamageDKK());
    }
  }
}

const bombGeo = new THREE.SphereGeometry(0.42, 8, 8);
bombGeo.scale(0.85, 0.85, 1.8);
const bombMat = new THREE.MeshStandardMaterial({ color: 0x262626, metalness: 0.7, roughness: 0.35, emissive: 0x991b1b, emissiveIntensity: 0.5 });
function dropCarpetBomb() {
  if (STATE.mode !== 'flying' || STATE.ejected || carpetCooldown > 0) return;
  sound.init();
  carpetCooldown = UPG.carpetCooldown;
  const count = UPG.carpetCount;
  showStuntToast(`💣 CARPET BOMB SALVO (${count}×) AWAY!`);
  const cosPitch = Math.cos(STATE.pitch);
  const fwd = new THREE.Vector3(-Math.sin(STATE.yaw) * cosPitch, Math.sin(STATE.pitch), -Math.cos(STATE.yaw) * cosPitch);
  for (let n = 0; n < count; n++) {
    setTimeout(() => {
      if (STATE.mode !== 'flying') return;
      const m = new THREE.Mesh(bombGeo, bombMat);
      const sp = STATE.pos.clone().add(new THREE.Vector3((Math.random() - 0.5) * 3.5, -2.5, (Math.random() - 0.5) * 3.5));
      m.position.copy(sp);
      scene.add(m);
      bombs.push({ mesh: m, pos: sp, vel: fwd.clone().multiplyScalar(STATE.speed * 0.92).add(new THREE.Vector3((Math.random() - 0.5) * 8, -14, (Math.random() - 0.5) * 8)), age: 0 });
      sound.playMissileLaunch();
    }, n * 130);
  }
}
function updateBombs(dt) {
  if (carpetCooldown > 0) carpetCooldown -= dt;
  for (let i = bombs.length - 1; i >= 0; i--) {
    const b = bombs[i];
    b.age += dt;
    b.vel.y -= 36 * dt;
    b.pos.addScaledVector(b.vel, dt);
    b.mesh.position.copy(b.pos);
    b.mesh.lookAt(b.pos.clone().add(b.vel));
    const hitB = castle.checkHit(b.pos.x, b.pos.y, b.pos.z, 2.8);
    const hitSea = b.pos.y <= 0.8;
    const hitG = b.pos.y <= activeTerrainHeight(b.pos.x, b.pos.z) + 1.0;
    if (hitB || hitSea || hitG || b.age > 6.5) {
      if (hitB || hitG) {
        const res = castle.blast(b.pos, 125, 1.35 * activeStyle.blastMult * UPG.blastMult, 32);
        extras.checkBlastOnExtras(b.pos, 34, handleExtraEvent);
        queueTriggeredKegs(res);
        spawnExplosion(b.pos, 118, 1.15, false, false, false);
        sound.playExplosion(0.95, true);
        STATE.shake = Math.max(STATE.shake, 2.2);
        if (res.blocksBlasted > 0) {
          const pts = res.blocksBlasted * 350;
          addArcadePoints(pts, hitB?.zone?.toUpperCase() || 'CARPET HIT');
          triggerHitmarker(!!res.isCrit);
          spawnScorePopup(b.pos, res.isCrit ? `💥 2× CRIT +${pts.toLocaleString()}` : `+${pts.toLocaleString()}`, res.isCrit ? 'crit' : '');
        }
        if (res.bossEnraged) { sound.playBossRoar(); document.getElementById('boss-bar')?.classList.add('enraged'); showStuntToast('🔥 KRØLLEBØLLE ER RASENDE! FASE 2!', true); }
        if (res.bossDefeated) setTimeout(() => triggerCrash(b.pos.clone(), 'castle', 'krollebolle'), 800);
        recordArcadeProgress(currentLevel === 3 ? 'boss' : currentLevel === 2 ? 'folkemodet' : 'v5', 100 - castle.getIntegrity(), castle.getTotalDamageDKK());
      } else if (hitSea) {
        spawnExplosion(new THREE.Vector3(b.pos.x, 0.5, b.pos.z), 90, 0.9, true, false, true);
        sound.playSplash();
      }
      scene.remove(b.mesh);
      bombs.splice(i, 1);
    }
  }
}

function fireMissile() {
  if (STATE.mode !== 'flying' || STATE.ejected || missileCooldown > 0) return;
  if (missileReloadTimer > 0) { showStuntToast('⏳ GENLADER...'); return; }
  sound.init();
  missileCooldown = 0.24;
  missileSide = 1 - missileSide;
  missileAmmo = Math.max(0, missileAmmo - 1);
  if (missileAmmo === 0) { missileReloadTimer = MISSILE_RELOAD_TIME; showStuntToast('🔄 GENLADER MISSILER'); }
  syncAmmoUI();
  const spec = aircraft.getSpec();
  aircraft.root.updateMatrixWorld(true);
  const spawnPos = spec.missileMounts[missileSide].clone().applyMatrix4(aircraft.root.matrixWorld);
  const cosPitch = Math.cos(STATE.pitch);
  const forward = new THREE.Vector3(-Math.sin(STATE.yaw) * cosPitch, Math.sin(STATE.pitch), -Math.cos(STATE.yaw) * cosPitch);
  const g = new THREE.Group();
  const body = new THREE.Mesh(missileGeo, missileMat);
  const flame = new THREE.Mesh(new THREE.SphereGeometry(0.32, 6, 6), missileFlameMat);
  flame.position.z = 1.25;
  g.add(body, flame);
  g.position.copy(spawnPos);
  g.quaternion.copy(aircraft.root.quaternion);
  scene.add(g);
  missiles.push({ mesh: g, pos: spawnPos.clone(), prevPos: spawnPos.clone(), vel: forward.multiplyScalar(STATE.speed + 175), targetPos: lockedTarget ? lockedTarget.pos.clone() : TARGET_KEEP.clone(), age: 0, smokeTimer: 0 });
  sound.playMissileLaunch();
}

function spawnWaterSplash(origin, count = 8, scaleMult = 1.0) {
  for (let i = 0; i < count; i++) {
    const mat = new THREE.MeshStandardMaterial({ color: i % 3 === 0 ? 0xe0f2fe : 0xffffff, roughness: 0.65, transparent: true, opacity: 0.88 });
    const m = new THREE.Mesh(puffGeo, mat);
    m.position.set(origin.x + (Math.random() - 0.5) * 4 * scaleMult, 0.6, origin.z + (Math.random() - 0.5) * 4 * scaleMult);
    m.scale.setScalar((1.1 + Math.random() * 2.2) * scaleMult);
    scene.add(m);
    const angle = Math.random() * Math.PI * 2;
    const spread = (5 + Math.random() * 19) * scaleMult;
    fxParticles.push({ mesh: m, vel: new THREE.Vector3(Math.cos(angle) * spread, (12 + Math.random() * 24) * scaleMult, Math.sin(angle) * spread), gravity: -28, drag: 0.985, grow: 1.7 * scaleMult, age: 0, maxAge: 1.1 + Math.random() * 0.9, type: 'splash' });
  }
}

function spawnExplosion(origin, impactSpeed, blastMult = 1.0, isWater = false, isSecondary = false, isMissile = false) {
  const power = Math.min(2.1, Math.max(0.75, (impactSpeed / 65) * blastMult)) * (isMissile ? 0.52 : isSecondary ? 0.68 : 1.0);
  if (isWater) { spawnWaterSplash(origin, isMissile ? 26 : 72, isMissile ? 0.95 : 1.35); return; }
  blastLight.position.copy(origin).add(new THREE.Vector3(0, 8, 0));
  blastLight.intensity = Math.max(blastLight.intensity, 240 * power);
  const ringMat = new THREE.MeshBasicMaterial({
    map: shockwaveTex, color: 0xffe0b4, side: THREE.DoubleSide, transparent: true,
    opacity: 0.45, blending: THREE.AdditiveBlending, depthWrite: false,
  });
  const ring = new THREE.Mesh(ringGeo, ringMat);
  ring.position.copy(origin);
  ring.rotation.x = -Math.PI / 2;
  ring.scale.setScalar(3);
  scene.add(ring);
  shockwaves.push({ mesh: ring, age: 0, maxAge: isMissile ? 0.34 : 0.6, maxScale: 34 * power });
  const MAX_FX_PARTICLES = 150;
  while (fxParticles.length > MAX_FX_PARTICLES - 30) {
    const old = fxParticles.shift();
    if (old) { scene.remove(old.mesh); old.mesh.material.dispose(); }
  }
  const coreCount = Math.max(2, Math.round((isMissile ? 3 : isSecondary ? 4 : 5) * Math.min(1.25, power)));
  const fireCount = Math.round((isMissile ? 8 : isSecondary ? 12 : 20) * Math.min(1.3, power));
  const smokeCount = Math.round((isMissile ? 8 : isSecondary ? 12 : 22) * Math.min(1.3, power));
  for (let i = 0; i < coreCount; i++) {
    const mat = new THREE.SpriteMaterial({ map: smokeFireTex, color: new THREE.Color(1.5, 0.85, 0.32), transparent: true, opacity: 0.7, blending: THREE.AdditiveBlending, depthWrite: false });
    const m = new THREE.Sprite(mat);
    m.position.copy(origin).add(new THREE.Vector3((Math.random() - 0.5) * 4 * power, (Math.random() - 0.2) * 3.5 * power, (Math.random() - 0.5) * 4 * power));
    const s = (8 + Math.random() * 6) * Math.sqrt(power);
    m.scale.set(s, s, 1);
    scene.add(m);
    fxParticles.push({ mesh: m, vel: new THREE.Vector3((Math.random() - 0.5) * 14, 6 + Math.random() * 12, (Math.random() - 0.5) * 14), gravity: 3.5, drag: 0.93, grow: 10.0, age: 0, maxAge: 0.36 + Math.random() * 0.22, type: 'core' });
  }
  for (let i = 0; i < fireCount; i++) {
    const mat = new THREE.SpriteMaterial({ map: smokeFireTex, color: i % 3 === 0 ? new THREE.Color(1.45, 0.62, 0.12) : new THREE.Color(1.22, 0.32, 0.06), transparent: true, opacity: 0.92, blending: THREE.NormalBlending, depthWrite: false });
    const m = new THREE.Sprite(mat);
    m.position.copy(origin).add(new THREE.Vector3((Math.random() - 0.5) * 8 * power, (Math.random() - 0.2) * 6 * power, (Math.random() - 0.5) * 8 * power));
    const s = (9 + Math.random() * 9) * Math.sqrt(power);
    m.scale.set(s, s, 1);
    scene.add(m);
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.random() * Math.PI * 0.78;
    const spd = 14 + Math.random() * 28 * power;
    fxParticles.push({ mesh: m, vel: new THREE.Vector3(Math.sin(phi) * Math.cos(theta) * spd, Math.cos(phi) * spd + 10, Math.sin(phi) * Math.sin(theta) * spd), gravity: 4.5, drag: 0.955, grow: 9.0, age: 0, maxAge: 1.05 + Math.random() * 0.85, type: 'fire' });
  }
  for (let i = 0; i < smokeCount; i++) {
    const shade = 0.08 + Math.random() * 0.09;
    const mat = new THREE.SpriteMaterial({ map: smokeFireTex, color: new THREE.Color(shade, shade * 0.95, shade * 0.92), transparent: true, opacity: 0.78, blending: THREE.NormalBlending, depthWrite: false });
    const m = new THREE.Sprite(mat);
    m.position.copy(origin).add(new THREE.Vector3((Math.random() - 0.5) * 10 * power, (Math.random() - 0.1) * 7 * power, (Math.random() - 0.5) * 10 * power));
    const s = (11 + Math.random() * 12) * Math.sqrt(power);
    m.scale.set(s, s, 1);
    scene.add(m);
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.random() * Math.PI * 0.82;
    const spd = 10 + Math.random() * 24 * power;
    fxParticles.push({ mesh: m, vel: new THREE.Vector3(Math.sin(phi) * Math.cos(theta) * spd, Math.cos(phi) * spd + 14, Math.sin(phi) * Math.sin(theta) * spd), gravity: 6.0, drag: 0.962, grow: 11.5, age: 0, maxAge: 3.8 + Math.random() * 2.2, type: 'smoke' });
  }
  const sparkCount = isMissile ? 12 : isSecondary ? 18 : 36;
  for (let i = 0; i < sparkCount; i++) {
    const mat = new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? new THREE.Color(3.4, 2.5, 0.6) : new THREE.Color(2.9, 0.9, 0.1), transparent: true, opacity: 1 });
    const m = new THREE.Mesh(sparkGeo, mat);
    m.position.copy(origin);
    scene.add(m);
    const theta = Math.random() * Math.PI * 2;
    const spd = 26 + Math.random() * 68 * power;
    fxParticles.push({ mesh: m, vel: new THREE.Vector3(Math.cos(theta) * spd, 16 + Math.random() * 44 * power, Math.sin(theta) * spd), gravity: -28, drag: 0.992, grow: 0, age: 0, maxAge: 1.5 + Math.random() * 1.5, type: 'spark' });
  }
  if (!isSecondary && !isMissile) {
    const parts = aircraft.getWreckageParts();
    parts.forEach((part) => {
      const m = new THREE.Mesh(part.geo, part.mat);
      m.position.copy(origin).add(new THREE.Vector3((Math.random() - 0.5) * 4, (Math.random() - 0.5) * 2.5, (Math.random() - 0.5) * 4));
      m.castShadow = true;
      scene.add(m);
      const theta = Math.random() * Math.PI * 2;
      const spd = 18 + Math.random() * 32 * power;
      wreckageMeshes.push({ mesh: m, vel: new THREE.Vector3(Math.cos(theta) * spd, 15 + Math.random() * 24, Math.sin(theta) * spd), angVel: new THREE.Vector3((Math.random() - 0.5) * 11, (Math.random() - 0.5) * 11, (Math.random() - 0.5) * 11) });
    });
    activeFires.push({ pos: origin.clone(), age: 0, timer: 0 });
    if (activeFires.length > 6) activeFires.shift();
  }
}

function clearFX(clearPersistentFires = true) {
  missiles.forEach((m) => scene.remove(m.mesh));
  missiles.length = 0;
  bombs.forEach((b) => scene.remove(b.mesh));
  bombs.length = 0;
  pendingKegs.length = 0;
  fxParticles.forEach((p) => { scene.remove(p.mesh); p.mesh.material.dispose(); });
  fxParticles.length = 0;
  wreckageMeshes.forEach((w) => scene.remove(w.mesh));
  wreckageMeshes.length = 0;
  shockwaves.forEach((s) => { scene.remove(s.mesh); s.mesh.material.dispose(); });
  shockwaves.length = 0;
  blastLight.intensity = 0;
  if (clearPersistentFires) activeFires.length = 0;
}

// ============================================================================
// Game State
// ============================================================================
let bestDestruction = 0;
try { bestDestruction = parseInt(localStorage.getItem('hammershus3d.best') || '0', 10) || 0; } catch {}
const STATE = {
  mode: 'menu', camModeIdx: 0, pos: new THREE.Vector3(), prevPos: new THREE.Vector3(),
  yaw: 0, pitch: 0, roll: 0, speed: 105, boosting: false, autoDive: false,
  manualSlomo: false, ejected: false, pilotPos: new THREE.Vector3(), pilotVel: new THREE.Vector3(),
  machTriggered: false, bridgeStuntCooldown: 0, skimTimer: 0, skimAwarded: false,
  crashTime: 0, crashOrigin: new THREE.Vector3(), crashKind: 'castle', hitZone: 'keep',
  secondaryBoomPending: false, secondaryBoomPos: new THREE.Vector3(), shake: 0, flashAlpha: 0,
  timeScale: 1, resultShown: false, lastImpactSpeed: 0, orbitYawOffset: 0, orbitPitchOffset: 0,
  invertY: (localStorage.getItem('hammershus_invertY') ?? 'true') === 'true',
};

function updateRecordUI() {
  const badge = document.getElementById('badge-record');
  const val = document.getElementById('val-record');
  if (badge && val && bestDestruction > 0) { badge.classList.remove('hidden'); val.textContent = `${bestDestruction}%`; }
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
  const langVal = document.getElementById('hud-lang-val');
  if (langVal) langVal.textContent = lang === 'da' ? 'EN' : 'DA';
  document.getElementById('btn-lang-start').textContent = lang === 'da' ? 'English' : 'Dansk';
}

function updateHudLabels() {
  const invBtn = document.getElementById('btn-invert-y');
  const invLbl = document.getElementById('invert-y-state');
  if (invBtn) invBtn.classList.toggle('active', STATE.invertY);
  if (invLbl) invLbl.textContent = STATE.invertY ? t('invertOn') : t('invertOff');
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
  document.querySelectorAll('.plane-card').forEach((btn) => { btn.classList.toggle('active', btn.dataset.plane === id); });
  updateHudLabels();
}

function selectWeather(w) {
  world.applyWeather(w);
  document.querySelectorAll('.w-pill').forEach((btn) => { btn.classList.toggle('active', btn.dataset.weather === w); });
  updateHudLabels();
}

function triggerEject() {
  if (STATE.mode !== 'flying' || STATE.ejected) return;
  sound.init();
  STATE.ejected = true;
  STATE.pilotPos.copy(STATE.pos).add(new THREE.Vector3(0, 2.5, 0));
  STATE.pilotVel.set((Math.random() - 0.5) * 8, 28, (Math.random() - 0.5) * 8);
  aircraft.parachuteGroup.visible = true;
  aircraft.parachuteGroup.position.copy(STATE.pilotPos);
  STATE.timeScale = 0.45;
  sound.playMissileLaunch();
  showStuntToast(t('stuntEject'), true);
}

function startPreFlight() {
  castle.rebuild();
  extras.resetAll(currentLevel, activeTerrainHeight);
  arcadeScore = 0; maxCombo = 1; bonusKills.clear();
  clearFX(true);
  jetArmor = 100; damageFlashAlpha = 0;
  missileAmmo = MAX_MISSILES; missileReloadTimer = 0;
  syncAmmoUI();
  STATE.mode = 'preflight';
  document.body.classList.add('mode-preflight');
  runway.placeAt(START_POS, TARGET_KEEP, aircraft, camera);
  jetArmor = Math.round(TIER.startArmor * UPG.armorMult);
  document.getElementById('start-overlay').classList.add('hidden');
  document.getElementById('result-overlay').classList.add('hidden');
  document.getElementById('hud').classList.add('hidden');
  document.getElementById('reticle').classList.add('hidden');
  document.getElementById('enemy-markers')?.classList.add('hidden');
  document.getElementById('threat-ring')?.classList.add('hidden');
  document.getElementById('flight-hud-center').classList.add('hidden');
  document.getElementById('action-dock').classList.add('hidden');
  document.getElementById('boss-bar')?.classList.add('hidden');
  document.getElementById('preflight-ui')?.classList.remove('hidden');
  document.getElementById('btn-pf-board')?.classList.add('hidden');
  const pr = document.getElementById('pf-prompt');
  if (pr) pr.textContent = '🚶 Gå hen til flyet';
  const isCoarse = window.matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window;
  document.getElementById('touch-ui').classList.toggle('hidden', !isCoarse);
}

function finishTakeoffToFlight(handoff) {
  document.body.classList.remove('mode-preflight');
  document.getElementById('preflight-ui')?.classList.add('hidden');
  runway.hide();
  resetFlight(false, handoff);
}

function resetFlight(rebuild = true, handoff = null) {
  document.body.classList.remove('mode-preflight');
  document.getElementById('preflight-ui')?.classList.add('hidden');
  runway.hide();
  refreshUpgradesFromProfile();
  if (rebuild) { castle.rebuild(TIER); extras.resetAll(currentLevel, activeTerrainHeight, TIER); arcadeScore = 0; maxCombo = 1; runStunts = 0; bonusKills.clear(); }
  clearFX(rebuild);
  jetArmor = Math.round(TIER.startArmor * UPG.armorMult);
  damageFlashAlpha = 0;
  missileAmmo = MAX_MISSILES;
  missileReloadTimer = 0;
  flareCooldown = 0;
  const lsEl = document.getElementById('hud-live-score'); if (lsEl) lsEl.textContent = arcadeScore.toLocaleString();
  const ldEl = document.getElementById('hud-live-dmg'); if (ldEl) ldEl.textContent = `${100 - castle.getIntegrity()}%`;
  const ldfEl = document.getElementById('hud-live-dmg-fill'); if (ldfEl) ldfEl.style.width = `${100 - castle.getIntegrity()}%`;
  document.getElementById('btn-flare-desk')?.classList.remove('cooling');
  document.getElementById('btn-flare-touch')?.classList.remove('cooling');
  syncAmmoUI();
  document.getElementById('badge-flak')?.classList.add('hidden');
  const bBar = document.getElementById('boss-bar');
  if (bBar) { bBar.classList.toggle('hidden', currentLevel !== 3); bBar.classList.remove('enraged'); }
  const aEl = document.getElementById('val-armor');
  if (aEl) aEl.textContent = `${jetArmor}%`;
  if (TIER.flakThreshold === 0) triggerFlakIfReady();
  const spec = aircraft.getSpec();
  STATE.mode = 'flying';
  if (handoff) { STATE.pos.copy(handoff.pos); STATE.prevPos.copy(handoff.pos); STATE.yaw = handoff.yaw; STATE.pitch = handoff.pitch; STATE.speed = handoff.speed; }
  else {
    STATE.pos.copy(START_POS); STATE.prevPos.copy(START_POS);
    const toTarget = TARGET_KEEP.clone().sub(START_POS);
    STATE.yaw = Math.atan2(-toTarget.x, -toTarget.z);
    const horiz = Math.hypot(toTarget.x, toTarget.z);
    STATE.pitch = Math.atan2(toTarget.y, horiz);
    STATE.speed = spec.cruiseSpeed;
  }
  STATE.roll = 0; STATE.boosting = false; STATE.autoDive = false; STATE.manualSlomo = false;
  STATE.ejected = false; STATE.machTriggered = false; STATE.skimTimer = 0; STATE.skimAwarded = false;
  STATE.crashTime = 0; STATE.shake = 0; STATE.flashAlpha = 0; STATE.timeScale = 1;
  STATE.resultShown = false; STATE.secondaryBoomPending = false;
  STATE.orbitYawOffset = 0; STATE.orbitPitchOffset = 0;
  aircraft.parachuteGroup.visible = false;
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
  document.getElementById('enemy-markers')?.classList.remove('hidden');
  document.getElementById('threat-ring')?.classList.remove('hidden');
  document.getElementById('flight-hud-center').classList.remove('hidden');
  document.getElementById('btn-autodive')?.classList.remove('active');
  ['btn-slomo-hud', 'btn-slomo-top', 'btn-slomo-dock', 'btn-slomo-touch'].forEach((id) => { document.getElementById(id)?.classList.remove('active'); });
  document.getElementById('badge-combo')?.classList.add('hidden');
  comboCount = 0; comboTimer = 0;
  document.getElementById('autodive-state').textContent = 'OFF';
  document.getElementById('slomo-state').textContent = 'OFF';
  document.getElementById('action-dock').classList.add('hidden');
  document.getElementById('autodive-state').textContent = 'OFF';
  document.getElementById('slomo-state').textContent = 'OFF';
  document.getElementById('settings-popover').classList.add('hidden');
  document.getElementById('btn-settings').classList.remove('active');
  document.getElementById('impact-flash').style.opacity = '0';
  const isCoarse = window.matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window;
  document.getElementById('touch-ui').classList.toggle('hidden', !isCoarse);
  document.getElementById('action-dock').classList.toggle('hidden', isCoarse);
  updateRecordUI();
}

function updatePlaneTransform() {
  aircraft.root.position.copy(STATE.pos);
  aircraft.root.rotation.order = 'YXZ';
  aircraft.root.rotation.set(STATE.pitch, STATE.yaw, STATE.roll);
}

// ============================================================================
// Controls
// ============================================================================
const keys = {};
const touchInput = { x: 0, y: 0, boost: false };

window.addEventListener('keydown', (e) => {
  if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
  keys[e.code] = true;
  if (e.code === 'KeyR' && STATE.mode !== 'menu') { flushUnsavedRun(); resetFlight(true); }
  if (e.code === 'KeyC' && STATE.mode === 'flying') { STATE.camModeIdx = (STATE.camModeIdx + 1) % CAM_MODES.length; updateHudLabels(); }
  if (STATE.mode === 'preflight' && (e.code === 'KeyE' || e.code === 'Space' || e.code === 'Enter')) {
    if (runway.state.canBoard) { e.preventDefault(); document.getElementById('btn-pf-board')?.click(); }
  }
  if (e.code === 'KeyF' && STATE.mode === 'flying') fireMissile();
  if (e.code === 'KeyG' && STATE.mode === 'flying') dropCarpetBomb();
  if (e.code === 'KeyQ' && !e.repeat && STATE.mode === 'flying') deployFlares();
  if (e.code === 'KeyE' && STATE.mode === 'flying') triggerEject();
  if (e.code === 'KeyT' && !e.repeat && STATE.mode === 'flying') toggleSlomo();
  if (e.code === 'KeyL' && !e.repeat) selectLevel(currentLevel === 1 ? 2 : 1, true);
  if (e.code === 'KeyV' && !e.repeat) toggleFullscreen();
  if (e.code === 'KeyI' && !e.repeat) {
    STATE.invertY = !STATE.invertY;
    try { localStorage.setItem('hammershus_invertY', String(STATE.invertY)); } catch {}
    updateHudLabels();
  }
  if (e.code === 'Digit1') selectAircraft('jet');
  if (e.code === 'Digit2') selectAircraft('prop');
  if (e.code === 'Digit3') selectAircraft('heavy');
  if (e.code === 'Space' && STATE.mode === 'flying') e.preventDefault();
});
window.addEventListener('keyup', (e) => { keys[e.code] = false; });

let orbitDrag = false;
let lastPointer = { x: 0, y: 0 };
canvas.addEventListener('pointerdown', (e) => {
  if (STATE.mode === 'flying') {
    if (e.button === 2) dropCarpetBomb();
    else fireMissile();
  } else if (STATE.mode === 'crashed') {
    orbitDrag = true; lastPointer = { x: e.clientX, y: e.clientY };
  }
});
canvas.addEventListener('contextmenu', (e) => e.preventDefault());
window.addEventListener('pointermove', (e) => {
  if (!orbitDrag || STATE.mode !== 'crashed') return;
  const dx = e.clientX - lastPointer.x;
  const dy = e.clientY - lastPointer.y;
  lastPointer = { x: e.clientX, y: e.clientY };
  STATE.orbitYawOffset -= dx * 0.0065;
  STATE.orbitPitchOffset = THREE.MathUtils.clamp(STATE.orbitPitchOffset + dy * 0.14, -22, 55);
});
window.addEventListener('pointerup', () => { orbitDrag = false; });

const stickZone = document.getElementById('stick-zone');
const stickKnob = document.getElementById('stick-knob');
let stickTouchId = null;
let stickCenter = { x: 0, y: 0 };
const maxRadius = 42;
stickZone.addEventListener('touchstart', (e) => {
  e.preventDefault(); sound.init();
  const touch = e.changedTouches[0];
  stickTouchId = touch.identifier;
  const rect = stickZone.getBoundingClientRect();
  stickCenter = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
  updateStick(touch.clientX, touch.clientY);
}, { passive: false });
stickZone.addEventListener('touchmove', (e) => {
  e.preventDefault();
  for (const touch of e.changedTouches) { if (touch.identifier === stickTouchId) updateStick(touch.clientX, touch.clientY); }
}, { passive: false });
function releaseStick(e) {
  for (const touch of e.changedTouches) {
    if (touch.identifier === stickTouchId) { stickTouchId = null; touchInput.x = 0; touchInput.y = 0; stickKnob.style.transform = 'translate(0px, 0px)'; }
  }
}
stickZone.addEventListener('touchend', releaseStick);
stickZone.addEventListener('touchcancel', releaseStick);
function updateStick(cx, cy) {
  let dx = cx - stickCenter.x;
  let dy = cy - stickCenter.y;
  const dist = Math.hypot(dx, dy);
  if (dist > maxRadius) { dx = (dx / dist) * maxRadius; dy = (dy / dist) * maxRadius; }
  const shapeAxis = (raw) => {
    const abs = Math.abs(raw);
    if (abs < 0.08) return 0;
    const norm = (abs - 0.08) / 0.92;
    return Math.sign(raw) * Math.pow(norm, 1.65) * 0.56;
  };
  touchInput.x = shapeAxis(dx / maxRadius);
  touchInput.y = shapeAxis(dy / maxRadius);
  stickKnob.style.transform = `translate(${dx}px, ${dy}px)`;
}

const boostTouchBtn = document.getElementById('btn-boost-touch');
boostTouchBtn.addEventListener('touchstart', (e) => { e.preventDefault(); sound.init(); touchInput.boost = true; boostTouchBtn.classList.add('pressed'); }, { passive: false });
boostTouchBtn.addEventListener('touchend', () => { touchInput.boost = false; boostTouchBtn.classList.remove('pressed'); });
boostTouchBtn.addEventListener('touchcancel', () => { touchInput.boost = false; boostTouchBtn.classList.remove('pressed'); });
document.getElementById('btn-fire-touch').addEventListener('touchstart', (e) => { e.preventDefault(); fireMissile(); }, { passive: false });
document.getElementById('btn-eject-touch').addEventListener('touchstart', (e) => { e.preventDefault(); triggerEject(); }, { passive: false });
document.getElementById('btn-fire-desk').addEventListener('click', fireMissile);

const settingsPop = document.getElementById('settings-popover');
const settingsBtn = document.getElementById('btn-settings');
settingsBtn.addEventListener('click', (e) => { e.stopPropagation(); const open = settingsPop.classList.toggle('hidden'); settingsBtn.classList.toggle('active', !open); });
window.addEventListener('click', (e) => { if (!settingsPop.classList.contains('hidden') && !settingsPop.contains(e.target) && e.target !== settingsBtn) { settingsPop.classList.add('hidden'); settingsBtn.classList.remove('active'); } });

document.querySelectorAll('.plane-card').forEach((btn) => { btn.addEventListener('click', () => selectAircraft(btn.dataset.plane)); });
document.querySelectorAll('.w-pill').forEach((btn) => { btn.addEventListener('click', () => selectWeather(btn.dataset.weather)); });
document.getElementById('btn-start').addEventListener('click', () => { sound.init(); startPreFlight(); });
document.getElementById('btn-pf-skip')?.addEventListener('click', () => { sound.init(); sound.playLaunchRoar(); resetFlight(true); });
document.getElementById('btn-pf-board')?.addEventListener('click', () => {
  sound.init();
  if (runway.triggerBoard()) {
    sound.playWrenchClank();
    document.getElementById('btn-pf-board')?.classList.add('hidden');
    const pr = document.getElementById('pf-prompt');
    if (pr) pr.innerHTML = '🔧 Løsner hjulklodser &amp; stiger ombord i flyet...';
  }
});

function formatScoreNameWithPrestige(rawName) {
  const base = String(rawName || getSavedPlayerName() || 'Pilot').trim().replace(/\s*\[R\d+\]$/i, '').slice(0, 18) || 'Pilot';
  const rb = loadPilotProfile().rebirths || 0;
  return rb > 0 ? `${base.slice(0, 18)} [R${rb}]` : base;
}

let pendingResultRun = null;
function flushUnsavedRun() {
  if (!pendingResultRun || pendingResultRun.saved || pendingResultRun.score <= 0) return;
  pendingResultRun.saved = true;
  const inpVal = document.getElementById('player-name-input')?.value;
  saveScore({ name: formatScoreNameWithPrestige(inpVal), score: pendingResultRun.score, level: pendingResultRun.level, destruction: pendingResultRun.destruction, grade: pendingResultRun.grade }).catch(() => {});
}

// ============================================================================
// Missiles, Collision, Crash, Result
// ============================================================================
function updateMissiles(dt) {
  if (missileCooldown > 0) missileCooldown -= dt;
  if (missileReloadTimer > 0) {
    missileReloadTimer = Math.max(0, missileReloadTimer - dt);
    if (missileReloadTimer === 0) { missileAmmo = MAX_MISSILES; showStuntToast('🚀 MISSILER KLAR'); }
    syncAmmoUI();
  }
  for (let i = missiles.length - 1; i >= 0; i--) {
    const m = missiles[i];
    m.age += dt;
    m.prevPos.copy(m.pos);
    if (m.targetPos && m.age > 0.06 && m.age < 3.6) {
      const toT = m.targetPos.clone().sub(m.pos);
      if (toT.length() > 4) {
        const spd = m.vel.length();
        toT.normalize().multiplyScalar(spd);
        m.vel.lerp(toT, Math.min(1, dt * 4.4));
        m.mesh.lookAt(m.pos.clone().add(m.vel));
      }
    }
    m.pos.addScaledVector(m.vel, dt);
    m.mesh.position.copy(m.pos);
    m.smokeTimer += dt;
    if (m.smokeTimer > 0.025) {
      m.smokeTimer = 0;
      const sm = new THREE.Sprite(new THREE.SpriteMaterial({ map: smokeFireTex, color: 0xe2e8f0, transparent: true, opacity: 0.65, depthWrite: false }));
      sm.position.copy(m.pos);
      sm.scale.set(2.4, 2.4, 1);
      scene.add(sm);
      fxParticles.push({ mesh: sm, vel: new THREE.Vector3((Math.random() - 0.5) * 3, 1.5, (Math.random() - 0.5) * 3), gravity: 1.0, drag: 0.96, grow: 4.5, age: 0, maxAge: 0.85, type: 'smoke' });
    }
    let hit = false;
    for (let s = 1; s <= 4; s++) {
      const f = s / 4;
      const hx = m.prevPos.x + (m.pos.x - m.prevPos.x) * f;
      const hy = m.prevPos.y + (m.pos.y - m.prevPos.y) * f;
      const hz = m.prevPos.z + (m.pos.z - m.prevPos.z) * f;
      const block = castle.checkHit(hx, hy, hz, 2.5);
      if (block) {
        const pt = new THREE.Vector3(hx, hy, hz);
        const res = castle.blast(pt, 108, 1.0 * activeStyle.blastMult * UPG.blastMult, 25);
        extras.checkBlastOnExtras(pt, 26, handleExtraEvent);
        queueTriggeredKegs(res);
        spawnExplosion(pt, 105, 1.0, false, false, true);
        sound.playExplosion(0.7, true);
        triggerHitmarker(!!res.isCrit);
        styleHUD.onHit(250, block.zone.toUpperCase());
        STATE.shake = Math.max(STATE.shake, 1.5);
        if (res.isCrit) { spawnScorePopup(pt, `💥 2× CRIT -${res.bossDmg} HP`, 'crit'); }
        if (res.bossEnraged) { sound.playBossRoar(); document.getElementById('boss-bar')?.classList.add('enraged'); showStuntToast('🔥 KRØLLEBØLLE ER RASENDE! FASE 2!', true); }
        if (res.blocksBlasted > 0) { const pts = res.blocksBlasted * 350; addArcadePoints(pts, block.zone.toUpperCase()); if (!res.isCrit) spawnScorePopup(pt, `+${pts.toLocaleString()}`); }
        if (res.bossDefeated) setTimeout(() => triggerCrash(pt, 'castle', 'krollebolle'), 800);
        recordArcadeProgress(currentLevel === 3 ? 'boss' : currentLevel === 2 ? 'folkemodet' : 'v5', 100 - castle.getIntegrity(), castle.getTotalDamageDKK());
        hit = true; break;
      }
      if (hy <= 0.8) { const pt = new THREE.Vector3(hx, 0.5, hz); extras.checkBlastOnExtras(pt, 28, handleExtraEvent); spawnExplosion(pt, 80, 0.8, true, false, true); sound.playSplash(); hit = true; break; }
      if (hy <= activeTerrainHeight(hx, hz) + 0.8) { const pt = new THREE.Vector3(hx, hy, hz); extras.checkBlastOnExtras(pt, 26, handleExtraEvent); spawnExplosion(new THREE.Vector3(hx, hy, hz), 80, 0.7, false, false, true); sound.playExplosion(0.45, true); hit = true; break; }
    }
    if (hit || m.age > 4.2) { scene.remove(m.mesh); missiles.splice(i, 1); }
  }
}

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
    if (hitBlock) { triggerCrash(S.v3a.set(px, py, pz), 'castle', hitBlock.zone); return; }
    if (py <= 1.2) { triggerCrash(S.v3a.set(px, 0.5, pz), 'sea', 'sea'); return; }
    const groundY = activeTerrainHeight(px, pz);
    if (py <= groundY + 1.6) {
      const onPlateau = currentLevel === 2 ? Math.hypot(px + 20, pz) < 95 : (Math.hypot(px, pz) < 38 && py > 60);
      triggerCrash(S.v3a.set(px, groundY + 1.2, pz), onPlateau ? 'castle' : 'cliff', onPlateau ? 'wall' : 'cliff');
      return;
    }
  }
}

function triggerCrash(point, kind, zone) {
  const spec = aircraft.getSpec();
  STATE.mode = 'crashed';
  STATE.crashKind = kind; STATE.hitZone = zone;
  STATE.crashOrigin.copy(point);
  STATE.crashTime = 0; STATE.resultShown = false;
  STATE.lastImpactSpeed = Math.round(STATE.speed * 3.6);
  STATE.autoDive = false; STATE.manualSlomo = false;
  document.getElementById('reticle').classList.add('hidden');
  document.getElementById('enemy-markers')?.classList.add('hidden');
  document.getElementById('threat-ring')?.classList.add('hidden');
  document.getElementById('flight-hud-center').classList.add('hidden');
  document.getElementById('speed-vignette').style.opacity = '0';
  document.getElementById('btn-autodive')?.classList.remove('active');
  ['btn-slomo-hud', 'btn-slomo-top', 'btn-slomo-dock', 'btn-slomo-touch'].forEach((id) => { document.getElementById(id)?.classList.remove('active'); });
  document.getElementById('badge-combo')?.classList.add('hidden');
  comboCount = 0; comboTimer = 0;
  document.getElementById('autodive-state').textContent = 'OFF';
  document.getElementById('slomo-state').textContent = 'OFF';
  document.getElementById('action-dock').classList.add('hidden');
  aircraft.updateVisuals(0, false, 0, false, false);
  sound.updateFlight(0, false, false, aircraft.getType(), point.y);
  if (kind === 'sea') {
    STATE.shake = 1.8; STATE.timeScale = 0.65;
    spawnExplosion(point, STATE.speed, spec.blastMult, true, false, false);
    sound.playSplash();
  } else {
    STATE.shake = (kind === 'castle' ? 6.2 : 3.8) * Math.sqrt(spec.blastMult);
    STATE.flashAlpha = kind === 'castle' ? 0.78 : 0.42;
    STATE.timeScale = 0.14;
    if (kind === 'castle') {
      const crashRes = castle.blast(point, STATE.speed, spec.blastMult * activeStyle.blastMult * UPG.blastMult);
      extras.checkBlastOnExtras(point, 44, handleExtraEvent);
      queueTriggeredKegs(crashRes);
      addArcadePoints(2500 + (crashRes.blocksBlasted || 0) * 400, zone.toUpperCase());
      styleHUD.onHit(1000, zone.toUpperCase());
      if (styleHUD.onCrash) styleHUD.onCrash();
    }
    spawnExplosion(point, STATE.speed, spec.blastMult * activeStyle.blastMult, false, false, false);
    sound.playExplosion((STATE.speed / 65) * spec.blastMult, false);
    if (kind === 'castle') {
      STATE.secondaryBoomPending = true;
      STATE.secondaryBoomPos.copy(point).add(new THREE.Vector3((Math.random() - 0.5) * 14, 4, (Math.random() - 0.5) * 14));
    }
  }
}

function showResultOverlay() {
  const intact = castle.getIntegrity();
  const destroyed = 100 - intact;
  recordArcadeProgress(currentLevel === 3 ? 'boss' : currentLevel === 2 ? 'folkemodet' : 'v5', destroyed, castle.getTotalDamageDKK());
  const advRes = document.getElementById('btn-advance-result');
  if (advRes) {
    advRes.classList.toggle('hidden', currentLevel >= 3);
    advRes.textContent = currentLevel === 1 ? '⛵ Næste Level: Folkemødet (Allinge) →' : '👑 Secret Boss: Krøllebølle →';
  }
  let isNewRecord = false;
  if (destroyed > bestDestruction) {
    bestDestruction = destroyed; isNewRecord = destroyed >= 10;
    try { localStorage.setItem('hammershus3d.best', String(bestDestruction)); } catch {}
    updateRecordUI();
  }
  const badge = document.getElementById('result-badge');
  const ach = document.getElementById('result-ach');
  const title = document.getElementById('result-title');
  const desc = document.getElementById('result-desc');
  ach.classList.add('hidden');
  if (STATE.crashKind === 'castle') {
    badge.textContent = currentLevel === 3 ? '👑 KRØLLEBØLLE BOSS' : (t(`zone_${STATE.hitZone}`) || t('zone_keep'));
    if (currentLevel === 3) {
      const won = krollebolleMap.isDefeated();
      title.textContent = won ? '👑 Krøllebølle er besejret!' : `Krøllebølle tog ${destroyed}% skade!`;
      desc.textContent = won ? 'Bornholms gigantiske kongetrold væltede omkuld med krøllede hale og nissehue. Øen er din!' : 'Sigt efter den glødende mave og den krøllede hale for 2× kritisk skade — og undvig klippeblokkene med Slow-Mo!';
    } else if (currentLevel === 2) {
      title.textContent = lang === 'da' ? (destroyed >= 50 ? 'Folkemødet i Allinge er jævnet med jorden!' : 'Fuldtræffer på Allinge Havn!') : (destroyed >= 50 ? 'Folkemødet Allinge obliterated!' : 'Direct hit on Allinge Harbour!');
      desc.textContent = lang === 'da' ? 'Domen, Hovedscenen, debattelte og havneskibe flyver gennem luften over Allinge Havn — nul minimumshøjde!' : 'Domen, Main Stage, festival tents, and docked schooners scatter across Allinge Harbour — zero altitude floor!';
    } else {
      title.textContent = destroyed >= 70 ? t('hitTitleHuge') : destroyed >= 25 ? t('hitTitleMid') : t('hitTitleSmall');
      desc.textContent = t('hitDesc');
    }
    if (STATE.ejected) { ach.textContent = t('achEject'); ach.classList.remove('hidden'); }
    else if (destroyed >= 85) { ach.textContent = t('achTotal'); ach.classList.remove('hidden'); }
    else if (STATE.lastImpactSpeed >= 620) { ach.textContent = t('achSonic'); ach.classList.remove('hidden'); }
    else if (isNewRecord) { ach.textContent = t('achRecord'); ach.classList.remove('hidden'); }
  } else if (STATE.crashKind === 'cliff') {
    badge.textContent = t('cliffBadge'); title.textContent = t('cliffTitle'); desc.textContent = t('cliffDesc');
  } else {
    badge.textContent = t('seaBadge'); title.textContent = t('seaTitle'); desc.textContent = t('seaDesc');
  }
  const destructionPts = Math.round(destroyed * 100 * UPG.rewardMult);
  const shieldBonus = Math.round(Math.min(180, jetArmor) * 25);
  const ejectBonus = STATE.ejected && STATE.crashKind === 'castle' ? 4000 : 0;
  const levelCleared = (currentLevel === 3 && krollebolleMap.isDefeated()) || (currentLevel < 3 && destroyed >= TIER.clearPct);
  const clearBonus = (currentLevel === 3 && krollebolleMap.isDefeated()) ? 15000 : levelCleared ? 2500 : 0;
  const finalScore = Math.round((destructionPts + arcadeScore + shieldBonus + ejectBonus + clearBonus) * TIER.rewardMult);
  const grade = computeGrade(finalScore, destroyed, currentLevel);
  const prog = awardMissionProgress({ finalScore, destroyed, level: currentLevel, cleared: levelCleared, stuntsCount: runStunts + (STATE.ejected && STATE.crashKind === 'castle' ? 1 : 0), tier: TIER.tier });
  refreshUpgradesFromProfile();
  const elSpd = document.getElementById('res-speed'); if (elSpd) elSpd.textContent = `${STATE.lastImpactSpeed} ${t('speedUnit')}`;
  const elDmg = document.getElementById('res-dmg'); if (elDmg) elDmg.textContent = `${destroyed}%`;
  const elScr = document.getElementById('res-score'); if (elScr) elScr.textContent = finalScore.toLocaleString();
  const elDkk = document.getElementById('res-dkk'); if (elDkk) elDkk.textContent = formatDKK(castle.getTotalDamageDKK());
  const elGrade = document.getElementById('res-grade'); if (elGrade) elGrade.textContent = grade;
  const rRank = document.getElementById('res-rank-lbl');
  const rXpGain = document.getElementById('res-xp-gain');
  const rCoinGain = document.getElementById('res-coin-gain');
  const rXpFill = document.getElementById('res-xp-fill');
  const rXpSub = document.getElementById('res-xp-sub');
  const rLvlUp = document.getElementById('res-lvlup-pill');
  if (rRank) rRank.textContent = `${prog.newRank.icon} LVL ${prog.newRank.level} · ${lang === 'da' ? prog.newRank.da : prog.newRank.en}`;
  if (rXpGain) rXpGain.textContent = `+${prog.xpEarned.toLocaleString()} XP`;
  if (rCoinGain) rCoinGain.textContent = `+${prog.coinsEarned.toLocaleString()} 🪙`;
  if (rXpFill) {
    rXpFill.style.width = `${prog.prevRank.pct}%`;
    requestAnimationFrame(() => { rXpFill.style.width = `${prog.newRank.pct}%`; });
  }
  if (rXpSub) {
    rXpSub.textContent = prog.newRank.next ? `${prog.newRank.xp.toLocaleString()} / ${prog.newRank.next.xp.toLocaleString()} XP · 🪙 ${prog.profile.credits.toLocaleString()}` : `MAX RANK · ${prog.newRank.xp.toLocaleString()} XP · 🪙 ${prog.profile.credits.toLocaleString()}`;
  }
  if (rLvlUp) {
    const showBanner = prog.levelsGained > 0 || prog.unlockedTier > 0;
    rLvlUp.classList.toggle('hidden', !showBanner);
    if (prog.unlockedTier > 0 && prog.levelsGained > 0) { rLvlUp.textContent = `🔓 TIER ${prog.unlockedTier} + LVL UP!`; setTimeout(() => sound.playUpgradeChime(), 360); }
    else if (prog.unlockedTier > 0) { rLvlUp.textContent = `🔓 LADDER TIER ${prog.unlockedTier} UNLOCKED!`; setTimeout(() => sound.playUpgradeChime(), 360); }
    else if (prog.levelsGained > 0) { rLvlUp.textContent = `🎉 LEVEL UP! +${prog.levelUpCoins} 🪙`; setTimeout(() => sound.playUpgradeChime(), 360); }
  }
  const elBon = document.getElementById('res-bonuses');
  if (elBon) {
    const parts = [`🔥 Tier ${TIER.tier} (${TIER.rewardMult.toFixed(1)}×)`];
    if (prog.profile.rebirths > 0) parts.push(`♻️ R${prog.profile.rebirths}`);
    if (clearBonus > 0) parts.push(`Clear +${clearBonus.toLocaleString()}`);
    if (ejectBonus > 0) parts.push(`🪂 Eject +${ejectBonus.toLocaleString()}`);
    if (shieldBonus > 0) parts.push(`Skjold +${shieldBonus.toLocaleString()}`);
    if (maxCombo >= 2) parts.push(`Combo ×${(1 + (maxCombo - 1) * 0.5).toFixed(1)}`);
    if (bonusKills.size > 0) parts.push(...Array.from(bonusKills));
    elBon.classList.toggle('hidden', parts.length === 0);
    elBon.textContent = parts.join(' · ');
  }
  pendingResultRun = { score: finalScore, level: currentLevel, destruction: destroyed, grade, saved: false };
  const subBox = document.getElementById('score-submit-box');
  const lbBox = document.getElementById('result-lb');
  const nameInp = document.getElementById('player-name-input');
  const saveBtn = document.getElementById('btn-save-score');
  let savedEntryId = null;
  let activePeriod = 'today';
  function renderResultLB(loading = false) {
    const rowsEl = document.getElementById('res-lb-rows');
    if (!rowsEl) return;
    const rows = filterScores(activePeriod, 'all');
    if (!rows.length) { rowsEl.innerHTML = `<div class="lb-row"><span class="lb-rank">-</span><span class="lb-name">${loading ? 'Henter globale highscores...' : 'Ingen scores endnu'}</span><span></span><span></span></div>`; return; }
    rowsEl.innerHTML = rows.map((r, i) => `<div class="lb-row ${r.id === savedEntryId ? 'me' : ''}"><span class="lb-rank">#${i + 1}</span><span class="lb-name">${escapeHtml(r.name)}</span><span class="lb-lvl">${levelLabel(r.level)} · ${r.grade}</span><span class="lb-pts">${r.score.toLocaleString()}</span></div>`).join('');
  }
  async function submitPlayerScore() {
    if (!pendingResultRun || pendingResultRun.saved) return;
    pendingResultRun.saved = true;
    if (saveBtn) { saveBtn.disabled = true; saveBtn.textContent = '...'; }
    const saved = await saveScore({ name: formatScoreNameWithPrestige(nameInp?.value), score: finalScore, level: currentLevel, destruction: destroyed, grade });
    savedEntryId = saved.id;
    if (saveBtn) { saveBtn.disabled = false; saveBtn.textContent = lang === 'da' ? 'Gem' : 'Save'; }
    subBox?.classList.add('hidden');
    lbBox?.classList.remove('hidden');
    renderResultLB(false);
    syncLeaderboard(true).then(() => renderResultLB(false)).catch(() => {});
  }
  if (subBox && lbBox && nameInp) {
    subBox.classList.remove('hidden');
    lbBox.classList.add('hidden');
    nameInp.value = getSavedPlayerName();
    nameInp.onkeydown = (e) => { if (e.key === 'Enter') { e.preventDefault(); submitPlayerScore(); } };
    if (saveBtn) { saveBtn.disabled = false; saveBtn.textContent = lang === 'da' ? 'Gem' : 'Save'; saveBtn.onclick = submitPlayerScore; }
    document.getElementById('btn-skip-score').onclick = () => {
      if (pendingResultRun) pendingResultRun.saved = true;
      subBox.classList.add('hidden');
      lbBox.classList.remove('hidden');
      renderResultLB(true);
      syncLeaderboard(true).then(() => renderResultLB(false)).catch(() => {});
    };
    document.querySelectorAll('#res-lb-tabs .lb-tab').forEach((tb) => {
      tb.onclick = () => {
        document.querySelectorAll('#res-lb-tabs .lb-tab').forEach((b) => b.classList.remove('active'));
        tb.classList.add('active');
        activePeriod = tb.dataset.period;
        renderResultLB(false);
      };
    });
    syncLeaderboard(true).catch(() => {});
  }
  document.getElementById('result-overlay').classList.remove('hidden');
  if (clearBonus > 0) sound.playVictoryFanfare();
}

// ============================================================================
// Flight, stunts, camera, HUD
// ============================================================================
const clock = new THREE.Clock();
const camTargetPos = new THREE.Vector3();
const camLookTarget = new THREE.Vector3();
const projVec = new THREE.Vector3();
const horizonEl = document.getElementById('horizon-bars');
const flashEl = document.getElementById('impact-flash');
const vignetteEl = document.getElementById('speed-vignette');

function updateFlying(dt, rawDt) {
  const spec = aircraft.getSpec();
  let steerX = 0, steerY = 0;
  if (!STATE.ejected) {
    if (keys.ArrowLeft || keys.KeyA) steerX -= 1;
    if (keys.ArrowRight || keys.KeyD) steerX += 1;
    if (keys.ArrowUp || keys.KeyW) steerY += 1;
    if (keys.ArrowDown || keys.KeyS) steerY -= 1;
    if (Math.abs(touchInput.x) > 0.05) steerX = touchInput.x;
    if (Math.abs(touchInput.y) > 0.05) steerY = -touchInput.y;
    if (Math.abs(steerX) > 0.12 || Math.abs(steerY) > 0.12) {
      if (STATE.autoDive) { STATE.autoDive = false; document.getElementById('btn-autodive').classList.remove('active'); }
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
    } else if (STATE.invertY) { steerY = -steerY; }
    STATE.boosting = !!(keys.Space || keys.ShiftLeft || keys.ShiftRight || touchInput.boost || STATE.autoDive);
    STATE.yaw -= steerX * spec.turnRate * UPG.turnMult * dt;
    STATE.pitch = THREE.MathUtils.clamp(STATE.pitch + steerY * spec.pitchRate * UPG.turnMult * dt, -1.28, 1.1);
    const targetRoll = -steerX * (aircraft.getType() === 'jet' ? 1.15 : 0.8);
    STATE.roll += (targetRoll - STATE.roll) * Math.min(1, dt * 8.2);
  } else {
    STATE.boosting = true;
    STATE.pitch = Math.max(-1.2, STATE.pitch - 0.12 * dt);
    STATE.roll += 0.35 * dt;
    STATE.pilotVel.y += (-9.5 - STATE.pilotVel.y) * Math.min(1, dt * 2.2);
    STATE.pilotVel.x *= 0.985;
    STATE.pilotVel.z *= 0.985;
    STATE.pilotPos.addScaledVector(STATE.pilotVel, dt);
    aircraft.parachuteGroup.position.copy(STATE.pilotPos);
    aircraft.parachuteGroup.rotation.z = Math.sin(clock.elapsedTime * 2.5) * 0.12;
  }
  const diveBonus = Math.max(0, -Math.sin(STATE.pitch)) * (aircraft.getType() === 'jet' ? 54 : 30);
  const targetSpeed = ((STATE.boosting ? spec.boostSpeed : spec.cruiseSpeed) + diveBonus) * activeStyle.speedMult * TIER.speedMult * UPG.speedMult;
  STATE.speed += (targetSpeed - STATE.speed) * Math.min(1, dt * 3.2);
  if (styleHUD.onUpdate) styleHUD.onUpdate(STATE.boosting);
  if (aircraft.getType() === 'jet' && STATE.speed > 186 && !STATE.machTriggered) {
    STATE.machTriggered = true; runStunts++; STATE.shake = Math.max(STATE.shake, 1.5);
    sound.playSonicBoom(); addArcadePoints(1500, 'MACH 1'); showStuntToast(`${t('stuntMach')} +1,500`);
  } else if (STATE.speed < 150) { STATE.machTriggered = false; }
  STATE.prevPos.copy(STATE.pos);
  const cosPitch = Math.cos(STATE.pitch);
  const forward = new THREE.Vector3(-Math.sin(STATE.yaw) * cosPitch, Math.sin(STATE.pitch), -Math.cos(STATE.yaw) * cosPitch);
  STATE.pos.addScaledVector(forward, STATE.speed * dt);
  if (STATE.pos.length() > 960) { const inward = STATE.pos.clone().negate().normalize(); STATE.yaw = Math.atan2(-inward.x, -inward.z); }
  if (STATE.pos.y > 380) STATE.pos.y = 380;
  updatePlaneTransform();
  const camMode = CAM_MODES[STATE.camModeIdx];
  const isCockpit = camMode === 'cockpit' && !STATE.ejected;
  aircraft.updateVisuals(dt, STATE.boosting, STATE.speed, true, isCockpit, STATE.roll);
  if (STATE.bridgeStuntCooldown > 0) STATE.bridgeStuntCooldown -= rawDt;
  if (STATE.bridgeStuntCooldown <= 0 && STATE.pos.x > 34 && STATE.pos.x < 72 && Math.abs(STATE.pos.z - 5.2) < 6 && STATE.pos.y < castle.deckY - 1.5 && STATE.pos.y > activeTerrainHeight(STATE.pos.x, STATE.pos.z) + 1.5) {
    STATE.bridgeStuntCooldown = 6.0; runStunts++; sound.playStuntChime(); addArcadePoints(3000, 'SLOTSBROEN'); showStuntToast(`${t('stuntBridge')} +3,000`);
  }
  if (STATE.pos.y < 7.5 && STATE.pos.y > 1.3) {
    STATE.skimTimer += rawDt;
    if (STATE.skimTimer > 1.4 && !STATE.skimAwarded) { STATE.skimAwarded = true; runStunts++; sound.playStuntChime(); addArcadePoints(1500, 'WAVE SKIM'); showStuntToast(`${t('stuntSkim')} +1,500`); }
    if (Math.random() < 0.65) spawnWaterSplash(new THREE.Vector3(STATE.pos.x, 0.4, STATE.pos.z), 2, 0.68);
  } else { STATE.skimTimer = 0; STATE.skimAwarded = false; }
  const targetFov = STATE.boosting ? (aircraft.getType() === 'jet' ? 78 : 70) : 60;
  if (Math.abs(camera.fov - targetFov) > 0.05) { camera.fov += (targetFov - camera.fov) * Math.min(1, dt * 5.2); camera.updateProjectionMatrix(); }
  if (STATE.ejected) {
    camTargetPos.copy(STATE.pilotPos).add(new THREE.Vector3(-10, 4, -10));
    camera.position.lerp(camTargetPos, Math.min(1, rawDt * 4.5));
    camera.lookAt(STATE.pos);
  } else if (isCockpit) {
    aircraft.root.updateMatrixWorld(true);
    const eyeWorld = spec.cockpitOffset.clone().applyMatrix4(aircraft.root.matrixWorld);
    camera.position.copy(eyeWorld);
    camera.quaternion.copy(aircraft.root.quaternion);
  } else if (camMode === 'wing') {
    aircraft.root.updateMatrixWorld(true);
    const wingCamPos = new THREE.Vector3(spec.camDist * 0.45, spec.camHeight * 0.65, spec.camDist * 0.55).applyMatrix4(aircraft.root.matrixWorld);
    wingCamPos.y = Math.max(2.0, wingCamPos.y);
    camera.position.lerp(wingCamPos, Math.min(1, dt * 10));
    camera.lookAt(STATE.pos.clone().addScaledVector(forward, 26));
  } else {
    const behind = forward.clone().multiplyScalar(-spec.camDist);
    camTargetPos.copy(STATE.pos).add(behind).add(new THREE.Vector3(0, spec.camHeight, 0));
    camTargetPos.y = Math.max(2.2, camTargetPos.y);
    camera.position.lerp(camTargetPos, Math.min(1, dt * 9.0));
    if (STATE.boosting) { const rumble = aircraft.getType() === 'jet' ? 0.25 : 0.1; camera.position.x += (Math.random() - 0.5) * rumble; camera.position.y += (Math.random() - 0.5) * rumble; }
    camLookTarget.copy(STATE.pos).addScaledVector(forward, 38);
    camera.lookAt(camLookTarget);
  }
  vignetteEl.style.opacity = STATE.boosting ? '0.88' : '0';
  const camFwd = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion);
  const camRight = new THREE.Vector3(1, 0, 0).applyQuaternion(camera.quaternion);
  const camUp = new THREE.Vector3(0, 1, 0).applyQuaternion(camera.quaternion);
  const camPitchRad = Math.asin(THREE.MathUtils.clamp(camFwd.y, -0.995, 0.995));
  const camRollDeg = THREE.MathUtils.radToDeg(Math.atan2(camRight.y, camUp.y));
  const vFovRad = THREE.MathUtils.degToRad(camera.fov);
  const viewH = window.visualViewport?.height || window.innerHeight;
  const focalPx = (viewH * 0.5) / Math.tan(vFovRad * 0.5);
  const horizonPx = Math.tan(camPitchRad) * focalPx;
  if (horizonEl) {
    horizonEl.querySelectorAll('[data-deg]').forEach((el) => {
      const deg = Number(el.dataset.deg);
      const offPx = Math.tan(THREE.MathUtils.degToRad(deg)) * focalPx;
      el.style.top = `calc(50% - ${offPx.toFixed(1)}px)`;
    });
    horizonEl.style.transform = `rotate(${camRollDeg.toFixed(2)}deg) translateY(${horizonPx.toFixed(1)}px)`;
  }
  const pitchDeg = THREE.MathUtils.radToDeg(STATE.pitch);
  const pRead = document.getElementById('pitch-readout');
  if (pRead) pRead.textContent = `${pitchDeg >= 0 ? '+' : ''}${Math.round(pitchDeg)}°`;
  const dmgVig = document.getElementById('damage-vignette');
  if (dmgVig && damageFlashAlpha > 0.01) {
    damageFlashAlpha = Math.max(0, damageFlashAlpha - rawDt * 2.4);
    dmgVig.style.opacity = damageFlashAlpha.toFixed(2);
  }
  const speedNorm = THREE.MathUtils.clamp((STATE.speed - 48) / 150, 0, 1);
  sound.updateFlight(speedNorm, STATE.boosting, true, aircraft.getType(), STATE.pos.y);
  const intact = castle.getIntegrity();
  const destroyedPct = 100 - intact;
  const ldEl = document.getElementById('hud-live-dmg');
  const ldfEl = document.getElementById('hud-live-dmg-fill');
  if (ldEl) ldEl.textContent = `${destroyedPct}%`;
  if (ldfEl) ldfEl.style.width = `${destroyedPct}%`;
  if (currentLevel === 3) {
    const bFill = document.getElementById('boss-hp-fill');
    const bTxt = document.getElementById('boss-hp-txt');
    if (bFill) bFill.style.width = `${intact}%`;
    if (bTxt) bTxt.textContent = `${intact}%`;
  }
  if (flareCooldown > 0) {
    flareCooldown = Math.max(0, flareCooldown - rawDt);
    if (flareCooldown === 0) { document.getElementById('btn-flare-desk')?.classList.remove('cooling'); document.getElementById('btn-flare-touch')?.classList.remove('cooling'); }
  }
  updateReticle();
  updateThreatRing();
  if (currentLevel === 2 && folkemodetMap.checkBalloonPop) {
    const popped = folkemodetMap.checkBalloonPop(STATE.pos.x, STATE.pos.y, STATE.pos.z);
    if (popped) {
      addArcadePoints(2500, 'SKY BALLOON POP');
      spawnExplosion(popped, 65, 0.65, false, false, true);
      sound.playExplosion(0.55, true);
      showStuntToast('🎈 FOLKEMØDET BALLOON POP +2,500!');
    }
  }
  if (comboTimer > 0) {
    comboTimer -= rawDt;
    if (comboTimer <= 0) { comboCount = 0; document.getElementById('badge-combo')?.classList.add('hidden'); }
  }
  checkCollisions();
}

function updateReticle() {
  const ret = document.getElementById('reticle');
  const stratTargets = castle.getStrategicTargets ? castle.getStrategicTargets() : [];
  const extraTargets = extras.getExtraTargets();
  const allTargets = [...stratTargets, ...extraTargets];
  const camFwd = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion);
  let best = { pos: TARGET_KEEP, label: currentLevel === 3 ? 'KRØLLEBØLLE' : currentLevel === 2 ? 'DOMEN' : 'MANTELTÅRNET', isKeg: false };
  let bestScore = Infinity;
  let isInFrontCone = false;
  for (const k of [best, ...allTargets]) {
    const toK = k.pos.clone().sub(STATE.pos);
    const d = toK.length();
    const dot = toK.normalize().dot(camFwd);
    const score = d - (dot > 0.72 ? 160 : dot > 0.35 ? 60 : -220);
    if (score < bestScore) { bestScore = score; best = k; isInFrontCone = dot > 0.78 && d < 460; }
  }
  lockedTarget = best;
  ret.classList.toggle('locked', isInFrontCone);
  if (isInFrontCone && best.label !== lastLockedLabel) { lastLockedLabel = best.label; sound.playLockTone(); }
  else if (!isInFrontCone) { lastLockedLabel = ''; }
  const dist = Math.round(STATE.pos.distanceTo(best.pos));
  const shortLbl = best.label.replace(/\(2× CRIT\)/g, '2×').replace(/BORNHOLMS/g, '').trim();
  document.getElementById('reticle-dist').textContent = `${shortLbl} · ${dist}m`;
  const vw = window.visualViewport?.width || window.innerWidth;
  const vh = window.visualViewport?.height || window.innerHeight;
  projVec.copy(best.pos).project(camera);
  if (projVec.z > 1) { ret.style.opacity = '0.2'; }
  else {
    const x = (projVec.x * 0.5 + 0.5) * vw;
    const y = (-projVec.y * 0.5 + 0.5) * vh;
    const pad = 42;
    ret.style.opacity = '1';
    ret.style.left = `${Math.max(pad, Math.min(vw - pad, x))}px`;
    ret.style.top = `${Math.max(pad + 54, Math.min(vh - pad, y))}px`;
  }
  const markersEl = document.getElementById('enemy-markers');
  if (markersEl) {
    let html = '';
    for (const t of extraTargets) {
      if (t === best) continue;
      projVec.copy(t.pos).project(camera);
      if (projVec.z > 1) continue;
      const mx = (projVec.x * 0.5 + 0.5) * vw;
      const my = (-projVec.y * 0.5 + 0.5) * vh;
      if (mx < 18 || mx > vw - 18 || my < 54 || my > vh - 80) continue;
      const d = Math.round(STATE.pos.distanceTo(t.pos));
      const cls = t.label.includes('ANTI') ? 't-flak' : t.label.includes('FÆRG') ? 't-ferry' : 't-pottery';
      html += `<div class="e-pin ${cls}" style="left:${mx.toFixed(0)}px;top:${my.toFixed(0)}px"><span class="e-dot"></span><span class="e-tag">${t.label} ${d}m</span></div>`;
    }
    markersEl.innerHTML = html;
  }
}

const threatLocal = new THREE.Vector3();
const threatCamInv = new THREE.Quaternion();
function updateThreatRing() {
  const ring = document.getElementById('threat-ring');
  if (!ring) return;
  const threats = [...extras.getIncomingThreats()];
  if (currentLevel === 3 && krollebolleMap.getIncomingThreats) threats.push(...krollebolleMap.getIncomingThreats());
  if (!threats.length) { if (ring.innerHTML) ring.innerHTML = ''; return; }
  threatCamInv.copy(camera.quaternion).invert();
  let html = '';
  let shown = 0;
  for (const tp of threats) {
    const dist = tp.distanceTo(STATE.pos);
    if (dist > 220) continue;
    threatLocal.copy(tp).sub(STATE.pos).applyQuaternion(threatCamInv);
    const angleDeg = THREE.MathUtils.radToDeg(Math.atan2(threatLocal.x, threatLocal.y));
    html += `<div class="threat-arrow" style="transform:rotate(${angleDeg.toFixed(0)}deg)"></div>`;
    if (++shown >= 4) break;
  }
  ring.innerHTML = html;
}

function updateFX(dt, rawDt) {
  if (STATE.flashAlpha > 0.005) {
    STATE.flashAlpha *= Math.pow(0.015, rawDt);
    flashEl.style.opacity = String(STATE.flashAlpha.toFixed(3));
  } else if (STATE.flashAlpha > 0) { STATE.flashAlpha = 0; flashEl.style.opacity = '0'; }
  if (blastLight.intensity > 0.1) blastLight.intensity *= Math.pow(0.06, dt);
  else blastLight.intensity = 0;
  for (const fire of activeFires) {
    fire.age += rawDt;
    if (fire.age > 35) continue;
    fire.timer += rawDt;
    if (fire.timer > 0.18) {
      fire.timer = 0;
      const isEmber = Math.random() < 0.28;
      const mat = new THREE.SpriteMaterial({ map: smokeFireTex, color: isEmber ? new THREE.Color(2.2, 0.65, 0.1) : new THREE.Color(0.15, 0.14, 0.13), transparent: true, opacity: isEmber ? 0.72 : 0.65, blending: isEmber ? THREE.AdditiveBlending : THREE.NormalBlending, depthWrite: false });
      const m = new THREE.Sprite(mat);
      m.position.copy(fire.pos).add(new THREE.Vector3((Math.random() - 0.5) * 11, 2.0, (Math.random() - 0.5) * 11));
      const sz = 9 + Math.random() * 8;
      m.scale.set(sz, sz, 1);
      scene.add(m);
      fxParticles.push({ mesh: m, vel: new THREE.Vector3((Math.random() - 0.5) * 4.5, 9 + Math.random() * 6.5, (Math.random() - 0.5) * 4.5), gravity: 2.3, drag: 0.985, grow: 7.5, age: 0, maxAge: 3.6 + Math.random() * 1.8, type: 'smoke' });
    }
  }
  for (let i = shockwaves.length - 1; i >= 0; i--) {
    const s = shockwaves[i];
    s.age += dt;
    const p = s.age / s.maxAge;
    if (p >= 1) { scene.remove(s.mesh); s.mesh.material.dispose(); shockwaves.splice(i, 1); continue; }
    s.mesh.scale.setScalar(3 + Math.pow(p, 0.5) * s.maxScale);
    s.mesh.material.opacity = (1 - p) * (1 - p) * 0.5;
  }
  for (let i = fxParticles.length - 1; i >= 0; i--) {
    const p = fxParticles[i];
    p.age += dt;
    const frac = p.age / p.maxAge;
    if (frac >= 1) { scene.remove(p.mesh); p.mesh.material.dispose(); fxParticles.splice(i, 1); continue; }
    p.vel.y += p.gravity * dt;
    p.vel.multiplyScalar(Math.pow(p.drag, dt * 60));
    p.mesh.position.addScaledVector(p.vel, dt);
    if (p.grow > 0) p.mesh.scale.addScalar(p.grow * dt);
    p.mesh.material.opacity = Math.max(0, (1 - frac) * (p.type === 'smoke' ? 0.72 : p.type === 'core' ? 0.85 : 0.94));
    if (p.type === 'fire') {
      if (frac > 0.28) p.mesh.material.color.lerp(new THREE.Color(0.28, 0.08, 0.03), dt * 3.8);
      if (frac > 0.62) p.mesh.material.color.lerp(new THREE.Color(0.1, 0.1, 0.1), dt * 4.5);
    } else if (p.type === 'flare') {
      p.smokeTick = (p.smokeTick || 0) + dt;
      if (p.smokeTick > 0.09 && fxParticles.length < 150) {
        p.smokeTick = 0;
        const fs = new THREE.Sprite(new THREE.SpriteMaterial({ map: smokeFireTex, color: 0xf8fafc, transparent: true, opacity: 0.58, depthWrite: false }));
        fs.position.copy(p.mesh.position);
        fs.scale.set(2.2, 2.2, 1);
        scene.add(fs);
        fxParticles.push({ mesh: fs, vel: new THREE.Vector3((Math.random() - 0.5) * 2, 1.8, (Math.random() - 0.5) * 2), gravity: 0.8, drag: 0.96, grow: 4.0, age: 0, maxAge: 0.85, type: 'smoke' });
      }
    }
  }
  for (const w of wreckageMeshes) {
    w.vel.y -= 29 * dt;
    w.mesh.position.addScaledVector(w.vel, dt);
    w.mesh.rotation.x += w.angVel.x * dt;
    w.mesh.rotation.y += w.angVel.y * dt;
    w.mesh.rotation.z += w.angVel.z * dt;
    const gy = activeTerrainHeight(w.mesh.position.x, w.mesh.position.z);
    if (w.mesh.position.y < gy + 0.6) {
      w.mesh.position.y = gy + 0.6;
      w.vel.y *= -0.34;
      w.vel.x *= 0.64;
      w.vel.z *= 0.64;
      w.angVel.multiplyScalar(0.58);
    }
  }
}

let activeStyle, styleHUD;

// ============================================================================
// Async init with loading overlay
// ============================================================================
async function init() {
  showLoading(0, 'Initialisering af Bornholm…');
  try {
    // 1. Preload all real PBR textures (HDRI + 1K maps)
    showLoading(10, 'Indlæser 1K PBR teksturer…');
    await preloadPBR();

    // 2. Build world (loads HDRI → PMREM environment)
    showLoading(40, 'Indlæser HDRI himmel & miljø…');
    world = await createWorld(scene, renderer, {
      cliff: getPBRSet('rock'),
      ground: getPBRSet('grass'),
      path: getPBRSet('gravel'),
    });

    // 3. Maps & extras
    showLoading(55, 'Bygger Hammershus, Folkemødet & Krøllebølle…');
    hammershusMap = createHammershus(scene);
    folkemodetMap = createFolkemodet(scene);
    krollebolleMap = createKrollebolleBoss(scene);
    extras = createBornholmExtras(scene);

    // 4. Runway + aircraft
    showLoading(70, 'Klargør landingsbane & fly…');
    runway = createRunwayPreFlight(scene);
    runwayReflector = runway.root.userData.wetReflector || null;
    aircraft = createAircraftManager(scene);
    sound = new SoundEngine();

    smokeFireTex = createSmokeFireTexture();
    shockwaveTex = createShockwaveTexture();
    blastLight = new THREE.PointLight(0xff7b29, 0, 310, 1.35);
    scene.add(blastLight);

    // 5. Apply style (ultimate default)
    const activeStyleId = getActiveStyleId();
    activeStyle = applyStyleToWorld(activeStyleId, scene, world, bloomPass, cinematicPass);
    const styleHUD2 = initStyleHUD(activeStyleId);
    styleHUD = styleHUD2;
    if (activeStyleId !== 'ultimate') {
      const pill = document.getElementById('ver-active-pill');
      if (pill) pill.textContent = activeStyle.badge;
      const ey = document.querySelector('.eyebrow');
      if (ey) ey.textContent = `BORNHOLM · HAMMERSHUS · ${activeStyle.badge}`;
    }
    if (sound.setStyleMode) sound.setStyleMode(activeStyle.audioMode);

    // 6. Web Audio unlock on first gesture
    ['pointerdown', 'touchstart', 'touchend', 'keydown', 'click'].forEach((evt) => {
      window.addEventListener(evt, () => sound.init(), { passive: true });
    });

    // 7. Governor initial mode
    governorApplyLevel(0);

    // 8. Shader compile warm-up (zero first-impact hitch)
    showLoading(90, 'Varmer shaders op…');
    await renderer.compileAsync(scene, camera);

    // 9. Select level & weather
    showLoading(95, 'Gør klar til takeoff…');
    const urlMap = new URLSearchParams(window.location.search).get('map');
    currentLevel = urlMap === 'boss' || urlMap === 'krollebolle' ? 3 : urlMap === 'folkemodet' ? 2 : 1;
    castle = currentLevel === 3 ? krollebolleMap : currentLevel === 2 ? folkemodetMap : hammershusMap;
    START_POS = castle.startPos.clone();
    TARGET_KEEP = castle.defaultTarget.clone();
    document.getElementById('btn-next-level-hud')?.classList.add('hidden');
    document.getElementById('boss-bar')?.classList.toggle('hidden', currentLevel !== 3);

    // Pre-warm one off-screen explosion/flare burst so first impact never hitches
    spawnExplosion(new THREE.Vector3(9999, 9999, 9999), 100, 1.0, false, false, true);
    clearFX(false);

    selectLevel(currentLevel, false);
    selectWeather('golden');
    applyI18n();
    refreshUpgradesFromProfile();
    updateRecordUI();
    syncLeaderboard().catch(() => {});

    hideLoading();
    document.getElementById('start-overlay')?.classList.remove('hidden');
    animate(); // start the render loop once everything is ready
  } catch (e) {
    console.error('[v6] Init failed:', e);
    hideLoading();
    showStuntToast('Opstart fejlede — genindlæs siden.', true);
  }
}

// ============================================================================
// Main loop: fixed-timestep physics + governor + zero-GC render
// ============================================================================
const PHYSICS_DT = 1 / 120;
let physicsAccumulator = 0;
let maxSubSteps = 4;

function animate() {
  requestAnimationFrame(animate);
  const rawDt = Math.min(0.05, clock.getDelta());
  const elapsed = clock.elapsedTime;
  // Bullet-time slow-mo
  const wantsSlomo = STATE.mode === 'flying' && (keys.KeyT || STATE.manualSlomo);
  if (wantsSlomo) { STATE.timeScale += (0.28 - STATE.timeScale) * Math.min(1, rawDt * 8); }
  else if (STATE.timeScale < 1) { STATE.timeScale = Math.min(1, STATE.timeScale + rawDt * 0.95); }
  const simDt = rawDt * STATE.timeScale;
  physicsAccumulator += simDt;
  let steps = 0;
  while (physicsAccumulator >= PHYSICS_DT && steps < maxSubSteps) {
    if (STATE.mode === 'flying') updateFlying(PHYSICS_DT, PHYSICS_DT);
    updateMissiles(PHYSICS_DT);
    updateBombs(PHYSICS_DT);
    updatePendingKegs(PHYSICS_DT);
    physicsAccumulator -= PHYSICS_DT;
    steps++;
  }
  world.update(elapsed, rawDt, STATE.mode === 'flying' ? STATE.pos : TARGET_KEEP);

  if (STATE.mode === 'menu') {
    const swoop = Math.sin(elapsed * 0.55);
    if (currentLevel === 3) {
      const px = -78 + swoop * 8, py = 64 + Math.sin(elapsed * 0.9) * 2.2, pz = 84 - Math.cos(elapsed * 0.55) * 6;
      aircraft.root.position.set(px, py, pz);
      aircraft.root.rotation.order = 'YXZ';
      aircraft.root.rotation.set(-0.06, -0.78 + swoop * 0.08, -0.25 + swoop * 0.12);
      aircraft.updateVisuals(rawDt, true, 120, true, false);
      aircraft.resetTrails();
      camera.position.set(px - 18, py + 5, pz + 20);
      camera.lookAt(0, 48, 0);
    } else if (currentLevel === 2) {
      const px = 42 + swoop * 6, py = 42 + Math.sin(elapsed * 0.9) * 1.8, pz = -56 - Math.cos(elapsed * 0.55) * 4;
      aircraft.root.position.set(px, py, pz);
      aircraft.root.rotation.order = 'YXZ';
      aircraft.root.rotation.set(-0.08, 0.65 + swoop * 0.08, 0.28 + swoop * 0.14);
      aircraft.updateVisuals(rawDt, true, 120, true, false);
      aircraft.resetTrails();
      camera.position.set(px + 18, py + 5.5, pz - 18);
      camera.lookAt(-18, 12, -8);
    } else {
      const px = -58 + swoop * 6, py = 97 + Math.sin(elapsed * 0.9) * 1.8, pz = -64 - Math.cos(elapsed * 0.55) * 4;
      aircraft.root.position.set(px, py, pz);
      aircraft.root.rotation.order = 'YXZ';
      aircraft.root.rotation.set(-0.08, -2.25 + swoop * 0.08, -0.32 + swoop * 0.14);
      aircraft.updateVisuals(rawDt, true, 120, true, false);
      aircraft.resetTrails();
      camera.position.set(px - 15, py + 4.2, pz - 19);
      camera.lookAt(4, 75, 0);
    }
    sound.updateFlight(0, false, false, aircraft.getType(), 100);
  } else if (STATE.mode === 'preflight') {
    let walkX = 0, walkY = 0;
    if (keys.KeyA || keys.ArrowLeft) walkX -= 1;
    if (keys.KeyD || keys.ArrowRight) walkX += 1;
    if (keys.KeyW || keys.ArrowUp) walkY += 1;
    if (keys.KeyS || keys.ArrowDown) walkY -= 1;
    if (Math.abs(touchInput.x) > 0.04) walkX = THREE.MathUtils.clamp(touchInput.x * 1.9, -1, 1);
    if (Math.abs(touchInput.y) > 0.04) walkY = THREE.MathUtils.clamp(-touchInput.y * 1.9, -1, 1);
    runway.update(rawDt, elapsed, walkX, walkY, aircraft, camera, (isRoar) => {
      if (isRoar) { sound.playLaunchRoar(); const pr = document.getElementById('pf-prompt'); if (pr) pr.textContent = '🔥 Fuld gas — letter!'; }
      else { sound.playMissileLaunch(); }
    }, (handoff) => finishTakeoffToFlight(handoff));
    if (runway.state.phase === 'walk') { document.getElementById('btn-pf-board')?.classList.toggle('hidden', !runway.state.canBoard); }
    sound.updateFlight(runway.state.phase === 'takeoff' ? 0.65 : 0.08, runway.state.phase === 'takeoff', true, aircraft.getType(), 80);
  } else if (STATE.mode === 'flying') {
    // HUD / camera once per frame (physics already sub-stepped)
    aircraft.updateVisuals(rawDt, STATE.boosting, STATE.speed, true, false, STATE.roll);
    const camMode = CAM_MODES[STATE.camModeIdx];
    const isCockpit = camMode === 'cockpit' && !STATE.ejected;
    if (isCockpit) {
      aircraft.root.updateMatrixWorld(true);
      const spec = aircraft.getSpec();
      const eyeWorld = spec.cockpitOffset.clone().applyMatrix4(aircraft.root.matrixWorld);
      camera.position.copy(eyeWorld);
      camera.quaternion.copy(aircraft.root.quaternion);
    }
  } else if (STATE.mode === 'crashed') {
    STATE.crashTime += rawDt;
    if (STATE.secondaryBoomPending && STATE.crashTime > 0.44) {
      STATE.secondaryBoomPending = false;
      const spec = aircraft.getSpec();
      castle.blast(STATE.secondaryBoomPos, STATE.speed * 0.74, spec.blastMult * 0.78);
      spawnExplosion(STATE.secondaryBoomPos, STATE.speed, spec.blastMult, false, true, false);
      sound.playExplosion((STATE.speed / 65) * spec.blastMult, true);
      STATE.shake = Math.max(STATE.shake, 3.4);
    }
    const orbitAngle = STATE.yaw + Math.PI * 0.22 + STATE.crashTime * 0.24 + STATE.orbitYawOffset;
    const orbitDist = STATE.crashKind === 'sea' ? 48 : 78 + Math.min(34, STATE.crashTime * 5.5);
    const orbitH = (STATE.crashKind === 'sea' ? 24 : 34 + Math.min(16, STATE.crashTime * 2.5)) + STATE.orbitPitchOffset;
    camTargetPos.set(STATE.crashOrigin.x + Math.sin(orbitAngle) * orbitDist, Math.max(5, STATE.crashOrigin.y + orbitH), STATE.crashOrigin.z + Math.cos(orbitAngle) * orbitDist);
    camera.position.lerp(camTargetPos, Math.min(1, rawDt * 2.8));
    if (STATE.shake > 0.02) {
      camera.position.x += (Math.random() - 0.5) * STATE.shake;
      camera.position.y += (Math.random() - 0.5) * STATE.shake;
      camera.position.z += (Math.random() - 0.5) * STATE.shake;
      STATE.shake *= Math.pow(0.12, rawDt);
    }
    camera.lookAt(STATE.crashOrigin.x, STATE.crashOrigin.y + 4, STATE.crashOrigin.z);
    if (!STATE.resultShown && STATE.crashTime > 1.75) { STATE.resultShown = true; showResultOverlay(); }
  }

  castle.updatePhysics(
    PHYSICS_DT, elapsed,
    (pos) => spawnWaterSplash(pos, 5, 0.75),
    STATE.mode === 'flying' ? STATE.pos : null,
    (hitPos) => onPlayerDamage(hitPos, Math.round(TIER.flakDmg * 1.35), 'KLIPPEBLOK'),
    STATE.mode === 'flying' ? S.v3a.copy(STATE.pos).addScaledVector(new THREE.Vector3(-Math.sin(STATE.yaw) * Math.cos(STATE.pitch), Math.sin(STATE.pitch), -Math.cos(STATE.yaw) * Math.cos(STATE.pitch)), STATE.speed * rawDt) : null
  );
  extras.update(
    PHYSICS_DT, elapsed,
    STATE.mode === 'flying' ? STATE.pos : null,
    STATE.mode === 'flying',
    (hitPos) => onPlayerDamage(hitPos, TIER.flakDmg, 'FLAK'),
    STATE.mode === 'flying' ? STATE.pos : null
  );
  updateFX(PHYSICS_DT, rawDt);

  cinematicPass.uniforms.uTime.value = elapsed;
  const targetCA = STATE.shake > 0.1 ? Math.min(0.0038, 0.0009 + STATE.shake * 0.0009) : STATE.mode === 'flying' && STATE.boosting ? 0.0022 : 0.0006;
  cinematicPass.uniforms.uChromatic.value += (targetCA - cinematicPass.uniforms.uChromatic.value) * Math.min(1, rawDt * 8);
  cinematicPass.uniforms.uVignette.value = STATE.mode === 'flying' && STATE.boosting ? 0.36 : 0.23;
  const targetBlur = STATE.mode === 'flying' && STATE.boosting ? 1.0 : (STATE.mode === 'flying' && STATE.speed > 95 ? 0.35 : 0.0);
  cinematicPass.uniforms.uSpeedBlur.value += (targetBlur - cinematicPass.uniforms.uSpeedBlur.value) * Math.min(1, rawDt * 5.5);

  composer.render();
  governorTick(rawDt);
}

function handleViewportResize() {
  const w = window.visualViewport?.width || window.innerWidth;
  const h = window.visualViewport?.height || window.innerHeight;
  camera.aspect = w / h;
  if (STATE.mode === 'menu') camera.fov = w < h ? 76 : 56;
  camera.updateProjectionMatrix();
  renderer.setSize(w, h);
  composer.setSize(w, h);
  const bRes = (GOV.activeMode === 'MOBILE' || GOV.level >= 2) ? 0.35 : 0.5;
  bloomPass.resolution.set(Math.max(256, Math.floor(w * bRes)), Math.max(256, Math.floor(h * bRes)));
  cinematicPass.uniforms.uResolution.value.set(w, h);
}
window.addEventListener('resize', handleViewportResize);
window.addEventListener('orientationchange', () => setTimeout(handleViewportResize, 120));
window.visualViewport?.addEventListener('resize', handleViewportResize);

function toggleFullscreen() {
  const docEl = document.documentElement;
  const canFS = !!(docEl.requestFullscreen || docEl.webkitRequestFullscreen);
  if (canFS) {
    if (!document.fullscreenElement && !document.webkitFullscreenElement) {
      const p = (docEl.requestFullscreen || docEl.webkitRequestFullscreen).call(docEl);
      if (p && p.catch) p.catch(() => { document.body.classList.toggle('cinema-mode'); });
    } else { (document.exitFullscreen || document.webkitExitFullscreen)?.call(document)?.catch?.(() => {}); }
  } else {
    const on = document.body.classList.toggle('cinema-mode');
    window.scrollTo(0, 1);
  }
}

function toggleSlomo() {
  STATE.manualSlomo = !STATE.manualSlomo;
  ['btn-slomo-hud', 'btn-slomo-top', 'btn-slomo-dock', 'btn-slomo-touch'].forEach((id) => {
    document.getElementById(id)?.classList.toggle('active', STATE.manualSlomo);
  });
  const sl = document.getElementById('slomo-state');
  if (sl) sl.textContent = STATE.manualSlomo ? 'ON' : 'OFF';
}

function toggleLang() {
  lang = lang === 'da' ? 'en' : 'da';
  applyI18n();
  refreshUpgradesFromProfile();
}

// UI button wiring (shared between flying/menu)
document.getElementById('btn-rebuild').addEventListener('click', () => { sound.init(); flushUnsavedRun(); resetFlight(true); });
document.getElementById('btn-runway-again')?.addEventListener('click', () => { sound.init(); flushUnsavedRun(); startPreFlight(); });
document.getElementById('btn-flare-desk')?.addEventListener('click', deployFlares);
document.getElementById('btn-flare-touch')?.addEventListener('pointerdown', (e) => { e.preventDefault(); deployFlares(); });
document.getElementById('btn-open-hangar-start')?.addEventListener('click', openHangar);
document.getElementById('btn-open-hangar-res')?.addEventListener('click', openHangar);
document.getElementById('btn-close-hangar')?.addEventListener('click', closeHangar);
document.getElementById('btn-hangar-done')?.addEventListener('click', closeHangar);
document.getElementById('btn-reset-hud').addEventListener('click', () => { sound.init(); resetFlight(true); });
document.getElementById('btn-autodive').addEventListener('click', () => {
  if (STATE.mode !== 'flying') return;
  STATE.autoDive = !STATE.autoDive;
  document.getElementById('btn-autodive').classList.toggle('active', STATE.autoDive);
  document.getElementById('autodive-state').textContent = STATE.autoDive ? 'ON' : 'OFF';
});
document.getElementById('btn-eject-hud').addEventListener('click', triggerEject);
document.getElementById('btn-carpet-desk')?.addEventListener('click', dropCarpetBomb);
document.getElementById('btn-carpet-touch')?.addEventListener('pointerdown', (e) => { e.preventDefault(); dropCarpetBomb(); });
document.getElementById('btn-slomo-hud').addEventListener('click', toggleSlomo);
document.getElementById('btn-slomo-top')?.addEventListener('click', toggleSlomo);
document.getElementById('btn-slomo-dock')?.addEventListener('click', toggleSlomo);
document.getElementById('btn-slomo-touch')?.addEventListener('pointerdown', (e) => { e.preventDefault(); toggleSlomo(); });
document.getElementById('btn-fullscreen')?.addEventListener('click', toggleFullscreen);
document.getElementById('btn-level-pill')?.addEventListener('click', () => selectLevel((currentLevel % 3) + 1, true));
document.getElementById('btn-next-level-hud')?.addEventListener('click', () => selectLevel(Math.min(3, currentLevel + 1), true));
document.getElementById('btn-advance-result')?.addEventListener('click', () => { flushUnsavedRun(); selectLevel(Math.min(3, currentLevel + 1), true); });
document.querySelectorAll('.map-card').forEach((btn) => { btn.addEventListener('click', () => selectLevel(Number(btn.dataset.level), false)); });
document.getElementById('btn-tier-prev')?.addEventListener('click', () => stepLadderTier(-1));
document.getElementById('btn-tier-next')?.addEventListener('click', () => stepLadderTier(1));
document.getElementById('btn-invert-y').addEventListener('click', () => {
  STATE.invertY = !STATE.invertY;
  try { localStorage.setItem('hammershus_invertY', String(STATE.invertY)); } catch {}
  updateHudLabels();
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
document.getElementById('btn-mute').addEventListener('click', () => {
  sound.init();
  sound.setMuted(!sound.muted);
  document.getElementById('btn-mute').textContent = sound.muted ? '🔇' : '🔊';
});
document.getElementById('btn-lang').addEventListener('click', toggleLang);
document.getElementById('btn-lang-start').addEventListener('click', toggleLang);

// ULTRA/MOBILE governor toggle in Options
const govBtn = document.getElementById('btn-gov-mode');
if (govBtn) {
  govBtn.addEventListener('click', () => {
    const next = GOV.activeMode === 'ULTRA' ? 'MOBILE' : 'ULTRA';
    governorSetMode(next);
    const strong = govBtn.querySelector('strong');
    if (strong) strong.textContent = next;
  });
}

// Kick off async init
init();
