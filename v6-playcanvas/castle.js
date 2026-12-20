import * as pc from 'playcanvas';
import { getTerrainHeight } from './world.js?v=22';
import {
  RAD2DEG,
  hexColor,
  createMasonryPBR,
  makeStandardMat,
  makeMeshEntity,
  createBoxMesh,
  createCylinderMesh,
  createTorusMesh,
  createRingMesh,
  createStoneArchMesh,
  createRockMesh,
  createInstancedMeshPool,
} from './pbr.js?v=22';

export function createHammershus(app) {
  const device = app.graphicsDevice;

  const pbrGraniteLight = createMasonryPBR(device, '#a79984', '#8f816d', '#484137', { rows: 6, mossy: true, seed: 11, repeat: 1 });
  const pbrGraniteDark = createMasonryPBR(device, '#857463', '#6e5e4f', '#3d352d', { rows: 5, mossy: false, seed: 23, repeat: 1 });
  const pbrGraniteWarm = createMasonryPBR(device, '#b7ac98', '#9b907c', '#574f44', { rows: 6, mossy: true, seed: 37, repeat: 1 });
  const pbrBrick = createMasonryPBR(device, '#a84f3a', '#893a27', '#483026', { rows: 8, mossy: false, seed: 53, repeat: 1 });
  const pbrCylinder = createMasonryPBR(device, '#9e907c', '#867864', '#463f35', { rows: 5, mossy: true, seed: 71, repeat: 2 });

  const materials = [
    makeStandardMat({ ...pbrGraniteLight, bumpiness: 1.4, roughness: 0.88, metalness: 0.05 }),
    makeStandardMat({ ...pbrGraniteDark, bumpiness: 1.5, roughness: 0.9, metalness: 0.06 }),
    makeStandardMat({ ...pbrGraniteWarm, bumpiness: 1.3, roughness: 0.86, metalness: 0.05 }),
    makeStandardMat({ ...pbrBrick, bumpiness: 1.6, roughness: 0.84, metalness: 0.05 }),
    makeStandardMat({ color: 0x4b3525, roughness: 0.92, metalness: 0.04 }), // weathered oak
    makeStandardMat({ ...pbrCylinder, bumpiness: 1.4, roughness: 0.88, metalness: 0.05, tiling: [2, 2] }),
  ];

  const root = new pc.Entity('HammershusCastle');
  app.root.addChild(root);

  const unitBox = createBoxMesh(device, 1, 1, 1);
  const blocks = [];
  const scorches = [];
  const braziers = [];

  function addPart(mesh, x, y, z, sx, sy, sz, rotY = 0, matIdx = 0, zone = 'wall', valueDKK = 220000, bboxOverride = null) {
    const entity = makeMeshEntity(`Block_${blocks.length}`, mesh, materials[matIdx % materials.length], {
      parent: root,
      pos: [x, y, z],
      scale: [sx, sy, sz],
      rot: [0, rotY * RAD2DEG, 0],
      castShadows: true,
      receiveShadows: true,
    });

    const bbox = bboxOverride
      ? new pc.Vec3(bboxOverride[0] * sx, bboxOverride[1] * sy, bboxOverride[2] * sz)
      : new pc.Vec3(sx, sy, sz);

    blocks.push({
      entity,
      zone,
      valueDKK,
      size: bbox,
      pos: new pc.Vec3(x, y, z),
      rot: new pc.Vec3(0, rotY * RAD2DEG, 0),
      homePos: new pc.Vec3(x, y, z),
      homeRotYDeg: rotY * RAD2DEG,
      vel: new pc.Vec3(),
      angVel: new pc.Vec3(),
      dynamic: false,
      collapseDelay: -1,
      settled: false,
      splashed: false,
    });
  }

  // =========================================================================
  // 1. MANTELTÅRNET — Medieval Keep with Gothic Arches, Cornice & Buttresses
  // =========================================================================
  const keepX = -2;
  const keepZ = -3;
  const keepBase = getTerrainHeight(keepX, keepZ) - 1.6;
  const keepFloors = 8;
  const courseH = 3.75;

  addPart(unitBox, keepX, keepBase + 1.4, keepZ - 7.1, 17.5, 3.0, 2.8, 0, 1, 'keep', 450000);
  addPart(unitBox, keepX, keepBase + 1.4, keepZ + 7.1, 17.5, 3.0, 2.8, 0, 1, 'keep', 450000);
  addPart(unitBox, keepX - 8.2, keepBase + 1.4, keepZ, 2.8, 3.0, 15.2, 0, 1, 'keep', 450000);
  addPart(unitBox, keepX + 8.2, keepBase + 1.4, keepZ, 2.8, 3.0, 15.2, 0, 1, 'keep', 450000);

  const windowArchMesh = createStoneArchMesh(device, 3.3, 3.7, 2.2, 1.15, 10);

  for (let fl = 0; fl < keepFloors; fl++) {
    const y = keepBase + 1.5 + fl * courseH + courseH * 0.5;
    const isBrick = fl >= 4;
    const isRoof = fl === keepFloors - 1;

    for (let i = 0; i < 5; i++) {
      const bx = keepX - 6.4 + i * 3.2;
      if (isRoof && (i === 1 || i === 3)) continue;
      if ((fl === 2 || fl === 5) && (i === 1 || i === 3)) {
        addPart(windowArchMesh, bx, y, keepZ - 6.4, 1, 1, 1, 0, isBrick ? 3 : 0, 'keep', 520000, [3.3, 3.7, 2.2]);
        addPart(windowArchMesh, bx, y, keepZ + 6.4, 1, 1, 1, 0, isBrick ? 3 : 2, 'keep', 520000, [3.3, 3.7, 2.2]);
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
        addPart(windowArchMesh, keepX - 7.6, y, bz, 0.94, 1, 1, Math.PI / 2, 3, 'keep', 520000, [2.2, 3.7, 3.1]);
        addPart(windowArchMesh, keepX + 7.6, y, bz, 0.94, 1, 1, Math.PI / 2, 3, 'keep', 520000, [2.2, 3.7, 3.1]);
        continue;
      }
      const mW = isBrick ? 3 : (fl + j) % 3;
      const mE = isBrick ? (j % 2 === 0 ? 3 : 0) : (fl + j + 2) % 3;
      addPart(unitBox, keepX - 7.6, y, bz, 2.25, courseH - 0.04, 2.98, 0, mW, 'keep', 420000);
      addPart(unitBox, keepX + 7.6, y, bz, 2.25, courseH - 0.04, 2.98, 0, mE, 'keep', 420000);
    }
  }

  // Corbelled stone overhang cornice
  const corniceY = keepBase + 1.5 + (keepFloors - 1) * courseH;
  addPart(unitBox, keepX, corniceY, keepZ - 7.0, 16.8, 0.9, 1.2, 0, 2, 'keep', 380000);
  addPart(unitBox, keepX, corniceY, keepZ + 7.0, 16.8, 0.9, 1.2, 0, 2, 'keep', 380000);
  addPart(unitBox, keepX - 8.2, corniceY, keepZ, 1.2, 0.9, 14.8, 0, 2, 'keep', 380000);
  addPart(unitBox, keepX + 8.2, corniceY, keepZ, 1.2, 0.9, 14.8, 0, 2, 'keep', 380000);

  // Oak interior beams & ruined gable spine
  for (let b = 0; b < 3; b++) {
    addPart(unitBox, keepX, keepBase + 9.5 + b * 6.5, keepZ - 2.3, 13.0, 0.85, 0.9, 0, 4, 'keep', 180000);
    addPart(unitBox, keepX, keepBase + 9.5 + b * 6.5, keepZ + 2.3, 13.0, 0.85, 0.9, 0, 4, 'keep', 180000);
  }
  addPart(unitBox, keepX, keepBase + 10, keepZ, 12.2, 15.5, 1.8, 0, 3, 'keep', 480000);

  // Corner stone buttresses
  [[-8.9, -7.2], [8.9, -7.2], [-8.9, 7.2], [8.9, 7.2]].forEach(([ox, oz], idx) => {
    for (let fl = 0; fl < 4; fl++) {
      const taper = 1 - fl * 0.08;
      addPart(unitBox, keepX + ox, keepBase + fl * 3.8 + 1.9, keepZ + oz, 2.7 * taper, 3.7, 2.7 * taper, 0, idx % 3, 'keep', 290000);
    }
  });

  // =========================================================================
  // 2. CYLINDRICAL MEDIEVAL BASTION TOWERS
  // =========================================================================
  const drumBaseMesh = createCylinderMesh(device, 4.8, 5.4, 4.4, 14);
  const drumMidMesh = createCylinderMesh(device, 4.5, 4.8, 4.4, 14);
  const drumTopMesh = createCylinderMesh(device, 4.8, 4.4, 2.2, 14);

  function buildRoundTower(tx, tz, stories, zone = 'tower') {
    const ty = getTerrainHeight(tx, tz) - 2.2;
    for (let fl = 0; fl < stories; fl++) {
      const y = ty + fl * 4.35 + 2.2;
      const g = fl === 0 ? drumBaseMesh : drumMidMesh;
      addPart(g, tx, y, tz, 1, 1, 1, fl * 0.6, fl === stories - 1 ? 3 : 5, zone, 650000, [9.6, 4.4, 9.6]);
    }
    const topY = ty + stories * 4.35 + 1.0;
    addPart(drumTopMesh, tx, topY, tz, 1, 1, 1, 0, 2, zone, 480000, [9.6, 2.2, 9.6]);
    for (let m = 0; m < 8; m++) {
      if (m === 2 || m === 6) continue;
      const ang = (m / 8) * Math.PI * 2;
      addPart(unitBox, tx + Math.cos(ang) * 4.0, topY + 2.0, tz + Math.sin(ang) * 4.0, 1.7, 2.1, 1.5, -ang, m % 3, zone, 180000);
    }
    return topY + 2.5;
  }

  const t1Top = buildRoundTower(-27, -20, 4, 'tower');
  buildRoundTower(-25, 22, 3, 'tower');
  buildRoundTower(25, -20, 3, 'tower');

  // =========================================================================
  // 3. RINGMUREN — Polygonal Curtain Wall
  // =========================================================================
  const ringNodes = [
    [-27, -20], [-14, -31], [9, -31], [25, -20], [32, -4],
    [31, 14], [18, 28], [-5, 32], [-25, 22], [-32, 4],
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
  const gateArchMesh = createStoneArchMesh(device, 7.6, 6.2, 4.6, 2.9, 12);

  for (let fl = 0; fl < 4; fl++) {
    const y = gy + fl * 3.8 + 1.9;
    const matL = fl >= 2 ? 3 : fl % 3;
    addPart(unitBox, gx, y, gz - 5.2, 4.8, 3.75, 3.8, 0, matL, 'gate', 380000);
    addPart(unitBox, gx, y, gz + 5.2, 4.8, 3.75, 3.8, 0, (matL + 1) % 3, 'gate', 380000);
  }
  addPart(gateArchMesh, gx, gy + 9.2, gz, 1, 1, 1, Math.PI / 2, 3, 'gate', 750000, [4.6, 6.2, 7.6]);
  addPart(unitBox, gx, gy + 14.2, gz - 2.8, 4.0, 3.4, 3.4, 0, 0, 'gate', 320000);
  addPart(unitBox, gx, gy + 14.2, gz + 2.8, 4.0, 3.0, 3.4, 0, 1, 'gate', 320000);

  // =========================================================================
  // 5. SLOTSBROEN — Iconic Multi-Arch Stone Viaduct
  // =========================================================================
  const deckY = getTerrainHeight(0, 0) - 1.2;
  const bridgeArchMesh = createStoneArchMesh(device, 8.2, 6.4, 5.6, 3.4, 12);

  for (let p = 0; p < 5; p++) {
    const bx = 37.5 + p * 8.1;
    const bz = 4.8 + p * 0.25;
    const groundY = getTerrainHeight(bx, bz) - 2.6;
    const pierTop = deckY - 5.8;
    const pierH = Math.max(2, pierTop - groundY);

    if (pierH > 2.5) {
      const pierSegs = Math.max(1, Math.min(4, Math.round(pierH / 5.5)));
      const segH = pierH / pierSegs;
      for (let k = 0; k < pierSegs; k++) {
        addPart(unitBox, bx - 4.0, groundY + (k + 0.5) * segH, bz, 2.4, segH - 0.04, 5.6, 0, (p + k) % 3, 'bridge', 310000);
      }
    }

    addPart(bridgeArchMesh, bx, deckY - 2.6, bz, 1, 1, 1, 0, p % 2 === 0 ? 0 : 2, 'bridge', 580000, [8.2, 6.4, 5.6]);
    addPart(unitBox, bx, deckY + 1.2, bz, 8.2, 1.3, 6.0, 0, 2, 'bridge', 260000);
    addPart(unitBox, bx, deckY + 2.6, bz - 2.7, 7.8, 1.45, 0.72, 0, 0, 'bridge', 140000);
    addPart(unitBox, bx, deckY + 2.6, bz + 2.7, 7.8, 1.45, 0.72, 0, 1, 'bridge', 140000);
  }

  // =========================================================================
  // 6. BORGGÅRDEN — Ruined Courtyard Walls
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
  // 7. GLOWING MEDIEVAL IRON FIRE BRAZIERS (with clustered point lights!)
  // =========================================================================
  const brazierBowlMat = makeStandardMat({ color: 0x1c1917, roughness: 0.4, metalness: 0.85 });
  const brazierFireMat = makeStandardMat({ color: 0xffd166, emissive: 0xff6b00, emissiveIntensity: 5.0, useLighting: false });
  const bowlMesh = createCylinderMesh(device, 0.95, 0.5, 1.1, 8);
  const flameMesh = createRockMesh(device, 0.82, 0.22, 1.2, 5);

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
    const bg = new pc.Entity(`Brazier_${idx}`);
    bg.setLocalPosition(bx, by, bz);
    root.addChild(bg);
    makeMeshEntity('Bowl', bowlMesh, brazierBowlMat, { parent: bg });
    const flame = makeMeshEntity('Flame', flameMesh, brazierFireMat, { parent: bg, pos: [0, 0.85, 0] });
    let lightEnt = null;
    if (idx < 3) {
      lightEnt = new pc.Entity('BrazierLight');
      lightEnt.setLocalPosition(0, 1.6, 0);
      lightEnt.addComponent('light', {
        type: 'point',
        color: hexColor(0xff7b1a),
        intensity: 8,
        range: 34,
        castShadows: false,
      });
      bg.addChild(lightEnt);
    }
    braziers.push({ entity: bg, pos: new pc.Vec3(bx, by, bz), flame, lightEnt, phase: idx * 1.9, alive: true });
  });

  // =========================================================================
  // 8. 8 EXPLOSIVE BLACK-POWDER KEGS (Chain-Reaction Weak Points!)
  // =========================================================================
  const powderKegs = [];
  const kegMesh = createCylinderMesh(device, 1.3, 1.3, 2.5, 10);
  const kegMat = makeStandardMat({ color: 0xd9261c, emissive: 0x7a1208, emissiveIntensity: 0.75, roughness: 0.45, metalness: 0.25 });
  const kegBandMesh = createTorusMesh(device, 1.33, 0.14, 14, 6);
  const kegBandMat = makeStandardMat({ color: 0xfbbf24, metalness: 0.8, roughness: 0.3 });
  const kegHaloMesh = createRingMesh(device, 2.0, 2.55, 20);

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
    const kg = new pc.Entity(`PowderKeg_${i}`);
    const kgy = ks.fixedY !== undefined ? ks.fixedY : getTerrainHeight(ks.x, ks.z) + ks.yOff;
    kg.setLocalPosition(ks.x, kgy, ks.z);
    root.addChild(kg);

    makeMeshEntity('Barrel', kegMesh, kegMat, { parent: kg, castShadows: true });
    makeMeshEntity('Band1', kegBandMesh, kegBandMat, { parent: kg, pos: [0, 0.65, 0] });
    makeMeshEntity('Band2', kegBandMesh, kegBandMat, { parent: kg, pos: [0, -0.65, 0] });
    const hMat = makeStandardMat({
      color: 0xff6a1a, emissive: 0xff6a1a, emissiveIntensity: 1.5,
      opacity: 0.72, blendType: pc.BLEND_NORMAL, depthWrite: false, useLighting: false, cull: pc.CULLFACE_NONE,
    });
    const halo = makeMeshEntity('Halo', kegHaloMesh, hMat, { parent: kg, pos: [0, -1.1, 0] });
    powderKegs.push({ entity: kg, halo, haloMat: hMat, pos: new pc.Vec3(ks.x, kgy, ks.z), label: ks.label, armed: true, phase: i * 1.1 });
  });

  // =========================================================================
  // 9. 600-SHARD HARDWARE-INSTANCED JAGGED STONE DEBRIS POOL
  // =========================================================================
  const MAX_DEBRIS = 600;
  const shardMesh = createRockMesh(device, 0.75, 0.3, 1.0, 4);
  const shardMat = makeStandardMat({ color: 0x8e7d6c, roughness: 0.9, metalness: 0.05 });
  const debrisInst = createInstancedMeshPool(device, shardMesh, shardMat, MAX_DEBRIS, root, {
    name: 'CastleRockDebris',
    dynamic: true,
    castShadows: true,
  });

  const debrisPool = [];
  for (let i = 0; i < MAX_DEBRIS; i++) {
    debrisPool.push({
      active: false,
      pos: new pc.Vec3(0, -500, 0),
      vel: new pc.Vec3(),
      rot: new pc.Vec3(),
      angVel: new pc.Vec3(),
      scale: new pc.Vec3(1, 1, 1),
      age: 0,
      maxAge: 7,
    });
  }
  let debrisCursor = 0;

  function spawnRockDebris(origin, count, power) {
    for (let i = 0; i < count; i++) {
      const d = debrisPool[debrisCursor];
      debrisCursor = (debrisCursor + 1) % MAX_DEBRIS;
      d.active = true;
      d.age = 0;
      d.maxAge = 5.5 + Math.random() * 4.5;
      d.pos.set(
        origin.x + (Math.random() - 0.5) * 10,
        origin.y + (Math.random() - 0.3) * 8,
        origin.z + (Math.random() - 0.5) * 10
      );
      const ang = Math.random() * Math.PI * 2;
      const spd = (18 + Math.random() * 52) * power;
      d.vel.set(Math.cos(ang) * spd, (14 + Math.random() * 38) * power, Math.sin(ang) * spd);
      d.rot.set(Math.random() * 360, Math.random() * 360, Math.random() * 360);
      d.angVel.set((Math.random() - 0.5) * 800, (Math.random() - 0.5) * 800, (Math.random() - 0.5) * 800);
      const s = 0.55 + Math.random() * 1.45;
      d.scale.set(s * (0.7 + Math.random() * 0.6), s * (0.6 + Math.random() * 0.6), s * (0.7 + Math.random() * 0.6));
    }
  }

  // Scorch marks
  const scorchMesh = createRingMesh(device, 0.01, 1.0, 20);
  const scorchMat = makeStandardMat({
    color: 0x161210, opacity: 0.72, blendType: pc.BLEND_NORMAL, depthWrite: false, useLighting: false, cull: pc.CULLFACE_NONE,
  });
  function addScorchMark(pos, radius) {
    const g = getTerrainHeight(pos.x, pos.z);
    if (g < 1) return;
    const m = makeMeshEntity('Scorch', scorchMesh, scorchMat, {
      parent: root, pos: [pos.x, g + 0.35, pos.z], scale: [radius, 1, radius],
    });
    scorches.push(m);
  }

  // =========================================================================
  // Blast Physics + Structural Collapse + DKK Damage Calculator
  // =========================================================================
  let totalDamageDKK = 0;
  const _delta = new pc.Vec3();

  function blast(origin, impactSpeed, blastMultiplier = 1.0, radiusOverride = null) {
    const power = Math.min(2.2, Math.max(0.75, (impactSpeed / 64) * blastMultiplier));
    const blastRadius = radiusOverride || 46 * power;
    let newlyBlasted = 0;
    let addedDKK = 0;

    for (const b of blocks) {
      _delta.sub2(b.pos, origin);
      const dist = _delta.length();

      if (dist < blastRadius) {
        if (!b.dynamic) {
          newlyBlasted++;
          addedDKK += b.valueDKK;
        }
        b.dynamic = true;
        b.collapseDelay = -1;
        b.settled = false;

        const falloff = Math.pow(1 - dist / blastRadius, 1.12);
        if (dist > 0.2) _delta.scale(1 / dist);
        else _delta.set(Math.random() - 0.5, 1, Math.random() - 0.5).normalize();
        const impulse = (16 + 64 * falloff) * power;

        b.vel.x += _delta.x * impulse + (Math.random() - 0.5) * 12;
        b.vel.y += _delta.y * impulse + (12 + 30 * falloff) * power + Math.random() * 8;
        b.vel.z += _delta.z * impulse + (Math.random() - 0.5) * 12;

        b.angVel.set(
          (Math.random() - 0.5) * 570 * (0.4 + falloff),
          (Math.random() - 0.5) * 570 * (0.4 + falloff),
          (Math.random() - 0.5) * 570 * (0.4 + falloff)
        );
      }
    }

    // Structural collapse cascade
    for (const b of blocks) {
      if (b.dynamic) continue;
      const distXZ = Math.hypot(b.pos.x - origin.x, b.pos.z - origin.z);
      if (distXZ < blastRadius * 1.2 && b.pos.y > origin.y - 4.0) {
        b.collapseDelay = 0.08 + (distXZ / (blastRadius * 1.2)) * 0.4 + Math.random() * 0.14;
        newlyBlasted++;
        addedDKK += b.valueDKK;
      }
    }

    // Extinguish braziers caught in blast
    for (const br of braziers) {
      if (br.alive && br.pos.distance(origin) < blastRadius * 0.9) {
        br.alive = false;
        br.entity.enabled = false;
      }
    }

    // Chain-reaction explosive powder kegs
    const triggeredKegs = [];
    for (const keg of powderKegs) {
      if (keg.armed && keg.pos.distance(origin) < Math.max(19, blastRadius * 0.72)) {
        keg.armed = false;
        keg.entity.enabled = false;
        triggeredKegs.push({ pos: keg.pos.clone(), label: keg.label });
      }
    }

    totalDamageDKK += addedDKK;
    spawnRockDebris(origin, Math.min(240, Math.round(75 + newlyBlasted * 1.6)), power);
    addScorchMark(origin, Math.min(28, blastRadius * 0.34));
    return { blocksBlasted: newlyBlasted, addedDKK, totalDamageDKK, triggeredKegs };
  }

  function updatePhysics(dt, elapsed, onSplash) {
    if (!root.enabled) return;

    for (const br of braziers) {
      if (!br.alive) continue;
      const flick = 0.85 + Math.sin(elapsed * 14 + br.phase) * 0.18 + Math.sin(elapsed * 23 + br.phase) * 0.1;
      br.flame.setLocalScale(0.95, flick * 1.35, 0.95);
      br.flame.rotateLocal(0, dt * 230, 0);
      if (br.lightEnt) br.lightEnt.light.intensity = 8 * flick;
    }

    for (const keg of powderKegs) {
      if (!keg.armed) continue;
      const p = 0.9 + Math.sin(elapsed * 6.5 + keg.phase) * 0.25;
      keg.halo.setLocalScale(p, 1, p);
    }

    for (const b of blocks) {
      if (!b.dynamic && b.collapseDelay >= 0) {
        b.collapseDelay -= dt;
        if (b.collapseDelay <= 0) {
          b.dynamic = true;
          b.collapseDelay = -1;
          b.settled = false;
          b.vel.set((Math.random() - 0.5) * 9, 1.5 + Math.random() * 6, (Math.random() - 0.5) * 9);
          b.angVel.set((Math.random() - 0.5) * 280, (Math.random() - 0.5) * 280, (Math.random() - 0.5) * 280);
        }
        continue;
      }
      if (!b.dynamic || b.settled) continue;

      b.vel.y -= 31 * dt;
      b.pos.x += b.vel.x * dt;
      b.pos.y += b.vel.y * dt;
      b.pos.z += b.vel.z * dt;
      b.rot.x += b.angVel.x * dt;
      b.rot.y += b.angVel.y * dt;
      b.rot.z += b.angVel.z * dt;

      if (!b.splashed && b.pos.y <= 0.4) {
        b.splashed = true;
        b.vel.scale(0.24);
        if (onSplash) onSplash(b.pos);
      }

      const groundY = getTerrainHeight(b.pos.x, b.pos.z);
      const minY = groundY + Math.min(b.size.x, b.size.y, b.size.z) * 0.4;
      if (b.pos.y < minY) {
        b.pos.y = minY;
        const gx = getTerrainHeight(b.pos.x + 1.5, b.pos.z) - groundY;
        const gz = getTerrainHeight(b.pos.x, b.pos.z + 1.5) - groundY;
        b.vel.x -= gx * 8.2 * dt;
        b.vel.z -= gz * 8.2 * dt;

        if (Math.abs(b.vel.y) > 4.2) {
          b.vel.y *= -0.3;
          b.vel.x *= 0.72;
          b.vel.z *= 0.72;
          b.angVel.scale(0.68);
        } else {
          b.vel.y = 0;
          b.vel.x *= 0.84;
          b.vel.z *= 0.84;
          b.angVel.scale(0.78);
          if (b.vel.lengthSq() < 0.25 && Math.hypot(gx, gz) < 0.35) b.settled = true;
        }
      }

      b.entity.setLocalPosition(b.pos.x, b.pos.y, b.pos.z);
      b.entity.setLocalEulerAngles(b.rot.x, b.rot.y, b.rot.z);
    }

    // Update 600-shard GPU instanced rock debris pool
    let debrisDirty = false;
    for (let i = 0; i < MAX_DEBRIS; i++) {
      const d = debrisPool[i];
      if (!d.active) continue;
      debrisDirty = true;
      d.age += dt;
      if (d.age >= d.maxAge) {
        d.active = false;
        debrisInst.setInstanceTRS(i, 0, -500, 0, 0, 0, 0, 0.001, 0.001, 0.001);
        continue;
      }
      d.vel.y -= 32 * dt;
      d.pos.x += d.vel.x * dt;
      d.pos.y += d.vel.y * dt;
      d.pos.z += d.vel.z * dt;
      d.rot.x += d.angVel.x * dt;
      d.rot.y += d.angVel.y * dt;
      d.rot.z += d.angVel.z * dt;

      const gy2 = getTerrainHeight(d.pos.x, d.pos.z);
      if (d.pos.y < gy2 + 0.5) {
        d.pos.y = gy2 + 0.5;
        d.vel.y *= -0.35;
        d.vel.x *= 0.7;
        d.vel.z *= 0.7;
        d.angVel.scale(0.65);
      }

      const fade = d.age > d.maxAge - 1.2 ? Math.max(0.001, (d.maxAge - d.age) / 1.2) : 1;
      debrisInst.setInstanceTRS(
        i, d.pos.x, d.pos.y, d.pos.z, d.rot.x, d.rot.y, d.rot.z,
        d.scale.x * fade, d.scale.y * fade, d.scale.z * fade
      );
    }
    if (debrisDirty) debrisInst.upload();
  }

  function rebuild() {
    totalDamageDKK = 0;
    for (const b of blocks) {
      b.pos.copy(b.homePos);
      b.rot.set(0, b.homeRotYDeg, 0);
      b.entity.setLocalPosition(b.homePos.x, b.homePos.y, b.homePos.z);
      b.entity.setLocalEulerAngles(0, b.homeRotYDeg, 0);
      b.vel.set(0, 0, 0);
      b.angVel.set(0, 0, 0);
      b.dynamic = false;
      b.collapseDelay = -1;
      b.settled = false;
      b.splashed = false;
    }
    for (const br of braziers) {
      br.alive = true;
      br.entity.enabled = true;
    }
    for (const keg of powderKegs) {
      keg.armed = true;
      keg.entity.enabled = true;
    }
    for (const s of scorches) s.destroy();
    scorches.length = 0;
  }

  function checkHit(px, py, pz, radius) {
    if (!root.enabled) return null;
    if (px < -48 || px > 88 || pz < -46 || pz > 46 || py < 36 || py > 128) return null;
    for (const b of blocks) {
      if (b.dynamic) continue;
      const bp = b.pos;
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
    return Math.round((intact / Math.max(1, blocks.length)) * 100);
  }

  function getStrategicTargets() {
    const out = [];
    for (const k of powderKegs) {
      if (k.armed) out.push({ pos: k.pos, label: k.label, isKeg: true });
    }
    return out;
  }

  return {
    root,
    blocks,
    blast,
    updatePhysics,
    rebuild,
    checkHit,
    getIntegrity,
    getTotalDamageDKK: () => totalDamageDKK,
    getStrategicTargets,
    deckY,
    defaultTarget: new pc.Vec3(-2, 86, -3),
    startPos: new pc.Vec3(-235, 118, -220),
  };
}
