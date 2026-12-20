import * as BABYLON from '@babylonjs/core';
import { canvasToBabylonTex } from './pbr.js?v=22';
import { setYXZQuaternion } from './graphics.js?v=22';

// ============================================================================
// PRE-FLIGHT BORNHOLM RUNWAY 09 & 3RD-PERSON FULL LIDL-DRIP CHARACTER
// V6 ULTRA SHOWCASE UPGRADE:
//  - Wet Runway 09 Real-Time Reflections via BABYLON.MirrorTexture on ULTRA
//    reflecting the parked F-22, Lidl pilot, hangar & golden Bornholm sky!
//  - Full top-to-toe Lidl kit (Beanie, Jumpsuit w/ crest, Striped Socks, Clogs)
//  - 3rd-person walk -> unbolt wheel chocks & board -> rolling runway takeoff!
// ============================================================================

function makeLidlLogoTexture(scene, bgColor = '#ffffff', size = 256) {
  const c = document.createElement('canvas');
  c.width = size; c.height = size;
  const ctx = c.getContext('2d');

  ctx.fillStyle = bgColor;
  ctx.fillRect(0, 0, size, size);

  const pad = size * 0.14;
  const box = size - pad * 2;
  ctx.fillStyle = '#0050aa';
  ctx.fillRect(pad, pad, box, box);

  const cx = size * 0.5, cy = size * 0.5, r = box * 0.42;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fillStyle = '#fff000';
  ctx.fill();
  ctx.lineWidth = size * 0.028;
  ctx.strokeStyle = '#e60a14';
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `900 ${Math.round(size * 0.22)}px Arial Black, Impact, sans-serif`;
  ctx.fillStyle = '#0050aa';
  ctx.fillText('L', cx - size * 0.17, cy + size * 0.02);
  ctx.fillText('D', cx + size * 0.05, cy + size * 0.02);
  ctx.fillText('L', cx + size * 0.21, cy + size * 0.02);

  ctx.save();
  ctx.translate(cx - size * 0.06, cy + size * 0.01);
  ctx.rotate(-0.28);
  ctx.fillStyle = '#e60a14';
  ctx.fillText('i', 0, 0);
  ctx.restore();

  return canvasToBabylonTex(c, scene, 'lidlLogoTex', { clamp: true });
}

function makeRunwayTexture(scene) {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 1024;
  const ctx = c.getContext('2d');

  ctx.fillStyle = '#3d4450';
  ctx.fillRect(0, 0, 512, 1024);
  for (let i = 0; i < 9000; i++) {
    ctx.fillStyle = Math.random() > 0.5 ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.09)';
    ctx.fillRect(Math.random() * 512, Math.random() * 1024, 3, 3);
  }
  ctx.fillStyle = 'rgba(15, 20, 28, 0.35)';
  for (let y = 0; y < 1024; y += 128) ctx.fillRect(0, y, 512, 3);
  ctx.fillStyle = 'rgba(18, 22, 28, 0.28)';
  ctx.fillRect(190, 120, 22, 580);
  ctx.fillRect(300, 120, 22, 580);

  ctx.fillStyle = '#e2e8f0';
  ctx.fillRect(26, 0, 12, 1024);
  ctx.fillRect(474, 0, 12, 1024);

  for (let i = 0; i < 6; i++) ctx.fillRect(62 + i * 68, 860, 40, 110);
  for (let y = 40; y < 820; y += 96) ctx.fillRect(248, y, 16, 54);

  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 78px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('09', 256, 795);

  return canvasToBabylonTex(c, scene, 'runway09Tex', { clamp: true, anisotropy: 16 });
}

function makePuddleMaskTexture(scene) {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 512;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, 256, 512);
  // Organic rainwater puddle patches along wet tarmac
  const blobs = [
    [128, 250, 96, 210, 0.72],
    [104, 165, 72, 115, 0.62],
    [152, 345, 76, 120, 0.62],
    [128, 86, 58, 72, 0.45],
  ];
  blobs.forEach(([x, y, rx, ry, a]) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(1, ry / rx);
    const g = ctx.createRadialGradient(0, 0, rx * 0.15, 0, 0, rx);
    g.addColorStop(0, `rgba(255,255,255,${a})`);
    g.addColorStop(0.65, `rgba(255,255,255,${(a * 0.65).toFixed(2)})`);
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, rx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  });
  return canvasToBabylonTex(c, scene, 'puddleMaskTex', { hasAlpha: true, clamp: true });
}

export function createRunwayPreFlight(scene, gfx, world) {
  const root = new BABYLON.TransformNode('runwayRoot', scene);
  root.setEnabled(false);

  const STRIP_Y = 74;
  const STRIP_LEN = 135;
  const STRIP_W = 24;

  const makePBR = (name, hex, rough = 0.72, metal = 0.06) => {
    const m = new BABYLON.PBRMaterial(name, scene);
    m.albedoColor = BABYLON.Color3.FromHexString(hex);
    m.roughness = rough;
    m.metallic = metal;
    return m;
  };

  // 1. Coastal Cliffside Concrete Deck & Runway 09 Tarmac
  const deckMat = makePBR('rwDeck', '#57534e', 0.92, 0.04);
  const deck = BABYLON.MeshBuilder.CreateBox('rwDeck', { width: STRIP_W + 10, height: 10, depth: STRIP_LEN + 12 }, scene);
  deck.position.set(0, -5.2, 0); deck.material = deckMat; deck.receiveShadows = true; deck.parent = root;

  const cliffPillar = BABYLON.MeshBuilder.CreateCylinder('rwCliffPillar', { diameterTop: 48, diameterBottom: 96, height: STRIP_Y + 6, tessellation: 12 }, scene);
  cliffPillar.position.set(0, -STRIP_Y * 0.5 - 6, 10);
  cliffPillar.material = makePBR('rwPillar', '#4b423b', 0.95, 0.03);
  cliffPillar.parent = root;

  const tarmacMat = new BABYLON.PBRMaterial('rwTarmac', scene);
  tarmacMat.albedoTexture = makeRunwayTexture(scene);
  tarmacMat.roughness = 0.42;
  tarmacMat.metallic = 0.14;
  tarmacMat.environmentIntensity = 1.35;

  const tarmac = BABYLON.MeshBuilder.CreateGround('rwTarmac', { width: STRIP_W, height: STRIP_LEN }, scene);
  tarmac.position.y = 0.04;
  tarmac.material = tarmacMat;
  tarmac.receiveShadows = true;
  tarmac.parent = root;

  // =========================================================================
  // WET RUNWAY 09 REAL-TIME REFLECTIONS (BABYLON.MirrorTexture on ULTRA!)
  // =========================================================================
  const puddleMaskTex = makePuddleMaskTexture(scene);
  const puddleMesh = BABYLON.MeshBuilder.CreateGround('rwWetPuddle', { width: 16, height: 74 }, scene);
  puddleMesh.position.set(0, 0.08, 12);
  puddleMesh.parent = root;
  puddleMesh.isPickable = false;

  const puddleMat = new BABYLON.StandardMaterial('rwPuddleMat', scene);
  puddleMat.diffuseColor = new BABYLON.Color3(0.06, 0.09, 0.14);
  puddleMat.specularColor = new BABYLON.Color3(0.85, 0.88, 0.95);
  puddleMat.specularPower = 96;
  puddleMat.opacityTexture = puddleMaskTex;
  puddleMat.alpha = 0.86;
  puddleMat.disableDepthWrite = true;
  puddleMesh.material = puddleMat;

  let mirrorTex = null;
  let extraReflectors = [];

  function rebuildPuddleMirror() {
    if (mirrorTex) {
      puddleMat.reflectionTexture = null;
      mirrorTex.dispose();
      mirrorTex = null;
    }
    if (gfx && gfx.isUltra()) {
      try {
        mirrorTex = new BABYLON.MirrorTexture('rwMirrorTex', 512, scene, true);
        mirrorTex.mirrorPlane = new BABYLON.Plane(0, -1, 0, root.position.y + 0.08);
        mirrorTex.level = 0.82;
        mirrorTex.adaptiveBlurKernel = 12;
        puddleMat.reflectionTexture = mirrorTex;
        refreshMirrorRenderList();
      } catch (err) {
        console.warn('[V6-ULTRA] Runway MirrorTexture skipped:', err?.message || err);
      }
    }
  }

  function refreshMirrorRenderList() {
    if (!mirrorTex) return;
    mirrorTex.renderList = [];
    if (world?.skyMesh) mirrorTex.renderList.push(world.skyMesh);
    for (const m of root.getChildMeshes(false)) {
      if (m !== puddleMesh && m !== tarmac && m !== deck && m !== cliffPillar) {
        mirrorTex.renderList.push(m);
      }
    }
    for (const m of extraReflectors) {
      if (m && !m.isDisposed()) mirrorTex.renderList.push(m);
    }
  }

  // Pulsing Runway Edge Lights
  const edgeLights = [];
  const amberBulbMat = new BABYLON.StandardMaterial('rwAmberBulb', scene);
  amberBulbMat.emissiveColor = new BABYLON.Color3(2.2, 1.4, 0.25); amberBulbMat.disableLighting = true;
  const cyanBulbMat = new BABYLON.StandardMaterial('rwCyanBulb', scene);
  cyanBulbMat.emissiveColor = new BABYLON.Color3(0.3, 2.1, 2.4); cyanBulbMat.disableLighting = true;

  for (let z = -STRIP_LEN * 0.46; z <= STRIP_LEN * 0.46; z += 13) {
    for (const side of [-1, 1]) {
      const isEnd = z < -STRIP_LEN * 0.35;
      const bulb = BABYLON.MeshBuilder.CreateSphere(`rwBulb_${z}_${side}`, { diameter: 0.64, segments: 6 }, scene);
      bulb.position.set(side * (STRIP_W * 0.5 + 0.6), 0.45, z);
      bulb.material = isEnd ? cyanBulbMat : amberBulbMat;
      bulb.parent = root;
      edgeLights.push({ mesh: bulb, phase: z * 0.15 });
    }
  }

  // Lidl Hangar Hut + Windsock on apron
  const lidlBlue = makePBR('lidlBlue', '#0050aa', 0.68, 0.06);
  const lidlYellow = makePBR('lidlYellow', '#fff000', 0.55, 0.06);
  const lidlRed = makePBR('lidlRed', '#e60a14', 0.58, 0.06);
  const lidlWhite = makePBR('lidlWhite', '#ffffff', 0.70, 0.04);
  const skinMat = makePBR('pilotSkin', '#f1c29b', 0.78, 0.02);

  const hangar = BABYLON.MeshBuilder.CreateBox('rwHangar', { width: 10, height: 5.4, depth: 14 }, scene);
  hangar.position.set(-16.5, 2.7, 38); hangar.material = lidlBlue; hangar.parent = root;
  const hRoof = BABYLON.MeshBuilder.CreateBox('rwHRoof', { width: 10.8, height: 0.8, depth: 14.8 }, scene);
  hRoof.position.set(-16.5, 5.7, 38); hRoof.material = lidlYellow; hRoof.parent = root;
  const hStripe = BABYLON.MeshBuilder.CreateBox('rwHStripe', { width: 10.2, height: 0.7, depth: 14.2 }, scene);
  hStripe.position.set(-16.5, 4.9, 38); hStripe.material = lidlRed; hStripe.parent = root;

  const pole = BABYLON.MeshBuilder.CreateCylinder('rwPole', { diameterTop: 0.24, diameterBottom: 0.32, height: 7, tessellation: 8 }, scene);
  pole.position.set(14.5, 3.5, 24); pole.material = lidlWhite; pole.parent = root;
  const sock = BABYLON.MeshBuilder.CreateCylinder('rwSock', { diameterTop: 0.2, diameterBottom: 1.1, height: 2.8, tessellation: 8 }, scene);
  sock.rotation.z = -Math.PI / 2; sock.position.set(15.9, 6.7, 24);
  sock.material = makePBR('rwSockM', '#f97316', 0.6, 0.04); sock.parent = root;

  // Removable Yellow Wheel Chocks & Red Bolts
  const chocksGroup = new BABYLON.TransformNode('rwChocks', scene);
  chocksGroup.parent = root;
  const chockMat = makePBR('rwChockM', '#facc15', 0.55, 0.08);
  const boltMat = makePBR('rwBoltM', '#e60a14', 0.4, 0.6);
  boltMat.emissiveColor = BABYLON.Color3.FromHexString('#991b1b').scale(0.6);
  [[-2.6, 22], [2.6, 22], [0, 17.5]].forEach(([cx, cz], idx) => {
    const ch = BABYLON.MeshBuilder.CreateBox(`rwCh_${idx}`, { width: 0.95, height: 0.5, depth: 0.65 }, scene);
    ch.position.set(cx, 0.25, cz); ch.material = chockMat; ch.parent = chocksGroup;
    const bolt = BABYLON.MeshBuilder.CreateCylinder(`rwBl_${idx}`, { diameter: 0.44, height: 0.85, tessellation: 8 }, scene);
    bolt.position.set(cx, 0.55, cz); bolt.material = boltMat; bolt.parent = chocksGroup;
  });

  // Pulsing Boarding Zone Ring
  const ringMat = new BABYLON.StandardMaterial('rwRingMat', scene);
  ringMat.emissiveColor = BABYLON.Color3.FromHexString('#fff000');
  ringMat.disableLighting = true;
  ringMat.alpha = 0.85;
  const boardRing = BABYLON.MeshBuilder.CreateTorus('rwBoardRing', { diameter: 5.9, thickness: 0.35, tessellation: 28 }, scene);
  boardRing.position.set(-4.2, 0.16, 21.5);
  boardRing.material = ringMat;
  boardRing.parent = root;

  // =========================================================================
  // 2. 3RD-PERSON FULL LIDL-DRIP CHARACTER
  // =========================================================================
  const char = new BABYLON.TransformNode('lidlPilot', scene);
  char.parent = root;
  const lidlLogoTex = makeLidlLogoTexture(scene, '#ffffff', 256);
  const lidlPatchMat = new BABYLON.PBRMaterial('lidlPatchMat', scene);
  lidlPatchMat.albedoTexture = lidlLogoTex; lidlPatchMat.roughness = 0.55; lidlPatchMat.metallic = 0.04;

  function buildLeg(side) {
    const hip = new BABYLON.TransformNode(`lLeg_${side}`, scene);
    hip.position.set(side * 0.23, 0.96, 0); hip.parent = char;

    const pant = BABYLON.MeshBuilder.CreateBox(`lPant_${side}`, { width: 0.32, height: 0.66, depth: 0.34 }, scene);
    pant.position.y = -0.33; pant.material = lidlBlue; pant.parent = hip;
    const stripe = BABYLON.MeshBuilder.CreateBox(`lSt_${side}`, { width: 0.05, height: 0.64, depth: 0.12 }, scene);
    stripe.position.set(side * 0.155, -0.33, 0); stripe.material = lidlYellow; stripe.parent = hip;

    const sockM = BABYLON.MeshBuilder.CreateCylinder(`lSock_${side}`, { diameterTop: 0.23, diameterBottom: 0.22, height: 0.24, tessellation: 10 }, scene);
    sockM.position.y = -0.74; sockM.material = lidlWhite; sockM.parent = hip;
    [[-0.68, lidlRed], [-0.72, lidlYellow], [-0.76, lidlBlue]].forEach(([ry, rm], idx) => {
      const sr = BABYLON.MeshBuilder.CreateCylinder(`lSR_${side}_${idx}`, { diameter: 0.24, height: 0.035, tessellation: 10 }, scene);
      sr.position.y = ry; sr.material = rm; sr.parent = hip;
    });

    const sole = BABYLON.MeshBuilder.CreateBox(`lSole_${side}`, { width: 0.27, height: 0.09, depth: 0.48 }, scene);
    sole.position.set(0, -0.91, 0.08); sole.material = lidlWhite; sole.parent = hip;
    const cB = BABYLON.MeshBuilder.CreateBox(`lCB_${side}`, { width: 0.26, height: 0.13, depth: 0.18 }, scene);
    cB.position.set(0, -0.83, -0.04); cB.material = lidlBlue; cB.parent = hip;
    const cM = BABYLON.MeshBuilder.CreateBox(`lCM_${side}`, { width: 0.27, height: 0.14, depth: 0.16 }, scene);
    cM.position.set(0, -0.83, 0.11); cM.material = lidlYellow; cM.parent = hip;
    const cT = BABYLON.MeshBuilder.CreateBox(`lCT_${side}`, { width: 0.26, height: 0.13, depth: 0.16 }, scene);
    cT.position.set(0, -0.84, 0.25); cT.material = lidlRed; cT.parent = hip;
    return hip;
  }

  const leftLeg = buildLeg(-1);
  const rightLeg = buildLeg(1);

  const torsoGroup = new BABYLON.TransformNode('lTorso', scene);
  torsoGroup.position.y = 1.38; torsoGroup.parent = char;

  const chestBox = BABYLON.MeshBuilder.CreateBox('lChest', { width: 0.84, height: 0.86, depth: 0.44 }, scene);
  chestBox.material = lidlBlue; chestBox.parent = torsoGroup;
  const frontCrest = BABYLON.MeshBuilder.CreatePlane('lCrestF', { width: 0.62, height: 0.62, sideOrientation: BABYLON.Mesh.DOUBLESIDE }, scene);
  frontCrest.position.set(0, 0.04, 0.226); frontCrest.material = lidlPatchMat; frontCrest.parent = torsoGroup;
  const backCrest = BABYLON.MeshBuilder.CreatePlane('lCrestB', { width: 0.64, height: 0.64, sideOrientation: BABYLON.Mesh.DOUBLESIDE }, scene);
  backCrest.position.set(0, 0.04, -0.226); backCrest.rotation.y = Math.PI; backCrest.material = lidlPatchMat; backCrest.parent = torsoGroup;

  const belt = BABYLON.MeshBuilder.CreateBox('lBelt', { width: 0.87, height: 0.1, depth: 0.47 }, scene);
  belt.position.y = -0.38; belt.material = lidlRed; belt.parent = torsoGroup;
  const collar = BABYLON.MeshBuilder.CreateTorus('lCollar', { diameter: 0.48, thickness: 0.11, tessellation: 14 }, scene);
  collar.position.y = 0.43; collar.material = lidlYellow; collar.parent = torsoGroup;

  function buildArm(side) {
    const sh = new BABYLON.TransformNode(`lArm_${side}`, scene);
    sh.position.set(side * 0.54, 0.34, 0); sh.parent = torsoGroup;
    const cap = BABYLON.MeshBuilder.CreateBox(`lAC_${side}`, { width: 0.26, height: 0.18, depth: 0.28 }, scene);
    cap.material = lidlRed; cap.parent = sh;
    const sleeve = BABYLON.MeshBuilder.CreateBox(`lAS_${side}`, { width: 0.23, height: 0.52, depth: 0.24 }, scene);
    sleeve.position.y = -0.32; sleeve.material = lidlBlue; sleeve.parent = sh;
    const cuff = BABYLON.MeshBuilder.CreateBox(`lAF_${side}`, { width: 0.24, height: 0.09, depth: 0.25 }, scene);
    cuff.position.y = -0.58; cuff.material = lidlYellow; cuff.parent = sh;
    const hand = BABYLON.MeshBuilder.CreateSphere(`lAH_${side}`, { diameter: 0.22, segments: 8 }, scene);
    hand.position.y = -0.69; hand.material = skinMat; hand.parent = sh;
    return sh;
  }
  const leftArm = buildArm(-1);
  const rightArm = buildArm(1);

  const headGroup = new BABYLON.TransformNode('lHead', scene);
  headGroup.position.y = 0.69; headGroup.parent = torsoGroup;
  const head = BABYLON.MeshBuilder.CreateSphere('lHeadSph', { diameter: 0.54, segments: 12 }, scene);
  head.material = skinMat; head.parent = headGroup;

  const shadesMat = makePBR('lShadesM', '#0f172a', 0.1, 0.9);
  const shades = BABYLON.MeshBuilder.CreateBox('lShades', { width: 0.38, height: 0.1, depth: 0.12 }, scene);
  shades.position.set(0, 0.03, 0.22); shades.material = shadesMat; shades.parent = headGroup;

  const beanieDome = BABYLON.MeshBuilder.CreateSphere('lBeanie', { diameter: 0.59, slice: 0.58, segments: 12 }, scene);
  beanieDome.position.y = 0.05; beanieDome.material = lidlBlue; beanieDome.parent = headGroup;
  const beanieCuff = BABYLON.MeshBuilder.CreateTorus('lBeanieCuff', { diameter: 0.55, thickness: 0.13, tessellation: 16 }, scene);
  beanieCuff.position.y = 0.09; beanieCuff.material = lidlYellow; beanieCuff.parent = headGroup;
  const pomPom = BABYLON.MeshBuilder.CreateSphere('lPom', { diameter: 0.19, segments: 8 }, scene);
  pomPom.position.set(0, 0.38, -0.02); pomPom.material = lidlRed; pomPom.parent = headGroup;
  const beanieTag = BABYLON.MeshBuilder.CreateBox('lBeanieTag', { width: 0.16, height: 0.11, depth: 0.04 }, scene);
  beanieTag.position.set(0, 0.1, 0.31); beanieTag.material = lidlPatchMat; beanieTag.parent = headGroup;

  // Hook into Graphics Manager tier switches for wet runway MirrorTexture
  if (gfx) {
    gfx.registerShadowCaster(char, true);
    gfx.registerShadowCaster(hangar, false);
    gfx.onTierChange(() => rebuildPuddleMirror());
  }
  rebuildPuddleMirror();

  // =========================================================================
  // 3. STATE MACHINE: 'walk' -> 'unbolt' -> 'takeoff' -> DONE!
  // =========================================================================
  const state = {
    phase: 'walk',
    charPos: new BABYLON.Vector3(-4.5, 0, 42),
    charYaw: Math.PI,
    walkCycle: 0,
    phaseTimer: 0,
    planeZ: 21,
    planeY: 2.35,
    planePitch: 0,
    planeSpeed: 0,
    canBoard: false,
    headingYaw: 0,
  };

  function localToWorld(localVec) {
    root.computeWorldMatrix(true);
    return BABYLON.Vector3.TransformCoordinates(localVec, root.getWorldMatrix());
  }

  function placeAt(startWorldPos, targetWorldPos, aircraft, camera) {
    const toTarget = targetWorldPos.subtract(startWorldPos);
    const headingYaw = Math.atan2(-toTarget.x, -toTarget.z);
    state.headingYaw = headingYaw;

    const stripY = Math.max(36, startWorldPos.y - 16);
    root.position.set(startWorldPos.x, stripY, startWorldPos.z);
    setYXZQuaternion(root, 0, headingYaw, 0);
    root.setEnabled(true);
    root.computeWorldMatrix(true);

    if (mirrorTex) {
      mirrorTex.mirrorPlane = new BABYLON.Plane(0, -1, 0, stripY + 0.08);
    }
    if (aircraft) {
      extraReflectors = aircraft.getReflectionMeshes();
      refreshMirrorRenderList();
    }

    state.phase = 'walk';
    state.charPos.set(-4.5, 0, 38);
    state.charYaw = Math.PI;
    state.walkCycle = 0;
    state.phaseTimer = 0;
    state.planeZ = 21;
    state.planeY = 2.35;
    state.planePitch = 0;
    state.planeSpeed = 0;
    state.canBoard = false;

    char.setEnabled(true);
    char.position.copyFrom(state.charPos);
    char.rotation.set(0, state.charYaw, 0);
    char.scaling.setAll(1);
    chocksGroup.setEnabled(true);
    boardRing.setEnabled(true);

    if (aircraft) {
      aircraft.root.position.copyFrom(localToWorld(new BABYLON.Vector3(0, state.planeY, state.planeZ)));
      setYXZQuaternion(aircraft.root, 0, state.headingYaw, 0);
      aircraft.updateVisuals(0.016, false, 18, true, false);
    }
    if (camera) {
      camera.rotationQuaternion = null;
      camera.position.copyFrom(localToWorld(new BABYLON.Vector3(state.charPos.x * 0.55 - 1.2, 4.3, state.charPos.z + 8.6)));
      camera.setTarget(localToWorld(new BABYLON.Vector3(0, 2.2, 22)));
    }
  }

  function triggerBoard() {
    if (state.phase !== 'walk') return false;
    state.phase = 'unbolt';
    state.phaseTimer = 0;
    boardRing.setEnabled(false);
    return true;
  }

  function hide() {
    root.setEnabled(false);
  }

  function update(dt, elapsed, inputX, inputY, aircraft, camera, onSoundUnbolt, onTakeoffComplete) {
    if (!root.isEnabled()) return;

    sock.rotation.y = Math.sin(elapsed * 4.5) * 0.25;
    for (const l of edgeLights) {
      l.mesh.scaling.setAll(0.85 + Math.sin(elapsed * 5 + l.phase) * 0.25);
    }
    boardRing.scaling.setAll(0.92 + Math.sin(elapsed * 5.5) * 0.12);

    if (state.phase === 'walk') {
      const moveSpeed = 7.4;
      const moving = Math.hypot(inputX, inputY) > 0.08;
      if (moving) {
        const vx = inputX * moveSpeed;
        const vz = -inputY * moveSpeed;
        state.charPos.x = Math.max(-11.2, Math.min(11.2, state.charPos.x + vx * dt));
        state.charPos.z = Math.max(10, Math.min(56, state.charPos.z + vz * dt));
        const targetYaw = Math.atan2(vx, vz);
        let diff = targetYaw - state.charYaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        state.charYaw += diff * Math.min(1, dt * 11);
        state.walkCycle += dt * 10.5;
      } else {
        state.walkCycle *= Math.pow(0.05, dt);
      }

      const swing = moving ? Math.sin(state.walkCycle) * 0.65 : 0;
      leftLeg.rotation.x = swing;
      rightLeg.rotation.x = -swing;
      leftArm.rotation.x = -swing * 0.8;
      rightArm.rotation.x = swing * 0.8;
      torsoGroup.position.y = 1.38 + (moving ? Math.abs(Math.cos(state.walkCycle)) * 0.08 : Math.sin(elapsed * 2.5) * 0.02);

      char.position.copyFrom(state.charPos);
      char.rotation.set(0, state.charYaw, 0);

      const pWorld = localToWorld(new BABYLON.Vector3(0, state.planeY, state.planeZ));
      aircraft.root.position.copyFrom(pWorld);
      setYXZQuaternion(aircraft.root, 0, state.headingYaw, 0);
      aircraft.updateVisuals(dt, false, 18, true, false);
      aircraft.resetTrails();

      const distToPlane = Math.hypot(state.charPos.x - (-2.2), state.charPos.z - 21.5);
      state.canBoard = distToPlane < 6.8;

      const camTarget = localToWorld(new BABYLON.Vector3(state.charPos.x * 0.55 - 1.2, 4.3, state.charPos.z + 8.6));
      const lookTarget = localToWorld(new BABYLON.Vector3(state.charPos.x * 0.45, 2.1, state.charPos.z - 8.5));
      BABYLON.Vector3.LerpToRef(camera.position, camTarget, Math.min(1, dt * 6), camera.position);
      camera.setTarget(lookTarget);
    } else if (state.phase === 'unbolt') {
      state.phaseTimer += dt;
      if (state.phaseTimer < 0.7) {
        torsoGroup.rotation.x = 0.55;
        rightArm.rotation.x = -1.2 + Math.sin(state.phaseTimer * 26) * 0.4;
        if (state.phaseTimer > 0.45 && chocksGroup.isEnabled()) {
          chocksGroup.setEnabled(false);
          if (onSoundUnbolt) onSoundUnbolt(false);
        }
      } else if (state.phaseTimer < 1.35) {
        const f = (state.phaseTimer - 0.7) / 0.65;
        torsoGroup.rotation.x = 0;
        BABYLON.Vector3.LerpToRef(state.charPos, new BABYLON.Vector3(0, 2.5, 20.5), f, char.position);
        char.scaling.setAll(1 - f * 0.45);
      } else {
        char.setEnabled(false);
        char.scaling.setAll(1);
        state.phase = 'takeoff';
        state.phaseTimer = 0;
        state.planeSpeed = 8;
        if (onSoundUnbolt) onSoundUnbolt(true);
      }

      const camTarget = localToWorld(new BABYLON.Vector3(-8.5, 4.8, 28));
      BABYLON.Vector3.LerpToRef(camera.position, camTarget, Math.min(1, dt * 4), camera.position);
      camera.setTarget(localToWorld(new BABYLON.Vector3(0, 2.5, 20)));
    } else if (state.phase === 'takeoff') {
      state.phaseTimer += dt;
      state.planeSpeed = Math.min(82, state.planeSpeed + 36 * dt);
      state.planeZ -= state.planeSpeed * dt;

      if (state.planeZ < -22) {
        state.planePitch = Math.min(0.24, state.planePitch + dt * 0.35);
        state.planeY += Math.sin(state.planePitch) * state.planeSpeed * dt;
      }

      const pWorld = localToWorld(new BABYLON.Vector3(0, state.planeY, state.planeZ));
      aircraft.root.position.copyFrom(pWorld);
      setYXZQuaternion(aircraft.root, state.planePitch, state.headingYaw, 0);
      aircraft.updateVisuals(dt, true, state.planeSpeed, true, false);

      const camTarget = localToWorld(new BABYLON.Vector3(0, state.planeY + 5.2, state.planeZ + 17.5));
      const lookTarget = localToWorld(new BABYLON.Vector3(0, state.planeY + 2.2, state.planeZ - 26));
      BABYLON.Vector3.LerpToRef(camera.position, camTarget, Math.min(1, dt * 8), camera.position);
      camera.setTarget(lookTarget);

      if (state.planeZ < -72) {
        const handoffPos = localToWorld(new BABYLON.Vector3(0, state.planeY, state.planeZ));
        if (onTakeoffComplete) {
          onTakeoffComplete({
            pos: handoffPos,
            yaw: state.headingYaw,
            pitch: state.planePitch,
            speed: Math.max(66, state.planeSpeed),
          });
        }
      }
    }
  }

  return {
    root,
    state,
    placeAt,
    triggerBoard,
    hide,
    update,
  };
}
