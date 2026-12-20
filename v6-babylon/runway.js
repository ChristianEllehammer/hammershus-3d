import * as BABYLON from '@babylonjs/core';

// ============================================================================
// PRE-FLIGHT BORNHOLM RUNWAY & 3RD-PERSON FULL LIDL-DRIP CHARACTER (Babylon.js)
// Features:
//  - Full Lidl kit: Beanie w/ pom-pom, Jumpsuit w/ Lidl crest, Striped Socks, Clogs!
//  - Coastal Bornholm tarmac airstrip, windsock, wheel chocks, runway lights
//  - 3rd-person walk -> unbolt wheel chocks & board -> rolling runway takeoff!
// ============================================================================

function c3(hex) {
  return BABYLON.Color3.FromHexString(hex);
}

function makeLidlLogoTexture(scene, bgColor = '#ffffff', size = 256) {
  const tex = new BABYLON.DynamicTexture('lidlLogoTex', { width: size, height: size }, scene, true);
  const ctx = tex.getContext();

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

  tex.update(true);
  return tex;
}

function makeRunwayTexture(scene) {
  const tex = new BABYLON.DynamicTexture('runwayTex', { width: 512, height: 1024 }, scene, true);
  const ctx = tex.getContext();

  ctx.fillStyle = '#3d4450';
  ctx.fillRect(0, 0, 512, 1024);
  for (let i = 0; i < 8000; i++) {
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

  for (let i = 0; i < 6; i++) {
    ctx.fillRect(62 + i * 68, 860, 40, 110);
  }
  for (let y = 40; y < 820; y += 96) {
    ctx.fillRect(248, y, 16, 54);
  }

  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 78px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('09', 256, 795);

  tex.anisotropicFilteringLevel = 8;
  tex.update(true);
  return tex;
}

export function createRunwayPreFlight(scene) {
  const root = new BABYLON.TransformNode('runwayRoot', scene);
  root.setEnabled(false);

  const STRIP_Y = 74;
  const STRIP_LEN = 135;
  const STRIP_W = 24;

  function pbr(name, hex, roughness = 0.72, metallic = 0.05) {
    const m = new BABYLON.PBRMaterial(name, scene);
    m.albedoColor = c3(hex);
    m.roughness = roughness;
    m.metallic = metallic;
    return m;
  }

  // 1. Coastal Cliffside Concrete Deck & Asphalt Runway
  const deckMat = pbr('rwDeckMat', '#57534e', 0.92, 0.04);
  const deck = BABYLON.MeshBuilder.CreateBox('rwDeck', { width: STRIP_W + 10, height: 10, depth: STRIP_LEN + 12 }, scene);
  deck.position.set(0, -5.2, 0); deck.material = deckMat; deck.receiveShadows = true; deck.parent = root;

  const cliffPillar = BABYLON.MeshBuilder.CreateCylinder('rwCliff', { diameterTop: 48, diameterBottom: 96, height: STRIP_Y + 6, tessellation: 12 }, scene);
  cliffPillar.position.set(0, -STRIP_Y * 0.5 - 6, 10);
  cliffPillar.material = pbr('rwCliffMat', '#4b423b', 0.95, 0.04);
  cliffPillar.parent = root;

  const runwayTex = makeRunwayTexture(scene);
  const tarmacMat = new BABYLON.PBRMaterial('rwTarmacMat', scene);
  tarmacMat.albedoTexture = runwayTex;
  tarmacMat.roughness = 0.48;
  tarmacMat.metallic = 0.12;
  const tarmac = BABYLON.MeshBuilder.CreateGround('rwTarmac', { width: STRIP_W, height: STRIP_LEN }, scene);
  tarmac.position.y = 0.06;
  tarmac.material = tarmacMat;
  tarmac.receiveShadows = true;
  tarmac.parent = root;

  // Glowing edge runway lights
  const amberBulbMat = new BABYLON.StandardMaterial('rwAmberBulb', scene);
  amberBulbMat.disableLighting = true; amberBulbMat.emissiveColor = c3('#fbbf24');
  const cyanBulbMat = new BABYLON.StandardMaterial('rwCyanBulb', scene);
  cyanBulbMat.disableLighting = true; cyanBulbMat.emissiveColor = c3('#38f8ff');

  const edgeLights = [];
  for (let z = -STRIP_LEN * 0.46; z <= STRIP_LEN * 0.46; z += 13) {
    for (const side of [-1, 1]) {
      const isEnd = z < -STRIP_LEN * 0.35;
      const bulb = BABYLON.MeshBuilder.CreateSphere(`rwLight_${z}_${side}`, { diameter: 0.64, segments: 6 }, scene);
      bulb.material = isEnd ? cyanBulbMat : amberBulbMat;
      bulb.position.set(side * (STRIP_W * 0.5 + 0.6), 0.45, z);
      bulb.parent = root;
      edgeLights.push({ mesh: bulb, phase: z * 0.15 });
    }
  }

  // Bornholm Airfield Lidl Hangar Hut + Windsock
  const lidlBlue = pbr('lidlBlue', '#0050aa', 0.68, 0.04);
  const lidlYellow = pbr('lidlYellow', '#fff000', 0.55, 0.04);
  const lidlRed = pbr('lidlRed', '#e60a14', 0.58, 0.04);
  const lidlWhite = pbr('lidlWhite', '#ffffff', 0.7, 0.04);
  const skinMat = pbr('lidlSkin', '#f1c29b', 0.78, 0.02);

  const hangar = BABYLON.MeshBuilder.CreateBox('rwHangar', { width: 10, height: 5.4, depth: 14 }, scene);
  hangar.position.set(-16.5, 2.7, 38); hangar.material = lidlBlue; hangar.parent = root;
  const hRoof = BABYLON.MeshBuilder.CreateBox('rwHRoof', { width: 10.8, height: 0.8, depth: 14.8 }, scene);
  hRoof.position.set(-16.5, 5.7, 38); hRoof.material = lidlYellow; hRoof.parent = root;
  const hStripe = BABYLON.MeshBuilder.CreateBox('rwHStripe', { width: 10.2, height: 0.7, depth: 14.2 }, scene);
  hStripe.position.set(-16.5, 4.9, 38); hStripe.material = lidlRed; hStripe.parent = root;

  const pole = BABYLON.MeshBuilder.CreateCylinder('rwWindPole', { diameterTop: 0.24, diameterBottom: 0.32, height: 7, tessellation: 8 }, scene);
  pole.position.set(14.5, 3.5, 24); pole.material = pbr('rwPoleMat', '#e2e8f0', 0.4, 0.3); pole.parent = root;
  const sock = BABYLON.MeshBuilder.CreateCylinder('rwWindSock', { diameterTop: 0, diameterBottom: 1.1, height: 2.8, tessellation: 8 }, scene);
  sock.rotation.z = -Math.PI / 2;
  sock.position.set(15.9, 6.7, 24);
  sock.material = pbr('rwSockMat', '#f97316', 0.7, 0.04);
  sock.parent = root;

  // Removable Yellow Wheel Chocks & Red Bolts
  const chocksGroup = new BABYLON.TransformNode('rwChocks', scene);
  chocksGroup.parent = root;
  const chockMat = pbr('rwChockMat', '#facc15', 0.55, 0.05);
  const boltMat = pbr('rwBoltMat', '#e60a14', 0.4, 0.6);
  boltMat.emissiveColor = c3('#991b1b'); boltMat.emissiveIntensity = 0.7;

  [[-2.6, 22], [2.6, 22], [0, 17.5]].forEach(([cx, cz], i) => {
    const ch = BABYLON.MeshBuilder.CreateBox(`rwChock_${i}`, { width: 0.95, height: 0.5, depth: 0.65 }, scene);
    ch.position.set(cx, 0.25, cz); ch.material = chockMat; ch.parent = chocksGroup;
    const bolt = BABYLON.MeshBuilder.CreateCylinder(`rwBolt_${i}`, { diameter: 0.44, height: 0.85, tessellation: 8 }, scene);
    bolt.position.set(cx, 0.55, cz); bolt.material = boltMat; bolt.parent = chocksGroup;
  });

  // Pulsing Boarding Zone Ring next to cockpit
  const ringMat = new BABYLON.StandardMaterial('rwBoardRingMat', scene);
  ringMat.disableLighting = true; ringMat.emissiveColor = c3('#fff000'); ringMat.alpha = 0.85; ringMat.backFaceCulling = false;
  const boardRing = BABYLON.MeshBuilder.CreateTorus('rwBoardRing', { diameter: 5.9, thickness: 0.38, tessellation: 28 }, scene);
  boardRing.position.set(-4.2, 0.14, 21.5);
  boardRing.material = ringMat;
  boardRing.parent = root;

  // =========================================================================
  // 2. 3RD-PERSON FULL LIDL-DRIP CHARACTER
  // =========================================================================
  const char = new BABYLON.TransformNode('lidlChar', scene);
  char.parent = root;

  const lidlLogoTex = makeLidlLogoTexture(scene, '#ffffff', 256);
  const lidlPatchMat = new BABYLON.PBRMaterial('lidlPatchMat', scene);
  lidlPatchMat.albedoTexture = lidlLogoTex; lidlPatchMat.roughness = 0.6; lidlPatchMat.metallic = 0.04; lidlPatchMat.backFaceCulling = false;

  function buildLeg(side, tag) {
    const hip = new BABYLON.TransformNode(`hip_${tag}`, scene);
    hip.position.set(side * 0.23, 0.96, 0);
    hip.parent = char;

    const pant = BABYLON.MeshBuilder.CreateBox(`pant_${tag}`, { width: 0.32, height: 0.66, depth: 0.34 }, scene);
    pant.position.y = -0.33; pant.material = lidlBlue; pant.parent = hip;
    const stripe = BABYLON.MeshBuilder.CreateBox(`stripe_${tag}`, { width: 0.05, height: 0.64, depth: 0.12 }, scene);
    stripe.position.set(side * 0.155, -0.33, 0); stripe.material = lidlYellow; stripe.parent = hip;

    const sockM = BABYLON.MeshBuilder.CreateCylinder(`sock_${tag}`, { diameterTop: 0.23, diameterBottom: 0.22, height: 0.24, tessellation: 10 }, scene);
    sockM.position.y = -0.74; sockM.material = lidlWhite; sockM.parent = hip;
    const sRing1 = BABYLON.MeshBuilder.CreateCylinder(`sr1_${tag}`, { diameter: 0.24, height: 0.035, tessellation: 10 }, scene);
    sRing1.position.y = -0.68; sRing1.material = lidlRed; sRing1.parent = hip;
    const sRing2 = BABYLON.MeshBuilder.CreateCylinder(`sr2_${tag}`, { diameter: 0.24, height: 0.035, tessellation: 10 }, scene);
    sRing2.position.y = -0.72; sRing2.material = lidlYellow; sRing2.parent = hip;
    const sRing3 = BABYLON.MeshBuilder.CreateCylinder(`sr3_${tag}`, { diameter: 0.24, height: 0.035, tessellation: 10 }, scene);
    sRing3.position.y = -0.76; sRing3.material = lidlBlue; sRing3.parent = hip;

    const sole = BABYLON.MeshBuilder.CreateBox(`sole_${tag}`, { width: 0.27, height: 0.09, depth: 0.48 }, scene);
    sole.position.set(0, -0.91, 0.08); sole.material = lidlWhite; sole.parent = hip;
    const clogBack = BABYLON.MeshBuilder.CreateBox(`cb_${tag}`, { width: 0.26, height: 0.13, depth: 0.18 }, scene);
    clogBack.position.set(0, -0.83, -0.04); clogBack.material = lidlBlue; clogBack.parent = hip;
    const clogMid = BABYLON.MeshBuilder.CreateBox(`cm_${tag}`, { width: 0.27, height: 0.14, depth: 0.16 }, scene);
    clogMid.position.set(0, -0.83, 0.11); clogMid.material = lidlYellow; clogMid.parent = hip;
    const clogToe = BABYLON.MeshBuilder.CreateBox(`ct_${tag}`, { width: 0.26, height: 0.13, depth: 0.16 }, scene);
    clogToe.position.set(0, -0.84, 0.25); clogToe.material = lidlRed; clogToe.parent = hip;

    return hip;
  }

  const leftLeg = buildLeg(-1, 'L');
  const rightLeg = buildLeg(1, 'R');

  const torsoGroup = new BABYLON.TransformNode('lidlTorso', scene);
  torsoGroup.position.y = 1.38;
  torsoGroup.parent = char;

  const chestBox = BABYLON.MeshBuilder.CreateBox('lidlChest', { width: 0.84, height: 0.86, depth: 0.44 }, scene);
  chestBox.material = lidlBlue; chestBox.parent = torsoGroup;
  const frontPatch = BABYLON.MeshBuilder.CreatePlane('lidlFrontPatch', { width: 0.72, height: 0.72, sideOrientation: BABYLON.Mesh.DOUBLESIDE }, scene);
  frontPatch.position.set(0, 0.02, 0.225); frontPatch.material = lidlPatchMat; frontPatch.parent = torsoGroup;
  const backPatch = BABYLON.MeshBuilder.CreatePlane('lidlBackPatch', { width: 0.72, height: 0.72, sideOrientation: BABYLON.Mesh.DOUBLESIDE }, scene);
  backPatch.position.set(0, 0.02, -0.225); backPatch.rotation.y = Math.PI; backPatch.material = lidlPatchMat; backPatch.parent = torsoGroup;

  const belt = BABYLON.MeshBuilder.CreateBox('lidlBelt', { width: 0.87, height: 0.1, depth: 0.47 }, scene);
  belt.position.y = -0.38; belt.material = lidlRed; belt.parent = torsoGroup;
  const collar = BABYLON.MeshBuilder.CreateTorus('lidlCollar', { diameter: 0.48, thickness: 0.11, tessellation: 14 }, scene);
  collar.position.y = 0.43; collar.material = lidlYellow; collar.parent = torsoGroup;

  function buildArm(side, tag) {
    const sh = new BABYLON.TransformNode(`arm_${tag}`, scene);
    sh.position.set(side * 0.54, 0.34, 0);
    sh.parent = torsoGroup;
    const cap = BABYLON.MeshBuilder.CreateBox(`cap_${tag}`, { width: 0.26, height: 0.18, depth: 0.28 }, scene);
    cap.material = lidlRed; cap.parent = sh;
    const sleeve = BABYLON.MeshBuilder.CreateBox(`slv_${tag}`, { width: 0.23, height: 0.52, depth: 0.24 }, scene);
    sleeve.position.y = -0.32; sleeve.material = lidlBlue; sleeve.parent = sh;
    const cuff = BABYLON.MeshBuilder.CreateBox(`cuf_${tag}`, { width: 0.24, height: 0.09, depth: 0.25 }, scene);
    cuff.position.y = -0.58; cuff.material = lidlYellow; cuff.parent = sh;
    const hand = BABYLON.MeshBuilder.CreateSphere(`hnd_${tag}`, { diameter: 0.22, segments: 8 }, scene);
    hand.position.y = -0.69; hand.material = skinMat; hand.parent = sh;
    return sh;
  }
  const leftArm = buildArm(-1, 'L');
  const rightArm = buildArm(1, 'R');

  const headGroup = new BABYLON.TransformNode('lidlHead', scene);
  headGroup.position.y = 0.69;
  headGroup.parent = torsoGroup;

  const head = BABYLON.MeshBuilder.CreateSphere('lidlHeadM', { diameter: 0.54, segments: 12 }, scene);
  head.material = skinMat; head.parent = headGroup;
  const shadesMat = pbr('shadesMat', '#0f172a', 0.12, 0.9);
  const shades = BABYLON.MeshBuilder.CreateBox('lidlShades', { width: 0.38, height: 0.1, depth: 0.12 }, scene);
  shades.position.set(0, 0.03, 0.22); shades.material = shadesMat; shades.parent = headGroup;

  const beanieDome = BABYLON.MeshBuilder.CreateSphere('beanieDome', { diameter: 0.59, slice: 0.58, segments: 12 }, scene);
  beanieDome.position.y = 0.05; beanieDome.material = lidlBlue; beanieDome.parent = headGroup;
  const beanieCuff = BABYLON.MeshBuilder.CreateTorus('beanieCuff', { diameter: 0.55, thickness: 0.13, tessellation: 16 }, scene);
  beanieCuff.position.y = 0.09; beanieCuff.material = lidlYellow; beanieCuff.parent = headGroup;
  const pomPom = BABYLON.MeshBuilder.CreateSphere('beaniePom', { diameter: 0.19, segments: 8 }, scene);
  pomPom.position.set(0, 0.38, -0.02); pomPom.material = lidlRed; pomPom.parent = headGroup;
  const beanieTag = BABYLON.MeshBuilder.CreateBox('beanieTag', { width: 0.16, height: 0.11, depth: 0.04 }, scene);
  beanieTag.position.set(0, 0.1, 0.31); beanieTag.material = lidlPatchMat; beanieTag.parent = headGroup;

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
    root.rotation.set(0, headingYaw, 0);
    root.setEnabled(true);
    root.computeWorldMatrix(true);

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
    char.scaling.set(1, 1, 1);
    torsoGroup.rotation.x = 0;
    chocksGroup.setEnabled(true);
    boardRing.isVisible = true;

    if (aircraft) {
      aircraft.root.position.copyFrom(localToWorld(new BABYLON.Vector3(0, state.planeY, state.planeZ)));
      aircraft.root.rotationQuaternion = BABYLON.Quaternion.RotationYawPitchRoll(state.headingYaw, 0, 0);
      aircraft.updateVisuals(0.016, false, 18, true, false);
      aircraft.resetTrails();
    }
    if (camera) {
      camera.upVector.set(0, 1, 0);
      camera.position.copyFrom(localToWorld(new BABYLON.Vector3(state.charPos.x * 0.55 - 1.2, 4.3, state.charPos.z + 8.6)));
      camera.setTarget(localToWorld(new BABYLON.Vector3(0, 2.2, 22)));
    }
  }

  function triggerBoard() {
    if (state.phase !== 'walk') return false;
    state.phase = 'unbolt';
    state.phaseTimer = 0;
    boardRing.isVisible = false;
    return true;
  }

  function hide() {
    root.setEnabled(false);
  }

  function update(dt, elapsed, inputX, inputY, aircraft, camera, onSoundUnbolt, onTakeoffComplete) {
    if (!root.isEnabled()) return;

    sock.rotation.y = Math.sin(elapsed * 4.5) * 0.25;
    for (const l of edgeLights) {
      const s = 0.85 + Math.sin(elapsed * 5 + l.phase) * 0.25;
      l.mesh.scaling.set(s, s, s);
    }
    const rs = 0.92 + Math.sin(elapsed * 5.5) * 0.12;
    boardRing.scaling.set(rs, rs, rs);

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
      aircraft.root.rotationQuaternion = BABYLON.Quaternion.RotationYawPitchRoll(state.headingYaw, 0, 0);
      aircraft.updateVisuals(dt, false, 18, true, false);
      aircraft.resetTrails();

      const distToPlane = Math.hypot(state.charPos.x - (-2.2), state.charPos.z - 21.5);
      state.canBoard = distToPlane < 6.8;

      const camTarget = localToWorld(new BABYLON.Vector3(state.charPos.x * 0.55 - 1.2, 4.3, state.charPos.z + 8.6));
      const lookTarget = localToWorld(new BABYLON.Vector3(state.charPos.x * 0.45, 2.1, state.charPos.z - 8.5));
      camera.upVector.set(0, 1, 0);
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
        const sc = 1 - f * 0.45;
        char.scaling.set(sc, sc, sc);
      } else {
        char.setEnabled(false);
        char.scaling.set(1, 1, 1);
        state.phase = 'takeoff';
        state.phaseTimer = 0;
        state.planeSpeed = 8;
        if (onSoundUnbolt) onSoundUnbolt(true);
      }

      const camTarget = localToWorld(new BABYLON.Vector3(-8.5, 4.8, 28));
      camera.upVector.set(0, 1, 0);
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
      aircraft.root.rotationQuaternion = BABYLON.Quaternion.RotationYawPitchRoll(state.headingYaw, state.planePitch, 0);
      aircraft.updateVisuals(dt, true, state.planeSpeed, true, false);

      const camTarget = localToWorld(new BABYLON.Vector3(0, state.planeY + 5.2, state.planeZ + 17.5));
      const lookTarget = localToWorld(new BABYLON.Vector3(0, state.planeY + 2.2, state.planeZ - 26));
      camera.upVector.set(0, 1, 0);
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
