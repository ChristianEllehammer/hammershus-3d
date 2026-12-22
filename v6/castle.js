import * as THREE from 'three';
import { getTerrainHeight } from './world.js';
import { getPBRSet, createMasonryPBR, applyWorldTriplanar } from './pbr.js?v=46';

// Build real arched masonry segment geometry (ExtrudeGeometry with semi-circular vault cut-out!)
function createStoneArchGeometry(width, height, depth, archRadius) {
  const hw = width * 0.5;
  const shape = new THREE.Shape();
  shape.moveTo(-hw, 0);
  shape.lineTo(-hw, height);
  shape.lineTo(hw, height);
  shape.lineTo(hw, 0);
  shape.lineTo(archRadius, 0);
  shape.absarc(0, 0, archRadius, 0, Math.PI, false);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.08,
    bevelSize: 0.06,
    bevelSegments: 2,
    curveSegments: 16,
  });
  geo.translate(0, -height * 0.5, -depth * 0.5);
  geo.computeVertexNormals();
  return geo;
}

// Tapered medieval turret drum geometry (for real cylindrical towers!)
function createTurretDrumGeo(rTop, rBot, h) {
  const geo = new THREE.CylinderGeometry(rTop, rBot, h, 16);
  return geo;
}

export function createHammershus(scene) {
  // Real medieval-block PBR set mapped in world space so every wall, tower
  // and viaduct keeps crisp, unstretched masonry with weathered mottling.
  const stonePBR = getPBRSet('masonry') || getPBRSet('stone');
  const fallback = stonePBR ? null : createMasonryPBR('#857463', '#6e5e4f', '#3d352d', { rows: 5, mossy: false, seed: 23, repeat: 1 });

  function makeStone(tintHex, envInt = 0.8, moss = 0.16) {
    const m = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 1.0,
      metalness: 0.02,
      envMapIntensity: envInt,
    });
    if (stonePBR) {
      applyWorldTriplanar(m, stonePBR, {
        scale: 0.062,
        bump: 1.25,
        roughMul: 0.92,
        mottle: 0.25,
        moss,
        tint: new THREE.Color(tintHex),
      });
    } else {
      m.map = fallback.map;
      m.normalMap = fallback.normalMap;
      m.roughnessMap = fallback.roughnessMap;
      m.normalScale.set(1.6, 1.6);
      m.roughness = 0.88;
    }
    return m;
  }

  const materials = [
    makeStone(0xd9dde0, 0.84, 0.18), // grey coastal granite
    makeStone(0xcbd2d8, 0.86, 0.20), // cool weathered stone
    makeStone(0xc0c7cd, 0.82, 0.22),
    makeStone(0xb4bcc2, 0.82, 0.16), // darker upper courses
    new THREE.MeshStandardMaterial({ color: 0x3f2a1b, roughness: 0.9, metalness: 0.03, envMapIntensity: 0.35 }), // weathered oak
    makeStone(0xd2d8dc, 0.84, 0.22),
    new THREE.MeshStandardMaterial({ color: 0x090807, roughness: 0.96, metalness: 0.0, envMapIntensity: 0.05 }), // deep window recess
  ];

  const group = new THREE.Group();
  scene.add(group);

  const unitBox = new THREE.BoxGeometry(1, 1, 1);
  const blocks = [];
  const scorches = [];
  const braziers = [];

  function addPart(geo, x, y, z, sx, sy, sz, rotY = 0, matIdx = 0, zone = 'wall', valueDKK = 220000) {
    const mesh = new THREE.Mesh(geo, materials[matIdx % materials.length]);
    mesh.scale.set(sx, sy, sz);
    mesh.position.set(x, y, z);
    mesh.rotation.set(0, rotY, 0);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);

    const bbox = new THREE.Vector3(
      geo === unitBox ? sx : sx * (geo.parameters?.width || (geo.parameters?.radiusBottom ? geo.parameters.radiusBottom * 2 : 6)),
      geo === unitBox ? sy : sy * (geo.parameters?.height || 4),
      geo === unitBox ? sz : sz * (geo.parameters?.depth || (geo.parameters?.radiusBottom ? geo.parameters.radiusBottom * 2 : 6))
    );

    blocks.push({
      mesh,
      zone,
      valueDKK,
      size: bbox,
      homePos: new THREE.Vector3(x, y, z),
      homeRotY: rotY,
      vel: new THREE.Vector3(),
      angVel: new THREE.Vector3(),
      dynamic: false,
      collapseDelay: -1,
      settled: false,
      splashed: false,
    });
  }

  // =========================================================================
  // 1. MANTELTÅRNET — Architectural Medieval Keep with Gothic Arches,
  // Corbelled Parapets, Brick Upper Story, Timber Trusses & Buttresses
  // =========================================================================
  const keepX = -2;
  const keepZ = -3;
  const keepBase = getTerrainHeight(keepX, keepZ) - 1.6;
  const keepFloors = 8;
  const courseH = 3.75;

  // Heavy battered stone plinth around keep foundation
  addPart(unitBox, keepX, keepBase + 1.4, keepZ - 7.1, 17.5, 3.0, 2.8, 0, 1, 'keep', 450000);
  addPart(unitBox, keepX, keepBase + 1.4, keepZ + 7.1, 17.5, 3.0, 2.8, 0, 1, 'keep', 450000);
  addPart(unitBox, keepX - 8.2, keepBase + 1.4, keepZ, 2.8, 3.0, 15.2, 0, 1, 'keep', 450000);
  addPart(unitBox, keepX + 8.2, keepBase + 1.4, keepZ, 2.8, 3.0, 15.2, 0, 1, 'keep', 450000);

  const windowArchGeo = createStoneArchGeometry(3.3, 3.7, 2.2, 1.15);

  for (let fl = 0; fl < keepFloors; fl++) {
    const y = keepBase + 1.5 + fl * courseH + courseH * 0.5;
    const isBrick = fl >= 4;
    const isRoof = fl === keepFloors - 1;

    for (let i = 0; i < 5; i++) {
      const bx = keepX - 6.4 + i * 3.2;
      if (isRoof && (i === 1 || i === 3)) continue;
      if ((fl === 2 || fl === 5) && (i === 1 || i === 3)) {
        // Real curved Gothic window arch with dark recessed interior
        addPart(windowArchGeo, bx, y, keepZ - 6.4, 1, 1, 1, 0, isBrick ? 3 : 0, 'keep', 520000);
        addPart(windowArchGeo, bx, y, keepZ + 6.4, 1, 1, 1, 0, isBrick ? 3 : 2, 'keep', 520000);
        addPart(unitBox, bx, y - 0.2, keepZ - 5.05, 3.35, 3.9, 0.16, 0, 6, 'keep', 1000);
        addPart(unitBox, bx, y - 0.2, keepZ + 5.05, 3.35, 3.9, 0.16, 0, 6, 'keep', 1000);
        continue;
      }
      const m1 = isBrick ? (i === 0 || i === 4 ? 0 : 3) : (fl + i) % 3;
      const m2 = isBrick ? (i === 0 || i === 4 ? 2 : 3) : (fl + i + 1) % 3;
      addPart(unitBox, bx, y, keepZ - 6.4, 3.18, courseH - 0.04, 2.25, 0, m1, 'keep', 420000);
      addPart(unitBox, bx, y, keepZ + 6.4, 3.18, courseH - 0.04, 2.25, 0, m2, 'keep', 420000);
    }

    for (let j = 0; j < 4; j++) {
      const bz = keepZ - 4.5 + j * 3.0;
      if (isRoof && (j === 1 || j === 2)) continue;
      if ((fl === 3 || fl === 5) && j === 2) {
        addPart(windowArchGeo, keepX - 7.6, y, bz, 0.94, 1, 1, Math.PI / 2, 3, 'keep', 520000);
        addPart(windowArchGeo, keepX + 7.6, y, bz, 0.94, 1, 1, Math.PI / 2, 3, 'keep', 520000);
        addPart(unitBox, keepX - 6.22, y - 0.2, bz, 0.16, 3.9, 3.15, 0, 6, 'keep', 1000);
        addPart(unitBox, keepX + 6.22, y - 0.2, bz, 0.16, 3.9, 3.15, 0, 6, 'keep', 1000);
        continue;
      }
      const mW = isBrick ? 3 : (fl + j) % 3;
      const mE = isBrick ? (j % 2 === 0 ? 3 : 0) : (fl + j + 2) % 3;
      addPart(unitBox, keepX - 7.6, y, bz, 2.25, courseH - 0.04, 2.98, 0, mW, 'keep', 420000);
      addPart(unitBox, keepX + 7.6, y, bz, 2.25, courseH - 0.04, 2.98, 0, mE, 'keep', 420000);
    }
  }

  // Corbelled stone overhang cornice around Manteltårnet top!
  const corniceY = keepBase + 1.5 + (keepFloors - 1) * courseH;
  addPart(unitBox, keepX, corniceY, keepZ - 7.0, 16.8, 0.9, 1.2, 0, 2, 'keep', 380000);
  addPart(unitBox, keepX, corniceY, keepZ + 7.0, 16.8, 0.9, 1.2, 0, 2, 'keep', 380000);
  addPart(unitBox, keepX - 8.2, corniceY, keepZ, 1.2, 0.9, 14.8, 0, 2, 'keep', 380000);
  addPart(unitBox, keepX + 8.2, corniceY, keepZ, 1.2, 0.9, 14.8, 0, 2, 'keep', 380000);

  // Crenellated merlons along the keep parapet (with a few ruined gaps)
  const keepMerlonY = corniceY + 1.55;
  for (let k = 0; k < 6; k++) {
    if (k === 4) continue;
    const mx = keepX - 7.0 + k * 2.8;
    addPart(unitBox, mx, keepMerlonY, keepZ - 7.0, 1.55, 2.25, 1.15, 0, k % 2 === 0 ? 1 : 0, 'keep', 120000);
    addPart(unitBox, mx, keepMerlonY, keepZ + 7.0, 1.55, 2.25, 1.15, 0, k % 2 === 0 ? 0 : 2, 'keep', 120000);
  }
  for (let k = 0; k < 5; k++) {
    if (k === 1) continue;
    const mz = keepZ - 5.4 + k * 2.7;
    addPart(unitBox, keepX - 8.2, keepMerlonY, mz, 1.15, 2.25, 1.55, 0, k % 2 === 0 ? 2 : 1, 'keep', 120000);
    addPart(unitBox, keepX + 8.2, keepMerlonY, mz, 1.15, 2.25, 1.55, 0, k % 2 === 0 ? 0 : 3, 'keep', 120000);
  }

  // Heavy weathered oak interior beams & ruined gable spine
  for (let b = 0; b < 3; b++) {
    addPart(unitBox, keepX, keepBase + 9.5 + b * 6.5, keepZ - 2.3, 13.0, 0.85, 0.9, 0, 4, 'keep', 180000);
    addPart(unitBox, keepX, keepBase + 9.5 + b * 6.5, keepZ + 2.3, 13.0, 0.85, 0.9, 0, 4, 'keep', 180000);
  }
  addPart(unitBox, keepX, keepBase + 10, keepZ, 12.2, 15.5, 1.8, 0, 3, 'keep', 480000);

  // Corner stone buttresses
  [
    [-8.9, -7.2],
    [8.9, -7.2],
    [-8.9, 7.2],
    [8.9, 7.2],
  ].forEach(([ox, oz], idx) => {
    for (let fl = 0; fl < 4; fl++) {
      const taper = 1 - fl * 0.08;
      addPart(unitBox, keepX + ox, keepBase + fl * 3.8 + 1.9, keepZ + oz, 2.7 * taper, 3.7, 2.7 * taper, 0, idx % 3, 'keep', 290000);
    }
  });

  // Creeping ivy & lichen drapery on weathered keep walls
  const ivyMat = (() => {
    const ic = document.createElement('canvas');
    ic.width = 256; ic.height = 512;
    const ictx = ic.getContext('2d');
    ictx.clearRect(0, 0, 256, 512);
    const randI = (() => { let s = 4242; return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646; })();
    for (let k = 0; k < 380; k++) {
      const v = Math.pow(randI(), 0.72); // denser near bottom
      const spread = 0.5 - v * 0.28;
      const cx = 128 + (randI() - 0.5) * 256 * Math.max(0.22, spread);
      const cy = 500 - v * 470;
      const rad = 5 + randI() * 11;
      const shade = 28 + Math.floor(randI() * 54);
      ictx.fillStyle = `rgba(${Math.floor(shade * 0.72)}, ${shade + 18}, ${Math.floor(shade * 0.5)}, ${0.62 + randI() * 0.34})`;
      ictx.beginPath();
      const lobes = 4 + Math.floor(randI() * 3);
      for (let l = 0; l < lobes; l++) {
        const a = (l / lobes) * Math.PI * 2 + randI();
        const rr = rad * (0.55 + randI() * 0.55);
        ictx.ellipse(cx + Math.cos(a) * rad * 0.55, cy + Math.sin(a) * rad * 0.5, rr * 0.75, rr * 0.45, a, 0, Math.PI * 2);
      }
      ictx.fill();
    }
    const tex = new THREE.CanvasTexture(ic);
    tex.colorSpace = THREE.SRGBColorSpace;
    return new THREE.MeshStandardMaterial({
      map: tex, alphaTest: 0.35, side: THREE.DoubleSide, roughness: 0.92, metalness: 0.0, envMapIntensity: 0.35,
    });
  })();
  function addIvy(w, h, x, y, z, rotY) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), ivyMat);
    m.position.set(x, y, z);
    m.rotation.y = rotY;
    m.renderOrder = 2;
    group.add(m);
  }
  addIvy(7.2, 17.5, keepX - 4.4, keepBase + 12.5, keepZ + 7.56, 0);
  addIvy(4.6, 11.0, keepX + 5.3, keepBase + 8.2, keepZ + 7.56, 0);
  addIvy(6.2, 14.0, keepX - 8.76, keepBase + 10.5, keepZ + 1.8, -Math.PI / 2);
  addIvy(5.4, 12.0, keepX + 8.76, keepBase + 9.6, keepZ - 2.4, Math.PI / 2);
  addIvy(6.6, 11.5, keepX - 1.8, keepBase + 7.4, keepZ - 7.56, Math.PI);

  // =========================================================================
  // 2. REAL CYLINDRICAL MEDIEVAL BASTION TOWERS (No square boxes!)
  // =========================================================================
  const drumBaseGeo = createTurretDrumGeo(4.8, 5.4, 4.4);
  const drumMidGeo = createTurretDrumGeo(4.5, 4.8, 4.4);
  const drumTopGeo = createTurretDrumGeo(4.8, 4.4, 2.2); // flared corbelled top!

  function buildRoundTower(tx, tz, stories, zone = 'tower') {
    const ty = getTerrainHeight(tx, tz) - 2.2;
    for (let fl = 0; fl < stories; fl++) {
      const y = ty + fl * 4.35 + 2.2;
      const g = fl === 0 ? drumBaseGeo : drumMidGeo;
      addPart(g, tx, y, tz, 1, 1, 1, fl * 0.6, fl === stories - 1 ? 3 : 5, zone, 650000);
    }
    // Corbelled ring & crenellated merlons around the circular top!
    const topY = ty + stories * 4.35 + 1.0;
    addPart(drumTopGeo, tx, topY, tz, 1, 1, 1, 0, 2, zone, 480000);
    for (let m = 0; m < 8; m++) {
      if (m === 2 || m === 6) continue; // ruined broken teeth!
      const ang = (m / 8) * Math.PI * 2;
      addPart(
        unitBox,
        tx + Math.cos(ang) * 4.0,
        topY + 2.0,
        tz + Math.sin(ang) * 4.0,
        1.7,
        2.1,
        1.5,
        -ang,
        m % 3,
        zone,
        180000
      );
    }
    return topY + 2.5;
  }

  const t1Top = buildRoundTower(-27, -20, 4, 'tower'); // Jomfrutårnet sea-cliff bastion
  const t2Top = buildRoundTower(-25, 22, 3, 'tower');  // South-west bastion
  const t3Top = buildRoundTower(25, -20, 3, 'tower');  // North-east tower

  // =========================================================================
  // 3. RINGMUREN — Polygonal Curtain Wall with Buttresses & Battlements
  // =========================================================================
  const ringNodes = [
    [-27, -20],
    [-14, -31],
    [9, -31],
    [25, -20],
    [32, -4],
    [31, 14],
    [18, 28],
    [-5, 32],
    [-25, 22],
    [-32, 4],
  ];

  for (let i = 0; i < ringNodes.length; i++) {
    const [x1, z1] = ringNodes[i];
    const [x2, z2] = ringNodes[(i + 1) % ringNodes.length];
    const isGateGap = i === 4;
    const dist = Math.hypot(x2 - x1, z2 - z1);
    const angle = Math.atan2(x2 - x1, z2 - z1);
    const steps = Math.max(3, Math.round(dist / 4.4));

    for (let s = 0; s < steps; s++) {
      if (isGateGap && s === Math.floor(steps / 2)) continue;
      const frac = (s + 0.5) / steps;
      const wx = x1 + (x2 - x1) * frac;
      const wz = z1 + (z2 - z1) * frac;
      const wy = getTerrainHeight(wx, wz) - 1.6;
      const segLen = dist / steps + 0.2;

      addPart(unitBox, wx, wy + 2.3, wz, 2.6, 4.6, segLen, angle, (i + s) % 3, 'wall', 240000);
      addPart(unitBox, wx, wy + 6.4, wz, 2.2, 3.8, segLen * 0.96, angle, (i + s + 1) % 3, 'wall', 220000);
      if ((i * 3 + s) % 3 !== 0) {
        const mh = 1.9 + ((i + s) % 2) * 1.1;
        addPart(unitBox, wx, wy + 8.3 + mh * 0.5, wz, 1.85, mh, segLen * 0.58, angle, (i + s + 2) % 3, 'wall', 140000);
      }
    }
  }

  // =========================================================================
  // 4. PORTTÅRNET — East Archway Gatehouse
  // =========================================================================
  const gx = 31.5;
  const gz = 4.8;
  const gy = getTerrainHeight(gx, gz) - 1.6;
  const gateArchGeo = createStoneArchGeometry(7.6, 6.2, 4.6, 2.9);

  for (let fl = 0; fl < 4; fl++) {
    const y = gy + fl * 3.8 + 1.9;
    const matL = fl >= 2 ? 3 : fl % 3;
    addPart(unitBox, gx, y, gz - 5.2, 4.8, 3.75, 3.8, 0, matL, 'gate', 380000);
    addPart(unitBox, gx, y, gz + 5.2, 4.8, 3.75, 3.8, 0, (matL + 1) % 3, 'gate', 380000);
  }
  // Curved Romanesque stone gatehouse arch!
  addPart(gateArchGeo, gx, gy + 9.2, gz, 1, 1, 1, Math.PI / 2, 3, 'gate', 750000);
  addPart(unitBox, gx, gy + 14.2, gz - 2.8, 4.0, 3.4, 3.4, 0, 0, 'gate', 320000);
  addPart(unitBox, gx, gy + 14.2, gz + 2.8, 4.0, 3.0, 3.4, 0, 1, 'gate', 320000);

  // =========================================================================
  // 5. SLOTSBROEN — ICONIC MULTI-ARCH STONE VIADUCT (Fly UNDER the arches!)
  // =========================================================================
  const deckY = getTerrainHeight(0, 0) - 1.2;
  const bridgeArchGeo = createStoneArchGeometry(8.2, 6.4, 5.6, 3.4);

  for (let p = 0; p < 5; p++) {
    const bx = 37.5 + p * 8.1;
    const bz = 4.8 + p * 0.25;
    const groundY = getTerrainHeight(bx, bz) - 2.6;
    const pierTop = deckY - 5.8;
    const pierH = Math.max(2, pierTop - groundY);

    // Tall segmented stone piers standing in the misty ravine
    if (pierH > 2.5) {
      const pierSegs = Math.max(1, Math.min(4, Math.round(pierH / 5.5)));
      const segH = pierH / pierSegs;
      for (let k = 0; k < pierSegs; k++) {
        addPart(unitBox, bx - 4.0, groundY + (k + 0.5) * segH, bz, 2.4, segH - 0.04, 5.6, 0, (p + k) % 3, 'bridge', 310000);
      }
    }

    // Real curved semicircular stone viaduct arch span!
    addPart(bridgeArchGeo, bx, deckY - 2.6, bz, 1, 1, 1, 0, p % 2 === 0 ? 0 : 2, 'bridge', 580000);
    // Cobblestone road deck & parapets
    addPart(unitBox, bx, deckY + 1.2, bz, 8.2, 1.3, 6.0, 0, 2, 'bridge', 260000);
    addPart(unitBox, bx, deckY + 2.6, bz - 2.7, 7.8, 1.45, 0.72, 0, 0, 'bridge', 140000);
    addPart(unitBox, bx, deckY + 2.6, bz + 2.7, 7.8, 1.45, 0.72, 0, 1, 'bridge', 140000);
  }

  // =========================================================================
  // 6. BORGGÅRDEN — Ruined Courtyard Chapel Gables & Stone Arches
  // =========================================================================
  const hallWalls = [
    [-16, 10, 4.4, 4.2, 2.0, 0.28],
    [-11.8, 11.4, 4.4, 3.8, 2.0, 0.28],
    [-15.6, 10, 4.0, 3.6, 1.9, 0.28, 4.2],
    [-5, 18, 4.6, 4.2, 2.0, -0.18],
    [-0.4, 17.2, 4.6, 3.4, 2.0, -0.18],
    [13, -14, 4.5, 4.2, 2.1, -0.35],
    [16.8, -12.2, 4.5, 3.6, 2.1, -0.35],
    [13.4, -14, 4.0, 3.4, 1.9, -0.35, 4.2],
    [17, 14, 4.4, 4.5, 2.2, 0.12],
    [17, 14, 3.8, 3.5, 2.0, 0.12, 4.5],
  ];
  hallWalls.forEach(([hx, hz, sx, sy, sz, rot, extraY = 0], idx) => {
    const hy = getTerrainHeight(hx, hz) - 1.0 + extraY;
    addPart(unitBox, hx, hy + sy * 0.5, hz, sx, sy, sz, rot, idx % 4, 'hall', 210000);
  });

  // =========================================================================
  // 7. GLOWING MEDIEVAL IRON FIRE BRAZIERS (Cast flickering HDR glow!)
  // =========================================================================
  const brazierBowlMat = new THREE.MeshStandardMaterial({ color: 0x1c1917, roughness: 0.4, metalness: 0.85 });
  const brazierFireMat = new THREE.MeshStandardMaterial({
    color: 0xffd166,
    emissive: 0xff6b00,
    emissiveIntensity: 5.0,
  });

  const brazierCoords = [
    [keepX - 6.6, keepBase + 1.5 + keepFloors * courseH + 0.5, keepZ - 6.6],
    [keepX + 6.6, keepBase + 1.5 + keepFloors * courseH + 0.5, keepZ + 6.6],
    [gx, gy + 16.5, gz - 2.8],
    [gx, gy + 16.5, gz + 2.8],
    [-27, t1Top, -20],
    [45.5, deckY + 3.8, 2.2],
    [61.5, deckY + 3.8, 8.0],
  ];

  brazierCoords.forEach(([bx, by, bz], idx) => {
    const bg = new THREE.Group();
    bg.position.set(bx, by, bz);
    const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.5, 1.1, 8), brazierBowlMat);
    const flame = new THREE.Mesh(new THREE.OctahedronGeometry(0.82, 1), brazierFireMat);
    flame.position.y = 0.85;
    bg.add(bowl, flame);
    // Add warm flickering point light on the 3 most prominent braziers
    let light = null;
    if (idx < 3) {
      light = new THREE.PointLight(0xff7b1a, 24, 38, 1.5);
      light.position.y = 1.6;
      bg.add(light);
    }
    group.add(bg);
    braziers.push({ group: bg, flame, light, phase: idx * 1.9, alive: true });
  });

  // =========================================================================
  // 7B. V5 EXPLOSIVE BLACK-POWDER KEGS (Chain-Reaction Weak Points!)
  // =========================================================================
  const powderKegs = [];
  const kegGeo = new THREE.CylinderGeometry(1.3, 1.3, 2.5, 10);
  const kegMat = new THREE.MeshStandardMaterial({
    color: 0xd9261c,
    emissive: 0x7a1208,
    emissiveIntensity: 0.75,
    roughness: 0.45,
    metalness: 0.25,
  });
  const kegBandGeo = new THREE.TorusGeometry(1.33, 0.14, 6, 14);
  kegBandGeo.rotateX(Math.PI / 2);
  const kegBandMat = new THREE.MeshStandardMaterial({ color: 0xfbbf24, metalness: 0.8, roughness: 0.3 });
  const kegHaloGeo = new THREE.RingGeometry(2.0, 2.55, 20);
  kegHaloGeo.rotateX(-Math.PI / 2);
  const kegHaloMat = new THREE.MeshBasicMaterial({ color: 0xff6a1a, side: THREE.DoubleSide, transparent: true, opacity: 0.72, depthWrite: false });

  const kegSpots = [
    { x: -2, z: -2, label: 'MANTELTÅRNET KEG', yOff: 9.5 },
    { x: 3, z: 3, label: 'COURTYARD POWDER', yOff: 1.4 },
    { x: -16, z: -12, label: 'NORTH BASTION KEG', yOff: 2.2 },
    { x: 18, z: -10, label: 'EAST WALL KEG', yOff: 2.2 },
    { x: -14, z: 16, label: 'WEST TOWER KEG', yOff: 2.2 },
    { x: 25, z: 5, label: 'GATEHOUSE POWDER', yOff: 2.5 },
    { x: 46, z: 5.2, label: 'SLOTSBROEN ARCH KEG', yOff: 0, fixedY: deckY + 1.8 },
    { x: 60, z: 5.2, label: 'VIADUCT PIER KEG', yOff: 0, fixedY: deckY + 1.8 },
  ];

  kegSpots.forEach((ks, i) => {
    const kg = new THREE.Group();
    const gy = ks.fixedY !== undefined ? ks.fixedY : getTerrainHeight(ks.x, ks.z) + ks.yOff;
    kg.position.set(ks.x, gy, ks.z);
    const barrel = new THREE.Mesh(kegGeo, kegMat);
    barrel.castShadow = true;
    const b1 = new THREE.Mesh(kegBandGeo, kegBandMat); b1.position.y = 0.65;
    const b2 = new THREE.Mesh(kegBandGeo, kegBandMat); b2.position.y = -0.65;
    const halo = new THREE.Mesh(kegHaloGeo, kegHaloMat.clone());
    halo.position.y = -1.1;
    kg.add(barrel, b1, b2, halo);
    group.add(kg);
    powderKegs.push({ group: kg, halo, pos: kg.position, label: ks.label, armed: true, phase: i * 1.1 });
  });

  // =========================================================================
  // 8. HIGH-SPEED INSTANCED JAGGED STONE DEBRIS POOL (600+ Rock Shards!)
  // =========================================================================
  const MAX_DEBRIS = 600;
  const shardGeo = new THREE.DodecahedronGeometry(0.75, 0);
  const shardMat = new THREE.MeshStandardMaterial({
    color: 0x8e7d6c,
    roughness: 0.9,
    metalness: 0.05,
    flatShading: true,
  });
  const debrisMesh = new THREE.InstancedMesh(shardGeo, shardMat, MAX_DEBRIS);
  debrisMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  debrisMesh.castShadow = true;
  debrisMesh.frustumCulled = false;
  group.add(debrisMesh);

  const debrisPool = [];
  const dDummy = new THREE.Object3D();
  for (let i = 0; i < MAX_DEBRIS; i++) {
    debrisPool.push({
      active: false,
      pos: new THREE.Vector3(0, -500, 0),
      vel: new THREE.Vector3(),
      rot: new THREE.Euler(),
      angVel: new THREE.Vector3(),
      scale: new THREE.Vector3(1, 1, 1),
      age: 0,
      maxAge: 7,
    });
    dDummy.position.set(0, -500, 0);
    dDummy.scale.setScalar(0.001);
    dDummy.updateMatrix();
    debrisMesh.setMatrixAt(i, dDummy.matrix);
  }
  let debrisCursor = 0;

  function spawnRockDebris(origin, count, power) {
    for (let i = 0; i < count; i++) {
      const d = debrisPool[debrisCursor];
      debrisCursor = (debrisCursor + 1) % MAX_DEBRIS;
      d.active = true;
      d.age = 0;
      d.maxAge = 5.5 + Math.random() * 4.5;
      d.pos.copy(origin).add(new THREE.Vector3((Math.random() - 0.5) * 10, (Math.random() - 0.3) * 8, (Math.random() - 0.5) * 10));
      const ang = Math.random() * Math.PI * 2;
      const spd = (18 + Math.random() * 52) * power;
      d.vel.set(Math.cos(ang) * spd, (14 + Math.random() * 38) * power, Math.sin(ang) * spd);
      d.rot.set(Math.random() * 6, Math.random() * 6, Math.random() * 6);
      d.angVel.set((Math.random() - 0.5) * 14, (Math.random() - 0.5) * 14, (Math.random() - 0.5) * 14);
      const s = 0.55 + Math.random() * 1.45;
      d.scale.set(s * (0.7 + Math.random() * 0.6), s * (0.6 + Math.random() * 0.6), s * (0.7 + Math.random() * 0.6));
    }
  }

  // Scorch marks
  const scorchGeo = new THREE.CircleGeometry(1, 20);
  scorchGeo.rotateX(-Math.PI / 2);
  function addScorchMark(pos, radius) {
    const gy = getTerrainHeight(pos.x, pos.z);
    if (gy < 1) return;
    const mat = new THREE.MeshBasicMaterial({ color: 0x161210, transparent: true, opacity: 0.72, depthWrite: false });
    const m = new THREE.Mesh(scorchGeo, mat);
    m.position.set(pos.x, gy + 0.35, pos.z);
    m.scale.setScalar(radius);
    group.add(m);
    scorches.push(m);
  }

  // =========================================================================
  // Blast Physics + Structural Collapse + DKK Damage Calculator
  // =========================================================================
  let totalDamageDKK = 0;

  function blast(origin, impactSpeed, blastMultiplier = 1.0, radiusOverride = null) {
    const power = Math.min(2.2, Math.max(0.75, (impactSpeed / 64) * blastMultiplier));
    const blastRadius = radiusOverride || 46 * power;
    let newlyBlasted = 0;
    let addedDKK = 0;

    for (const b of blocks) {
      const pos = b.mesh.position;
      const delta = pos.clone().sub(origin);
      const dist = delta.length();

      if (dist < blastRadius) {
        if (!b.dynamic) {
          newlyBlasted++;
          addedDKK += b.valueDKK;
        }
        b.dynamic = true;
        b.collapseDelay = -1;
        b.settled = false;

        const falloff = Math.pow(1 - dist / blastRadius, 1.12);
        const dir =
          dist > 0.2
            ? delta.normalize()
            : new THREE.Vector3(Math.random() - 0.5, 1, Math.random() - 0.5).normalize();
        const impulse = (16 + 64 * falloff) * power;

        b.vel.addScaledVector(dir, impulse);
        b.vel.y += (12 + 30 * falloff) * power + Math.random() * 8;
        b.vel.x += (Math.random() - 0.5) * 12;
        b.vel.z += (Math.random() - 0.5) * 12;

        b.angVel.set(
          (Math.random() - 0.5) * 10 * (0.4 + falloff),
          (Math.random() - 0.5) * 10 * (0.4 + falloff),
          (Math.random() - 0.5) * 10 * (0.4 + falloff)
        );
      }
    }

    // Structural collapse cascade
    for (const b of blocks) {
      if (b.dynamic) continue;
      const distXZ = Math.hypot(b.mesh.position.x - origin.x, b.mesh.position.z - origin.z);
      if (distXZ < blastRadius * 1.2 && b.mesh.position.y > origin.y - 4.0) {
        b.collapseDelay = 0.08 + (distXZ / (blastRadius * 1.2)) * 0.4 + Math.random() * 0.14;
        newlyBlasted++;
        addedDKK += b.valueDKK;
      }
    }

    // Extinguish braziers caught in the blast
    braziers.forEach((br) => {
      if (br.alive && br.group.position.distanceTo(origin) < blastRadius * 0.9) {
        br.alive = false;
        br.group.visible = false;
      }
    });

    // Check chain-reaction explosive powder kegs!
    const triggeredKegs = [];
    for (const keg of powderKegs) {
      if (keg.armed && keg.pos.distanceTo(origin) < Math.max(19, blastRadius * 0.72)) {
        keg.armed = false;
        keg.group.visible = false;
        triggeredKegs.push({ pos: keg.pos.clone(), label: keg.label });
      }
    }

    totalDamageDKK += addedDKK;
    spawnRockDebris(origin, Math.min(240, Math.round(75 + newlyBlasted * 1.6)), power);
    addScorchMark(origin, Math.min(28, blastRadius * 0.34));
    return { blocksBlasted: newlyBlasted, addedDKK, totalDamageDKK, triggeredKegs };
  }

  function updatePhysics(dt, elapsed, onSplash) {
    // Flicker glowing medieval braziers!
    for (const br of braziers) {
      if (!br.alive) continue;
      const flick = 0.85 + Math.sin(elapsed * 14 + br.phase) * 0.18 + Math.sin(elapsed * 23 + br.phase) * 0.1;
      br.flame.scale.set(0.95, flick * 1.35, 0.95);
      br.flame.rotation.y += dt * 4;
      if (br.light) br.light.intensity = 22 * flick;
    }

    // Pulse armed explosive powder keg halos
    for (const keg of powderKegs) {
      if (!keg.armed) continue;
      const p = 0.9 + Math.sin(elapsed * 6.5 + keg.phase) * 0.25;
      keg.halo.scale.setScalar(p);
      keg.halo.material.opacity = 0.45 + Math.sin(elapsed * 6.5 + keg.phase) * 0.3;
    }

    // Update masonry blocks
    for (const b of blocks) {
      if (!b.dynamic && b.collapseDelay >= 0) {
        b.collapseDelay -= dt;
        if (b.collapseDelay <= 0) {
          b.dynamic = true;
          b.collapseDelay = -1;
          b.settled = false;
          b.vel.set((Math.random() - 0.5) * 9, 1.5 + Math.random() * 6, (Math.random() - 0.5) * 9);
          b.angVel.set((Math.random() - 0.5) * 5, (Math.random() - 0.5) * 5, (Math.random() - 0.5) * 5);
        }
        continue;
      }
      if (!b.dynamic || b.settled) continue;

      b.vel.y -= 31 * dt;
      b.mesh.position.addScaledVector(b.vel, dt);
      b.mesh.rotation.x += b.angVel.x * dt;
      b.mesh.rotation.y += b.angVel.y * dt;
      b.mesh.rotation.z += b.angVel.z * dt;

      if (!b.splashed && b.mesh.position.y <= 0.4) {
        b.splashed = true;
        b.vel.multiplyScalar(0.24);
        if (onSplash) onSplash(b.mesh.position);
      }

      const groundY = getTerrainHeight(b.mesh.position.x, b.mesh.position.z);
      const minY = groundY + Math.min(b.size.x, b.size.y, b.size.z) * 0.4;
      if (b.mesh.position.y < minY) {
        b.mesh.position.y = minY;
        const gx = getTerrainHeight(b.mesh.position.x + 1.5, b.mesh.position.z) - groundY;
        const gz = getTerrainHeight(b.mesh.position.x, b.mesh.position.z + 1.5) - groundY;
        b.vel.x -= gx * 8.2 * dt;
        b.vel.z -= gz * 8.2 * dt;

        if (Math.abs(b.vel.y) > 4.2) {
          b.vel.y *= -0.3;
          b.vel.x *= 0.72;
          b.vel.z *= 0.72;
          b.angVel.multiplyScalar(0.68);
        } else {
          b.vel.y = 0;
          b.vel.x *= 0.84;
          b.vel.z *= 0.84;
          b.angVel.multiplyScalar(0.78);
          if (b.vel.lengthSq() < 0.25 && Math.hypot(gx, gz) < 0.35) b.settled = true;
        }
      }
    }

    // Update 600-shard instanced jagged rock debris pool
    let debrisDirty = false;
    for (let i = 0; i < MAX_DEBRIS; i++) {
      const d = debrisPool[i];
      if (!d.active) continue;
      debrisDirty = true;
      d.age += dt;
      if (d.age >= d.maxAge) {
        d.active = false;
        dDummy.position.set(0, -500, 0);
        dDummy.scale.setScalar(0.001);
        dDummy.updateMatrix();
        debrisMesh.setMatrixAt(i, dDummy.matrix);
        continue;
      }
      d.vel.y -= 32 * dt;
      d.pos.addScaledVector(d.vel, dt);
      d.rot.x += d.angVel.x * dt;
      d.rot.y += d.angVel.y * dt;
      d.rot.z += d.angVel.z * dt;

      const gy = getTerrainHeight(d.pos.x, d.pos.z);
      if (d.pos.y < gy + 0.5) {
        d.pos.y = gy + 0.5;
        d.vel.y *= -0.35;
        d.vel.x *= 0.7;
        d.vel.z *= 0.7;
        d.angVel.multiplyScalar(0.65);
      }

      const fade = d.age > d.maxAge - 1.2 ? Math.max(0.001, (d.maxAge - d.age) / 1.2) : 1;
      dDummy.position.copy(d.pos);
      dDummy.rotation.copy(d.rot);
      dDummy.scale.copy(d.scale).multiplyScalar(fade);
      dDummy.updateMatrix();
      debrisMesh.setMatrixAt(i, dDummy.matrix);
    }
    if (debrisDirty) debrisMesh.instanceMatrix.needsUpdate = true;
  }

  function rebuild() {
    totalDamageDKK = 0;
    for (const b of blocks) {
      b.mesh.position.copy(b.homePos);
      b.mesh.rotation.set(0, b.homeRotY, 0);
      b.vel.set(0, 0, 0);
      b.angVel.set(0, 0, 0);
      b.dynamic = false;
      b.collapseDelay = -1;
      b.settled = false;
      b.splashed = false;
    }
    braziers.forEach((br) => {
      br.alive = true;
      br.group.visible = true;
    });
    powderKegs.forEach((keg) => {
      keg.armed = true;
      keg.group.visible = true;
    });
    scorches.forEach((s) => {
      group.remove(s);
      s.material.dispose();
    });
    scorches.length = 0;
  }

  function checkHit(px, py, pz, radius) {
    if (px < -48 || px > 88 || pz < -46 || pz > 46 || py < 36 || py > 128) return null;
    for (const b of blocks) {
      if (b.dynamic) continue;
      const bp = b.mesh.position;
      if (
        Math.abs(px - bp.x) < b.size.x * 0.5 + radius &&
        Math.abs(py - bp.y) < b.size.y * 0.5 + radius * 0.75 &&
        Math.abs(pz - bp.z) < b.size.z * 0.5 + radius
      ) {
        return b;
      }
    }
    return null;
  }

  function getIntegrity() {
    let intact = 0;
    for (const b of blocks) {
      if (!b.dynamic && b.collapseDelay < 0) intact++;
    }
    return Math.round((intact / blocks.length) * 100);
  }

  function getStrategicTargets() {
    const out = [];
    for (const k of powderKegs) {
      if (k.armed) out.push({ pos: k.pos, label: k.label, isKeg: true });
    }
    return out;
  }

  return {
    root: group,
    blocks,
    blast,
    updatePhysics,
    rebuild,
    checkHit,
    getIntegrity,
    getTotalDamageDKK: () => totalDamageDKK,
    getStrategicTargets,
    deckY,
    defaultTarget: new THREE.Vector3(-2, 86, -3),
    startPos: new THREE.Vector3(-235, 118, -220),
  };
}
