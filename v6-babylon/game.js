import * as BABYLON from '@babylonjs/core';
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
import { createWorld, getTerrainHeight } from './world.js?v=22';
import { createHammershus } from './castle.js?v=22';
import { createFolkemodet, getFolkemodetTerrainHeight } from './folkemodet.js?v=22';
import { createKrollebolleBoss, getBossTerrainHeight } from './krollebolle.js?v=22';
import { createBornholmExtras } from './extras.js?v=22';
import { createRunwayPreFlight } from './runway.js?v=22';
import { createAircraftManager } from './aircraft.js?v=22';
import { createSmokeFireTexture } from './pbr.js?v=22';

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

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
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
// Babylon.js WebGPU (with seamless WebGL2 fallback) + ACES + DefaultPipeline
// ============================================================================
const canvas = document.getElementById('scene');

async function createBabylonEngine() {
  let eng = null;
  let backend = 'webgl2';
  try {
    if (await BABYLON.WebGPUEngine.IsSupportedAsync) {
      const wgpu = new BABYLON.WebGPUEngine(canvas, {
        antialias: false,
        adaptToDeviceRatio: false,
        powerPreference: 'high-performance',
      });
      await wgpu.initAsync();
      eng = wgpu;
      backend = 'webgpu';
    }
  } catch {
    eng = null;
  }

  if (!eng) {
    eng = new BABYLON.Engine(
      canvas,
      false,
      { preserveDrawingBuffer: false, stencil: true, powerPreference: 'high-performance' },
      false
    );
    backend = 'webgl2';
  }

  const maxDPR = Math.min(window.devicePixelRatio || 1, 2);
  eng.setHardwareScalingLevel(1 / maxDPR);
  return { engine: eng, backend };
}

async function boot() {
  const { engine, backend } = await createBabylonEngine();
  const scene = new BABYLON.Scene(engine);
  scene.useRightHandedSystem = true;
  scene.autoClear = false;
  scene.autoClearDepthAndStencil = true;

  // ACES Filmic Tone Mapping
  scene.imageProcessingConfiguration.toneMappingEnabled = true;
  scene.imageProcessingConfiguration.toneMappingType = BABYLON.ImageProcessingConfiguration.TONEMAPPING_ACES;
  scene.imageProcessingConfiguration.exposure = 1.06;
  scene.imageProcessingConfiguration.contrast = 1.07;

  const camera = new BABYLON.FreeCamera('mainCam', new BABYLON.Vector3(-73, 101, -83), scene);
  camera.minZ = 0.4;
  camera.maxZ = 2900;
  camera.fov = BABYLON.Tools.ToRadians(60);
  camera.inputs.clear();

  // DefaultRenderingPipeline: Half-Res Bloom, Sharpen, FXAA, Low Chromatic Aberration, Vignette
  const pipeline = new BABYLON.DefaultRenderingPipeline('defaultPipeline', true, scene, [camera]);
  pipeline.fxaaEnabled = true;
  pipeline.bloomEnabled = true;
  pipeline.bloomScale = 0.5;
  pipeline.bloomThreshold = 0.92;
  pipeline.bloomWeight = 0.32;
  pipeline.bloomKernel = 48;
  pipeline.sharpenEnabled = true;
  pipeline.sharpen.edgeAmount = 0.30;
  pipeline.sharpen.colorAmount = 1.0;
  pipeline.chromaticAberrationEnabled = true;
  pipeline.chromaticAberration.aberrationAmount = 4;
  pipeline.chromaticAberration.radialIntensity = 0.85;
  pipeline.imageProcessingEnabled = true;
  pipeline.imageProcessing.toneMappingEnabled = true;
  pipeline.imageProcessing.toneMappingType = BABYLON.ImageProcessingConfiguration.TONEMAPPING_ACES;
  pipeline.imageProcessing.exposure = 1.06;
  pipeline.imageProcessing.contrast = 1.07;
  pipeline.imageProcessing.vignetteEnabled = true;
  pipeline.imageProcessing.vignetteWeight = 1.5;
  pipeline.imageProcessing.vignetteStretch = 0.5;
  pipeline.imageProcessing.vignetteColor = new BABYLON.Color4(0.03, 0.06, 0.12, 0);

  // Lazy-load Babylon Inspector on Shift+I
  let inspectorLoading = false;
  function toggleInspector() {
    if (scene.debugLayer && scene.debugLayer.isVisible()) {
      scene.debugLayer.hide();
      return;
    }
    if (window.INSPECTOR || window.BABYLON?.Inspector) {
      scene.debugLayer.show({ embedMode: false });
      return;
    }
    if (inspectorLoading) return;
    inspectorLoading = true;
    window.BABYLON = BABYLON;
    const s = document.createElement('script');
    s.src = 'https://cdn.babylonjs.com/inspector/babylon.inspector.bundle.js';
    s.onload = () => {
      inspectorLoading = false;
      scene.debugLayer.show({ embedMode: false });
    };
    s.onerror = () => {
      inspectorLoading = false;
    };
    document.head.appendChild(s);
  }

  // Build World, 3 Maps, Extras, Runway, Aircraft & Sound
  const world = createWorld(scene, engine, camera);
  const shadowGen = world.shadowGenerator;
  const hammershusMap = createHammershus(scene, shadowGen);
  const folkemodetMap = createFolkemodet(scene, shadowGen);
  const krollebolleMap = createKrollebolleBoss(scene, shadowGen);
  const extras = createBornholmExtras(scene);
  const runway = createRunwayPreFlight(scene);
  const aircraft = createAircraftManager(scene, shadowGen);
  const sound = new SoundEngine();

  ['pointerdown', 'touchstart', 'touchend', 'keydown', 'click'].forEach((evt) => {
    window.addEventListener(evt, () => sound.init(), { passive: true });
  });

  const smokeFireTex = createSmokeFireTexture(scene);
  const blastLight = new BABYLON.PointLight('blastLight', new BABYLON.Vector3(0, 80, 0), scene);
  blastLight.diffuse = BABYLON.Color3.FromHexString('#ff7b29');
  blastLight.range = 310;
  blastLight.intensity = 0;

  // Helpers for 3D -> CSS screen projection
  function projectToScreen(worldPos) {
    const vw = window.visualViewport?.width || window.innerWidth;
    const vh = window.visualViewport?.height || window.innerHeight;
    const camFwd = camera.getForwardRay(1).direction;
    const toPt = worldPos.subtract(camera.position);
    const inFront = BABYLON.Vector3.Dot(toPt, camFwd) > 0.1;
    const vp = new BABYLON.Viewport(0, 0, vw, vh);
    const p = BABYLON.Vector3.Project(worldPos, BABYLON.Matrix.Identity(), scene.getTransformMatrix(), vp);
    return { x: p.x, y: p.y, inFront: inFront && p.z >= 0 && p.z <= 1, vw, vh };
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
    const proj = projectToScreen(worldPos);
    if (!proj.inFront) return;
    if (proj.x < 16 || proj.x > proj.vw - 16 || proj.y < 56 || proj.y > proj.vh - 70) return;
    while (layer.children.length >= 6) layer.firstElementChild.remove();
    const el = document.createElement('div');
    el.className = `fx-pop${kind ? ' ' + kind : ''}`;
    el.textContent = text;
    el.style.left = `${proj.x.toFixed(0)}px`;
    el.style.top = `${proj.y.toFixed(0)}px`;
    layer.appendChild(el);
    setTimeout(() => el.remove(), 960);
  }

  // ============================================================================
  // Level, Progression, Ladder Tier & Weapons State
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
    pos: new BABYLON.Vector3(),
    prevPos: new BABYLON.Vector3(),
    yaw: 0,
    pitch: 0,
    roll: 0,
    speed: 105,
    boosting: false,
    autoDive: false,
    manualSlomo: false,
    ejected: false,
    pilotPos: new BABYLON.Vector3(),
    pilotVel: new BABYLON.Vector3(),
    machTriggered: false,
    bridgeStuntCooldown: 0,
    skimTimer: 0,
    skimAwarded: false,
    crashTime: 0,
    crashOrigin: new BABYLON.Vector3(),
    crashKind: 'castle',
    hitZone: 'keep',
    secondaryBoomPending: false,
    secondaryBoomPos: new BABYLON.Vector3(),
    shake: 0,
    flashAlpha: 0,
    timeScale: 1,
    resultShown: false,
    lastImpactSpeed: 0,
    orbitYawOffset: 0,
    orbitPitchOffset: 0,
    invertY: (localStorage.getItem('hammershus_invertY') ?? 'true') === 'true',
  };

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

  function triggerFlakIfReady() {
    if (extras.activateFlak()) {
      document.getElementById('badge-flak')?.classList.remove('hidden');
      showStuntToast('⚠️ ADVARSEL: ANTILUFTSKYTS AKTIVERET!');
    }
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

  function selectLevel(lvl, restartIfFlying = false) {
    currentLevel = lvl === 3 ? 3 : lvl === 2 ? 2 : 1;
    world.landGroup.setEnabled(currentLevel === 1);
    world.sea.mat.setFloat('uFoamMask', currentLevel === 1 ? 1.0 : 0.0);
    hammershusMap.root.setEnabled(currentLevel === 1);
    folkemodetMap.root.setEnabled(currentLevel === 2);
    krollebolleMap.root.setEnabled(currentLevel === 3);
    castle = currentLevel === 3 ? krollebolleMap : currentLevel === 2 ? folkemodetMap : hammershusMap;
    START_POS = castle.startPos.clone();
    TARGET_KEEP = castle.defaultTarget.clone();
    nextLevelUnlockedToast = false;
    extras.resetAll(currentLevel, activeTerrainHeight, TIER);

    if (currentLevel === 3) world.applyWeather('storm');
    else world.applyWeather('golden');

    document.querySelectorAll('.map-card').forEach((b) => b.classList.toggle('active', Number(b.dataset.level) === currentLevel));
    const stTitle = document.getElementById('start-title');
    if (stTitle) {
      stTitle.innerHTML = currentLevel === 3
        ? 'Krøllebølle <span>BOSS</span>'
        : currentLevel === 2
          ? 'Folkemødet <span>Allinge</span>'
          : 'Hammershus <span>3D</span>';
    }
    document.getElementById('btn-next-level-hud')?.classList.add('hidden');
    document.getElementById('boss-bar')?.classList.toggle('hidden', currentLevel !== 3 || STATE.mode === 'menu');

    if (restartIfFlying && STATE.mode !== 'menu') {
      resetFlight(true);
    }
  }

  // ============================================================================
  // Weapons, FX Particle Pool (Capped at 150!), Shockwaves & Wreckage
  // ============================================================================
  const missiles = [];
  const bombs = [];
  const pendingKegs = [];
  const fxParticles = [];
  const wreckageMeshes = [];
  const shockwaves = [];
  const activeFires = [];

  const MAX_FX_PARTICLES = 150;

  const missileBodyMat = new BABYLON.PBRMaterial('missileMat', scene);
  missileBodyMat.albedoColor = BABYLON.Color3.FromHexString('#f8fafc');
  missileBodyMat.metallic = 0.6; missileBodyMat.roughness = 0.3;
  const missileFlameMat = new BABYLON.StandardMaterial('missileFlameMat', scene);
  missileFlameMat.disableLighting = true;
  missileFlameMat.emissiveColor = new BABYLON.Color3(1.8, 0.85, 0.15);

  const bombMat = new BABYLON.PBRMaterial('bombMat', scene);
  bombMat.albedoColor = BABYLON.Color3.FromHexString('#262626');
  bombMat.metallic = 0.7; bombMat.roughness = 0.35;
  bombMat.emissiveColor = BABYLON.Color3.FromHexString('#991b1b'); bombMat.emissiveIntensity = 0.5;

  let missileCooldown = 0;
  let missileSide = 0;
  let carpetCooldown = 0;
  let flareCooldown = 0;
  let lockedTarget = { pos: new BABYLON.Vector3(-2, 86, -3), label: 'MANTELTÅRNET', isKeg: false };
  let lastLockedLabel = '';

  function trimFXPool(reserve = 0) {
    while (fxParticles.length > MAX_FX_PARTICLES - reserve) {
      const old = fxParticles.shift();
      if (old) {
        old.mesh.dispose();
        if (old.ownMat && old.mat) old.mat.dispose();
      }
    }
  }

  function makeBillboardFX(pos, size, color3, alpha, additive = false) {
    const mat = new BABYLON.StandardMaterial(`fxM_${Math.random()}`, scene);
    mat.disableLighting = true;
    mat.diffuseTexture = smokeFireTex;
    mat.useAlphaFromDiffuseTexture = true;
    mat.emissiveColor = color3;
    mat.alpha = alpha;
    mat.alphaMode = additive ? BABYLON.Constants.ALPHA_ADD : BABYLON.Constants.ALPHA_COMBINE;
    mat.backFaceCulling = false;
    mat.disableDepthWrite = true;

    const plane = BABYLON.MeshBuilder.CreatePlane('fxP', { size: 1 }, scene);
    plane.billboardMode = BABYLON.Mesh.BILLBOARDMODE_ALL;
    plane.position.copyFrom(pos);
    plane.scaling.set(size, size, size);
    plane.material = mat;
    plane.isPickable = false;
    return { mesh: plane, mat, ownMat: true };
  }

  function deployFlares() {
    if (STATE.mode !== 'flying' || STATE.ejected || flareCooldown > 0) return;
    sound.init();
    flareCooldown = UPG.flareCooldown;
    document.getElementById('btn-flare-desk')?.classList.add('cooling');
    document.getElementById('btn-flare-touch')?.classList.add('cooling');
    sound.playFlarePop();

    const cosP = Math.cos(STATE.pitch);
    const fwd = new BABYLON.Vector3(-Math.sin(STATE.yaw) * cosP, Math.sin(STATE.pitch), -Math.cos(STATE.yaw) * cosP);
    const right = new BABYLON.Vector3(Math.cos(STATE.yaw), 0, -Math.sin(STATE.yaw));

    trimFXPool(10);
    for (let i = 0; i < 8; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const mat = new BABYLON.StandardMaterial(`flareM_${i}_${Date.now()}`, scene);
      mat.disableLighting = true;
      mat.emissiveColor = new BABYLON.Color3(2.4, 1.9, 0.85);
      mat.alpha = 1;
      const fm = BABYLON.MeshBuilder.CreateSphere('flareSp', { diameter: 0.72, segments: 6 }, scene);
      fm.material = mat;
      fm.isPickable = false;
      const sp = STATE.pos.add(fwd.scale(-3.5 - i * 0.4)).add(right.scale(side * 1.4));
      fm.position.copyFrom(sp);
      const vel = fwd.scale(STATE.speed * 0.25)
        .add(right.scale(side * (16 + Math.random() * 14)))
        .add(new BABYLON.Vector3((Math.random() - 0.5) * 6, -6 - Math.random() * 8, (Math.random() - 0.5) * 6));
      fxParticles.push({
        mesh: fm, mat, ownMat: true, vel, gravity: -16, drag: 0.965, grow: 0,
        age: 0, maxAge: 1.85 + Math.random() * 0.45, type: 'flare', smokeTick: 0,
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
      spawnScorePopup(STATE.pos.add(fwd.scale(18)), `✨ FLARE DEFLECT +${pts}`, 'bonus');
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
    const fwd = new BABYLON.Vector3(-Math.sin(STATE.yaw) * cosPitch, Math.sin(STATE.pitch), -Math.cos(STATE.yaw) * cosPitch);
    for (let n = 0; n < count; n++) {
      setTimeout(() => {
        if (STATE.mode !== 'flying') return;
        const m = BABYLON.MeshBuilder.CreateSphere(`bomb_${Date.now()}_${n}`, { diameter: 0.85, segments: 6 }, scene);
        m.scaling.set(0.85, 0.85, 1.8);
        m.material = bombMat;
        m.isPickable = false;
        const sp = STATE.pos.add(new BABYLON.Vector3((Math.random() - 0.5) * 3.5, -2.5, (Math.random() - 0.5) * 3.5));
        m.position.copyFrom(sp);
        bombs.push({
          mesh: m,
          pos: sp,
          vel: fwd.scale(STATE.speed * 0.92).add(new BABYLON.Vector3((Math.random() - 0.5) * 8, -14, (Math.random() - 0.5) * 8)),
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
      b.pos.addInPlaceFromFloats(b.vel.x * dt, b.vel.y * dt, b.vel.z * dt);
      b.mesh.position.copyFrom(b.pos);
      b.mesh.lookAt(b.pos.add(b.vel));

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
          spawnExplosion(new BABYLON.Vector3(b.pos.x, 0.5, b.pos.z), 90, 0.9, true, false, true);
          sound.playSplash();
        }
        b.mesh.dispose();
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
    aircraft.root.computeWorldMatrix(true);
    const spawnPos = BABYLON.Vector3.TransformCoordinates(spec.missileMounts[missileSide], aircraft.root.getWorldMatrix());

    const cosPitch = Math.cos(STATE.pitch);
    const forward = new BABYLON.Vector3(
      -Math.sin(STATE.yaw) * cosPitch,
      Math.sin(STATE.pitch),
      -Math.cos(STATE.yaw) * cosPitch
    );

    const g = new BABYLON.TransformNode(`mis_${Date.now()}`, scene);
    const body = BABYLON.MeshBuilder.CreateCylinder('misB', { diameterTop: 0.28, diameterBottom: 0.32, height: 2.2, tessellation: 8 }, scene);
    body.rotation.x = Math.PI / 2; body.material = missileBodyMat; body.parent = g; body.isPickable = false;
    const flame = BABYLON.MeshBuilder.CreateSphere('misF', { diameter: 0.64, segments: 6 }, scene);
    flame.position.z = 1.25; flame.material = missileFlameMat; flame.parent = g; flame.isPickable = false;
    g.position.copyFrom(spawnPos);
    g.rotationQuaternion = aircraft.root.rotationQuaternion.clone();

    missiles.push({
      mesh: g,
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
    const cnt = Math.min(count, 24);
    trimFXPool(cnt);
    for (let i = 0; i < cnt; i++) {
      const fx = makeBillboardFX(
        new BABYLON.Vector3(origin.x + (Math.random() - 0.5) * 4 * scaleMult, 0.8, origin.z + (Math.random() - 0.5) * 4 * scaleMult),
        (2.4 + Math.random() * 3.8) * scaleMult,
        i % 3 === 0 ? new BABYLON.Color3(0.88, 0.95, 1.0) : new BABYLON.Color3(1, 1, 1),
        0.82,
        false
      );
      const angle = Math.random() * Math.PI * 2;
      const spread = (5 + Math.random() * 19) * scaleMult;
      fxParticles.push({
        ...fx,
        vel: new BABYLON.Vector3(Math.cos(angle) * spread, (12 + Math.random() * 24) * scaleMult, Math.sin(angle) * spread),
        gravity: -28,
        drag: 0.985,
        grow: 3.4 * scaleMult,
        age: 0,
        maxAge: 1.0 + Math.random() * 0.8,
        type: 'splash',
      });
    }
  }

  function spawnExplosion(origin, impactSpeed, blastMult = 1.0, isWater = false, isSecondary = false, isMissile = false) {
    const power =
      Math.min(2.1, Math.max(0.75, (impactSpeed / 65) * blastMult)) *
      (isMissile ? 0.52 : isSecondary ? 0.68 : 1.0);

    if (isWater) {
      spawnWaterSplash(origin, isMissile ? 14 : 26, isMissile ? 0.95 : 1.35);
      return;
    }

    blastLight.position.set(origin.x, origin.y + 8, origin.z);
    blastLight.intensity = Math.max(blastLight.intensity, 36 * power);

    const ringMat = new BABYLON.StandardMaterial(`swM_${Date.now()}`, scene);
    ringMat.disableLighting = true; ringMat.emissiveColor = BABYLON.Color3.FromHexString('#ffd79a');
    ringMat.alpha = 0.92; ringMat.backFaceCulling = false; ringMat.disableDepthWrite = true;
    const ring = BABYLON.MeshBuilder.CreateTorus('swRing', { diameter: 2.0, thickness: 0.28, tessellation: 32 }, scene);
    ring.position.copyFrom(origin);
    ring.scaling.set(1, 1, 1);
    ring.material = ringMat; ring.isPickable = false;
    shockwaves.push({ mesh: ring, mat: ringMat, age: 0, maxAge: isMissile ? 0.55 : 0.85, maxScale: 38 * power });

    const coreCount = Math.max(2, Math.round((isMissile ? 2 : isSecondary ? 3 : 4) * Math.min(1.2, power)));
    const fireCount = Math.round((isMissile ? 7 : isSecondary ? 10 : 16) * Math.min(1.25, power));
    const smokeCount = Math.round((isMissile ? 6 : isSecondary ? 10 : 16) * Math.min(1.25, power));
    const sparkCount = isMissile ? 8 : isSecondary ? 12 : 20;

    trimFXPool(coreCount + fireCount + smokeCount + sparkCount);

    // 1. Brief incandescent core flash (tight count so bloom glows without whiteout!)
    for (let i = 0; i < coreCount; i++) {
      const fx = makeBillboardFX(
        origin.add(new BABYLON.Vector3((Math.random() - 0.5) * 4 * power, (Math.random() - 0.2) * 3.5 * power, (Math.random() - 0.5) * 4 * power)),
        (8 + Math.random() * 6) * Math.sqrt(power),
        new BABYLON.Color3(1.55, 1.0, 0.42),
        0.78,
        true
      );
      fxParticles.push({
        ...fx,
        vel: new BABYLON.Vector3((Math.random() - 0.5) * 14, 6 + Math.random() * 12, (Math.random() - 0.5) * 14),
        gravity: 3.5, drag: 0.93, grow: 10.0, age: 0, maxAge: 0.34 + Math.random() * 0.2, type: 'core',
      });
    }

    // 2. Saturated molten-orange & crimson fireball billboards (Normal/Alpha-blended!)
    for (let i = 0; i < fireCount; i++) {
      const fx = makeBillboardFX(
        origin.add(new BABYLON.Vector3((Math.random() - 0.5) * 8 * power, (Math.random() - 0.2) * 6 * power, (Math.random() - 0.5) * 8 * power)),
        (9 + Math.random() * 9) * Math.sqrt(power),
        i % 3 === 0 ? new BABYLON.Color3(1.38, 0.56, 0.1) : new BABYLON.Color3(1.18, 0.28, 0.05),
        0.92,
        false
      );
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.random() * Math.PI * 0.78;
      const spd = 14 + Math.random() * 28 * power;
      fxParticles.push({
        ...fx,
        vel: new BABYLON.Vector3(Math.sin(phi) * Math.cos(theta) * spd, Math.cos(phi) * spd + 10, Math.sin(phi) * Math.sin(theta) * spd),
        gravity: 4.5, drag: 0.955, grow: 9.0, age: 0, maxAge: 1.05 + Math.random() * 0.85, type: 'fire',
      });
    }

    // 3. Dark charcoal soot smoke plumes (Normal/Alpha-blended!)
    for (let i = 0; i < smokeCount; i++) {
      const shade = 0.08 + Math.random() * 0.09;
      const fx = makeBillboardFX(
        origin.add(new BABYLON.Vector3((Math.random() - 0.5) * 10 * power, (Math.random() - 0.1) * 7 * power, (Math.random() - 0.5) * 10 * power)),
        (11 + Math.random() * 12) * Math.sqrt(power),
        new BABYLON.Color3(shade, shade * 0.95, shade * 0.92),
        0.78,
        false
      );
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.random() * Math.PI * 0.82;
      const spd = 10 + Math.random() * 24 * power;
      fxParticles.push({
        ...fx,
        vel: new BABYLON.Vector3(Math.sin(phi) * Math.cos(theta) * spd, Math.cos(phi) * spd + 14, Math.sin(phi) * Math.sin(theta) * spd),
        gravity: 6.0, drag: 0.962, grow: 11.5, age: 0, maxAge: 3.6 + Math.random() * 2.0, type: 'smoke',
      });
    }

    // 4. Glowing sparks
    for (let i = 0; i < sparkCount; i++) {
      const mat = new BABYLON.StandardMaterial(`spM_${i}_${Date.now()}`, scene);
      mat.disableLighting = true;
      mat.emissiveColor = i % 2 === 0 ? new BABYLON.Color3(2.2, 1.6, 0.4) : new BABYLON.Color3(1.9, 0.65, 0.1);
      mat.alpha = 1;
      const m = BABYLON.MeshBuilder.CreateBox('sparkB', { size: 0.55 }, scene);
      m.position.copyFrom(origin);
      m.material = mat;
      m.isPickable = false;
      const theta = Math.random() * Math.PI * 2;
      const spd = 26 + Math.random() * 68 * power;
      fxParticles.push({
        mesh: m, mat, ownMat: true,
        vel: new BABYLON.Vector3(Math.cos(theta) * spd, 16 + Math.random() * 44 * power, Math.sin(theta) * spd),
        gravity: -28, drag: 0.992, grow: 0, age: 0, maxAge: 1.4 + Math.random() * 1.4, type: 'spark',
      });
    }

    if (!isSecondary && !isMissile) {
      const parts = aircraft.createWreckageMeshes(origin, power);
      wreckageMeshes.push(...parts);
      activeFires.push({ pos: origin.clone(), age: 0, timer: 0 });
      if (activeFires.length > 5) activeFires.shift();
    }
  }

  function clearFX(clearPersistentFires = true) {
    missiles.forEach((m) => m.mesh.dispose());
    missiles.length = 0;
    bombs.forEach((b) => b.mesh.dispose());
    bombs.length = 0;
    pendingKegs.length = 0;

    fxParticles.forEach((p) => {
      p.mesh.dispose();
      if (p.ownMat && p.mat) p.mat.dispose();
    });
    fxParticles.length = 0;

    wreckageMeshes.forEach((w) => w.mesh.dispose());
    wreckageMeshes.length = 0;

    shockwaves.forEach((s) => {
      s.mesh.dispose();
      s.mat.dispose();
    });
    shockwaves.length = 0;
    blastLight.intensity = 0;

    if (clearPersistentFires) activeFires.length = 0;
  }

  // ============================================================================
  // HUD, I18N, State Transitions & Controls
  // ============================================================================
  function updateHudLabels() {
    const invBtn = document.getElementById('btn-invert-y');
    const invLbl = document.getElementById('invert-y-state');
    if (invBtn) invBtn.classList.toggle('active', STATE.invertY);
    if (invLbl) invLbl.textContent = STATE.invertY ? t('invertOn') : t('invertOff');
    const type = aircraft.getType();
    const planeKey = type === 'jet' ? 'planeJet' : type === 'heavy' ? 'planeHeavy' : 'planeProp';
    const pn = document.getElementById('hud-plane-name');
    if (pn) pn.textContent = t(planeKey);

    const cam = CAM_MODES[STATE.camModeIdx];
    const camKey = cam === 'cockpit' ? 'camCockpit' : cam === 'wing' ? 'camWing' : 'camChase';
    const cn = document.getElementById('hud-cam-name');
    if (cn) cn.textContent = t(camKey);
    const wi = document.getElementById('hud-weather-icon');
    if (wi) wi.textContent = WEATHER_ICONS[world.weather];
  }

  function applyI18n() {
    document.documentElement.lang = lang;
    document.querySelectorAll('[data-i18n]').forEach((el) => {
      const key = el.getAttribute('data-i18n');
      if (I18N[lang][key] !== undefined) el.innerHTML = I18N[lang][key];
    });
    const langVal = document.getElementById('hud-lang-val');
    if (langVal) langVal.textContent = lang === 'da' ? 'EN' : 'DA';
    const lsBtn = document.getElementById('btn-lang-start');
    if (lsBtn) lsBtn.textContent = lang === 'da' ? 'English' : 'Dansk';
    const pill = document.getElementById('ver-active-pill');
    if (pill) pill.textContent = t('allEditions');
    updateHudLabels();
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
    STATE.pilotPos.copyFrom(STATE.pos).addInPlaceFromFloats(0, 2.5, 0);
    STATE.pilotVel.set((Math.random() - 0.5) * 8, 28, (Math.random() - 0.5) * 8);
    aircraft.parachuteGroup.setEnabled(true);
    aircraft.parachuteGroup.position.copyFrom(STATE.pilotPos);
    STATE.timeScale = 0.45;
    sound.playMissileLaunch();
    showStuntToast(t('stuntEject'));
  }

  function updatePlaneTransform() {
    aircraft.root.position.copyFrom(STATE.pos);
    aircraft.root.rotationQuaternion = BABYLON.Quaternion.RotationYawPitchRoll(STATE.yaw, STATE.pitch, STATE.roll);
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
    runway.placeAt(START_POS, TARGET_KEEP, aircraft, camera);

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
      STATE.pos.copyFrom(handoff.pos);
      STATE.prevPos.copyFrom(handoff.pos);
      STATE.yaw = handoff.yaw;
      STATE.pitch = handoff.pitch;
      STATE.speed = handoff.speed;
    } else {
      STATE.pos.copyFrom(START_POS);
      STATE.prevPos.copyFrom(START_POS);
      const toTarget = TARGET_KEEP.subtract(START_POS);
      STATE.yaw = Math.atan2(-toTarget.x, -toTarget.z);
      const horiz = Math.hypot(toTarget.x, toTarget.z);
      STATE.pitch = Math.atan2(toTarget.y, horiz);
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

    aircraft.parachuteGroup.setEnabled(false);
    aircraft.resetTrails();
    updatePlaneTransform();

    const cosP = Math.cos(STATE.pitch);
    const initFwd = new BABYLON.Vector3(-Math.sin(STATE.yaw) * cosP, Math.sin(STATE.pitch), -Math.cos(STATE.yaw) * cosP);
    camera.upVector.set(0, 1, 0);
    camera.position.copyFrom(STATE.pos).addInPlace(initFwd.scale(-spec.camDist)).addInPlaceFromFloats(0, spec.camHeight, 0);
    camera.setTarget(STATE.pos.add(initFwd.scale(36)));
    camera.fov = BABYLON.Tools.ToRadians(60);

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
  // Keyboard, Pointer & Touch Joystick (8% Deadzone + pow(norm, 1.65) * 0.56)
  // ============================================================================
  const keys = {};
  const touchInput = { x: 0, y: 0, boost: false };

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

  let pendingResultRun = null;
  function formatScoreNameWithPrestige(rawName) {
    const base = String(rawName || getSavedPlayerName() || 'Pilot').trim().replace(/\s*\[R\d+\]$/i, '').slice(0, 18) || 'Pilot';
    const rb = loadPilotProfile().rebirths || 0;
    return rb > 0 ? `${base.slice(0, 18)} [R${rb}]` : base;
  }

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

  window.addEventListener('keydown', (e) => {
    if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
    if (e.shiftKey && e.code === 'KeyI') {
      e.preventDefault();
      toggleInspector();
      return;
    }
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
    if (e.code === 'KeyL' && !e.repeat) selectLevel((currentLevel % 3) + 1, true);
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
        touchInput.x = 0; touchInput.y = 0;
        stickKnob.style.transform = 'translate(0px, 0px)';
      }
    }
  }
  stickZone.addEventListener('touchend', releaseStick);
  stickZone.addEventListener('touchcancel', releaseStick);

  const boostTouchBtn = document.getElementById('btn-boost-touch');
  boostTouchBtn.addEventListener('touchstart', (e) => {
    e.preventDefault(); sound.init(); touchInput.boost = true; boostTouchBtn.classList.add('active');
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

  // ============================================================================
  // Collision, Demolition & Result Screen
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
        triggerCrash(new BABYLON.Vector3(px, py, pz), 'castle', hitBlock.zone);
        return;
      }

      if (py <= 1.2) {
        triggerCrash(new BABYLON.Vector3(px, 0.5, pz), 'sea', 'sea');
        return;
      }

      const groundY = activeTerrainHeight(px, pz);
      if (py <= groundY + 1.6) {
        const onPlateau = currentLevel === 2 ? Math.hypot(px + 20, pz) < 95 : (Math.hypot(px, pz) < 38 && py > 60);
        triggerCrash(new BABYLON.Vector3(px, groundY + 1.2, pz), onPlateau ? 'castle' : 'cliff', onPlateau ? 'wall' : 'cliff');
        return;
      }
    }
  }

  function triggerCrash(point, kind, zone) {
    const spec = aircraft.getSpec();
    STATE.mode = 'crashed';
    STATE.crashKind = kind;
    STATE.hitZone = zone;
    STATE.crashOrigin.copyFrom(point);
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
        STATE.secondaryBoomPos.copyFrom(point).addInPlaceFromFloats((Math.random() - 0.5) * 14, 4, (Math.random() - 0.5) * 14);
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
  // Frame Updates: Missiles, Flight, True 3D Horizon, Reticle, Threat Ring & FX
  // ============================================================================
  const horizonEl = document.getElementById('horizon-bars');
  const flashEl = document.getElementById('impact-flash');
  const vignetteEl = document.getElementById('speed-vignette');
  const camTargetPos = new BABYLON.Vector3();
  const camLookTarget = new BABYLON.Vector3();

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
      m.prevPos.copyFrom(m.pos);

      if (m.targetPos && m.age > 0.06 && m.age < 3.6) {
        const toT = m.targetPos.subtract(m.pos);
        if (toT.length() > 4) {
          const spd = m.vel.length();
          toT.normalize().scaleInPlace(spd);
          BABYLON.Vector3.LerpToRef(m.vel, toT, Math.min(1, dt * 4.4), m.vel);
        }
      }
      m.pos.addInPlaceFromFloats(m.vel.x * dt, m.vel.y * dt, m.vel.z * dt);
      m.mesh.position.copyFrom(m.pos);
      const dirN = m.vel.clone().normalize();
      const mYaw = Math.atan2(-dirN.x, -dirN.z);
      const mPitch = Math.asin(clamp(dirN.y, -0.99, 0.99));
      m.mesh.rotationQuaternion = BABYLON.Quaternion.RotationYawPitchRoll(mYaw, mPitch, 0);

      m.smokeTimer += dt;
      if (m.smokeTimer > 0.032 && fxParticles.length < MAX_FX_PARTICLES) {
        m.smokeTimer = 0;
        const fx = makeBillboardFX(m.pos, 2.4, new BABYLON.Color3(0.88, 0.91, 0.94), 0.62, false);
        fxParticles.push({
          ...fx,
          vel: new BABYLON.Vector3((Math.random() - 0.5) * 3, 1.5, (Math.random() - 0.5) * 3),
          gravity: 1.0, drag: 0.96, grow: 4.5, age: 0, maxAge: 0.8, type: 'smoke',
        });
      }

      let hit = false;
      for (let s = 1; s <= 4; s++) {
        const f = s / 4;
        const hx = m.prevPos.x + (m.pos.x - m.prevPos.x) * f;
        const hy = m.prevPos.y + (m.pos.y - m.prevPos.y) * f;
        const hz = m.prevPos.z + (m.pos.z - m.prevPos.z) * f;

        const block = castle.checkHit(hx, hy, hz, 2.5);
        if (block) {
          const pt = new BABYLON.Vector3(hx, hy, hz);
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
          const pt = new BABYLON.Vector3(hx, 0.5, hz);
          extras.checkBlastOnExtras(pt, 28, handleExtraEvent);
          spawnExplosion(pt, 80, 0.8, true, false, true);
          sound.playSplash();
          hit = true;
          break;
        }
        if (hy <= activeTerrainHeight(hx, hz) + 0.8) {
          const pt = new BABYLON.Vector3(hx, hy, hz);
          extras.checkBlastOnExtras(pt, 26, handleExtraEvent);
          spawnExplosion(pt, 80, 0.7, false, false, true);
          sound.playExplosion(0.45, true);
          hit = true;
          break;
        }
      }

      if (hit || m.age > 4.2) {
        m.mesh.dispose();
        missiles.splice(i, 1);
      }
    }
  }

  function updateReticle() {
    const ret = document.getElementById('reticle');
    const stratTargets = castle.getStrategicTargets ? castle.getStrategicTargets() : [];
    const extraTargets = extras.getExtraTargets();
    const allTargets = [...stratTargets, ...extraTargets];
    const camFwd = camera.getForwardRay(1).direction;

    let best = {
      pos: TARGET_KEEP,
      label: currentLevel === 3 ? 'KRØLLEBØLLE' : currentLevel === 2 ? 'DOMEN' : 'MANTELTÅRNET',
      isKeg: false,
    };
    let bestScore = Infinity;
    let isInFrontCone = false;

    for (const k of [best, ...allTargets]) {
      const toK = k.pos.subtract(STATE.pos);
      const d = toK.length();
      const dot = d > 0.01 ? BABYLON.Vector3.Dot(toK.scale(1 / d), camFwd) : 1;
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

    const dist = Math.round(BABYLON.Vector3.Distance(STATE.pos, best.pos));
    const shortLbl = best.label.replace(/\(2× CRIT\)/g, '2×').replace(/BORNHOLMS/g, '').trim();
    document.getElementById('reticle-dist').textContent = `${shortLbl} · ${dist}m`;

    const proj = projectToScreen(best.pos);
    if (!proj.inFront) {
      ret.style.opacity = '0.2';
    } else {
      const pad = 42;
      ret.style.opacity = '1';
      ret.style.left = `${Math.max(pad, Math.min(proj.vw - pad, proj.x))}px`;
      ret.style.top = `${Math.max(pad + 54, Math.min(proj.vh - pad, proj.y))}px`;
    }

    const markersEl = document.getElementById('enemy-markers');
    if (markersEl) {
      let html = '';
      for (const trg of extraTargets) {
        if (trg === best) continue;
        const mp = projectToScreen(trg.pos);
        if (!mp.inFront) continue;
        if (mp.x < 18 || mp.x > mp.vw - 18 || mp.y < 54 || mp.y > mp.vh - 80) continue;
        const d = Math.round(BABYLON.Vector3.Distance(STATE.pos, trg.pos));
        const cls = trg.label.includes('ANTI') ? 't-flak' : trg.label.includes('FÆRG') ? 't-ferry' : 't-pottery';
        html += `<div class="e-pin ${cls}" style="left:${mp.x.toFixed(0)}px;top:${mp.y.toFixed(0)}px"><span class="e-dot"></span><span class="e-tag">${trg.label} ${d}m</span></div>`;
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
    const camFwd = camera.getForwardRay(1).direction;
    const wm = camera.getWorldMatrix();
    const camUp = BABYLON.Vector3.TransformNormal(new BABYLON.Vector3(0, 1, 0), wm).normalize();
    const camRight = BABYLON.Vector3.Cross(camFwd, camUp).normalize();
    let html = '';
    let shown = 0;
    for (const tp of threats) {
      const dist = BABYLON.Vector3.Distance(tp, STATE.pos);
      if (dist > 220) continue;
      const rel = tp.subtract(STATE.pos);
      const rx = BABYLON.Vector3.Dot(rel, camRight);
      const ry = BABYLON.Vector3.Dot(rel, camUp);
      const angleDeg = BABYLON.Tools.ToDegrees(Math.atan2(rx, ry));
      html += `<div class="threat-arrow" style="transform:rotate(${angleDeg.toFixed(0)}deg)"></div>`;
      if (++shown >= 4) break;
    }
    ring.innerHTML = html;
  }

  function updateFlying(dt, rawDt, elapsed) {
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
        const toKeep = TARGET_KEEP.subtract(STATE.pos);
        const desiredYaw = Math.atan2(-toKeep.x, -toKeep.z);
        let yawErr = desiredYaw - STATE.yaw;
        while (yawErr > Math.PI) yawErr -= Math.PI * 2;
        while (yawErr < -Math.PI) yawErr += Math.PI * 2;
        steerX = clamp(-yawErr * 2.4, -1, 1);

        const horiz = Math.hypot(toKeep.x, toKeep.z);
        const desiredPitch = Math.atan2(toKeep.y, horiz);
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
      STATE.pilotPos.addInPlaceFromFloats(STATE.pilotVel.x * dt, STATE.pilotVel.y * dt, STATE.pilotVel.z * dt);
      aircraft.parachuteGroup.position.copyFrom(STATE.pilotPos);
      aircraft.parachuteGroup.rotation.z = Math.sin(elapsed * 2.5) * 0.12;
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

    STATE.prevPos.copyFrom(STATE.pos);
    const cosPitch = Math.cos(STATE.pitch);
    const forward = new BABYLON.Vector3(
      -Math.sin(STATE.yaw) * cosPitch,
      Math.sin(STATE.pitch),
      -Math.cos(STATE.yaw) * cosPitch
    );
    STATE.pos.addInPlaceFromFloats(forward.x * STATE.speed * dt, forward.y * STATE.speed * dt, forward.z * STATE.speed * dt);

    if (STATE.pos.length() > 960) {
      const inward = STATE.pos.scale(-1).normalize();
      STATE.yaw = Math.atan2(-inward.x, -inward.z);
    }
    if (STATE.pos.y > 380) STATE.pos.y = 380;

    updatePlaneTransform();

    const camMode = CAM_MODES[STATE.camModeIdx];
    const isCockpit = camMode === 'cockpit' && !STATE.ejected;
    aircraft.updateVisuals(dt, STATE.boosting, STATE.speed, true, isCockpit, STATE.roll);

    // Stunt 1: Under Slotsbroen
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

    // Stunt 2: Wave Skimmer
    if (STATE.pos.y < 7.5 && STATE.pos.y > 1.3) {
      STATE.skimTimer += rawDt;
      if (STATE.skimTimer > 1.4 && !STATE.skimAwarded) {
        STATE.skimAwarded = true;
        runStunts++;
        sound.playStuntChime();
        addArcadePoints(1500, 'WAVE SKIM');
        showStuntToast(`${t('stuntSkim')} +1,500`);
      }
      if (Math.random() < 0.5) spawnWaterSplash(new BABYLON.Vector3(STATE.pos.x, 0.4, STATE.pos.z), 2, 0.68);
    } else {
      STATE.skimTimer = 0;
      STATE.skimAwarded = false;
    }

    // Camera FOV & Placement
    const targetFovRad = BABYLON.Tools.ToRadians(STATE.boosting ? (aircraft.getType() === 'jet' ? 78 : 70) : 60);
    camera.fov += (targetFovRad - camera.fov) * Math.min(1, dt * 5.2);

    if (STATE.ejected) {
      camera.upVector.set(0, 1, 0);
      camTargetPos.copyFrom(STATE.pilotPos).addInPlaceFromFloats(-10, 4, -10);
      BABYLON.Vector3.LerpToRef(camera.position, camTargetPos, Math.min(1, rawDt * 4.5), camera.position);
      camera.setTarget(STATE.pos);
    } else if (isCockpit) {
      aircraft.root.computeWorldMatrix(true);
      const wm = aircraft.root.getWorldMatrix();
      const eyeWorld = BABYLON.Vector3.TransformCoordinates(spec.cockpitOffset, wm);
      const upWorld = BABYLON.Vector3.TransformNormal(new BABYLON.Vector3(0, 1, 0), wm).normalize();
      camera.position.copyFrom(eyeWorld);
      camera.upVector.copyFrom(upWorld);
      camera.setTarget(eyeWorld.add(forward.scale(40)));
    } else if (camMode === 'wing') {
      aircraft.root.computeWorldMatrix(true);
      const wingCamPos = BABYLON.Vector3.TransformCoordinates(
        new BABYLON.Vector3(spec.camDist * 0.45, spec.camHeight * 0.65, spec.camDist * 0.55),
        aircraft.root.getWorldMatrix()
      );
      wingCamPos.y = Math.max(2.0, wingCamPos.y);
      camera.upVector.set(0, 1, 0);
      BABYLON.Vector3.LerpToRef(camera.position, wingCamPos, Math.min(1, dt * 10), camera.position);
      camera.setTarget(STATE.pos.add(forward.scale(26)));
    } else {
      camera.upVector.set(0, 1, 0);
      camTargetPos.copyFrom(STATE.pos).addInPlace(forward.scale(-spec.camDist)).addInPlaceFromFloats(0, spec.camHeight, 0);
      camTargetPos.y = Math.max(2.2, camTargetPos.y);
      BABYLON.Vector3.LerpToRef(camera.position, camTargetPos, Math.min(1, dt * 9.0), camera.position);
      if (STATE.boosting) {
        const rumble = aircraft.getType() === 'jet' ? 0.25 : 0.1;
        camera.position.x += (Math.random() - 0.5) * rumble;
        camera.position.y += (Math.random() - 0.5) * rumble;
      }
      camLookTarget.copyFrom(STATE.pos).addInPlace(forward.scale(38));
      camera.setTarget(camLookTarget);
    }

    vignetteEl.style.opacity = STATE.boosting ? '0.88' : '0';

    // TRUE 3D HORIZON PROJECTION (Math.tan(camPitchRad) * focalPx, Math.atan2(camRight.y, camUp.y))
    camera.computeWorldMatrix(true);
    const camFwd = camera.getForwardRay(1).direction;
    const camWM = camera.getWorldMatrix();
    const camUp = BABYLON.Vector3.TransformNormal(new BABYLON.Vector3(0, 1, 0), camWM).normalize();
    const camRight = BABYLON.Vector3.Cross(camFwd, camUp).normalize();
    const camPitchRad = Math.asin(clamp(camFwd.y, -0.995, 0.995));
    const camRollDeg = BABYLON.Tools.ToDegrees(Math.atan2(camRight.y, camUp.y));
    const viewH = window.visualViewport?.height || window.innerHeight;
    const focalPx = (viewH * 0.5) / Math.tan(camera.fov * 0.5);
    const horizonPx = Math.tan(camPitchRad) * focalPx;

    if (horizonEl) {
      horizonEl.querySelectorAll('[data-deg]').forEach((el) => {
        const deg = Number(el.dataset.deg);
        const offPx = Math.tan(BABYLON.Tools.ToRadians(deg)) * focalPx;
        el.style.top = `calc(50% - ${offPx.toFixed(1)}px)`;
      });
      horizonEl.style.transform = `rotate(${camRollDeg.toFixed(2)}deg) translateY(${horizonPx.toFixed(1)}px)`;
    }
    const pitchDeg = BABYLON.Tools.ToDegrees(STATE.pitch);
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

  const darkFireCol = new BABYLON.Color3(0.28, 0.08, 0.03);
  const sootCol = new BABYLON.Color3(0.1, 0.1, 0.1);

  function updateFX(dt, rawDt) {
    if (STATE.flashAlpha > 0.005) {
      STATE.flashAlpha *= Math.pow(0.015, rawDt);
      flashEl.style.opacity = String(STATE.flashAlpha.toFixed(3));
    } else if (STATE.flashAlpha > 0) {
      STATE.flashAlpha = 0;
      flashEl.style.opacity = '0';
    }

    if (blastLight.intensity > 0.1) blastLight.intensity *= Math.pow(0.06, dt);
    else blastLight.intensity = 0;

    for (const fire of activeFires) {
      fire.age += rawDt;
      if (fire.age > 35) continue;
      fire.timer += rawDt;
      if (fire.timer > 0.22 && fxParticles.length < MAX_FX_PARTICLES) {
        fire.timer = 0;
        const isEmber = Math.random() < 0.28;
        const fx = makeBillboardFX(
          fire.pos.add(new BABYLON.Vector3((Math.random() - 0.5) * 11, 2.0, (Math.random() - 0.5) * 11)),
          9 + Math.random() * 8,
          isEmber ? new BABYLON.Color3(1.5, 0.52, 0.08) : new BABYLON.Color3(0.15, 0.14, 0.13),
          isEmber ? 0.72 : 0.65,
          false
        );
        fxParticles.push({
          ...fx,
          vel: new BABYLON.Vector3((Math.random() - 0.5) * 4.5, 9 + Math.random() * 6.5, (Math.random() - 0.5) * 4.5),
          gravity: 2.3, drag: 0.985, grow: 7.5, age: 0, maxAge: 3.4 + Math.random() * 1.6, type: 'smoke',
        });
      }
    }

    for (let i = shockwaves.length - 1; i >= 0; i--) {
      const s = shockwaves[i];
      s.age += dt;
      const p = s.age / s.maxAge;
      if (p >= 1) {
        s.mesh.dispose();
        s.mat.dispose();
        shockwaves.splice(i, 1);
        continue;
      }
      const sc = 1 + Math.pow(p, 0.52) * s.maxScale;
      s.mesh.scaling.set(sc, sc, sc);
      s.mat.alpha = (1 - p) * 0.88;
    }

    for (let i = fxParticles.length - 1; i >= 0; i--) {
      const p = fxParticles[i];
      p.age += dt;
      const frac = p.age / p.maxAge;
      if (frac >= 1) {
        p.mesh.dispose();
        if (p.ownMat && p.mat) p.mat.dispose();
        fxParticles.splice(i, 1);
        continue;
      }
      p.vel.y += p.gravity * dt;
      p.vel.scaleInPlace(Math.pow(p.drag, dt * 60));
      p.mesh.position.addInPlaceFromFloats(p.vel.x * dt, p.vel.y * dt, p.vel.z * dt);
      if (p.grow > 0) {
        const g = p.grow * dt;
        p.mesh.scaling.addInPlaceFromFloats(g, g, g);
      }
      if (p.mat) {
        p.mat.alpha = Math.max(0, (1 - frac) * (p.type === 'smoke' ? 0.72 : p.type === 'core' ? 0.8 : 0.92));
        if (p.type === 'fire') {
          if (frac > 0.28) BABYLON.Color3.LerpToRef(p.mat.emissiveColor, darkFireCol, Math.min(1, dt * 3.8), p.mat.emissiveColor);
          if (frac > 0.62) BABYLON.Color3.LerpToRef(p.mat.emissiveColor, sootCol, Math.min(1, dt * 4.5), p.mat.emissiveColor);
        }
      }
      if (p.type === 'flare') {
        p.smokeTick = (p.smokeTick || 0) + dt;
        if (p.smokeTick > 0.1 && fxParticles.length < MAX_FX_PARTICLES) {
          p.smokeTick = 0;
          const fx = makeBillboardFX(p.mesh.position, 2.2, new BABYLON.Color3(0.95, 0.96, 0.98), 0.56, false);
          fxParticles.push({
            ...fx,
            vel: new BABYLON.Vector3((Math.random() - 0.5) * 2, 1.8, (Math.random() - 0.5) * 2),
            gravity: 0.8, drag: 0.96, grow: 4.0, age: 0, maxAge: 0.8, type: 'smoke',
          });
        }
      }
    }

    for (const w of wreckageMeshes) {
      w.vel.y -= 29 * dt;
      w.mesh.position.addInPlaceFromFloats(w.vel.x * dt, w.vel.y * dt, w.vel.z * dt);
      w.mesh.rotation.x += w.angVel.x * dt;
      w.mesh.rotation.y += w.angVel.y * dt;
      w.mesh.rotation.z += w.angVel.z * dt;
      const gy = activeTerrainHeight(w.mesh.position.x, w.mesh.position.z);
      if (w.mesh.position.y < gy + 0.6) {
        w.mesh.position.y = gy + 0.6;
        w.vel.y *= -0.34;
        w.vel.x *= 0.64;
        w.vel.z *= 0.64;
        w.angVel.scaleInPlace(0.58);
      }
    }
  }

  // ============================================================================
  // Viewport Resize & Main Render Loop
  // ============================================================================
  function handleViewportResize() {
    const w = window.visualViewport?.width || window.innerWidth;
    const h = window.visualViewport?.height || window.innerHeight;
    if (STATE.mode === 'menu') {
      camera.fov = BABYLON.Tools.ToRadians(w < h ? 76 : 56);
    }
    engine.resize();
  }
  window.addEventListener('resize', handleViewportResize);
  window.addEventListener('orientationchange', () => setTimeout(handleViewportResize, 120));
  window.visualViewport?.addEventListener('resize', handleViewportResize);

  selectLevel(currentLevel, false);
  selectWeather('golden');
  applyI18n();
  refreshUpgradesFromProfile();
  syncLeaderboard().catch(() => {});
  handleViewportResize();

  let elapsed = 0;
  let lastTime = performance.now();

  // Lightweight runtime telemetry for inspection
  window.__h3d = {
    get backend() { return backend; },
    get fps() { return Math.round(engine.getFps()); },
    get mode() { return STATE.mode; },
    get level() { return currentLevel; },
    get fxCount() { return fxParticles.length; },
  };

  engine.runRenderLoop(() => {
    const now = performance.now();
    const rawDt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
    lastTime = now;
    elapsed += rawDt;

    const wantsSlomo = STATE.mode === 'flying' && (keys.KeyT || STATE.manualSlomo);
    if (wantsSlomo) {
      STATE.timeScale += (0.28 - STATE.timeScale) * Math.min(1, rawDt * 8);
    } else if (STATE.timeScale < 1) {
      STATE.timeScale = Math.min(1, STATE.timeScale + rawDt * 0.95);
    }
    const dt = rawDt * STATE.timeScale;

    if (STATE.mode === 'menu') {
      camera.upVector.set(0, 1, 0);
      const swoop = Math.sin(elapsed * 0.55);
      if (currentLevel === 3) {
        const px = -78 + swoop * 8;
        const py = 64 + Math.sin(elapsed * 0.9) * 2.2;
        const pz = 84 - Math.cos(elapsed * 0.55) * 6;
        aircraft.root.position.set(px, py, pz);
        aircraft.root.rotationQuaternion = BABYLON.Quaternion.RotationYawPitchRoll(-0.78 + swoop * 0.08, -0.06, -0.25 + swoop * 0.12);
        aircraft.updateVisuals(rawDt, true, 120, true, false);
        aircraft.resetTrails();
        camera.position.set(px - 18, py + 5, pz + 20);
        camera.setTarget(new BABYLON.Vector3(0, 48, 0));
      } else if (currentLevel === 2) {
        const px = 42 + swoop * 6;
        const py = 42 + Math.sin(elapsed * 0.9) * 1.8;
        const pz = -56 - Math.cos(elapsed * 0.55) * 4;
        aircraft.root.position.set(px, py, pz);
        aircraft.root.rotationQuaternion = BABYLON.Quaternion.RotationYawPitchRoll(0.65 + swoop * 0.08, -0.08, 0.28 + swoop * 0.14);
        aircraft.updateVisuals(rawDt, true, 120, true, false);
        aircraft.resetTrails();
        camera.position.set(px + 18, py + 5.5, pz - 18);
        camera.setTarget(new BABYLON.Vector3(-18, 12, -8));
      } else {
        const px = -58 + swoop * 6;
        const py = 97 + Math.sin(elapsed * 0.9) * 1.8;
        const pz = -64 - Math.cos(elapsed * 0.55) * 4;
        aircraft.root.position.set(px, py, pz);
        aircraft.root.rotationQuaternion = BABYLON.Quaternion.RotationYawPitchRoll(-2.25 + swoop * 0.08, -0.08, -0.32 + swoop * 0.14);
        aircraft.updateVisuals(rawDt, true, 120, true, false);
        aircraft.resetTrails();
        camera.position.set(px - 15, py + 4.2, pz - 19);
        camera.setTarget(new BABYLON.Vector3(4, 75, 0));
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
        camera,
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
      updateFlying(dt, rawDt, elapsed);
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

      camTargetPos.set(
        STATE.crashOrigin.x + Math.sin(orbitAngle) * orbitDist,
        Math.max(5, STATE.crashOrigin.y + orbitH),
        STATE.crashOrigin.z + Math.cos(orbitAngle) * orbitDist
      );
      camera.upVector.set(0, 1, 0);
      BABYLON.Vector3.LerpToRef(camera.position, camTargetPos, Math.min(1, rawDt * 2.8), camera.position);

      if (STATE.shake > 0.02) {
        camera.position.x += (Math.random() - 0.5) * STATE.shake;
        camera.position.y += (Math.random() - 0.5) * STATE.shake;
        camera.position.z += (Math.random() - 0.5) * STATE.shake;
        STATE.shake *= Math.pow(0.12, rawDt);
      }

      camera.setTarget(new BABYLON.Vector3(STATE.crashOrigin.x, STATE.crashOrigin.y + 4, STATE.crashOrigin.z));

      if (!STATE.resultShown && STATE.crashTime > 1.75) {
        STATE.resultShown = true;
        showResultOverlay();
      }
    }

    world.update(elapsed, rawDt, STATE.mode === 'flying' ? STATE.pos : TARGET_KEEP, camera.position);

    let playerVel = null;
    if (STATE.mode === 'flying') {
      const cp = Math.cos(STATE.pitch);
      playerVel = new BABYLON.Vector3(-Math.sin(STATE.yaw) * cp, Math.sin(STATE.pitch), -Math.cos(STATE.yaw) * cp).scale(STATE.speed);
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

    // Subtle clamped chromatic aberration & vignette response
    const targetCA = STATE.shake > 0.1
      ? Math.min(14, 4 + STATE.shake * 2.4)
      : STATE.mode === 'flying' && STATE.boosting
        ? 8
        : 3.5;
    pipeline.chromaticAberration.aberrationAmount += (targetCA - pipeline.chromaticAberration.aberrationAmount) * Math.min(1, rawDt * 8);
    pipeline.imageProcessing.vignetteWeight = STATE.mode === 'flying' && STATE.boosting ? 2.2 : 1.4;

    scene.render();
  });
}

boot().catch((err) => {
  console.error('Babylon boot failed:', err);
});
