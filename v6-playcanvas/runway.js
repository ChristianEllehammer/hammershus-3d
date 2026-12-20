import * as pc from 'playcanvas';
import {
  clamp,
  RAD2DEG,
  setYXZRotation,
  canvasToTexture,
  makeStandardMat,
  makeMeshEntity,
  createBoxMesh,
  createSphereMesh,
  createCylinderMesh,
  createConeMesh,
  createPlaneMesh,
  createQuadMesh,
  createRingMesh,
  createTorusMesh,
} from './pbr.js?v=22';

// ============================================================================
// PRE-FLIGHT BORNHOLM RUNWAY & 3RD-PERSON FULL LIDL-DRIP CHARACTER
// ============================================================================

function makeLidlLogoTexture(device, bgColor = '#ffffff', size = 256) {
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

  return canvasToTexture(device, c, { isColor: true, repeat: false });
}

function makeRunwayTexture(device) {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 1024;
  const ctx = c.getContext('2d');

  ctx.fillStyle = '#3d4450';
  ctx.fillRect(0, 0, 512, 1024);
  for (let i = 0; i < 6000; i++) {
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

  return canvasToTexture(device, c, { isColor: true, repeat: false, anisotropy: 8 });
}

export function createRunwayPreFlight(app) {
  const device = app.graphicsDevice;
  const root = new pc.Entity('RunwayPreFlight');
  root.enabled = false;
  app.root.addChild(root);

  const STRIP_Y = 74;
  const STRIP_LEN = 135;
  const STRIP_W = 24;
  const unitBox = createBoxMesh(device, 1, 1, 1);

  // 1. Coastal Cliffside Concrete Deck & Asphalt Runway
  const deckMat = makeStandardMat({ color: 0x57534e, roughness: 0.92 });
  makeMeshEntity('Deck', unitBox, deckMat, {
    parent: root, pos: [0, -5.2, 0], scale: [STRIP_W + 10, 10, STRIP_LEN + 12], receiveShadows: true,
  });

  makeMeshEntity('CliffPillar', createCylinderMesh(device, 24, 48, STRIP_Y + 6, 12), makeStandardMat({ color: 0x4b423b, roughness: 0.95 }), {
    parent: root, pos: [0, -STRIP_Y * 0.5 - 6, 10],
  });

  const runwayTex = makeRunwayTexture(device);
  const tarmacMat = makeStandardMat({ color: 0xffffff, diffuseMap: runwayTex, roughness: 0.48, metalness: 0.14 });
  makeMeshEntity('Tarmac', createPlaneMesh(device, STRIP_W, STRIP_LEN, 1, 1), tarmacMat, {
    parent: root, pos: [0, 0.05, 0], receiveShadows: true,
  });

  // Glowing edge runway lights
  const lightBulbMesh = createSphereMesh(device, 0.32, 8, 8);
  const amberBulbMat = makeStandardMat({ color: 0xfbbf24, emissive: 0xfbbf24, emissiveIntensity: 3.5, useLighting: false });
  const cyanBulbMat = makeStandardMat({ color: 0x38f8ff, emissive: 0x38f8ff, emissiveIntensity: 3.5, useLighting: false });
  const edgeLights = [];
  for (let z = -STRIP_LEN * 0.46; z <= STRIP_LEN * 0.46; z += 13) {
    for (const side of [-1, 1]) {
      const isEnd = z < -STRIP_LEN * 0.35;
      const bulb = makeMeshEntity('EdgeLight', lightBulbMesh, isEnd ? cyanBulbMat : amberBulbMat, {
        parent: root, pos: [side * (STRIP_W * 0.5 + 0.6), 0.45, z],
      });
      edgeLights.push({ entity: bulb, phase: z * 0.15 });
    }
  }

  // Bornholm Airfield Lidl Hangar Hut + Windsock
  const lidlBlue = makeStandardMat({ color: 0x0050aa, roughness: 0.68 });
  const lidlYellow = makeStandardMat({ color: 0xfff000, roughness: 0.55 });
  const lidlRed = makeStandardMat({ color: 0xe60a14, roughness: 0.58 });
  const lidlWhite = makeStandardMat({ color: 0xffffff, roughness: 0.7 });
  const skinMat = makeStandardMat({ color: 0xf1c29b, roughness: 0.78 });

  makeMeshEntity('Hangar', unitBox, lidlBlue, { parent: root, pos: [-16.5, 2.7, 38], scale: [10, 5.4, 14], castShadows: true });
  makeMeshEntity('HangarRoof', unitBox, lidlYellow, { parent: root, pos: [-16.5, 5.7, 38], scale: [10.8, 0.8, 14.8] });
  makeMeshEntity('HangarStripe', unitBox, lidlRed, { parent: root, pos: [-16.5, 4.9, 38], scale: [10.2, 0.7, 14.2] });

  makeMeshEntity('WindsockPole', createCylinderMesh(device, 0.12, 0.16, 7, 8), makeStandardMat({ color: 0xe2e8f0 }), {
    parent: root, pos: [14.5, 3.5, 24],
  });
  const sock = makeMeshEntity('Windsock', createConeMesh(device, 0.55, 2.8, 8), makeStandardMat({ color: 0xf97316 }), {
    parent: root, pos: [15.9, 6.7, 24], rot: [0, 0, -90],
  });

  // Removable Yellow Wheel Chocks & Red Bolts
  const chocksGroup = new pc.Entity('WheelChocks');
  root.addChild(chocksGroup);
  const chockMat = makeStandardMat({ color: 0xfacc15, roughness: 0.55 });
  const boltMat = makeStandardMat({ color: 0xe60a14, emissive: 0x991b1b, emissiveIntensity: 0.7, metalness: 0.6 });
  const boltMesh = createCylinderMesh(device, 0.22, 0.22, 0.85, 8);
  for (const [cx, cz] of [[-2.6, 22], [2.6, 22], [0, 17.5]]) {
    makeMeshEntity('Chock', unitBox, chockMat, { parent: chocksGroup, pos: [cx, 0.25, cz], scale: [0.95, 0.5, 0.65] });
    makeMeshEntity('Bolt', boltMesh, boltMat, { parent: chocksGroup, pos: [cx, 0.55, cz] });
  }

  // Pulsing Boarding Zone Ring next to cockpit
  const ringMat = makeStandardMat({
    color: 0xfff000,
    emissive: 0xfff000,
    emissiveIntensity: 1.5,
    opacity: 0.85,
    blendType: pc.BLEND_NORMAL,
    useLighting: false,
    cull: pc.CULLFACE_NONE,
  });
  const boardRing = makeMeshEntity('BoardRing', createRingMesh(device, 2.6, 3.3, 28), ringMat, {
    parent: root, pos: [-4.2, 0.14, 21.5],
  });

  // =========================================================================
  // 2. 3RD-PERSON FULL LIDL-DRIP CHARACTER (Beanie, Jumpsuit, Socks, Clogs!)
  // =========================================================================
  const char = new pc.Entity('LidlPilot');
  root.addChild(char);

  const lidlLogoTex = makeLidlLogoTexture(device, '#ffffff', 256);
  const lidlPatchMat = makeStandardMat({ color: 0xffffff, diffuseMap: lidlLogoTex, roughness: 0.6 });
  const sockCyl = createCylinderMesh(device, 0.115, 0.11, 0.24, 10);
  const sockRing = createCylinderMesh(device, 0.12, 0.12, 0.035, 10);

  function buildLeg(side) {
    const hip = new pc.Entity(side < 0 ? 'LeftLeg' : 'RightLeg');
    hip.setLocalPosition(side * 0.23, 0.96, 0);
    char.addChild(hip);

    makeMeshEntity('Pant', unitBox, lidlBlue, { parent: hip, pos: [0, -0.33, 0], scale: [0.32, 0.66, 0.34], castShadows: true });
    makeMeshEntity('Stripe', unitBox, lidlYellow, { parent: hip, pos: [side * 0.155, -0.33, 0], scale: [0.05, 0.64, 0.12] });

    makeMeshEntity('Sock', sockCyl, lidlWhite, { parent: hip, pos: [0, -0.74, 0] });
    makeMeshEntity('SR1', sockRing, lidlRed, { parent: hip, pos: [0, -0.68, 0] });
    makeMeshEntity('SR2', sockRing, lidlYellow, { parent: hip, pos: [0, -0.72, 0] });
    makeMeshEntity('SR3', sockRing, lidlBlue, { parent: hip, pos: [0, -0.76, 0] });

    makeMeshEntity('Sole', unitBox, lidlWhite, { parent: hip, pos: [0, -0.91, 0.08], scale: [0.27, 0.09, 0.48] });
    makeMeshEntity('ClogBack', unitBox, lidlBlue, { parent: hip, pos: [0, -0.83, -0.04], scale: [0.26, 0.13, 0.18] });
    makeMeshEntity('ClogMid', unitBox, lidlYellow, { parent: hip, pos: [0, -0.83, 0.11], scale: [0.27, 0.14, 0.16] });
    makeMeshEntity('ClogToe', unitBox, lidlRed, { parent: hip, pos: [0, -0.84, 0.25], scale: [0.26, 0.13, 0.16] });
    return hip;
  }

  const leftLeg = buildLeg(-1);
  const rightLeg = buildLeg(1);

  const torsoGroup = new pc.Entity('Torso');
  torsoGroup.setLocalPosition(0, 1.38, 0);
  char.addChild(torsoGroup);

  makeMeshEntity('Chest', unitBox, lidlBlue, { parent: torsoGroup, scale: [0.84, 0.86, 0.44], castShadows: true });
  const crestQuad = createQuadMesh(device, 0.68, 0.68);
  makeMeshEntity('ChestCrestF', crestQuad, lidlPatchMat, { parent: torsoGroup, pos: [0, 0.04, 0.225] });
  makeMeshEntity('ChestCrestB', crestQuad, lidlPatchMat, { parent: torsoGroup, pos: [0, 0.04, -0.225], rot: [0, 180, 0] });
  makeMeshEntity('Belt', unitBox, lidlRed, { parent: torsoGroup, pos: [0, -0.38, 0], scale: [0.87, 0.1, 0.47] });
  makeMeshEntity('Collar', createTorusMesh(device, 0.24, 0.055, 14, 8), lidlYellow, { parent: torsoGroup, pos: [0, 0.43, 0] });

  function buildArm(side) {
    const sh = new pc.Entity(side < 0 ? 'LeftArm' : 'RightArm');
    sh.setLocalPosition(side * 0.54, 0.34, 0);
    torsoGroup.addChild(sh);
    makeMeshEntity('Cap', unitBox, lidlRed, { parent: sh, scale: [0.26, 0.18, 0.28] });
    makeMeshEntity('Sleeve', unitBox, lidlBlue, { parent: sh, pos: [0, -0.32, 0], scale: [0.23, 0.52, 0.24], castShadows: true });
    makeMeshEntity('Cuff', unitBox, lidlYellow, { parent: sh, pos: [0, -0.58, 0], scale: [0.24, 0.09, 0.25] });
    makeMeshEntity('Hand', createSphereMesh(device, 0.11, 8, 8), skinMat, { parent: sh, pos: [0, -0.69, 0] });
    return sh;
  }
  const leftArm = buildArm(-1);
  const rightArm = buildArm(1);

  const headGroup = new pc.Entity('Head');
  headGroup.setLocalPosition(0, 0.69, 0);
  torsoGroup.addChild(headGroup);
  makeMeshEntity('Skull', createSphereMesh(device, 0.27, 12, 12), skinMat, { parent: headGroup, castShadows: true });
  makeMeshEntity('Shades', unitBox, makeStandardMat({ color: 0x0f172a, roughness: 0.1, metalness: 0.9 }), {
    parent: headGroup, pos: [0, 0.03, 0.22], scale: [0.38, 0.1, 0.12],
  });
  makeMeshEntity('BeanieDome', createSphereMesh(device, 0.295, 10, 12), lidlBlue, { parent: headGroup, pos: [0, 0.12, 0], scale: [1, 0.72, 1] });
  makeMeshEntity('BeanieCuff', createTorusMesh(device, 0.275, 0.065, 16, 8), lidlYellow, { parent: headGroup, pos: [0, 0.09, 0] });
  makeMeshEntity('PomPom', createSphereMesh(device, 0.095, 8, 8), lidlRed, { parent: headGroup, pos: [0, 0.36, -0.02] });
  makeMeshEntity('BeanieTag', unitBox, lidlPatchMat, { parent: headGroup, pos: [0, 0.1, 0.31], scale: [0.16, 0.11, 0.04] });

  // =========================================================================
  // 3. STATE MACHINE: 'walk' -> 'unbolt' -> 'takeoff' -> DONE
  // =========================================================================
  const state = {
    phase: 'walk',
    charPos: new pc.Vec3(-4.5, 0, 42),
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

  const _tmpWorld = new pc.Vec3();
  const _camTarget = new pc.Vec3();
  const _lookTarget = new pc.Vec3();
  const _lerpPos = new pc.Vec3();

  function localToWorld(lx, ly, lz, out = new pc.Vec3()) {
    _tmpWorld.set(lx, ly, lz);
    root.getWorldTransform().transformPoint(_tmpWorld, out);
    return out;
  }

  function placeAt(startWorldPos, targetWorldPos, aircraft, cameraEntity) {
    const dx = targetWorldPos.x - startWorldPos.x;
    const dz = targetWorldPos.z - startWorldPos.z;
    const headingYaw = Math.atan2(-dx, -dz);
    state.headingYaw = headingYaw;

    const stripY = Math.max(36, startWorldPos.y - 16);
    root.setLocalPosition(startWorldPos.x, stripY, startWorldPos.z);
    root.setLocalEulerAngles(0, headingYaw * RAD2DEG, 0);
    root.enabled = true;
    root.getWorldTransform(); // force world transform sync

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

    char.enabled = true;
    char.setLocalPosition(state.charPos);
    char.setLocalScale(1, 1, 1);
    char.setLocalEulerAngles(0, state.charYaw * RAD2DEG, 0);
    torsoGroup.setLocalEulerAngles(0, 0, 0);
    chocksGroup.enabled = true;
    boardRing.enabled = true;

    if (aircraft) {
      const pWorld = localToWorld(0, state.planeY, state.planeZ);
      aircraft.root.setPosition(pWorld);
      setYXZRotation(aircraft.root, 0, state.headingYaw, 0);
      aircraft.updateVisuals(0.016, false, 18, true, false);
    }
    if (cameraEntity) {
      cameraEntity.setPosition(localToWorld(state.charPos.x * 0.55 - 1.2, 4.3, state.charPos.z + 8.6));
      cameraEntity.lookAt(localToWorld(0, 2.2, 22));
    }
  }

  function triggerBoard() {
    if (state.phase !== 'walk') return false;
    state.phase = 'unbolt';
    state.phaseTimer = 0;
    boardRing.enabled = false;
    return true;
  }

  function hide() {
    root.enabled = false;
  }

  function update(dt, elapsed, inputX, inputY, aircraft, cameraEntity, onSoundUnbolt, onTakeoffComplete) {
    if (!root.enabled) return;

    sock.setLocalEulerAngles(0, Math.sin(elapsed * 4.5) * 14, -90);
    for (const l of edgeLights) {
      const s = 0.85 + Math.sin(elapsed * 5 + l.phase) * 0.25;
      l.entity.setLocalScale(s, s, s);
    }
    const rs = 0.92 + Math.sin(elapsed * 5.5) * 0.12;
    boardRing.setLocalScale(rs, 1, rs);

    if (state.phase === 'walk') {
      const moveSpeed = 7.4;
      const moving = Math.hypot(inputX, inputY) > 0.08;
      if (moving) {
        const vx = inputX * moveSpeed;
        const vz = -inputY * moveSpeed;
        state.charPos.x = clamp(state.charPos.x + vx * dt, -11.2, 11.2);
        state.charPos.z = clamp(state.charPos.z + vz * dt, 10, 56);
        const targetYaw = Math.atan2(vx, vz);
        let diff = targetYaw - state.charYaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        state.charYaw += diff * Math.min(1, dt * 11);
        state.walkCycle += dt * 10.5;
      } else {
        state.walkCycle *= Math.pow(0.05, dt);
      }

      const swingDeg = (moving ? Math.sin(state.walkCycle) * 0.65 : 0) * RAD2DEG;
      leftLeg.setLocalEulerAngles(swingDeg, 0, 0);
      rightLeg.setLocalEulerAngles(-swingDeg, 0, 0);
      leftArm.setLocalEulerAngles(-swingDeg * 0.8, 0, 0);
      rightArm.setLocalEulerAngles(swingDeg * 0.8, 0, 0);
      torsoGroup.setLocalPosition(0, 1.38 + (moving ? Math.abs(Math.cos(state.walkCycle)) * 0.08 : Math.sin(elapsed * 2.5) * 0.02), 0);

      char.setLocalPosition(state.charPos);
      char.setLocalEulerAngles(0, state.charYaw * RAD2DEG, 0);

      const pWorld = localToWorld(0, state.planeY, state.planeZ);
      aircraft.root.setPosition(pWorld);
      setYXZRotation(aircraft.root, 0, state.headingYaw, 0);
      aircraft.updateVisuals(dt, false, 18, true, false);
      aircraft.resetTrails();

      const distToPlane = Math.hypot(state.charPos.x - (-2.2), state.charPos.z - 21.5);
      state.canBoard = distToPlane < 6.8;

      localToWorld(state.charPos.x * 0.55 - 1.2, 4.3, state.charPos.z + 8.6, _camTarget);
      localToWorld(state.charPos.x * 0.45, 2.1, state.charPos.z - 8.5, _lookTarget);
      _lerpPos.lerp(cameraEntity.getPosition(), _camTarget, Math.min(1, dt * 6));
      cameraEntity.setPosition(_lerpPos);
      cameraEntity.lookAt(_lookTarget);
    } else if (state.phase === 'unbolt') {
      state.phaseTimer += dt;
      if (state.phaseTimer < 0.7) {
        torsoGroup.setLocalEulerAngles(31.5, 0, 0);
        rightArm.setLocalEulerAngles((-1.2 + Math.sin(state.phaseTimer * 26) * 0.4) * RAD2DEG, 0, 0);
        if (state.phaseTimer > 0.45 && chocksGroup.enabled) {
          chocksGroup.enabled = false;
          if (onSoundUnbolt) onSoundUnbolt(false);
        }
      } else if (state.phaseTimer < 1.35) {
        const f = (state.phaseTimer - 0.7) / 0.65;
        torsoGroup.setLocalEulerAngles(0, 0, 0);
        const cx = state.charPos.x + (0 - state.charPos.x) * f;
        const cy = state.charPos.y + (2.5 - state.charPos.y) * f;
        const cz = state.charPos.z + (20.5 - state.charPos.z) * f;
        char.setLocalPosition(cx, cy, cz);
        const sc = 1 - f * 0.45;
        char.setLocalScale(sc, sc, sc);
      } else {
        char.enabled = false;
        char.setLocalScale(1, 1, 1);
        state.phase = 'takeoff';
        state.phaseTimer = 0;
        state.planeSpeed = 8;
        if (onSoundUnbolt) onSoundUnbolt(true);
      }

      localToWorld(-8.5, 4.8, 28, _camTarget);
      localToWorld(0, 2.5, 20, _lookTarget);
      _lerpPos.lerp(cameraEntity.getPosition(), _camTarget, Math.min(1, dt * 4));
      cameraEntity.setPosition(_lerpPos);
      cameraEntity.lookAt(_lookTarget);
    } else if (state.phase === 'takeoff') {
      state.phaseTimer += dt;
      state.planeSpeed = Math.min(82, state.planeSpeed + 36 * dt);
      state.planeZ -= state.planeSpeed * dt;

      if (state.planeZ < -22) {
        state.planePitch = Math.min(0.24, state.planePitch + dt * 0.35);
        state.planeY += Math.sin(state.planePitch) * state.planeSpeed * dt;
      }

      const pWorld = localToWorld(0, state.planeY, state.planeZ);
      aircraft.root.setPosition(pWorld);
      setYXZRotation(aircraft.root, state.planePitch, state.headingYaw, 0);
      aircraft.updateVisuals(dt, true, state.planeSpeed, true, false);

      localToWorld(0, state.planeY + 5.2, state.planeZ + 17.5, _camTarget);
      localToWorld(0, state.planeY + 2.2, state.planeZ - 26, _lookTarget);
      _lerpPos.lerp(cameraEntity.getPosition(), _camTarget, Math.min(1, dt * 8));
      cameraEntity.setPosition(_lerpPos);
      cameraEntity.lookAt(_lookTarget);

      if (state.planeZ < -72) {
        const handoffPos = localToWorld(0, state.planeY, state.planeZ, new pc.Vec3());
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
