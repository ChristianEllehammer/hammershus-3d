import * as THREE from 'three';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { getPBRSet, PBR_ROOT } from './pbr.js?v=46';

// Real asphalt PBR (Poly Haven 'asphalt' set). Null until preloaded.
const asphaltPBR = getPBRSet('asphalt');

// ============================================================================
// PRE-FLIGHT BORNHOLM RUNWAY & 3RD-PERSON FULL LIDL-DRIP CHARACTER
// Features:
//  - Full top-to-toe Lidl kit: Beanie (w/ pom-pom), Tracksuit/Jumpsuit with
//    giant back/chest Lidl crest, Striped Lidl Socks & Blue/Yellow/Red Clogs!
//  - Coastal Bornholm tarmac airstrip, windsock, wheel chocks, runway lights
//  - 3rd-person walk -> unbolt wheel chocks & board -> rolling runway takeoff!
// ============================================================================

function makeLidlLogoTexture(bgColor = '#ffffff', size = 256) {
  const c = document.createElement('canvas');
  c.width = size; c.height = size;
  const ctx = c.getContext('2d');

  // Background (shirt/jumpsuit color)
  ctx.fillStyle = bgColor;
  ctx.fillRect(0, 0, size, size);

  // Classic square blue frame
  const pad = size * 0.14;
  const box = size - pad * 2;
  ctx.fillStyle = '#0050aa';
  ctx.fillRect(pad, pad, box, box);

  // Bright yellow circle inside with red outline
  const cx = size * 0.5, cy = size * 0.5, r = box * 0.42;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fillStyle = '#fff000';
  ctx.fill();
  ctx.lineWidth = size * 0.028;
  ctx.strokeStyle = '#e60a14';
  ctx.stroke();

  // Bold "LIDL" text with signature tilted red "i"
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `900 ${Math.round(size * 0.22)}px Arial Black, Impact, sans-serif`;
  ctx.fillStyle = '#0050aa';
  ctx.fillText('L', cx - size * 0.17, cy + size * 0.02);
  ctx.fillText('D', cx + size * 0.05, cy + size * 0.02);
  ctx.fillText('L', cx + size * 0.21, cy + size * 0.02);

  // Signature tilted red "i"
  ctx.save();
  ctx.translate(cx - size * 0.06, cy + size * 0.01);
  ctx.rotate(-0.28);
  ctx.fillStyle = '#e60a14';
  ctx.fillText('i', 0, 0);
  ctx.restore();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeRunwayTexture() {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 1024;
  const ctx = c.getContext('2d');

  // Weathered coastal asphalt with subtle wet sheen & tire skid marks!
  ctx.fillStyle = '#3d4450';
  ctx.fillRect(0, 0, 512, 1024);
  for (let i = 0; i < 9000; i++) {
    ctx.fillStyle = Math.random() > 0.5 ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.09)';
    ctx.fillRect(Math.random() * 512, Math.random() * 1024, 3, 3);
  }
  // Concrete slab expansion joints
  ctx.fillStyle = 'rgba(15, 20, 28, 0.35)';
  for (let y = 0; y < 1024; y += 128) ctx.fillRect(0, y, 512, 3);
  // Subtle rubber tire touchdown skid marks
  ctx.fillStyle = 'rgba(18, 22, 28, 0.28)';
  ctx.fillRect(190, 120, 22, 580);
  ctx.fillRect(300, 120, 22, 580);

  // Side white edge lines
  ctx.fillStyle = '#e2e8f0';
  ctx.fillRect(26, 0, 12, 1024);
  ctx.fillRect(474, 0, 12, 1024);

  // Threshold zebra piano keys at start
  for (let i = 0; i < 6; i++) {
    ctx.fillRect(62 + i * 68, 860, 40, 110);
  }

  // Dashed center line
  for (let y = 40; y < 820; y += 96) {
    ctx.fillRect(248, y, 16, 54);
  }

  // Runway number "09"
  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 78px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('09', 256, 795);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

export function createRunwayPreFlight(scene) {
  const root = new THREE.Group();
  root.visible = false;
  scene.add(root);

  // Position the Bornholm cliffside airstrip smoothly on the approach side
  const STRIP_Y = 74;
  const STRIP_LEN = 135;
  const STRIP_W = 24;

  // 1. Coastal Cliffside Concrete Deck & Asphalt Runway
  const deckMat = new THREE.MeshStandardMaterial({ color: 0x57534e, roughness: 0.92 });
  const deck = new THREE.Mesh(new THREE.BoxGeometry(STRIP_W + 10, 10, STRIP_LEN + 12), deckMat);
  deck.position.set(0, -5.2, 0);
  deck.receiveShadow = true;
  root.add(deck);

  // Granite cliff pillar supporting the airstrip over the sea
  const cliffPillar = new THREE.Mesh(
    new THREE.CylinderGeometry(24, 48, STRIP_Y + 6, 12),
    new THREE.MeshStandardMaterial({ color: 0x4b423b, roughness: 0.95 })
  );
  cliffPillar.position.set(0, -STRIP_Y * 0.5 - 6, 10);
  root.add(cliffPillar);

  // Real asphalt PBR tarmac with wet-puddle roughness
  const tarmacMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: asphaltPBR ? asphaltPBR.map : makeRunwayTexture(),
    normalMap: asphaltPBR ? asphaltPBR.normalMap : null,
    roughnessMap: asphaltPBR ? asphaltPBR.roughnessMap : null,
    metalnessMap: asphaltPBR ? asphaltPBR.roughnessMap : null,
    roughness: 0.46,
    metalness: 0.14,
    envMapIntensity: 1.6,
  });
  const tarmac = new THREE.Mesh(new THREE.PlaneGeometry(STRIP_W, STRIP_LEN), tarmacMat);
  tarmac.rotation.x = -Math.PI / 2;
  tarmac.position.y = 0.04;
  tarmac.receiveShadow = true;
  root.add(tarmac);

  // Wet-tarmac mirror Reflector (Desktop ULTRA) reflecting the parked jet & sky
  let wetReflector = null;
  try {
    wetReflector = new Reflector(new THREE.PlaneGeometry(STRIP_W, STRIP_LEN), {
      clipBias: 0.003,
      textureWidth: 1024,
      textureHeight: 1024,
      color: 0x4a5568,
    });
    wetReflector.rotation.x = -Math.PI / 2;
    wetReflector.position.y = 0.06;
    root.add(wetReflector);
    tarmacMat.envMap = wetReflector.getRenderTarget().texture;
    tarmacMat.envMapIntensity = 2.4;
  } catch (e) {
    console.warn('[v6] Wet runway Reflector unavailable:', e.message);
  }
  root.userData.wetReflector = wetReflector;

  // Glowing edge runway lights (pulsing amber/cyan guiding you to takeoff!)
  const lightBulbGeo = new THREE.SphereGeometry(0.32, 8, 8);
  const edgeLights = [];
  for (let z = -STRIP_LEN * 0.46; z <= STRIP_LEN * 0.46; z += 13) {
    for (const side of [-1, 1]) {
      const isEnd = z < -STRIP_LEN * 0.35;
      const mat = new THREE.MeshBasicMaterial({ color: isEnd ? 0x38f8ff : 0xfbbf24 });
      const bulb = new THREE.Mesh(lightBulbGeo, mat);
      bulb.position.set(side * (STRIP_W * 0.5 + 0.6), 0.45, z);
      root.add(bulb);
      edgeLights.push({ mesh: bulb, phase: z * 0.15 });
    }
  }

  // Classic Bornholm Airfield Hangar Hut + Lidl Flag + Windsock on left apron
  const hangarMat = new THREE.MeshStandardMaterial({ color: 0x0050aa, roughness: 0.72 });
  const hangarRoofMat = new THREE.MeshStandardMaterial({ color: 0xfff000, roughness: 0.65 });
  const hangar = new THREE.Mesh(new THREE.BoxGeometry(10, 5.4, 14), hangarMat);
  hangar.position.set(-16.5, 2.7, 38); hangar.castShadow = true;
  const hRoof = new THREE.Mesh(new THREE.BoxGeometry(10.8, 0.8, 14.8), hangarRoofMat);
  hRoof.position.set(-16.5, 5.7, 38);
  const hStripe = new THREE.Mesh(new THREE.BoxGeometry(10.2, 0.7, 14.2), new THREE.MeshStandardMaterial({ color: 0xe60a14 }));
  hStripe.position.set(-16.5, 4.9, 38);
  root.add(hangar, hRoof, hStripe);

  // Windsock pole
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 7, 8), new THREE.MeshStandardMaterial({ color: 0xe2e8f0 }));
  pole.position.set(14.5, 3.5, 24);
  const sock = new THREE.Mesh(new THREE.ConeGeometry(0.55, 2.8, 8), new THREE.MeshStandardMaterial({ color: 0xf97316 }));
  sock.rotation.z = -Math.PI / 2;
  sock.position.set(15.9, 6.7, 24);
  root.add(pole, sock);

  // Removable Yellow Wheel Chocks & Bolts around the parked aircraft!
  const chocksGroup = new THREE.Group();
  const chockMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.55 });
  const boltMat = new THREE.MeshStandardMaterial({ color: 0xe60a14, emissive: 0x991b1b, emissiveIntensity: 0.7, metalness: 0.6 });
  for (const [cx, cz] of [[-2.6, 22], [2.6, 22], [0, 17.5]]) {
    const ch = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.5, 0.65), chockMat);
    ch.position.set(cx, 0.25, cz);
    const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.85, 8), boltMat);
    bolt.position.set(cx, 0.55, cz);
    chocksGroup.add(ch, bolt);
  }
  root.add(chocksGroup);

  // Pulsing Boarding Zone Ring next to cockpit
  const ringMat = new THREE.MeshBasicMaterial({ color: 0xfff000, side: THREE.DoubleSide, transparent: true, opacity: 0.85 });
  const boardRing = new THREE.Mesh(new THREE.RingGeometry(2.6, 3.3, 28), ringMat);
  boardRing.rotation.x = -Math.PI / 2;
  boardRing.position.set(-4.2, 0.14, 21.5);
  root.add(boardRing);

  // =========================================================================
  // 2. 3RD-PERSON FULL LIDL-DRIP CHARACTER (Beanie, T-Shirt/Jumpsuit, Socks, Clogs!)
  // =========================================================================
  const char = new THREE.Group();
  root.add(char);

  const lidlBlue = new THREE.MeshStandardMaterial({ color: 0x0050aa, roughness: 0.68 });
  const lidlYellow = new THREE.MeshStandardMaterial({ color: 0xfff000, roughness: 0.55 });
  const lidlRed = new THREE.MeshStandardMaterial({ color: 0xe60a14, roughness: 0.58 });
  const lidlWhite = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.7 });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xf1c29b, roughness: 0.78 });
  const lidlLogoTex = makeLidlLogoTexture('#ffffff', 256);
  const lidlPatchMat = new THREE.MeshStandardMaterial({ map: lidlLogoTex, roughness: 0.6 });

  // Articulated Legs (Lidl Jumpsuit Pants + Striped Lidl Socks + Chunky Lidl Clogs!)
  function buildLeg(side) {
    const hip = new THREE.Group();
    hip.position.set(side * 0.23, 0.96, 0);

    // Blue Lidl Jumpsuit Pant Leg with bold yellow side stripe
    const pant = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.66, 0.34), lidlBlue);
    pant.position.y = -0.33; pant.castShadow = true;
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.64, 0.12), lidlYellow);
    stripe.position.set(side * 0.155, -0.33, 0);
    hip.add(pant, stripe);

    // Iconic Lidl Ribbed White High Socks with Red/Blue/Yellow bands!
    const sockM = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.11, 0.24, 10), lidlWhite);
    sockM.position.y = -0.74;
    const sRing1 = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.035, 10), lidlRed); sRing1.position.y = -0.68;
    const sRing2 = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.035, 10), lidlYellow); sRing2.position.y = -0.72;
    const sRing3 = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.035, 10), lidlBlue); sRing3.position.y = -0.76;
    hip.add(sockM, sRing1, sRing2, sRing3);

    // Iconic Chunky Lidl Clog / Sneaker (Blue heel, Yellow midfoot, Red toe, White thick sole!)
    const sole = new THREE.Mesh(new THREE.BoxGeometry(0.27, 0.09, 0.48), lidlWhite);
    sole.position.set(0, -0.91, 0.08);
    const clogBack = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.13, 0.18), lidlBlue);
    clogBack.position.set(0, -0.83, -0.04);
    const clogMid = new THREE.Mesh(new THREE.BoxGeometry(0.27, 0.14, 0.16), lidlYellow);
    clogMid.position.set(0, -0.83, 0.11);
    const clogToe = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.13, 0.16), lidlRed);
    clogToe.position.set(0, -0.84, 0.25);
    hip.add(sole, clogBack, clogMid, clogToe);

    char.add(hip);
    return hip;
  }

  const leftLeg = buildLeg(-1);
  const rightLeg = buildLeg(1);

  // Torso: Full Lidl Jumpsuit / Tee with Giant Lidl Crest on BACK & CHEST!
  const torsoGroup = new THREE.Group();
  torsoGroup.position.y = 1.38;
  char.add(torsoGroup);

  const chestBox = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.86, 0.44), [
    lidlBlue, lidlBlue, lidlWhite, lidlBlue, lidlPatchMat, lidlPatchMat,
  ]);
  chestBox.castShadow = true;
  torsoGroup.add(chestBox);

  // Bright yellow & red collar / belt trim
  const belt = new THREE.Mesh(new THREE.BoxGeometry(0.87, 0.1, 0.47), lidlRed);
  belt.position.y = -0.38;
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.055, 8, 16), lidlYellow);
  collar.rotation.x = Math.PI / 2; collar.position.y = 0.43;
  torsoGroup.add(belt, collar);

  // Articulated Arms (Lidl Jacket Sleeves: Blue + Yellow cuff + Red shoulder trim)
  function buildArm(side) {
    const sh = new THREE.Group();
    sh.position.set(side * 0.54, 0.34, 0);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.18, 0.28), lidlRed);
    const sleeve = new THREE.Mesh(new THREE.BoxGeometry(0.23, 0.52, 0.24), lidlBlue);
    sleeve.position.y = -0.32; sleeve.castShadow = true;
    const cuff = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.09, 0.25), lidlYellow);
    cuff.position.y = -0.58;
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 10), skinMat);
    hand.position.y = -0.69;
    sh.add(cap, sleeve, cuff, hand);
    torsoGroup.add(sh);
    return sh;
  }
  const leftArm = buildArm(-1);
  const rightArm = buildArm(1);

  // Head + Iconic LIDL BEANIE (Blue knit dome, bright Yellow cuff, Red pom-pom, Lidl badge!)
  const headGroup = new THREE.Group();
  headGroup.position.y = 0.69;
  torsoGroup.add(headGroup);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.27, 16, 14), skinMat);
  head.castShadow = true;
  headGroup.add(head);

  // Cool Pilot Sunglasses!
  const shades = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.1, 0.12), new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.1, metalness: 0.9 }));
  shades.position.set(0, 0.03, 0.22);
  headGroup.add(shades);

  // Lidl Beanie Knit Crown + Yellow Ribbed Cuff + Red Pom-Pom + Front Lidl Tag!
  const beanieDome = new THREE.Mesh(new THREE.SphereGeometry(0.295, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.58), lidlBlue);
  beanieDome.position.y = 0.05;
  const beanieCuff = new THREE.Mesh(new THREE.TorusGeometry(0.275, 0.065, 10, 20), lidlYellow);
  beanieCuff.rotation.x = Math.PI / 2; beanieCuff.position.y = 0.09;
  const pomPom = new THREE.Mesh(new THREE.SphereGeometry(0.095, 10, 10), lidlRed);
  pomPom.position.set(0, 0.38, -0.02);
  const beanieTag = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.11, 0.04), lidlPatchMat);
  beanieTag.position.set(0, 0.1, 0.31);
  headGroup.add(beanieDome, beanieCuff, pomPom, beanieTag);

  // =========================================================================
  // 3. STATE MACHINE: 'walk' -> 'unbolt' -> 'takeoff' -> DONE!
  // =========================================================================
  const state = {
    phase: 'walk', // 'walk' | 'unbolt' | 'takeoff'
    charPos: new THREE.Vector3(-4.5, 0, 42),
    charYaw: Math.PI, // Facing -Z (down the runway toward parked plane!)
    walkCycle: 0,
    phaseTimer: 0,
    planeZ: 21,
    planeY: 2.3,
    planePitch: 0,
    planeSpeed: 0,
    canBoard: false,
    originWorld: new THREE.Vector3(),
    headingYaw: 0,
  };

  function placeAt(startWorldPos, targetWorldPos, aircraft, camera) {
    // Orient runway so -Z local points STRAIGHT toward the map target (Hammershus / Folkemødet / Krøllebølle)!
    const toTarget = targetWorldPos.clone().sub(startWorldPos);
    const headingYaw = Math.atan2(-toTarget.x, -toTarget.z);
    state.headingYaw = headingYaw;

    // Put airstrip 15m behind START_POS at safe altitude above sea/terrain
    const stripY = Math.max(36, startWorldPos.y - 16);
    root.position.set(startWorldPos.x, stripY, startWorldPos.z);
    root.rotation.set(0, headingYaw, 0);
    root.visible = true;
    root.updateMatrixWorld(true);

    // Reset sequence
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

    char.visible = true;
    char.position.copy(state.charPos);
    char.rotation.set(0, state.charYaw, 0);
    chocksGroup.visible = true;
    boardRing.visible = true;

    // Snap parked aircraft & 3rd-person camera immediately so BOTH Lidl character & plane are framed on frame 1!
    if (aircraft) {
      aircraft.root.position.copy(localToWorld(new THREE.Vector3(0, state.planeY, state.planeZ)));
      aircraft.root.rotation.order = 'YXZ';
      aircraft.root.rotation.set(0, state.headingYaw, 0);
      aircraft.updateVisuals(0.016, false, 18, true, false);
    }
    if (camera) {
      camera.position.copy(localToWorld(new THREE.Vector3(state.charPos.x * 0.55 - 1.2, 4.3, state.charPos.z + 8.6)));
      camera.lookAt(localToWorld(new THREE.Vector3(0, 2.2, 22)));
    }
  }

  function localToWorld(localVec) {
    return localVec.clone().applyMatrix4(root.matrixWorld);
  }

  function triggerBoard() {
    if (state.phase !== 'walk') return false;
    state.phase = 'unbolt';
    state.phaseTimer = 0;
    boardRing.visible = false;
    return true;
  }

  function hide() {
    root.visible = false;
  }

  function update(dt, elapsed, inputX, inputY, aircraft, camera, onSoundUnbolt, onTakeoffComplete) {
    if (!root.visible) return;

    // Windsock flutter & runway lights pulse
    sock.rotation.y = Math.sin(elapsed * 4.5) * 0.25;
    for (const l of edgeLights) {
      l.mesh.scale.setScalar(0.85 + Math.sin(elapsed * 5 + l.phase) * 0.25);
    }
    boardRing.scale.setScalar(0.92 + Math.sin(elapsed * 5.5) * 0.12);

    if (state.phase === 'walk') {
      // 3rd-person Lidl pilot movement!
      // inputY > 0 means forward (towards plane / -Z), inputX > 0 means right (+X)
      const moveSpeed = 7.4;
      const moving = Math.hypot(inputX, inputY) > 0.08;
      if (moving) {
        const vx = inputX * moveSpeed;
        const vz = -inputY * moveSpeed;
        state.charPos.x = THREE.MathUtils.clamp(state.charPos.x + vx * dt, -11.2, 11.2);
        state.charPos.z = THREE.MathUtils.clamp(state.charPos.z + vz * dt, 10, 56);
        const targetYaw = Math.atan2(vx, vz);
        let diff = targetYaw - state.charYaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        state.charYaw += diff * Math.min(1, dt * 11);
        state.walkCycle += dt * 10.5;
      } else {
        state.walkCycle *= Math.pow(0.05, dt);
      }

      // Swagger limb animation!
      const swing = moving ? Math.sin(state.walkCycle) * 0.65 : 0;
      leftLeg.rotation.x = swing;
      rightLeg.rotation.x = -swing;
      leftArm.rotation.x = -swing * 0.8;
      rightArm.rotation.x = swing * 0.8;
      torsoGroup.position.y = 1.38 + (moving ? Math.abs(Math.cos(state.walkCycle)) * 0.08 : Math.sin(elapsed * 2.5) * 0.02);

      char.position.copy(state.charPos);
      char.rotation.set(0, state.charYaw, 0);

      // Position parked aircraft on runway at (0, 2.35, 21) — VISIBLE!
      const pWorld = localToWorld(new THREE.Vector3(0, state.planeY, state.planeZ));
      aircraft.root.position.copy(pWorld);
      aircraft.root.rotation.order = 'YXZ';
      aircraft.root.rotation.set(0, state.headingYaw, 0);
      aircraft.updateVisuals(dt, false, 18, true, false);
      aircraft.resetTrails();

      // Check distance to boarding ring at (-4.2, 0, 21.5) or aircraft fuselage
      const distToPlane = Math.hypot(state.charPos.x - (-2.2), state.charPos.z - 21.5);
      state.canBoard = distToPlane < 6.8;

      // Smooth 3rd-person follow camera right behind our Full Lidl Drip character!
      const camLocal = new THREE.Vector3(state.charPos.x * 0.55 - 1.2, 4.3, state.charPos.z + 8.6);
      const lookLocal = new THREE.Vector3(state.charPos.x * 0.45, 2.1, state.charPos.z - 8.5);
      camera.position.lerp(localToWorld(camLocal), Math.min(1, dt * 6));
      camera.lookAt(localToWorld(lookLocal));
    } else if (state.phase === 'unbolt') {
      state.phaseTimer += dt;
      // Step 1 (0..0.7s): Crouch & unbolt red/yellow wheel chocks with sparks!
      // Step 2 (0.7..1.4s): Climb up & hop into cockpit!
      if (state.phaseTimer < 0.7) {
        torsoGroup.rotation.x = 0.55;
        rightArm.rotation.x = -1.2 + Math.sin(state.phaseTimer * 26) * 0.4;
        if (state.phaseTimer > 0.45 && chocksGroup.visible) {
          chocksGroup.visible = false;
          if (onSoundUnbolt) onSoundUnbolt();
        }
      } else if (state.phaseTimer < 1.35) {
        const f = (state.phaseTimer - 0.7) / 0.65;
        torsoGroup.rotation.x = 0;
        char.position.lerpVectors(state.charPos, new THREE.Vector3(0, 2.5, 20.5), f);
        char.scale.setScalar(1 - f * 0.45);
      } else {
        char.visible = false;
        char.scale.setScalar(1);
        state.phase = 'takeoff';
        state.phaseTimer = 0;
        state.planeSpeed = 8;
        if (onSoundUnbolt) onSoundUnbolt(true); // roar!
      }

      const camLocal = new THREE.Vector3(-8.5, 4.8, 28);
      camera.position.lerp(localToWorld(camLocal), Math.min(1, dt * 4));
      camera.lookAt(localToWorld(new THREE.Vector3(0, 2.5, 20)));
    } else if (state.phase === 'takeoff') {
      state.phaseTimer += dt;
      // Roar down the Bornholm cliffside runway and rotate nose-up into the sky!
      state.planeSpeed = Math.min(82, state.planeSpeed + 36 * dt);
      state.planeZ -= state.planeSpeed * dt;

      if (state.planeZ < -22) {
        state.planePitch = Math.min(0.24, state.planePitch + dt * 0.35);
        state.planeY += Math.sin(state.planePitch) * state.planeSpeed * dt;
      }

      const pWorld = localToWorld(new THREE.Vector3(0, state.planeY, state.planeZ));
      aircraft.root.position.copy(pWorld);
      aircraft.root.rotation.order = 'YXZ';
      aircraft.root.rotation.set(state.planePitch, state.headingYaw, 0);
      aircraft.updateVisuals(dt, true, state.planeSpeed, true, false);

      // Dramatic chase camera pulling cleanly behind the jet as it lifts off the cliff!
      const camLocal = new THREE.Vector3(0, state.planeY + 5.2, state.planeZ + 17.5);
      const lookLocal = new THREE.Vector3(0, state.planeY + 2.2, state.planeZ - 26);
      camera.position.lerp(localToWorld(camLocal), Math.min(1, dt * 8));
      camera.lookAt(localToWorld(lookLocal));

      // Seamless handoff to full 3D flight once airborne past runway end!
      if (state.planeZ < -72) {
        const handoffPos = localToWorld(new THREE.Vector3(0, state.planeY, state.planeZ));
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
