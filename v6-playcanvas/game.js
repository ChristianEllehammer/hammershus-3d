import * as pc from 'playcanvas';
import { SoundEngine } from '../v5/audio.js?v=22';
import {
  saveScore,
  syncLeaderboard,
  filterScores,
  getSavedPlayerName,
  levelLabel,
  computeGrade,
  escapeHtml,
} from '../v5/leaderboard.js?v=22';
import {
  UPGRADE_DEFS,
  loadPilotProfile,
  setSelectedTier,
  getLadderTierSpec,
  getRankInfo,
  getRebirthBonuses,
  getRebirthStatus,
  performRebirth,
  getUpgradeMultipliers,
  canAffordAnyUpgrade,
  buyUpgrade,
  awardMissionProgress,
} from '../v5/progression.js?v=22';
import {
  clamp,
  hexColor,
  RAD2DEG,
  DEG2RAD,
  setYXZRotation,
  createSmokeFireTexture,
  makeStandardMat,
  makeMeshEntity,
  createBoxMesh,
  createSphereMesh,
  createCylinderMesh,
  createQuadMesh,
  createRingMesh,
  createRockMesh,
} from './pbr.js?v=22';
import { createWorld, getTerrainHeight } from './world.js?v=22';
import { createHammershus } from './castle.js?v=22';
import { createFolkemodet, getFolkemodetTerrainHeight } from './folkemodet.js?v=22';
import { createKrollebolleBoss, getBossTerrainHeight } from './krollebolle.js?v=22';
import { createBornholmExtras } from './extras.js?v=22';
import { createRunwayPreFlight } from './runway.js?v=22';
import { createAircraftManager } from './aircraft.js?v=22';

// ============================================================================
// Localization (DA / EN)
// ============================================================================
const I18N = {
  da: {
    noFloor: 'MIN HØJDE: INGEN',
    altLabel: 'HØJDE',
    spdLabel: 'FART',
    ruinLabel: 'HAMMERSHUS',
    autoDive: 'Auto-sigt på borg',
    planeLabel: 'Fly',
    camLabel: 'Kamera (C)',
    weatherLabel: 'Vejr',
    langLabel: 'Sprog',
    fireLbl: 'Homing',
    carpetLbl: 'Tæppe 5×',
    flareLbl: 'Flares',
    ejectBtn: 'Eject',
    slomoBtn: 'Slow-Mo (T)',
    invertYLabel: 'Y-akse (I)',
    invertOn: 'Inverteret',
    invertOff: 'Normal',
    allEditions: 'Alle versioner',
    camChase: 'Bagfra',
    camCockpit: 'Cockpit',
    camWing: 'Vinge',
    planeJet: 'F-22 Stealth',
    planeJetDesc: 'Mach 1 · Missiler',
    planeProp: 'Sportsfly',
    planePropDesc: 'Adræt · Stunts',
    planeHeavy: 'Tungt Fly',
    planeHeavyDesc: 'Maks. skade',
    boost: 'MACH',
    startSub: 'Ingen minimumshøjde. Vælg bane, sværhedsgrad og fly — og let fra Bornholms landingsbane.',
    startBtn: '▶ Start',
    impactSpeed: 'FART',
    destruction: 'ØDELAGT',
    damageCost: 'SKADE',
    rebuildBtn: 'Spil igen (R)',
    runwayBtn: '🚶 Bane',
    hangarBtn: 'Hangar',
    zone_keep: '💥 MANTELTÅRNET',
    zone_wall: '💥 RINGMUREN',
    zone_tower: '💥 BASTIONSTÅRNET',
    zone_gate: '💥 PORTTÅRNET',
    zone_bridge: '💥 SLOTSBROEN',
    zone_hall: '💥 BORGGÅRDEN',
    zone_domen: '💥 DOMEN',
    zone_stage: '🎸 HOVEDSCENEN',
    zone_tent: '🎪 FOLKEMØDE-TELT',
    zone_ship: '⛵ HAVNESKIB',
    zone_pier: '🪵 HAVNEKAJ',
    zone_rogeri: '🐟 ALLINGE RØGERI',
    zone_kirke: '⛪ ALLINGE KIRKE',
    zone_town: '🏘️ ALLINGE',
    hitTitleHuge: 'Hammershus jævnet!',
    hitTitleMid: 'Fuldtræffer!',
    hitTitleSmall: 'Borgen ramt!',
    hitDesc: 'Granit og teglsten vælter ud over Bornholms klipper.',
    cliffBadge: '🪨 KLIPPE',
    cliffTitle: 'Ramte klipperne',
    cliffDesc: 'Prøv en højere vinkel ind over borgen.',
    seaBadge: '🌊 ØSTERSØEN',
    seaTitle: 'I vandet',
    seaDesc: 'Hammershus ligger 74 m oppe på klippen.',
    achRecord: '🏆 NY REKORD!',
    achTotal: '🔥 TOTAL JÆVNING!',
    achSonic: '⚡ MACH 1 TRÆFFER!',
    achEject: '🪂 GTA EJECT KILL!',
    stuntMach: '⚡ MACH 1 SONIC BOOM!',
    stuntBridge: '🌉 FLØJ UNDER SLOTSBROEN!',
    stuntSkim: '🌊 BALTIC WAVE SKIMMER!',
    stuntEject: '🪂 PILOT EJECTED — SE SHOWET!',
    speedUnit: 'km/t',
  },
  en: {
    noFloor: 'MIN ALTITUDE: OFF',
    altLabel: 'ALTITUDE',
    spdLabel: 'SPEED',
    ruinLabel: 'HAMMERSHUS',
    autoDive: 'Auto-aim at ruin',
    planeLabel: 'Aircraft',
    camLabel: 'Camera (C)',
    weatherLabel: 'Weather',
    langLabel: 'Language',
    fireLbl: 'Homing',
    carpetLbl: 'Carpet 5×',
    flareLbl: 'Flares',
    ejectBtn: 'Eject',
    slomoBtn: 'Slow-Mo (T)',
    invertYLabel: 'Y-Axis (I)',
    invertOn: 'Inverted',
    invertOff: 'Normal',
    allEditions: 'All Editions',
    camChase: 'Chase',
    camCockpit: 'Cockpit',
    camWing: 'Wing',
    planeJet: 'F-22 Stealth',
    planeJetDesc: 'Mach 1 · Missiles',
    planeProp: 'Prop Racer',
    planePropDesc: 'Nimble · Stunts',
    planeHeavy: 'Heavy Cargo',
    planeHeavyDesc: 'Max damage',
    boost: 'MACH',
    startSub: 'Zero altitude floor. Pick a map, difficulty, and aircraft — then take off from Bornholm.',
    startBtn: '▶ Launch',
    impactSpeed: 'SPEED',
    destruction: 'DESTROYED',
    damageCost: 'DAMAGE',
    rebuildBtn: 'Play Again (R)',
    runwayBtn: '🚶 Runway',
    hangarBtn: 'Hangar',
    zone_keep: '💥 MANTELTÅRNET',
    zone_wall: '💥 CURTAIN WALL',
    zone_tower: '💥 BASTION TOWER',
    zone_gate: '💥 GATEHOUSE',
    zone_bridge: '💥 VIADUCT',
    zone_hall: '💥 COURTYARD',
    zone_domen: '💥 DOMEN',
    zone_stage: '🎸 MAIN STAGE',
    zone_tent: '🎪 FESTIVAL TENT',
    zone_ship: '⛵ HARBOUR SHIP',
    zone_pier: '🪵 ALLINGE PIER',
    zone_rogeri: '🐟 SMOKEHOUSE',
    zone_kirke: '⛪ ALLINGE CHURCH',
    zone_town: '🏘️ ALLINGE',
    hitTitleHuge: 'Hammershus leveled!',
    hitTitleMid: 'Direct hit!',
    hitTitleSmall: 'Fortress damaged!',
    hitDesc: 'Granite and brick tumble down the cliffs into the Baltic.',
    cliffBadge: '🪨 CLIFF',
    cliffTitle: 'Hit the cliffs',
    cliffDesc: 'Pull up slightly higher on your next pass.',
    seaBadge: '🌊 BALTIC SEA',
    seaTitle: 'Splashed down',
    seaDesc: 'Hammershus sits 74m up on the headland.',
    achRecord: '🏆 NEW RECORD!',
    achTotal: '🔥 TOTAL DEMOLITION!',
    achSonic: '⚡ MACH 1 IMPACT!',
    achEject: '🪂 GTA EJECT KILL!',
    stuntMach: '⚡ MACH 1 SONIC BOOM!',
    stuntBridge: '🌉 THREADED SLOTSBROEN!',
    stuntSkim: '🌊 BALTIC WAVE SKIMMER!',
    stuntEject: '🪂 PILOT EJECTED — WATCH IMPACT!',
    speedUnit: 'km/h',
  },
};

let lang = /^da\b/i.test(navigator.language || '') ? 'da' : 'en';
const PLANE_ORDER = ['jet', 'prop', 'heavy'];
const WEATHER_ORDER = ['golden', 'sunset', 'storm'];
const WEATHER_ICONS = { golden: '☀️', sunset: '🌅', storm: '⛈️' };
const CAM_MODES = ['chase', 'cockpit', 'wing'];

function t(key) {
  return I18N[lang][key] || key;
}

function formatDKK(val) {
  if (val >= 1_000_000) return `${(val / 1_000_000).toFixed(1).replace('.', ',')} M KR.`;
  if (val >= 1_000) return `${Math.round(val / 1_000)} K KR.`;
  return `${val} KR.`;
}

function showStuntToast(text) {
  const feed = document.getElementById('stunt-feed');
  if (!feed) return;
  while (feed.children.length >= 1) feed.firstElementChild.remove();
  const el = document.createElement('div');
  el.className = 'stunt-toast';
  el.textContent = text;
  feed.appendChild(el);
  setTimeout(() => el.remove(), 1700);
}

// ============================================================================
// PlayCanvas GraphicsDevice, Application, Clustered Lighting & CameraFrame
// ============================================================================
const canvas = document.getElementById('scene');

// Custom GLSL sky dome & Baltic Sea shaders run natively on WebGL2 without external glslang WASM fetches
const graphicsDevice = await pc.createGraphicsDevice(canvas, {
  deviceTypes: ['webgl2'],
  antialias: false,
  powerPreference: 'high-performance',
});

const app = new pc.Application(canvas, { graphicsDevice });
app.setCanvasFillMode(pc.FILLMODE_FILL_WINDOW);
app.setCanvasResolution(pc.RESOLUTION_AUTO);
app.graphicsDevice.maxPixelRatio = Math.min(window.devicePixelRatio || 1, 2);

// Clustered lighting for dynamic explosion, afterburner & brazier point lights
app.scene.clusteredLightingEnabled = true;
app.scene.lighting.cells = new pc.Vec3(12, 6, 12);
app.scene.lighting.maxLightsPerCell = 24;
app.scene.lighting.shadowsEnabled = false; // Directional sun uses dedicated 2048px PCF3 shadow map

const cameraEntity = new pc.Entity('MainCamera');
cameraEntity.addComponent('camera', {
  fov: 60,
  nearClip: 0.4,
  farClip: 2900,
  clearColor: hexColor(0x091522),
  toneMapping: pc.TONEMAP_ACES,
  gammaCorrection: pc.GAMMA_SRGB,
});
app.root.addChild(cameraEntity);

// Native PlayCanvas 2.5 HDR CameraFrame: ACES Filmic, Bloom, Grading, Sharpness, Vignette & Fringing
let cameraFrame = null;
try {
  cameraFrame = new pc.CameraFrame(app, cameraEntity.camera);
  cameraFrame.rendering.toneMapping = pc.TONEMAP_ACES;
  cameraFrame.rendering.sharpness = 0.28;
  cameraFrame.bloom.intensity = 0.028;
  cameraFrame.bloom.blurLevel = 6;
  cameraFrame.grading.enabled = true;
  cameraFrame.grading.brightness = 1.02;
  cameraFrame.grading.contrast = 1.06;
  cameraFrame.grading.saturation = 1.14;
  cameraFrame.vignette.intensity = 0.22;
  cameraFrame.vignette.inner = 0.55;
  cameraFrame.vignette.outer = 1.18;
  cameraFrame.vignette.curvature = 0.65;
  cameraFrame.fringing.intensity = 1.6;
  cameraFrame.update();
} catch {
  cameraFrame = null;
}

app.start();

// ============================================================================
// World, Maps, Extras, Runway, Aircraft & Shared Audio
// ============================================================================
const world = createWorld(app, cameraEntity);
const hammershusMap = createHammershus(app);
const folkemodetMap = createFolkemodet(app);
const krollebolleMap = createKrollebolleBoss(app);
const extras = createBornholmExtras(app);
const runway = createRunwayPreFlight(app);
const aircraft = createAircraftManager(app);
const sound = new SoundEngine();

// Unlock Web Audio reliably on first user gesture
['pointerdown', 'touchstart', 'touchend', 'keydown', 'click'].forEach((evt) => {
  window.addEventListener(evt, () => sound.init(), { passive: true });
});

const device = app.graphicsDevice;
const smokeFireTex = createSmokeFireTexture(device);

// Clustered dynamic explosion flash point light
const blastLightEntity = new pc.Entity('BlastPointLight');
blastLightEntity.addComponent('light', {
  type: 'point',
  color: hexColor(0xff7b29),
  intensity: 0,
  range: 260,
  castShadows: false,
});
app.root.addChild(blastLightEntity);

// ============================================================================
// Screen Projection Helper (Safe behind-camera rejection + CSS px coords)
// ============================================================================
const _projScr = new pc.Vec3();
const _toPoint = new pc.Vec3();

function projectWorldToScreen(worldPos) {
  const camPos = cameraEntity.getPosition();
  const camFwd = cameraEntity.forward;
  _toPoint.sub2(worldPos, camPos);
  if (_toPoint.dot(camFwd) <= 0.1) return null;
  cameraEntity.camera.worldToScreen(worldPos, _projScr);
  return { x: _projScr.x, y: _projScr.y };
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

function spawnScorePopup(worldPos, text, kind = '') {
  const layer = document.getElementById('fx-popups');
  if (!layer || !worldPos) return;
  const pt = projectWorldToScreen(worldPos);
  if (!pt) return;
  const vw = window.visualViewport?.width || window.innerWidth;
  const vh = window.visualViewport?.height || window.innerHeight;
  if (pt.x < 16 || pt.x > vw - 16 || pt.y < 56 || pt.y > vh - 70) return;
  while (layer.children.length >= 6) layer.firstElementChild.remove();
  const el = document.createElement('div');
  el.className = `fx-pop${kind ? ' ' + kind : ''}`;
  el.textContent = text;
  el.style.left = `${pt.x.toFixed(0)}px`;
  el.style.top = `${pt.y.toFixed(0)}px`;
  layer.appendChild(el);
  setTimeout(() => el.remove(), 960);
}

// ============================================================================
// Map Selection, Progression, Upgrades, Ladder Tiers & Rebirth
// ============================================================================
const urlMap = new URLSearchParams(window.location.search).get('map');
let currentLevel = urlMap === 'boss' || urlMap === 'krollebolle' ? 3 : urlMap === 'folkemodet' ? 2 : 1;
let castle = currentLevel === 3 ? krollebolleMap : currentLevel === 2 ? folkemodetMap : hammershusMap;
let START_POS = castle.startPos.clone();
let TARGET_KEEP = castle.defaultTarget.clone();

let arcadeScore = 0;
let comboCount = 0;
let maxCombo = 1;
let comboTimer = 0;
let runStunts = 0;
let nextLevelUnlockedToast = false;
let jetArmor = 100;
let damageFlashAlpha = 0;
const bonusKills = new Set();

let TIER = getLadderTierSpec(loadPilotProfile().selectedTier);
let UPG = getUpgradeMultipliers();
let MAX_MISSILES = TIER.baseAmmo + UPG.extraAmmo;
let MISSILE_RELOAD_TIME = +(TIER.reloadSec * UPG.reloadFactor).toFixed(1);
let missileAmmo = MAX_MISSILES;
let missileReloadTimer = 0;

let bestDestruction = 0;
try {
  bestDestruction = parseInt(localStorage.getItem('hammershus3d.best') || '0', 10) || 0;
} catch {}

const STATE = {
  mode: 'menu', // 'menu' | 'preflight' | 'flying' | 'crashed'
  camModeIdx: 0,
  pos: new pc.Vec3(),
  prevPos: new pc.Vec3(),
  yaw: 0,
  pitch: 0,
  roll: 0,
  speed: 105,
  boosting: false,
  autoDive: false,
  manualSlomo: false,
  ejected: false,
  pilotPos: new pc.Vec3(),
  pilotVel: new pc.Vec3(),
  machTriggered: false,
  bridgeStuntCooldown: 0,
  skimTimer: 0,
  skimAwarded: false,
  crashTime: 0,
  crashOrigin: new pc.Vec3(),
  crashKind: 'castle',
  hitZone: 'keep',
  secondaryBoomPending: false,
  secondaryBoomPos: new pc.Vec3(),
  shake: 0,
  flashAlpha: 0,
  timeScale: 1,
  resultShown: false,
  lastImpactSpeed: 0,
  orbitYawOffset: 0,
  orbitPitchOffset: 0,
  invertY: (localStorage.getItem('hammershus_invertY') ?? 'true') === 'true',
};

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

function refreshUpgradesFromProfile() {
  const profile = loadPilotProfile();
  TIER = getLadderTierSpec(profile.selectedTier);
  UPG = getUpgradeMultipliers(profile);
  MAX_MISSILES = TIER.baseAmmo + UPG.extraAmmo;
  MISSILE_RELOAD_TIME = +(TIER.reloadSec * UPG.reloadFactor).toFixed(1);
  if (STATE.mode !== 'flying') missileAmmo = MAX_MISSILES;
  syncAmmoUI();
  const cLbl = document.querySelector('#btn-carpet-desk [data-i18n="carpetLbl"]');
  if (cLbl) cLbl.textContent = lang === 'da' ? `Tæppe ${UPG.carpetCount}×` : `Carpet ${UPG.carpetCount}×`;
  renderLadderBar(profile);
  renderPilotStrips(profile);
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
      const btnText = isMax
        ? (lang === 'da' ? '✓ MAKS TRIN' : '✓ MAXED')
        : `${lang === 'da' ? 'Opgrader' : 'Upgrade'} · 🪙 ${cost.toLocaleString()}`;
      return `
        <div class="upg-card ${isMax ? 'maxed' : canBuy ? 'can-buy' : ''}">
          <div class="upg-top">
            <span class="upg-ico">${def.icon}</span>
            <span class="upg-title">${copy.name}</span>
            <span class="upg-lvl">${lvl}/${def.maxLevel}</span>
          </div>
          <div class="upg-desc">${copy.desc}</div>
          <div class="upg-stat">${def.statLabel(lvl, lang)}</div>
          <div class="upg-pips">${pips}</div>
          <button class="upg-buy ${isMax ? 'max' : canBuy ? 'afford' : ''}" data-upg="${def.id}" type="button" ${canBuy ? '' : 'disabled'}>${btnText}</button>
        </div>
      `;
    }).join('');

    grid.querySelectorAll('.upg-buy.afford').forEach((btn) => {
      btn.addEventListener('click', () => {
        sound.init();
        const res = buyUpgrade(btn.dataset.upg);
        if (res.ok) {
          sound.playUpgradeChime();
          refreshUpgradesFromProfile();
          renderHangarModal();
        }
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
      if (res.ok) {
        sound.playVictoryFanfare();
        refreshUpgradesFromProfile();
        renderHangarModal();
        showStuntToast(`♻️ REBIRTH R${res.rebirths} ACTIVATED!`);
      }
    };
  }
}

function openHangar() {
  sound.init();
  renderHangarModal();
  document.getElementById('hangar-overlay')?.classList.remove('hidden');
}
function closeHangar() {
  document.getElementById('hangar-overlay')?.classList.add('hidden');
}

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

function recordArcadeProgress(editionId, pct, dkk) {
  try {
    const raw = localStorage.getItem('hammershus_arcade_stats');
    const data = raw ? JSON.parse(raw) : {};
    const prev = data[editionId] || { bestPct: 0, bestDKK: 0, plays: 0 };
    data[editionId] = {
      bestPct: Math.max(prev.bestPct || 0, Math.round(pct || 0)),
      bestDKK: Math.max(prev.bestDKK || 0, Math.round(dkk || 0)),
      plays: (prev.plays || 0) + 1,
      lastPlayed: Date.now(),
    };
    localStorage.setItem('hammershus_arcade_stats', JSON.stringify(data));
  } catch {}
}

function onPlayerDamage(hitPos, amount = 22, sourceLabel = 'ANTILUFTSKYTS') {
  if (STATE.mode !== 'flying') return;
  jetArmor = Math.max(0, jetArmor - amount);
  damageFlashAlpha = 0.95;
  STATE.shake = Math.max(STATE.shake, 2.8);
  sound.playExplosion(0.6, true);
  const aEl = document.getElementById('val-armor');
  if (aEl) aEl.textContent = `${jetArmor}%`;
  showStuntToast(`⚠️ RAMT AF ${sourceLabel}! SKJOLD ${jetArmor}%`);
  if (jetArmor <= 0) {
    triggerCrash(STATE.pos.clone(), 'cliff', 'flak');
  }
}

function triggerFlakIfReady() {
  if (extras.activateFlak()) {
    document.getElementById('badge-flak')?.classList.remove('hidden');
    showStuntToast('⚠️ ADVARSEL: ANTILUFTSKYTS AKTIVERET!');
  }
}

function handleExtraEvent(ev) {
  bonusKills.add(ev.label);
  addArcadePoints(ev.pts, ev.label);
  triggerHitmarker(true);
  spawnScorePopup(ev.pos, `${ev.label} +${ev.pts.toLocaleString()}`, 'bonus');
  spawnExplosion(ev.pos, 110, 1.15, ev.kind === 'ferry', false, false);
  sound.playExplosion(1.0, true);
  STATE.shake = Math.max(STATE.shake, 2.4);
  showStuntToast(`${ev.label} +${ev.pts.toLocaleString()}`);
  triggerFlakIfReady();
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
  if (label && comboCount >= 2) {
    showStuntToast(`+${pts.toLocaleString()} (×${mult.toFixed(1)}) · ${label}`);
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
          showStuntToast(currentLevel === 1 ? '🎉 LEVEL 2 LÅST OP: FOLKEMØDET!' : '👑 SECRET BOSS LÅST OP: KRØLLEBØLLE!');
        }
      }
    }
  }
}

function selectLevel(lvl, restartIfFlying = false) {
  currentLevel = lvl === 3 ? 3 : lvl === 2 ? 2 : 1;
  world.landGroup.enabled = currentLevel === 1;
  hammershusMap.root.enabled = currentLevel === 1;
  folkemodetMap.root.enabled = currentLevel === 2;
  krollebolleMap.root.enabled = currentLevel === 3;
  castle = currentLevel === 3 ? krollebolleMap : currentLevel === 2 ? folkemodetMap : hammershusMap;
  START_POS = castle.startPos.clone();
  TARGET_KEEP = castle.defaultTarget.clone();
  nextLevelUnlockedToast = false;
  extras.resetAll(currentLevel, activeTerrainHeight, TIER);

  if (currentLevel === 3) {
    world.applyWeather('storm');
  } else {
    world.applyWeather('golden');
  }
  document.querySelectorAll('.w-pill').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.weather === world.weather);
  });

  document.querySelectorAll('.map-card').forEach((b) => b.classList.toggle('active', Number(b.dataset.level) === currentLevel));
  const stTitle = document.getElementById('start-title');
  if (stTitle) {
    stTitle.innerHTML = currentLevel === 3 ? 'Krøllebølle <span>BOSS</span>' : currentLevel === 2 ? 'Folkemødet <span>Allinge</span>' : 'Hammershus <span>3D</span>';
  }
  document.getElementById('btn-next-level-hud')?.classList.add('hidden');
  document.getElementById('boss-bar')?.classList.toggle('hidden', currentLevel !== 3 || STATE.mode === 'menu');

  if (restartIfFlying && STATE.mode !== 'menu') {
    resetFlight(true);
  }
}

// ============================================================================
// Missiles, Bombs, Flares, Billboards (Cap 150!), Shockwaves & Wreckage
// ============================================================================
const MAX_FX_PARTICLES = 150;
const missiles = [];
const bombs = [];
const pendingKegs = [];
const fxParticles = [];
const wreckageMeshes = [];
const shockwaves = [];
const activeFires = [];

const quadMesh = createQuadMesh(device, 1, 1);
const puffMesh = createRockMesh(device, 1, 0.25, 1.0, 4);
const sparkMesh = createBoxMesh(device, 0.55, 0.55, 0.55);
const ringMesh = createRingMesh(device, 0.72, 1.0, 32);
const missileBodyMesh = createCylinderMesh(device, 0.14, 0.16, 2.2, 8);
const missileFlameMesh = createSphereMesh(device, 0.32, 6, 6);
const flareMesh = createSphereMesh(device, 0.36, 6, 6);
const bombMesh = createSphereMesh(device, 0.42, 8, 8);

const missileMat = makeStandardMat({ color: 0xf8fafc, metalness: 0.6, roughness: 0.3 });
const missileFlameMat = makeStandardMat({ color: 0xffd166, emissive: 0xff6b00, emissiveIntensity: 6.0, useLighting: false });
const bombMat = makeStandardMat({ color: 0x262626, metalness: 0.7, roughness: 0.35, emissive: 0x991b1b, emissiveIntensity: 0.5 });

let missileCooldown = 0;
let missileSide = 0;
let carpetCooldown = 0;
let flareCooldown = 0;
let lockedTarget = { pos: new pc.Vec3(-2, 86, -3), label: 'MANTELTÅRNET', isKeg: false };
let lastLockedLabel = '';

function trimFxParticles(reserve = 0) {
  while (fxParticles.length > Math.max(0, MAX_FX_PARTICLES - reserve)) {
    const old = fxParticles.shift();
    if (old) old.entity.destroy();
  }
}

function makeBillboardParticle(origin, size, color, opacity, additive, vel, gravity, drag, grow, maxAge, type) {
  trimFxParticles(1);
  const mat = makeStandardMat({
    color,
    emissive: color,
    emissiveIntensity: additive ? 1.8 : (type === 'fire' ? 1.35 : 0.05),
    diffuseMap: smokeFireTex,
    opacityMap: smokeFireTex,
    opacity,
    blendType: additive ? pc.BLEND_ADDITIVEALPHA : pc.BLEND_NORMAL,
    depthWrite: false,
    useLighting: false,
    cull: pc.CULLFACE_NONE,
  });
  const ent = makeMeshEntity('FxSprite', quadMesh, mat, {
    parent: app.root,
    pos: [origin.x, origin.y, origin.z],
    scale: [size, size, 1],
  });
  fxParticles.push({
    entity: ent,
    mat,
    pos: origin.clone(),
    scale: size,
    vel,
    gravity,
    drag,
    grow,
    age: 0,
    maxAge,
    type,
    billboard: true,
    smokeTick: 0,
  });
}

function deployFlares() {
  if (STATE.mode !== 'flying' || STATE.ejected || flareCooldown > 0) return;
  sound.init();
  flareCooldown = UPG.flareCooldown;
  document.getElementById('btn-flare-desk')?.classList.add('cooling');
  document.getElementById('btn-flare-touch')?.classList.add('cooling');
  sound.playFlarePop();

  const cosP = Math.cos(STATE.pitch);
  const fwd = new pc.Vec3(-Math.sin(STATE.yaw) * cosP, Math.sin(STATE.pitch), -Math.cos(STATE.yaw) * cosP);
  const right = new pc.Vec3(Math.cos(STATE.yaw), 0, -Math.sin(STATE.yaw));

  for (let i = 0; i < 8; i++) {
    trimFxParticles(1);
    const side = i % 2 === 0 ? -1 : 1;
    const mat = makeStandardMat({
      color: 0xffe8a3,
      emissive: 0xffd166,
      emissiveIntensity: 5.5,
      opacity: 1,
      blendType: pc.BLEND_NORMAL,
      useLighting: false,
    });
    const sp = new pc.Vec3(
      STATE.pos.x - fwd.x * (3.5 + i * 0.4) + right.x * side * 1.4,
      STATE.pos.y - fwd.y * (3.5 + i * 0.4),
      STATE.pos.z - fwd.z * (3.5 + i * 0.4) + right.z * side * 1.4
    );
    const fm = makeMeshEntity('Flare', flareMesh, mat, { parent: app.root, pos: [sp.x, sp.y, sp.z] });
    const spread = 16 + Math.random() * 14;
    const vel = new pc.Vec3(
      fwd.x * STATE.speed * 0.25 + right.x * side * spread + (Math.random() - 0.5) * 6,
      fwd.y * STATE.speed * 0.25 - 6 - Math.random() * 8,
      fwd.z * STATE.speed * 0.25 + right.z * side * spread + (Math.random() - 0.5) * 6
    );
    fxParticles.push({
      entity: fm,
      mat,
      pos: sp,
      scale: 1,
      vel,
      gravity: -16,
      drag: 0.965,
      grow: 0,
      age: 0,
      maxAge: 1.85 + Math.random() * 0.45,
      type: 'flare',
      billboard: false,
      smokeTick: 0,
    });
  }

  let deflected = extras.deflectNear(STATE.pos, 82);
  if (currentLevel === 3 && krollebolleMap.deflectNear) {
    deflected += krollebolleMap.deflectNear(STATE.pos, 82);
  }
  if (deflected > 0) {
    const pts = deflected * 500;
    addArcadePoints(pts, 'FLARE DEFLECT');
    triggerHitmarker(false);
    spawnScorePopup(new pc.Vec3(STATE.pos.x + fwd.x * 18, STATE.pos.y + fwd.y * 18, STATE.pos.z + fwd.z * 18), `✨ FLARE DEFLECT +${pts}`, 'bonus');
    showStuntToast(`✨ ${deflected}× TRUSSEL AFLEDT MED FLARES!`);
  } else {
    showStuntToast('✨ COUNTERMEASURE FLARES!');
  }
}

function queueTriggeredKegs(res) {
  if (!res || !res.triggeredKegs || !res.triggeredKegs.length) return;
  res.triggeredKegs.forEach((k, idx) => {
    pendingKegs.push({ pos: k.pos, label: k.label, delay: 0.16 + idx * 0.22 });
  });
}

function updatePendingKegs(dt) {
  for (let i = pendingKegs.length - 1; i >= 0; i--) {
    const k = pendingKegs[i];
    k.delay -= dt;
    if (k.delay <= 0) {
      pendingKegs.splice(i, 1);
      const res = castle.blast(k.pos, 155, 1.95 * UPG.blastMult, 44);
      queueTriggeredKegs(res);
      spawnExplosion(k.pos, 150, 1.65, false, false, false);
      sound.playExplosion(1.45, true);
      STATE.shake = Math.max(STATE.shake, 3.6);
      STATE.flashAlpha = Math.max(STATE.flashAlpha, 0.45);
      addArcadePoints(4500, k.label);
      triggerHitmarker(true);
      spawnScorePopup(k.pos, `🔥 CHAIN +4,500`, 'crit');
      showStuntToast(`🔥 CHAIN BLAST · ${k.label}!`);
      recordArcadeProgress(currentLevel === 2 ? 'folkemodet' : 'v5', 100 - castle.getIntegrity(), castle.getTotalDamageDKK());
    }
  }
}

function dropCarpetBomb() {
  if (STATE.mode !== 'flying' || STATE.ejected || carpetCooldown > 0) return;
  sound.init();
  carpetCooldown = UPG.carpetCooldown;
  const count = UPG.carpetCount;
  showStuntToast(`💣 CARPET BOMB SALVO (${count}×) AWAY!`);
  const cosPitch = Math.cos(STATE.pitch);
  const fwd = new pc.Vec3(-Math.sin(STATE.yaw) * cosPitch, Math.sin(STATE.pitch), -Math.cos(STATE.yaw) * cosPitch);
  for (let n = 0; n < count; n++) {
    setTimeout(() => {
      if (STATE.mode !== 'flying') return;
      const sp = new pc.Vec3(
        STATE.pos.x + (Math.random() - 0.5) * 3.5,
        STATE.pos.y - 2.5,
        STATE.pos.z + (Math.random() - 0.5) * 3.5
      );
      const m = makeMeshEntity('CarpetBomb', bombMesh, bombMat, { parent: app.root, pos: [sp.x, sp.y, sp.z], scale: [0.85, 0.85, 1.8] });
      bombs.push({
        entity: m,
        pos: sp,
        vel: new pc.Vec3(
          fwd.x * STATE.speed * 0.92 + (Math.random() - 0.5) * 8,
          fwd.y * STATE.speed * 0.92 - 14,
          fwd.z * STATE.speed * 0.92 + (Math.random() - 0.5) * 8
        ),
        age: 0,
      });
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
    b.pos.x += b.vel.x * dt;
    b.pos.y += b.vel.y * dt;
    b.pos.z += b.vel.z * dt;
    b.entity.setLocalPosition(b.pos.x, b.pos.y, b.pos.z);
    b.entity.lookAt(b.pos.x + b.vel.x, b.pos.y + b.vel.y, b.pos.z + b.vel.z);

    const hitB = castle.checkHit(b.pos.x, b.pos.y, b.pos.z, 2.8);
    const hitSea = b.pos.y <= 0.8;
    const hitG = b.pos.y <= activeTerrainHeight(b.pos.x, b.pos.z) + 1.0;
    if (hitB || hitSea || hitG || b.age > 6.5) {
      if (hitB || hitG) {
        const res = castle.blast(b.pos, 125, 1.35 * UPG.blastMult, 32);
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
        if (res.bossEnraged) {
          sound.playBossRoar();
          document.getElementById('boss-bar')?.classList.add('enraged');
          showStuntToast('🔥 KRØLLEBØLLE ER RASENDE! FASE 2!');
        }
        if (res.bossDefeated) setTimeout(() => triggerCrash(b.pos.clone(), 'castle', 'krollebolle'), 800);
        recordArcadeProgress(currentLevel === 3 ? 'boss' : currentLevel === 2 ? 'folkemodet' : 'v5', 100 - castle.getIntegrity(), castle.getTotalDamageDKK());
      } else if (hitSea) {
        spawnExplosion(new pc.Vec3(b.pos.x, 0.5, b.pos.z), 90, 0.9, true, false, true);
        sound.playSplash();
      }
      b.entity.destroy();
      bombs.splice(i, 1);
    }
  }
}

function fireMissile() {
  if (STATE.mode !== 'flying' || STATE.ejected || missileCooldown > 0) return;
  if (missileReloadTimer > 0) {
    showStuntToast(`⏳ GENLADER MISSILER (${missileReloadTimer.toFixed(1)}s)...`);
    return;
  }
  sound.init();
  missileCooldown = 0.24;
  missileSide = 1 - missileSide;
  missileAmmo = Math.max(0, missileAmmo - 1);
  if (missileAmmo === 0) {
    missileReloadTimer = MISSILE_RELOAD_TIME;
    showStuntToast(`🔄 ${MAX_MISSILES} MISSILER AFFYRET · GENLADER (${MISSILE_RELOAD_TIME}s)`);
  }
  syncAmmoUI();

  const spec = aircraft.getSpec();
  const spawnPos = new pc.Vec3();
  aircraft.root.getWorldTransform().transformPoint(spec.missileMounts[missileSide], spawnPos);

  const cosPitch = Math.cos(STATE.pitch);
  const forward = new pc.Vec3(
    -Math.sin(STATE.yaw) * cosPitch,
    Math.sin(STATE.pitch),
    -Math.cos(STATE.yaw) * cosPitch
  );

  const g = new pc.Entity('HomingMissile');
  g.setPosition(spawnPos);
  g.setRotation(aircraft.root.getRotation());
  app.root.addChild(g);
  makeMeshEntity('MBody', missileBodyMesh, missileMat, { parent: g, rot: [90, 0, 0] });
  makeMeshEntity('MFlame', missileFlameMesh, missileFlameMat, { parent: g, pos: [0, 0, 1.25] });

  missiles.push({
    entity: g,
    pos: spawnPos.clone(),
    prevPos: spawnPos.clone(),
    vel: forward.scale(STATE.speed + 175),
    targetPos: lockedTarget ? lockedTarget.pos.clone() : TARGET_KEEP.clone(),
    age: 0,
    smokeTimer: 0,
  });
  sound.playMissileLaunch();
}

function spawnWaterSplash(origin, count = 8, scaleMult = 1.0) {
  const actual = Math.min(count, 24);
  for (let i = 0; i < actual; i++) {
    trimFxParticles(1);
    const mat = makeStandardMat({
      color: i % 3 === 0 ? 0xe0f2fe : 0xffffff,
      roughness: 0.65,
      opacity: 0.88,
      blendType: pc.BLEND_NORMAL,
    });
    const sp = new pc.Vec3(
      origin.x + (Math.random() - 0.5) * 4 * scaleMult,
      0.6,
      origin.z + (Math.random() - 0.5) * 4 * scaleMult
    );
    const s = (1.1 + Math.random() * 2.2) * scaleMult;
    const m = makeMeshEntity('Splash', puffMesh, mat, { parent: app.root, pos: [sp.x, sp.y, sp.z], scale: [s, s, s] });
    const angle = Math.random() * Math.PI * 2;
    const spread = (5 + Math.random() * 19) * scaleMult;
    fxParticles.push({
      entity: m,
      mat,
      pos: sp,
      scale: s,
      vel: new pc.Vec3(Math.cos(angle) * spread, (12 + Math.random() * 24) * scaleMult, Math.sin(angle) * spread),
      gravity: -28,
      drag: 0.985,
      grow: 1.7 * scaleMult,
      age: 0,
      maxAge: 1.1 + Math.random() * 0.9,
      type: 'splash',
      billboard: false,
    });
  }
}

function spawnExplosion(origin, impactSpeed, blastMult = 1.0, isWater = false, isSecondary = false, isMissile = false) {
  const power =
    Math.min(2.1, Math.max(0.75, (impactSpeed / 65) * blastMult)) *
    (isMissile ? 0.52 : isSecondary ? 0.68 : 1.0);

  if (isWater) {
    spawnWaterSplash(origin, isMissile ? 14 : 28, isMissile ? 0.95 : 1.35);
    return;
  }

  blastLightEntity.setLocalPosition(origin.x, origin.y + 8, origin.z);
  blastLightEntity.light.intensity = Math.max(blastLightEntity.light.intensity, 36 * power);

  // Expanding shockwave rings
  const ringMat = makeStandardMat({
    color: 0xffd79a,
    emissive: 0xffd79a,
    emissiveIntensity: 2.2,
    opacity: 0.92,
    blendType: pc.BLEND_ADDITIVEALPHA,
    depthWrite: false,
    useLighting: false,
    cull: pc.CULLFACE_NONE,
  });
  const ring = makeMeshEntity('Shockwave', ringMesh, ringMat, { parent: app.root, pos: [origin.x, origin.y, origin.z], scale: [2, 1, 2] });
  shockwaves.push({ entity: ring, mat: ringMat, age: 0, maxAge: isMissile ? 0.55 : 0.85, maxScale: 78 * power });

  // Normal-blended molten-orange fireballs + dark charcoal soot smoke (capped at 150 active particles!)
  trimFxParticles(36);
  const coreCount = Math.max(2, Math.round((isMissile ? 2 : isSecondary ? 3 : 4) * Math.min(1.25, power)));
  const fireCount = Math.round((isMissile ? 6 : isSecondary ? 9 : 14) * Math.min(1.3, power));
  const smokeCount = Math.round((isMissile ? 6 : isSecondary ? 9 : 15) * Math.min(1.3, power));

  // 1. Brief incandescent core flash
  for (let i = 0; i < coreCount; i++) {
    const p = new pc.Vec3(
      origin.x + (Math.random() - 0.5) * 4 * power,
      origin.y + (Math.random() - 0.2) * 3.5 * power,
      origin.z + (Math.random() - 0.5) * 4 * power
    );
    makeBillboardParticle(
      p, (8 + Math.random() * 6) * Math.sqrt(power), hexColor(0xffbe66), 0.78, true,
      new pc.Vec3((Math.random() - 0.5) * 14, 6 + Math.random() * 12, (Math.random() - 0.5) * 14),
      3.5, 0.93, 10.0, 0.36 + Math.random() * 0.22, 'core'
    );
  }

  // 2. Saturated molten-orange / crimson fireball billboards (NormalBlending -> crisp volume, no whiteout!)
  for (let i = 0; i < fireCount; i++) {
    const p = new pc.Vec3(
      origin.x + (Math.random() - 0.5) * 8 * power,
      origin.y + (Math.random() - 0.2) * 6 * power,
      origin.z + (Math.random() - 0.5) * 8 * power
    );
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.random() * Math.PI * 0.78;
    const spd = 14 + Math.random() * 28 * power;
    makeBillboardParticle(
      p, (9 + Math.random() * 9) * Math.sqrt(power), i % 3 === 0 ? hexColor(0xf97316) : hexColor(0xdc2626), 0.92, false,
      new pc.Vec3(Math.sin(phi) * Math.cos(theta) * spd, Math.cos(phi) * spd + 10, Math.sin(phi) * Math.sin(theta) * spd),
      4.5, 0.955, 9.0, 1.05 + Math.random() * 0.85, 'fire'
    );
  }

  // 3. Dark charcoal soot smoke plumes
  for (let i = 0; i < smokeCount; i++) {
    const p = new pc.Vec3(
      origin.x + (Math.random() - 0.5) * 10 * power,
      origin.y + (Math.random() - 0.1) * 7 * power,
      origin.z + (Math.random() - 0.5) * 10 * power
    );
    const shade = 0.08 + Math.random() * 0.09;
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.random() * Math.PI * 0.82;
    const spd = 10 + Math.random() * 24 * power;
    makeBillboardParticle(
      p, (11 + Math.random() * 12) * Math.sqrt(power), new pc.Color(shade, shade * 0.95, shade * 0.92), 0.76, false,
      new pc.Vec3(Math.sin(phi) * Math.cos(theta) * spd, Math.cos(phi) * spd + 14, Math.sin(phi) * Math.sin(theta) * spd),
      6.0, 0.962, 11.5, 3.8 + Math.random() * 2.2, 'smoke'
    );
  }

  // 4. HDR Sparks
  const sparkCount = isMissile ? 8 : isSecondary ? 12 : 20;
  for (let i = 0; i < sparkCount; i++) {
    trimFxParticles(1);
    const mat = makeStandardMat({
      color: i % 2 === 0 ? 0xfef08a : 0xf97316,
      emissive: i % 2 === 0 ? 0xfde047 : 0xea580c,
      emissiveIntensity: 4.5,
      opacity: 1,
      blendType: pc.BLEND_NORMAL,
      useLighting: false,
    });
    const m = makeMeshEntity('Spark', sparkMesh, mat, { parent: app.root, pos: [origin.x, origin.y, origin.z] });
    const theta = Math.random() * Math.PI * 2;
    const spd = 26 + Math.random() * 68 * power;
    fxParticles.push({
      entity: m,
      mat,
      pos: origin.clone(),
      scale: 1,
      vel: new pc.Vec3(Math.cos(theta) * spd, 16 + Math.random() * 44 * power, Math.sin(theta) * spd),
      gravity: -28,
      drag: 0.992,
      grow: 0,
      age: 0,
      maxAge: 1.4 + Math.random() * 1.4,
      type: 'spark',
      billboard: false,
    });
  }

  if (!isSecondary && !isMissile) {
    const parts = aircraft.getWreckageParts();
    parts.forEach((part, idx) => {
      const sp = new pc.Vec3(
        origin.x + (Math.random() - 0.5) * 4,
        origin.y + (Math.random() - 0.5) * 2.5,
        origin.z + (Math.random() - 0.5) * 4
      );
      const m = makeMeshEntity(`Wreck_${idx}`, part.mesh, part.mat, { parent: app.root, pos: [sp.x, sp.y, sp.z], castShadows: true });
      const theta = Math.random() * Math.PI * 2;
      const spd = 18 + Math.random() * 32 * power;
      wreckageMeshes.push({
        entity: m,
        pos: sp,
        vel: new pc.Vec3(Math.cos(theta) * spd, 15 + Math.random() * 24, Math.sin(theta) * spd),
        angVel: new pc.Vec3((Math.random() - 0.5) * 600, (Math.random() - 0.5) * 600, (Math.random() - 0.5) * 600),
      });
    });

    activeFires.push({ pos: origin.clone(), age: 0, timer: 0 });
    if (activeFires.length > 5) activeFires.shift();
  }
}

function clearFX(clearPersistentFires = true) {
  missiles.forEach((m) => m.entity.destroy());
  missiles.length = 0;
  bombs.forEach((b) => b.entity.destroy());
  bombs.length = 0;
  pendingKegs.length = 0;
  fxParticles.forEach((p) => p.entity.destroy());
  fxParticles.length = 0;
  wreckageMeshes.forEach((w) => w.entity.destroy());
  wreckageMeshes.length = 0;
  shockwaves.forEach((s) => s.entity.destroy());
  shockwaves.length = 0;
  blastLightEntity.light.intensity = 0;
  if (clearPersistentFires) activeFires.length = 0;
}

// ============================================================================
// I18N, HUD Labels, Aircraft/Weather Selectors & Flight Lifecycle
// ============================================================================
function applyI18n() {
  document.documentElement.lang = lang;
  document.querySelectorAll('[data-i18n]').forEach((el) => {
    const key = el.getAttribute('data-i18n');
    if (I18N[lang][key] !== undefined) el.innerHTML = I18N[lang][key];
  });
  const langVal = document.getElementById('hud-lang-val');
  if (langVal) langVal.textContent = lang === 'da' ? 'EN' : 'DA';
  const startLangBtn = document.getElementById('btn-lang-start');
  if (startLangBtn) startLangBtn.textContent = lang === 'da' ? 'English' : 'Dansk';
  const pill = document.getElementById('ver-active-pill');
  if (pill) pill.textContent = t('allEditions');
  updateHudLabels();
}

function updateHudLabels() {
  const invBtn = document.getElementById('btn-invert-y');
  const invLbl = document.getElementById('invert-y-state');
  if (invBtn) invBtn.classList.toggle('active', STATE.invertY);
  if (invLbl) invLbl.textContent = STATE.invertY ? t('invertOn') : t('invertOff');

  const type = aircraft.getType();
  const planeKey = type === 'jet' ? 'planeJet' : type === 'heavy' ? 'planeHeavy' : 'planeProp';
  const hpEl = document.getElementById('hud-plane-name');
  if (hpEl) hpEl.textContent = t(planeKey);

  const cam = CAM_MODES[STATE.camModeIdx];
  const camKey = cam === 'cockpit' ? 'camCockpit' : cam === 'wing' ? 'camWing' : 'camChase';
  const hcEl = document.getElementById('hud-cam-name');
  if (hcEl) hcEl.textContent = t(camKey);
  const hwEl = document.getElementById('hud-weather-icon');
  if (hwEl) hwEl.textContent = WEATHER_ICONS[world.weather];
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

function triggerEject() {
  if (STATE.mode !== 'flying' || STATE.ejected) return;
  sound.init();
  STATE.ejected = true;
  STATE.pilotPos.set(STATE.pos.x, STATE.pos.y + 2.5, STATE.pos.z);
  STATE.pilotVel.set((Math.random() - 0.5) * 8, 28, (Math.random() - 0.5) * 8);
  aircraft.parachuteGroup.enabled = true;
  aircraft.parachuteGroup.setPosition(STATE.pilotPos);
  STATE.timeScale = 0.45;
  sound.playMissileLaunch();
  showStuntToast(t('stuntEject'));
}

function startPreFlight() {
  castle.rebuild(TIER);
  extras.resetAll(currentLevel, activeTerrainHeight, TIER);
  arcadeScore = 0; maxCombo = 1; runStunts = 0; bonusKills.clear();
  clearFX(true);
  jetArmor = Math.round(TIER.startArmor * UPG.armorMult);
  damageFlashAlpha = 0;
  missileAmmo = MAX_MISSILES; missileReloadTimer = 0;
  syncAmmoUI();

  STATE.mode = 'preflight';
  document.body.classList.add('mode-preflight');
  runway.placeAt(START_POS, TARGET_KEEP, aircraft, cameraEntity);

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

function updatePlaneTransform() {
  aircraft.root.setPosition(STATE.pos.x, STATE.pos.y, STATE.pos.z);
  setYXZRotation(aircraft.root, STATE.pitch, STATE.yaw, STATE.roll);
}

function resetFlight(rebuild = true, handoff = null) {
  document.body.classList.remove('mode-preflight');
  document.getElementById('preflight-ui')?.classList.add('hidden');
  runway.hide();
  refreshUpgradesFromProfile();

  if (rebuild) {
    castle.rebuild(TIER);
    extras.resetAll(currentLevel, activeTerrainHeight, TIER);
    arcadeScore = 0; maxCombo = 1; runStunts = 0; bonusKills.clear();
  }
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
  if (bBar) {
    bBar.classList.toggle('hidden', currentLevel !== 3);
    bBar.classList.remove('enraged');
  }
  const aEl = document.getElementById('val-armor');
  if (aEl) aEl.textContent = `${jetArmor}%`;
  if (TIER.flakThreshold === 0) triggerFlakIfReady();

  const spec = aircraft.getSpec();
  STATE.mode = 'flying';
  if (handoff) {
    STATE.pos.copy(handoff.pos);
    STATE.prevPos.copy(handoff.pos);
    STATE.yaw = handoff.yaw;
    STATE.pitch = handoff.pitch;
    STATE.speed = handoff.speed;
  } else {
    STATE.pos.copy(START_POS);
    STATE.prevPos.copy(START_POS);
    const dx = TARGET_KEEP.x - START_POS.x;
    const dy = TARGET_KEEP.y - START_POS.y;
    const dz = TARGET_KEEP.z - START_POS.z;
    STATE.yaw = Math.atan2(-dx, -dz);
    STATE.pitch = Math.atan2(dy, Math.hypot(dx, dz));
    STATE.speed = spec.cruiseSpeed;
  }
  STATE.roll = 0;
  STATE.boosting = false;
  STATE.autoDive = false;
  STATE.manualSlomo = false;
  STATE.ejected = false;
  STATE.machTriggered = false;
  STATE.skimTimer = 0;
  STATE.skimAwarded = false;
  STATE.crashTime = 0;
  STATE.shake = 0;
  STATE.flashAlpha = 0;
  STATE.timeScale = 1;
  STATE.resultShown = false;
  STATE.secondaryBoomPending = false;
  STATE.orbitYawOffset = 0;
  STATE.orbitPitchOffset = 0;

  aircraft.parachuteGroup.enabled = false;
  aircraft.resetTrails();
  updatePlaneTransform();

  const cosP = Math.cos(STATE.pitch);
  const fx = -Math.sin(STATE.yaw) * cosP;
  const fy = Math.sin(STATE.pitch);
  const fz = -Math.cos(STATE.yaw) * cosP;
  cameraEntity.setPosition(
    STATE.pos.x - fx * spec.camDist,
    STATE.pos.y - fy * spec.camDist + spec.camHeight,
    STATE.pos.z - fz * spec.camDist
  );
  cameraEntity.lookAt(STATE.pos.x + fx * 36, STATE.pos.y + fy * 36, STATE.pos.z + fz * 36);
  cameraEntity.camera.fov = 60;

  document.getElementById('start-overlay').classList.add('hidden');
  document.getElementById('result-overlay').classList.add('hidden');
  document.getElementById('hud').classList.remove('hidden');
  document.getElementById('reticle').classList.remove('hidden');
  document.getElementById('enemy-markers')?.classList.remove('hidden');
  document.getElementById('threat-ring')?.classList.remove('hidden');
  document.getElementById('flight-hud-center').classList.remove('hidden');
  document.getElementById('btn-autodive')?.classList.remove('active');
  ['btn-slomo-hud', 'btn-slomo-dock', 'btn-slomo-touch'].forEach((id) => {
    document.getElementById(id)?.classList.remove('active');
  });
  document.getElementById('badge-combo')?.classList.add('hidden');
  comboCount = 0; comboTimer = 0;
  document.getElementById('autodive-state').textContent = 'OFF';
  document.getElementById('slomo-state').textContent = 'OFF';
  document.getElementById('settings-popover').classList.add('hidden');
  document.getElementById('btn-settings').classList.remove('active');
  document.getElementById('impact-flash').style.opacity = '0';

  const isCoarse = window.matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window;
  document.getElementById('touch-ui').classList.toggle('hidden', !isCoarse);
  document.getElementById('action-dock').classList.toggle('hidden', isCoarse);
}

// ============================================================================
// Controls: Keyboard (with INPUT/TEXTAREA guard!), Mouse, Touch Stick & Orbit
// ============================================================================
const keys = {};
const touchInput = { x: 0, y: 0, boost: false };

window.addEventListener('keydown', (e) => {
  if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
  keys[e.code] = true;
  if (e.code === 'KeyR' && STATE.mode !== 'menu') { flushUnsavedRun(); resetFlight(true); }
  if (e.code === 'KeyC' && STATE.mode === 'flying') {
    STATE.camModeIdx = (STATE.camModeIdx + 1) % CAM_MODES.length;
    updateHudLabels();
  }
  if (STATE.mode === 'preflight' && (e.code === 'KeyE' || e.code === 'Space' || e.code === 'Enter')) {
    if (runway.state.canBoard) {
      e.preventDefault();
      document.getElementById('btn-pf-board')?.click();
    }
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

window.addEventListener('keyup', (e) => {
  keys[e.code] = false;
});

let orbitDrag = false;
let lastPointer = { x: 0, y: 0 };
canvas.addEventListener('pointerdown', (e) => {
  if (STATE.mode === 'flying') {
    if (e.button === 2) dropCarpetBomb();
    else fireMissile();
  } else if (STATE.mode === 'crashed') {
    orbitDrag = true;
    lastPointer = { x: e.clientX, y: e.clientY };
  }
});
canvas.addEventListener('contextmenu', (e) => e.preventDefault());
window.addEventListener('pointermove', (e) => {
  if (!orbitDrag || STATE.mode !== 'crashed') return;
  const dx = e.clientX - lastPointer.x;
  const dy = e.clientY - lastPointer.y;
  lastPointer = { x: e.clientX, y: e.clientY };
  STATE.orbitYawOffset -= dx * 0.0065;
  STATE.orbitPitchOffset = clamp(STATE.orbitPitchOffset + dy * 0.14, -22, 55);
});
window.addEventListener('pointerup', () => { orbitDrag = false; });

// Touch thumbstick (8% deadzone + pow(norm, 1.65) * 0.56)
const stickZone = document.getElementById('stick-zone');
const stickKnob = document.getElementById('stick-knob');
let stickTouchId = null;
let stickCenter = { x: 0, y: 0 };
const maxRadius = 42;

stickZone.addEventListener('touchstart', (e) => {
  e.preventDefault();
  sound.init();
  const touch = e.changedTouches[0];
  stickTouchId = touch.identifier;
  const rect = stickZone.getBoundingClientRect();
  stickCenter = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
  updateStick(touch.clientX, touch.clientY);
}, { passive: false });

stickZone.addEventListener('touchmove', (e) => {
  e.preventDefault();
  for (const touch of e.changedTouches) {
    if (touch.identifier === stickTouchId) updateStick(touch.clientX, touch.clientY);
  }
}, { passive: false });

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
boostTouchBtn.addEventListener('touchstart', (e) => {
  e.preventDefault();
  sound.init();
  touchInput.boost = true;
  boostTouchBtn.classList.add('active');
}, { passive: false });
boostTouchBtn.addEventListener('touchend', () => { touchInput.boost = false; boostTouchBtn.classList.remove('active'); });
boostTouchBtn.addEventListener('touchcancel', () => { touchInput.boost = false; boostTouchBtn.classList.remove('active'); });

document.getElementById('btn-fire-touch').addEventListener('touchstart', (e) => { e.preventDefault(); fireMissile(); }, { passive: false });
document.getElementById('btn-eject-touch').addEventListener('touchstart', (e) => { e.preventDefault(); triggerEject(); }, { passive: false });
document.getElementById('btn-fire-desk').addEventListener('click', fireMissile);

const settingsPop = document.getElementById('settings-popover');
const settingsBtn = document.getElementById('btn-settings');
settingsBtn.addEventListener('click', (e) => {
  e.stopPropagation();
  const open = settingsPop.classList.toggle('hidden');
  settingsBtn.classList.toggle('active', !open);
});
window.addEventListener('click', (e) => {
  if (!settingsPop.classList.contains('hidden') && !settingsPop.contains(e.target) && e.target !== settingsBtn) {
    settingsPop.classList.add('hidden');
    settingsBtn.classList.remove('active');
  }
});

// UI Buttons
document.querySelectorAll('.plane-card').forEach((btn) => btn.addEventListener('click', () => selectAircraft(btn.dataset.plane)));
document.querySelectorAll('.w-pill').forEach((btn) => btn.addEventListener('click', () => selectWeather(btn.dataset.weather)));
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
  saveScore({
    name: formatScoreNameWithPrestige(inpVal),
    score: pendingResultRun.score,
    level: pendingResultRun.level,
    destruction: pendingResultRun.destruction,
    grade: pendingResultRun.grade,
  }).catch(() => {});
}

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

function toggleSlomo() {
  STATE.manualSlomo = !STATE.manualSlomo;
  ['btn-slomo-hud', 'btn-slomo-dock', 'btn-slomo-touch'].forEach((id) => {
    document.getElementById(id)?.classList.toggle('active', STATE.manualSlomo);
  });
  const sl = document.getElementById('slomo-state');
  if (sl) sl.textContent = STATE.manualSlomo ? 'ON' : 'OFF';
}

function toggleFullscreen() {
  const docEl = document.documentElement;
  const canFS = !!(docEl.requestFullscreen || docEl.webkitRequestFullscreen);
  if (canFS) {
    if (!document.fullscreenElement && !document.webkitFullscreenElement) {
      const p = (docEl.requestFullscreen || docEl.webkitRequestFullscreen).call(docEl);
      if (p && p.catch) p.catch(() => { document.body.classList.toggle('cinema-mode'); });
    } else {
      (document.exitFullscreen || document.webkitExitFullscreen)?.call(document)?.catch?.(() => {});
    }
  } else {
    const on = document.body.classList.toggle('cinema-mode');
    window.scrollTo(0, 1);
    showStuntToast(on ? '⛶ CINEMA FULLSCREEN ON' : '⛶ FULLSCREEN OFF');
  }
}

document.getElementById('btn-slomo-hud').addEventListener('click', toggleSlomo);
document.getElementById('btn-slomo-dock')?.addEventListener('click', toggleSlomo);
document.getElementById('btn-slomo-touch')?.addEventListener('pointerdown', (e) => { e.preventDefault(); toggleSlomo(); });
document.getElementById('btn-fullscreen')?.addEventListener('click', toggleFullscreen);
document.getElementById('btn-next-level-hud')?.addEventListener('click', () => selectLevel(Math.min(3, currentLevel + 1), true));
document.getElementById('btn-advance-result')?.addEventListener('click', () => { flushUnsavedRun(); selectLevel(Math.min(3, currentLevel + 1), true); });
document.querySelectorAll('.map-card').forEach((btn) => btn.addEventListener('click', () => selectLevel(Number(btn.dataset.level), false)));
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
function toggleLang() {
  lang = lang === 'da' ? 'en' : 'da';
  applyI18n();
  refreshUpgradesFromProfile();
}
document.getElementById('btn-lang').addEventListener('click', toggleLang);
document.getElementById('btn-lang-start').addEventListener('click', toggleLang);

selectLevel(currentLevel, false);
applyI18n();
refreshUpgradesFromProfile();
syncLeaderboard().catch(() => {});

// ============================================================================
// Collision Detection, Crash & Result Overlay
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
      triggerCrash(new pc.Vec3(px, py, pz), 'castle', hitBlock.zone);
      return;
    }

    if (py <= 1.2) {
      triggerCrash(new pc.Vec3(px, 0.5, pz), 'sea', 'sea');
      return;
    }

    const groundY = activeTerrainHeight(px, pz);
    if (py <= groundY + 1.6) {
      const onPlateau = currentLevel === 2 ? Math.hypot(px + 20, pz) < 95 : (Math.hypot(px, pz) < 38 && py > 60);
      triggerCrash(new pc.Vec3(px, groundY + 1.2, pz), onPlateau ? 'castle' : 'cliff', onPlateau ? 'wall' : 'cliff');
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
  STATE.manualSlomo = false;

  document.getElementById('reticle').classList.add('hidden');
  document.getElementById('enemy-markers')?.classList.add('hidden');
  document.getElementById('threat-ring')?.classList.add('hidden');
  document.getElementById('flight-hud-center').classList.add('hidden');
  document.getElementById('speed-vignette').style.opacity = '0';
  document.getElementById('btn-autodive')?.classList.remove('active');
  ['btn-slomo-hud', 'btn-slomo-dock', 'btn-slomo-touch'].forEach((id) => {
    document.getElementById(id)?.classList.remove('active');
  });
  document.getElementById('badge-combo')?.classList.add('hidden');
  comboCount = 0; comboTimer = 0;
  document.getElementById('autodive-state').textContent = 'OFF';
  document.getElementById('slomo-state').textContent = 'OFF';
  document.getElementById('action-dock').classList.add('hidden');
  aircraft.updateVisuals(0, false, 0, false, false);
  sound.updateFlight(0, false, false, aircraft.getType(), point.y);

  if (kind === 'sea') {
    STATE.shake = 1.8;
    STATE.timeScale = 0.65;
    spawnExplosion(point, STATE.speed, spec.blastMult, true, false, false);
    sound.playSplash();
  } else {
    STATE.shake = (kind === 'castle' ? 6.2 : 3.8) * Math.sqrt(spec.blastMult);
    STATE.flashAlpha = kind === 'castle' ? 0.78 : 0.42;
    STATE.timeScale = 0.14;
    if (kind === 'castle') {
      const crashRes = castle.blast(point, STATE.speed, spec.blastMult * UPG.blastMult);
      extras.checkBlastOnExtras(point, 44, handleExtraEvent);
      queueTriggeredKegs(crashRes);
      addArcadePoints(2500 + (crashRes.blocksBlasted || 0) * 400, zone.toUpperCase());
    }
    spawnExplosion(point, STATE.speed, spec.blastMult, false, false, false);
    sound.playExplosion((STATE.speed / 65) * spec.blastMult, false);

    if (kind === 'castle') {
      STATE.secondaryBoomPending = true;
      STATE.secondaryBoomPos.set(
        point.x + (Math.random() - 0.5) * 14,
        point.y + 4,
        point.z + (Math.random() - 0.5) * 14
      );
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
    bestDestruction = destroyed;
    isNewRecord = destroyed >= 10;
    try { localStorage.setItem('hammershus3d.best', String(bestDestruction)); } catch {}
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
      desc.textContent = won
        ? 'Bornholms gigantiske kongetrold væltede omkuld med krøllede hale og nissehue. Øen er din!'
        : 'Sigt efter den glødende mave og den krøllede hale for 2× kritisk skade — og undvig klippeblokkene med Slow-Mo!';
    } else if (currentLevel === 2) {
      title.textContent = lang === 'da'
        ? (destroyed >= 50 ? 'Folkemødet i Allinge er jævnet med jorden!' : 'Fuldtræffer på Allinge Havn!')
        : (destroyed >= 50 ? 'Folkemødet Allinge obliterated!' : 'Direct hit on Allinge Harbour!');
      desc.textContent = lang === 'da'
        ? 'Domen, Hovedscenen, debattelte og havneskibe flyver gennem luften over Allinge Havn — nul minimumshøjde!'
        : 'Domen, Main Stage, festival tents, and docked schooners scatter across Allinge Harbour — zero altitude floor!';
    } else {
      title.textContent = destroyed >= 70 ? t('hitTitleHuge') : destroyed >= 25 ? t('hitTitleMid') : t('hitTitleSmall');
      desc.textContent = t('hitDesc');
    }

    if (STATE.ejected) { ach.textContent = t('achEject'); ach.classList.remove('hidden'); }
    else if (destroyed >= 85) { ach.textContent = t('achTotal'); ach.classList.remove('hidden'); }
    else if (STATE.lastImpactSpeed >= 620) { ach.textContent = t('achSonic'); ach.classList.remove('hidden'); }
    else if (isNewRecord) { ach.textContent = t('achRecord'); ach.classList.remove('hidden'); }
  } else if (STATE.crashKind === 'cliff') {
    badge.textContent = t('cliffBadge');
    title.textContent = t('cliffTitle');
    desc.textContent = t('cliffDesc');
  } else {
    badge.textContent = t('seaBadge');
    title.textContent = t('seaTitle');
    desc.textContent = t('seaDesc');
  }

  const destructionPts = Math.round(destroyed * 100 * UPG.rewardMult);
  const shieldBonus = Math.round(Math.min(180, jetArmor) * 25);
  const ejectBonus = STATE.ejected && STATE.crashKind === 'castle' ? 4000 : 0;
  const levelCleared = (currentLevel === 3 && krollebolleMap.isDefeated()) || (currentLevel < 3 && destroyed >= TIER.clearPct);
  const clearBonus = (currentLevel === 3 && krollebolleMap.isDefeated()) ? 15000 : levelCleared ? 2500 : 0;
  const finalScore = Math.round((destructionPts + arcadeScore + shieldBonus + ejectBonus + clearBonus) * TIER.rewardMult);
  const grade = computeGrade(finalScore, destroyed, currentLevel);

  const prog = awardMissionProgress({
    finalScore,
    destroyed,
    level: currentLevel,
    cleared: levelCleared,
    stuntsCount: runStunts + (STATE.ejected && STATE.crashKind === 'castle' ? 1 : 0),
    tier: TIER.tier,
  });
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
    rXpSub.textContent = prog.newRank.next
      ? `${prog.newRank.xp.toLocaleString()} / ${prog.newRank.next.xp.toLocaleString()} XP · 🪙 ${prog.profile.credits.toLocaleString()}`
      : `MAX RANK · ${prog.newRank.xp.toLocaleString()} XP · 🪙 ${prog.profile.credits.toLocaleString()}`;
  }
  if (rLvlUp) {
    const showBanner = prog.levelsGained > 0 || prog.unlockedTier > 0;
    rLvlUp.classList.toggle('hidden', !showBanner);
    if (prog.unlockedTier > 0 && prog.levelsGained > 0) {
      rLvlUp.textContent = `🔓 TIER ${prog.unlockedTier} + LVL UP!`;
      setTimeout(() => sound.playUpgradeChime(), 360);
    } else if (prog.unlockedTier > 0) {
      rLvlUp.textContent = `🔓 LADDER TIER ${prog.unlockedTier} UNLOCKED!`;
      setTimeout(() => sound.playUpgradeChime(), 360);
    } else if (prog.levelsGained > 0) {
      rLvlUp.textContent = `🎉 LEVEL UP! +${prog.levelUpCoins} 🪙`;
      setTimeout(() => sound.playUpgradeChime(), 360);
    }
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
    if (!rows.length) {
      rowsEl.innerHTML = `<div class="lb-row"><span class="lb-rank">-</span><span class="lb-name">${loading ? 'Henter globale highscores...' : 'Ingen scores endnu'}</span><span></span><span></span></div>`;
      return;
    }
    rowsEl.innerHTML = rows.map((r, i) => `
      <div class="lb-row ${r.id === savedEntryId ? 'me' : ''}">
        <span class="lb-rank">#${i + 1}</span>
        <span class="lb-name">${escapeHtml(r.name)}</span>
        <span class="lb-lvl">${levelLabel(r.level)} · ${r.grade}</span>
        <span class="lb-pts">${r.score.toLocaleString()}</span>
      </div>
    `).join('');
  }

  async function submitPlayerScore() {
    if (!pendingResultRun || pendingResultRun.saved) return;
    pendingResultRun.saved = true;
    if (saveBtn) { saveBtn.disabled = true; saveBtn.textContent = '...'; }
    const saved = await saveScore({
      name: formatScoreNameWithPrestige(nameInp?.value),
      score: finalScore,
      level: currentLevel,
      destruction: destroyed,
      grade,
    });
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
    nameInp.onkeydown = (e) => {
      if (e.key === 'Enter') { e.preventDefault(); submitPlayerScore(); }
    };
    if (saveBtn) {
      saveBtn.disabled = false;
      saveBtn.textContent = lang === 'da' ? 'Gem' : 'Save';
      saveBtn.onclick = submitPlayerScore;
    }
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
// Main Update Loop (Missiles, Flight, Reticle, Threat Ring, FX & Camera)
// ============================================================================
const horizonEl = document.getElementById('horizon-bars');
const flashEl = document.getElementById('impact-flash');
const vignetteEl = document.getElementById('speed-vignette');
const _camTargetPos = new pc.Vec3();
const _camLerp = new pc.Vec3();
const _threatLocal = new pc.Vec3();
const _threatInv = new pc.Quat();
const _fireColorCool = new pc.Color(0.28, 0.08, 0.03);
const _fireColorChar = new pc.Color(0.1, 0.1, 0.1);
let elapsed = 0;

function updateMissiles(dt) {
  if (missileCooldown > 0) missileCooldown -= dt;
  if (missileReloadTimer > 0) {
    missileReloadTimer = Math.max(0, missileReloadTimer - dt);
    if (missileReloadTimer === 0) {
      missileAmmo = MAX_MISSILES;
      showStuntToast(`🚀 MISSILER KLAR (${MAX_MISSILES}/${MAX_MISSILES})!`);
    }
    syncAmmoUI();
  }

  for (let i = missiles.length - 1; i >= 0; i--) {
    const m = missiles[i];
    m.age += dt;
    m.prevPos.copy(m.pos);
    if (m.targetPos && m.age > 0.06 && m.age < 3.6) {
      const toT = new pc.Vec3().sub2(m.targetPos, m.pos);
      if (toT.length() > 4) {
        const spd = m.vel.length();
        toT.normalize().scale(spd);
        m.vel.lerp(m.vel, toT, Math.min(1, dt * 4.4));
        m.entity.lookAt(m.pos.x + m.vel.x, m.pos.y + m.vel.y, m.pos.z + m.vel.z);
      }
    }
    m.pos.x += m.vel.x * dt;
    m.pos.y += m.vel.y * dt;
    m.pos.z += m.vel.z * dt;
    m.entity.setLocalPosition(m.pos.x, m.pos.y, m.pos.z);

    m.smokeTimer += dt;
    if (m.smokeTimer > 0.045) {
      m.smokeTimer = 0;
      makeBillboardParticle(
        m.pos, 2.4, hexColor(0xe2e8f0), 0.58, false,
        new pc.Vec3((Math.random() - 0.5) * 3, 1.5, (Math.random() - 0.5) * 3),
        1.0, 0.96, 4.2, 0.72, 'smoke'
      );
    }

    let hit = false;
    for (let s = 1; s <= 4; s++) {
      const f = s / 4;
      const hx = m.prevPos.x + (m.pos.x - m.prevPos.x) * f;
      const hy = m.prevPos.y + (m.pos.y - m.prevPos.y) * f;
      const hz = m.prevPos.z + (m.pos.z - m.prevPos.z) * f;

      const block = castle.checkHit(hx, hy, hz, 2.5);
      if (block) {
        const pt = new pc.Vec3(hx, hy, hz);
        const res = castle.blast(pt, 108, 1.0 * UPG.blastMult, 25);
        extras.checkBlastOnExtras(pt, 26, handleExtraEvent);
        queueTriggeredKegs(res);
        spawnExplosion(pt, 105, 1.0, false, false, true);
        sound.playExplosion(0.7, true);
        triggerHitmarker(!!res.isCrit);
        STATE.shake = Math.max(STATE.shake, 1.5);
        if (res.isCrit) {
          showStuntToast(`💥 KRITISK TRÆFFER 2×! -${res.bossDmg} HP`);
          spawnScorePopup(pt, `💥 2× CRIT -${res.bossDmg} HP`, 'crit');
        }
        if (res.bossEnraged) {
          sound.playBossRoar();
          document.getElementById('boss-bar')?.classList.add('enraged');
          showStuntToast('🔥 KRØLLEBØLLE ER RASENDE! FASE 2!');
        }
        if (res.blocksBlasted > 0) {
          const pts = res.blocksBlasted * 350;
          addArcadePoints(pts, block.zone.toUpperCase());
          if (!res.isCrit) spawnScorePopup(pt, `+${pts.toLocaleString()}`);
        }
        if (res.bossDefeated) setTimeout(() => triggerCrash(pt, 'castle', 'krollebolle'), 800);
        recordArcadeProgress(currentLevel === 3 ? 'boss' : currentLevel === 2 ? 'folkemodet' : 'v5', 100 - castle.getIntegrity(), castle.getTotalDamageDKK());
        hit = true;
        break;
      }
      if (hy <= 0.8) {
        const pt = new pc.Vec3(hx, 0.5, hz);
        extras.checkBlastOnExtras(pt, 28, handleExtraEvent);
        spawnExplosion(pt, 80, 0.8, true, false, true);
        sound.playSplash();
        hit = true;
        break;
      }
      if (hy <= activeTerrainHeight(hx, hz) + 0.8) {
        const pt = new pc.Vec3(hx, hy, hz);
        extras.checkBlastOnExtras(pt, 26, handleExtraEvent);
        spawnExplosion(pt, 80, 0.7, false, false, true);
        sound.playExplosion(0.45, true);
        hit = true;
        break;
      }
    }

    if (hit || m.age > 4.2) {
      m.entity.destroy();
      missiles.splice(i, 1);
    }
  }
}

function updateReticle() {
  const ret = document.getElementById('reticle');
  const stratTargets = castle.getStrategicTargets ? castle.getStrategicTargets() : [];
  const extraTargets = extras.getExtraTargets();
  const allTargets = [...stratTargets, ...extraTargets];
  const camFwd = cameraEntity.forward;

  let best = {
    pos: TARGET_KEEP,
    label: currentLevel === 3 ? 'KRØLLEBØLLE' : currentLevel === 2 ? 'DOMEN' : 'MANTELTÅRNET',
    isKeg: false,
  };
  let bestScore = Infinity;
  let isInFrontCone = false;

  for (const k of [best, ...allTargets]) {
    const toK = new pc.Vec3().sub2(k.pos, STATE.pos);
    const d = toK.length();
    const dot = d > 0.001 ? toK.scale(1 / d).dot(camFwd) : 1;
    const score = d - (dot > 0.72 ? 160 : dot > 0.35 ? 60 : -220);
    if (score < bestScore) {
      bestScore = score;
      best = k;
      isInFrontCone = dot > 0.78 && d < 460;
    }
  }
  lockedTarget = best;

  ret.classList.toggle('locked', isInFrontCone);
  if (isInFrontCone && best.label !== lastLockedLabel) {
    lastLockedLabel = best.label;
    sound.playLockTone();
  } else if (!isInFrontCone) {
    lastLockedLabel = '';
  }

  const dist = Math.round(STATE.pos.distance(best.pos));
  const shortLbl = best.label.replace(/\(2× CRIT\)/g, '2×').replace(/BORNHOLMS/g, '').trim();
  const distEl = document.getElementById('reticle-dist');
  if (distEl) distEl.textContent = `${shortLbl} · ${dist}m`;

  const vw = window.visualViewport?.width || window.innerWidth;
  const vh = window.visualViewport?.height || window.innerHeight;
  const pt = projectWorldToScreen(best.pos);
  if (!pt) {
    ret.style.opacity = '0.2';
  } else {
    const pad = 42;
    ret.style.opacity = '1';
    ret.style.left = `${Math.max(pad, Math.min(vw - pad, pt.x))}px`;
    ret.style.top = `${Math.max(pad + 54, Math.min(vh - pad, pt.y))}px`;
  }

  const markersEl = document.getElementById('enemy-markers');
  if (markersEl) {
    let html = '';
    for (const et of extraTargets) {
      if (et === best) continue;
      const mpt = projectWorldToScreen(et.pos);
      if (!mpt) continue;
      if (mpt.x < 18 || mpt.x > vw - 18 || mpt.y < 54 || mpt.y > vh - 80) continue;
      const d = Math.round(STATE.pos.distance(et.pos));
      const cls = et.label.includes('ANTI') ? 't-flak' : et.label.includes('FÆRG') ? 't-ferry' : 't-pottery';
      html += `<div class="e-pin ${cls}" style="left:${mpt.x.toFixed(0)}px;top:${mpt.y.toFixed(0)}px"><span class="e-dot"></span><span class="e-tag">${et.label} ${d}m</span></div>`;
    }
    markersEl.innerHTML = html;
  }
}

function updateThreatRing() {
  const ring = document.getElementById('threat-ring');
  if (!ring) return;
  const threats = [...extras.getIncomingThreats()];
  if (currentLevel === 3 && krollebolleMap.getIncomingThreats) {
    threats.push(...krollebolleMap.getIncomingThreats());
  }
  if (!threats.length) {
    if (ring.innerHTML) ring.innerHTML = '';
    return;
  }
  _threatInv.copy(cameraEntity.getRotation()).invert();
  let html = '';
  let shown = 0;
  for (const tp of threats) {
    if (tp.distance(STATE.pos) > 220) continue;
    _threatLocal.sub2(tp, STATE.pos);
    _threatInv.transformVector(_threatLocal, _threatLocal);
    const angleDeg = Math.atan2(_threatLocal.x, _threatLocal.y) * RAD2DEG;
    html += `<div class="threat-arrow" style="transform:rotate(${angleDeg.toFixed(0)}deg)"></div>`;
    if (++shown >= 4) break;
  }
  ring.innerHTML = html;
}

function updateFlying(dt, rawDt) {
  const spec = aircraft.getSpec();
  let steerX = 0;
  let steerY = 0;

  if (!STATE.ejected) {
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
        document.getElementById('autodive-state').textContent = 'OFF';
      }
    }

    if (STATE.autoDive) {
      const dx = TARGET_KEEP.x - STATE.pos.x;
      const dy = TARGET_KEEP.y - STATE.pos.y;
      const dz = TARGET_KEEP.z - STATE.pos.z;
      const desiredYaw = Math.atan2(-dx, -dz);
      let yawErr = desiredYaw - STATE.yaw;
      while (yawErr > Math.PI) yawErr -= Math.PI * 2;
      while (yawErr < -Math.PI) yawErr += Math.PI * 2;
      steerX = clamp(-yawErr * 2.4, -1, 1);

      const desiredPitch = Math.atan2(dy, Math.hypot(dx, dz));
      steerY = clamp((desiredPitch - STATE.pitch) * 3.2, -1, 1);
    } else if (STATE.invertY) {
      steerY = -steerY;
    }

    STATE.boosting = !!(keys.Space || keys.ShiftLeft || keys.ShiftRight || touchInput.boost || STATE.autoDive);

    STATE.yaw -= steerX * spec.turnRate * UPG.turnMult * dt;
    STATE.pitch = clamp(STATE.pitch + steerY * spec.pitchRate * UPG.turnMult * dt, -1.28, 1.1);
    const targetRoll = -steerX * (aircraft.getType() === 'jet' ? 1.15 : 0.8);
    STATE.roll += (targetRoll - STATE.roll) * Math.min(1, dt * 8.2);
  } else {
    STATE.boosting = true;
    STATE.pitch = Math.max(-1.2, STATE.pitch - 0.12 * dt);
    STATE.roll += 0.35 * dt;

    STATE.pilotVel.y += (-9.5 - STATE.pilotVel.y) * Math.min(1, dt * 2.2);
    STATE.pilotVel.x *= 0.985;
    STATE.pilotVel.z *= 0.985;
    STATE.pilotPos.x += STATE.pilotVel.x * dt;
    STATE.pilotPos.y += STATE.pilotVel.y * dt;
    STATE.pilotPos.z += STATE.pilotVel.z * dt;
    aircraft.parachuteGroup.setPosition(STATE.pilotPos);
    aircraft.parachuteGroup.setLocalEulerAngles(0, 0, Math.sin(elapsed * 2.5) * 7);
  }

  const diveBonus = Math.max(0, -Math.sin(STATE.pitch)) * (aircraft.getType() === 'jet' ? 54 : 30);
  const targetSpeed = ((STATE.boosting ? spec.boostSpeed : spec.cruiseSpeed) + diveBonus) * TIER.speedMult * UPG.speedMult;
  STATE.speed += (targetSpeed - STATE.speed) * Math.min(1, dt * 3.2);

  if (aircraft.getType() === 'jet' && STATE.speed > 186 && !STATE.machTriggered) {
    STATE.machTriggered = true;
    runStunts++;
    STATE.shake = Math.max(STATE.shake, 1.5);
    sound.playSonicBoom();
    addArcadePoints(1500, 'MACH 1');
    showStuntToast(`${t('stuntMach')} +1,500`);
  } else if (STATE.speed < 150) {
    STATE.machTriggered = false;
  }

  STATE.prevPos.copy(STATE.pos);
  const cosPitch = Math.cos(STATE.pitch);
  const fwdX = -Math.sin(STATE.yaw) * cosPitch;
  const fwdY = Math.sin(STATE.pitch);
  const fwdZ = -Math.cos(STATE.yaw) * cosPitch;
  STATE.pos.x += fwdX * STATE.speed * dt;
  STATE.pos.y += fwdY * STATE.speed * dt;
  STATE.pos.z += fwdZ * STATE.speed * dt;

  if (STATE.pos.length() > 960) {
    const invLen = 1 / STATE.pos.length();
    STATE.yaw = Math.atan2(STATE.pos.x * invLen, STATE.pos.z * invLen);
  }
  if (STATE.pos.y > 380) STATE.pos.y = 380;

  updatePlaneTransform();

  const camMode = CAM_MODES[STATE.camModeIdx];
  const isCockpit = camMode === 'cockpit' && !STATE.ejected;
  aircraft.updateVisuals(dt, STATE.boosting, STATE.speed, true, isCockpit, STATE.roll);

  // Stunt 1: Threading under Slotsbroen Stone Viaduct
  if (STATE.bridgeStuntCooldown > 0) STATE.bridgeStuntCooldown -= rawDt;
  if (
    currentLevel === 1 &&
    STATE.bridgeStuntCooldown <= 0 &&
    STATE.pos.x > 34 && STATE.pos.x < 72 &&
    Math.abs(STATE.pos.z - 5.2) < 6 &&
    STATE.pos.y < castle.deckY - 1.5 &&
    STATE.pos.y > activeTerrainHeight(STATE.pos.x, STATE.pos.z) + 1.5
  ) {
    STATE.bridgeStuntCooldown = 6.0;
    runStunts++;
    sound.playStuntChime();
    addArcadePoints(3000, 'SLOTSBROEN');
    showStuntToast(`${t('stuntBridge')} +3,000`);
  }

  // Stunt 2: Baltic Wave Skimmer
  if (STATE.pos.y < 7.5 && STATE.pos.y > 1.3) {
    STATE.skimTimer += rawDt;
    if (STATE.skimTimer > 1.4 && !STATE.skimAwarded) {
      STATE.skimAwarded = true;
      runStunts++;
      sound.playStuntChime();
      addArcadePoints(1500, 'WAVE SKIM');
      showStuntToast(`${t('stuntSkim')} +1,500`);
    }
    if (Math.random() < 0.55) spawnWaterSplash(new pc.Vec3(STATE.pos.x, 0.4, STATE.pos.z), 2, 0.68);
  } else {
    STATE.skimTimer = 0;
    STATE.skimAwarded = false;
  }

  // Dynamic FOV & Camera Placement
  const targetFov = STATE.boosting ? (aircraft.getType() === 'jet' ? 78 : 70) : 60;
  if (Math.abs(cameraEntity.camera.fov - targetFov) > 0.05) {
    cameraEntity.camera.fov += (targetFov - cameraEntity.camera.fov) * Math.min(1, dt * 5.2);
  }

  if (STATE.ejected) {
    _camTargetPos.set(STATE.pilotPos.x - 10, STATE.pilotPos.y + 4, STATE.pilotPos.z - 10);
    _camLerp.lerp(cameraEntity.getPosition(), _camTargetPos, Math.min(1, rawDt * 4.5));
    cameraEntity.setPosition(_camLerp);
    cameraEntity.lookAt(STATE.pos);
  } else if (isCockpit) {
    const eyeWorld = new pc.Vec3();
    aircraft.root.getWorldTransform().transformPoint(spec.cockpitOffset, eyeWorld);
    cameraEntity.setPosition(eyeWorld);
    cameraEntity.setRotation(aircraft.root.getRotation());
  } else if (camMode === 'wing') {
    const localWing = new pc.Vec3(spec.camDist * 0.45, spec.camHeight * 0.65, spec.camDist * 0.55);
    aircraft.root.getWorldTransform().transformPoint(localWing, _camTargetPos);
    _camTargetPos.y = Math.max(2.0, _camTargetPos.y);
    _camLerp.lerp(cameraEntity.getPosition(), _camTargetPos, Math.min(1, dt * 10));
    cameraEntity.setPosition(_camLerp);
    cameraEntity.lookAt(STATE.pos.x + fwdX * 26, STATE.pos.y + fwdY * 26, STATE.pos.z + fwdZ * 26);
  } else {
    _camTargetPos.set(
      STATE.pos.x - fwdX * spec.camDist,
      Math.max(2.2, STATE.pos.y - fwdY * spec.camDist + spec.camHeight),
      STATE.pos.z - fwdZ * spec.camDist
    );
    _camLerp.lerp(cameraEntity.getPosition(), _camTargetPos, Math.min(1, dt * 9.0));
    if (STATE.boosting) {
      const rumble = aircraft.getType() === 'jet' ? 0.25 : 0.1;
      _camLerp.x += (Math.random() - 0.5) * rumble;
      _camLerp.y += (Math.random() - 0.5) * rumble;
    }
    cameraEntity.setPosition(_camLerp);
    cameraEntity.lookAt(STATE.pos.x + fwdX * 38, STATE.pos.y + fwdY * 38, STATE.pos.z + fwdZ * 38);
  }

  vignetteEl.style.opacity = STATE.boosting ? '0.88' : '0';

  // TRUE 3D HORIZON PROJECTION! Locks 0° cyan line dead onto the real 3D horizon
  const camFwd = cameraEntity.forward;
  const camRight = cameraEntity.right;
  const camUp = cameraEntity.up;
  const camPitchRad = Math.asin(clamp(camFwd.y, -0.995, 0.995));
  const camRollDeg = Math.atan2(camRight.y, camUp.y) * RAD2DEG;
  const vFovRad = cameraEntity.camera.fov * DEG2RAD;
  const viewH = window.visualViewport?.height || window.innerHeight;
  const focalPx = (viewH * 0.5) / Math.tan(vFovRad * 0.5);
  const horizonPx = Math.tan(camPitchRad) * focalPx;

  if (horizonEl) {
    horizonEl.querySelectorAll('[data-deg]').forEach((el) => {
      const deg = Number(el.dataset.deg);
      const offPx = Math.tan(deg * DEG2RAD) * focalPx;
      el.style.top = `calc(50% - ${offPx.toFixed(1)}px)`;
    });
    horizonEl.style.transform = `rotate(${camRollDeg.toFixed(2)}deg) translateY(${horizonPx.toFixed(1)}px)`;
  }

  const pitchDeg = STATE.pitch * RAD2DEG;
  const pRead = document.getElementById('pitch-readout');
  if (pRead) pRead.textContent = `${pitchDeg >= 0 ? '+' : ''}${Math.round(pitchDeg)}°`;

  const dmgVig = document.getElementById('damage-vignette');
  if (dmgVig && damageFlashAlpha > 0.01) {
    damageFlashAlpha = Math.max(0, damageFlashAlpha - rawDt * 2.4);
    dmgVig.style.opacity = damageFlashAlpha.toFixed(2);
  }

  const speedNorm = clamp((STATE.speed - 48) / 150, 0, 1);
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
    if (flareCooldown === 0) {
      document.getElementById('btn-flare-desk')?.classList.remove('cooling');
      document.getElementById('btn-flare-touch')?.classList.remove('cooling');
    }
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
    if (comboTimer <= 0) {
      comboCount = 0;
      document.getElementById('badge-combo')?.classList.add('hidden');
    }
  }
  checkCollisions();
}

function updateFX(dt, rawDt) {
  if (STATE.flashAlpha > 0.005) {
    STATE.flashAlpha *= Math.pow(0.015, rawDt);
    flashEl.style.opacity = String(STATE.flashAlpha.toFixed(3));
  } else if (STATE.flashAlpha > 0) {
    STATE.flashAlpha = 0;
    flashEl.style.opacity = '0';
  }

  if (blastLightEntity.light.intensity > 0.1) {
    blastLightEntity.light.intensity *= Math.pow(0.06, dt);
  } else {
    blastLightEntity.light.intensity = 0;
  }

  for (const fire of activeFires) {
    fire.age += rawDt;
    if (fire.age > 35) continue;
    fire.timer += rawDt;
    if (fire.timer > 0.22) {
      fire.timer = 0;
      const isEmber = Math.random() < 0.28;
      const p = new pc.Vec3(
        fire.pos.x + (Math.random() - 0.5) * 11,
        fire.pos.y + 2.0,
        fire.pos.z + (Math.random() - 0.5) * 11
      );
      makeBillboardParticle(
        p, 9 + Math.random() * 8,
        isEmber ? hexColor(0xf97316) : new pc.Color(0.15, 0.14, 0.13),
        isEmber ? 0.72 : 0.65, isEmber,
        new pc.Vec3((Math.random() - 0.5) * 4.5, 9 + Math.random() * 6.5, (Math.random() - 0.5) * 4.5),
        2.3, 0.985, 7.5, 3.4 + Math.random() * 1.6, 'smoke'
      );
    }
  }

  for (let i = shockwaves.length - 1; i >= 0; i--) {
    const s = shockwaves[i];
    s.age += dt;
    const p = s.age / s.maxAge;
    if (p >= 1) {
      s.entity.destroy();
      shockwaves.splice(i, 1);
      continue;
    }
    const sc = 2 + Math.pow(p, 0.52) * s.maxScale;
    s.entity.setLocalScale(sc, 1, sc);
    s.mat.opacity = (1 - p) * 0.9;
    s.mat.update();
  }

  const camPos = cameraEntity.getPosition();
  for (let i = fxParticles.length - 1; i >= 0; i--) {
    const p = fxParticles[i];
    p.age += dt;
    const frac = p.age / p.maxAge;
    if (frac >= 1) {
      p.entity.destroy();
      fxParticles.splice(i, 1);
      continue;
    }
    p.vel.y += p.gravity * dt;
    const dFactor = Math.pow(p.drag, dt * 60);
    p.vel.x *= dFactor; p.vel.y *= dFactor; p.vel.z *= dFactor;
    p.pos.x += p.vel.x * dt; p.pos.y += p.vel.y * dt; p.pos.z += p.vel.z * dt;
    p.entity.setLocalPosition(p.pos.x, p.pos.y, p.pos.z);

    if (p.grow > 0) {
      p.scale += p.grow * dt;
      if (p.billboard) p.entity.setLocalScale(p.scale, p.scale, 1);
      else p.entity.setLocalScale(p.scale, p.scale, p.scale);
    }
    if (p.billboard) {
      p.entity.lookAt(camPos);
      p.entity.rotateLocal(0, 180, 0);
    }

    p.mat.opacity = Math.max(0, (1 - frac) * (p.type === 'smoke' ? 0.72 : p.type === 'core' ? 0.82 : 0.92));
    if (p.type === 'fire') {
      if (frac > 0.28) {
        p.mat.diffuse.lerp(p.mat.diffuse, _fireColorCool, Math.min(1, dt * 3.8));
        p.mat.emissive.lerp(p.mat.emissive, _fireColorCool, Math.min(1, dt * 3.8));
      }
      if (frac > 0.62) {
        p.mat.diffuse.lerp(p.mat.diffuse, _fireColorChar, Math.min(1, dt * 4.5));
        p.mat.emissive.lerp(p.mat.emissive, _fireColorChar, Math.min(1, dt * 4.5));
      }
    } else if (p.type === 'flare') {
      p.smokeTick = (p.smokeTick || 0) + dt;
      if (p.smokeTick > 0.09 && fxParticles.length < MAX_FX_PARTICLES) {
        p.smokeTick = 0;
        makeBillboardParticle(
          p.pos, 2.2, hexColor(0xf8fafc), 0.58, false,
          new pc.Vec3((Math.random() - 0.5) * 2, 1.8, (Math.random() - 0.5) * 2),
          0.8, 0.96, 4.0, 0.85, 'smoke'
        );
      }
    }
    p.mat.update();
  }

  for (const w of wreckageMeshes) {
    w.vel.y -= 29 * dt;
    w.pos.x += w.vel.x * dt; w.pos.y += w.vel.y * dt; w.pos.z += w.vel.z * dt;
    w.entity.rotateLocal(w.angVel.x * dt, w.angVel.y * dt, w.angVel.z * dt);
    const gy = activeTerrainHeight(w.pos.x, w.pos.z);
    if (w.pos.y < gy + 0.6) {
      w.pos.y = gy + 0.6;
      w.vel.y *= -0.34;
      w.vel.x *= 0.64;
      w.vel.z *= 0.64;
      w.angVel.scale(0.58);
    }
    w.entity.setLocalPosition(w.pos.x, w.pos.y, w.pos.z);
  }
}

// ============================================================================
// PlayCanvas Frame Update Hook
// ============================================================================
app.on('update', (rawDelta) => {
  const rawDt = Math.min(0.05, rawDelta);
  elapsed += rawDt;

  const wantsSlomo = STATE.mode === 'flying' && (keys.KeyT || STATE.manualSlomo);
  if (wantsSlomo) {
    STATE.timeScale += (0.28 - STATE.timeScale) * Math.min(1, rawDt * 8);
  } else if (STATE.timeScale < 1) {
    STATE.timeScale = Math.min(1, STATE.timeScale + rawDt * 0.95);
  }
  const dt = rawDt * STATE.timeScale;

  world.update(elapsed, rawDt, STATE.mode === 'flying' ? STATE.pos : TARGET_KEEP);

  if (STATE.mode === 'menu') {
    const swoop = Math.sin(elapsed * 0.55);
    if (currentLevel === 3) {
      const px = -78 + swoop * 8;
      const py = 64 + Math.sin(elapsed * 0.9) * 2.2;
      const pz = 84 - Math.cos(elapsed * 0.55) * 6;
      aircraft.root.setPosition(px, py, pz);
      setYXZRotation(aircraft.root, -0.06, -0.78 + swoop * 0.08, -0.25 + swoop * 0.12);
      aircraft.updateVisuals(rawDt, true, 120, true, false);
      aircraft.resetTrails();
      cameraEntity.setPosition(px - 18, py + 5, pz + 20);
      cameraEntity.lookAt(0, 48, 0);
    } else if (currentLevel === 2) {
      const px = 42 + swoop * 6;
      const py = 42 + Math.sin(elapsed * 0.9) * 1.8;
      const pz = -56 - Math.cos(elapsed * 0.55) * 4;
      aircraft.root.setPosition(px, py, pz);
      setYXZRotation(aircraft.root, -0.08, 0.65 + swoop * 0.08, 0.28 + swoop * 0.14);
      aircraft.updateVisuals(rawDt, true, 120, true, false);
      aircraft.resetTrails();
      cameraEntity.setPosition(px + 18, py + 5.5, pz - 18);
      cameraEntity.lookAt(-18, 12, -8);
    } else {
      const px = -58 + swoop * 6;
      const py = 97 + Math.sin(elapsed * 0.9) * 1.8;
      const pz = -64 - Math.cos(elapsed * 0.55) * 4;
      aircraft.root.setPosition(px, py, pz);
      setYXZRotation(aircraft.root, -0.08, -2.25 + swoop * 0.08, -0.32 + swoop * 0.14);
      aircraft.updateVisuals(rawDt, true, 120, true, false);
      aircraft.resetTrails();
      cameraEntity.setPosition(px - 15, py + 4.2, pz - 19);
      cameraEntity.lookAt(4, 75, 0);
    }
    sound.updateFlight(0, false, false, aircraft.getType(), 100);
  } else if (STATE.mode === 'preflight') {
    let walkX = 0, walkY = 0;
    if (keys.KeyA || keys.ArrowLeft) walkX -= 1;
    if (keys.KeyD || keys.ArrowRight) walkX += 1;
    if (keys.KeyW || keys.ArrowUp) walkY += 1;
    if (keys.KeyS || keys.ArrowDown) walkY -= 1;
    if (Math.abs(touchInput.x) > 0.04) walkX = clamp(touchInput.x * 1.9, -1, 1);
    if (Math.abs(touchInput.y) > 0.04) walkY = clamp(-touchInput.y * 1.9, -1, 1);

    runway.update(
      rawDt,
      elapsed,
      walkX,
      walkY,
      aircraft,
      cameraEntity,
      (isRoar) => {
        if (isRoar) {
          sound.playLaunchRoar();
          const pr = document.getElementById('pf-prompt');
          if (pr) pr.textContent = '🔥 Fuld gas — letter!';
        } else {
          sound.playMissileLaunch();
        }
      },
      (handoff) => finishTakeoffToFlight(handoff)
    );
    if (runway.state.phase === 'walk') {
      document.getElementById('btn-pf-board')?.classList.toggle('hidden', !runway.state.canBoard);
    }
    sound.updateFlight(runway.state.phase === 'takeoff' ? 0.65 : 0.08, runway.state.phase === 'takeoff', true, aircraft.getType(), 80);
  } else if (STATE.mode === 'flying') {
    updateFlying(dt, rawDt);
    updateMissiles(dt);
    updateBombs(dt);
    updatePendingKegs(dt);
  } else if (STATE.mode === 'crashed') {
    STATE.crashTime += rawDt;
    updateMissiles(dt);
    updateBombs(dt);
    updatePendingKegs(dt);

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

    _camTargetPos.set(
      STATE.crashOrigin.x + Math.sin(orbitAngle) * orbitDist,
      Math.max(5, STATE.crashOrigin.y + orbitH),
      STATE.crashOrigin.z + Math.cos(orbitAngle) * orbitDist
    );
    _camLerp.lerp(cameraEntity.getPosition(), _camTargetPos, Math.min(1, rawDt * 2.8));

    if (STATE.shake > 0.02) {
      _camLerp.x += (Math.random() - 0.5) * STATE.shake;
      _camLerp.y += (Math.random() - 0.5) * STATE.shake;
      _camLerp.z += (Math.random() - 0.5) * STATE.shake;
      STATE.shake *= Math.pow(0.12, rawDt);
    }

    cameraEntity.setPosition(_camLerp);
    cameraEntity.lookAt(STATE.crashOrigin.x, STATE.crashOrigin.y + 4, STATE.crashOrigin.z);

    if (!STATE.resultShown && STATE.crashTime > 1.75) {
      STATE.resultShown = true;
      showResultOverlay();
    }
  }

  let playerVel = null;
  if (STATE.mode === 'flying') {
    const cp = Math.cos(STATE.pitch);
    playerVel = new pc.Vec3(
      -Math.sin(STATE.yaw) * cp * STATE.speed,
      Math.sin(STATE.pitch) * STATE.speed,
      -Math.cos(STATE.yaw) * cp * STATE.speed
    );
  }
  castle.updatePhysics(
    dt,
    elapsed,
    (pos) => spawnWaterSplash(pos, 5, 0.75),
    STATE.mode === 'flying' ? STATE.pos : null,
    (hitPos) => onPlayerDamage(hitPos, Math.round(TIER.flakDmg * 1.35), 'KLIPPEBLOK'),
    playerVel
  );
  extras.update(
    dt,
    elapsed,
    STATE.mode === 'flying' ? STATE.pos : null,
    STATE.mode === 'flying',
    (hitPos) => onPlayerDamage(hitPos, TIER.flakDmg, 'FLAK'),
    playerVel
  );
  updateFX(dt, rawDt);

  // Subtle dynamic CameraFrame fringing & vignette modulation during Mach boost / shockwaves
  if (cameraFrame) {
    const targetFringe = STATE.shake > 0.1
      ? Math.min(9.0, 2.0 + STATE.shake * 2.0)
      : STATE.mode === 'flying' && STATE.boosting ? 4.5 : 1.5;
    cameraFrame.fringing.intensity += (targetFringe - cameraFrame.fringing.intensity) * Math.min(1, rawDt * 8);
    cameraFrame.vignette.intensity = STATE.mode === 'flying' && STATE.boosting ? 0.34 : 0.22;
    cameraFrame.update();
  }
});

// Responsive Viewport Handling (Portrait & Landscape!)
function handleViewportResize() {
  const w = window.visualViewport?.width || window.innerWidth;
  const h = window.visualViewport?.height || window.innerHeight;
  app.resizeCanvas(w, h);
  if (STATE.mode === 'menu') {
    cameraEntity.camera.fov = w < h ? 76 : 56;
  }
}

window.addEventListener('resize', handleViewportResize);
window.addEventListener('orientationchange', () => setTimeout(handleViewportResize, 120));
window.visualViewport?.addEventListener('resize', handleViewportResize);
handleViewportResize();
