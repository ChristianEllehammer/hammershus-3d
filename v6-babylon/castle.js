import * as BABYLON from '@babylonjs/core';
import { getTerrainHeight } from './world.js?v=22';
import { createMasonryPBR, makeMasonryMaterial } from './pbr.js?v=22';

function c3(hex) {
  return BABYLON.Color3.FromHexString(hex);
}

// Zero-dependency semicircular stone arch geometry extruded along Z (centered at origin)
function createStoneArchMesh(name, width, height, depth, archRadius, scene, mat) {
  const hw = width * 0.5;
  const hh = height * 0.5;
  const hd = depth * 0.5;
  const segs = 12;
  const positions = [];
  const uvs = [];
  const indices = [];

  // Build front & back faces as a ring of quads between outer top/side perimeter and inner semicircle arch
  // Outer border points corresponding to each angle i in [0..segs]
  function outerPt(t) {
    // t in [0..1] maps angle from 0 (right) -> PI (left)
    const ang = t * Math.PI;
    const ca = Math.cos(ang);
    const sa = Math.sin(ang);
    // Project ray (ca, sa) from (0, -hh) to box [-hw, hw] x [-hh, +hh]
    const tx = Math.abs(ca) > 1e-4 ? hw / Math.abs(ca) : 1e9;
    const ty = sa > 1e-4 ? height / sa : 1e9;
    const d = Math.min(tx, ty);
    return [ca * d, -hh + sa * d];
  }

  function innerPt(t) {
    const ang = t * Math.PI;
    return [Math.cos(ang) * archRadius, -hh + Math.sin(ang) * archRadius];
  }

  function addQuad(p0, p1, p2, p3) {
    const base = positions.length / 3;
    positions.push(...p0, ...p1, ...p2, ...p3);
    uvs.push(0, 0, 1, 0, 1, 1, 0, 1);
    indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }

  for (let i = 0; i < segs; i++) {
    const t0 = i / segs;
    const t1 = (i + 1) / segs;
    const [ix0, iy0] = innerPt(t0);
    const [ix1, iy1] = innerPt(t1);
    const [ox0, oy0] = outerPt(t0);
    const [ox1, oy1] = outerPt(t1);

    // Front (+Z)
    addQuad([ix0, iy0, hd], [ox0, oy0, hd], [ox1, oy1, hd], [ix1, iy1, hd]);
    // Back (-Z)
    addQuad([ox0, oy0, -hd], [ix0, iy0, -hd], [ix1, iy1, -hd], [ox1, oy1, -hd]);
    // Inner arch intrados
    addQuad([ix0, iy0, -hd], [ix0, iy0, hd], [ix1, iy1, hd], [ix1, iy1, -hd]);
    // Outer perimeter extrados
    addQuad([ox0, oy0, hd], [ox0, oy0, -hd], [ox1, oy1, -hd], [ox1, oy1, hd]);
  }

  // Bottom feet of left and right piers
  addQuad([archRadius, -hh, hd], [archRadius, -hh, -hd], [hw, -hh, -hd], [hw, -hh, hd]);
  addQuad([-hw, -hh, hd], [-hw, -hh, -hd], [-archRadius, -hh, -hd], [-archRadius, -hh, hd]);

  const normals = [];
  BABYLON.VertexData.ComputeNormals(positions, indices, normals);
  const vd = new BABYLON.VertexData();
  vd.positions = positions;
  vd.indices = indices;
  vd.normals = normals;
  vd.uvs = uvs;

  const mesh = new BABYLON.Mesh(name, scene);
  vd.applyToMesh(mesh);
  mesh.material = mat;
  return mesh;
}

export function createHammershus(scene, shadowGen) {
  const pbrGraniteLight = createMasonryPBR(scene, '#a79984', '#8f816d', '#484137', { rows: 6, mossy: true, seed: 11, repeat: 1 });
  const pbrGraniteDark = createMasonryPBR(scene, '#857463', '#6e5e4f', '#3d352d', { rows: 5, mossy: false, seed: 23, repeat: 1 });
  const pbrGraniteWarm = createMasonryPBR(scene, '#b7ac98', '#9b907c', '#574f44', { rows: 6, mossy: true, seed: 37, repeat: 1 });
  const pbrBrick = createMasonryPBR(scene, '#a84f3a', '#893a27', '#483026', { rows: 8, mossy: false, seed: 53, repeat: 1 });
  const pbrCylinder = createMasonryPBR(scene, '#9e907c', '#867864', '#463f35', { rows: 5, mossy: true, seed: 71, repeat: 1 });

  const oakMat = new BABYLON.PBRMaterial('castleOakMat', scene);
  oakMat.albedoColor = c3('#4b3525'); oakMat.roughness = 0.92; oakMat.metallic = 0.04; oakMat.maxSimultaneousLights = 3;

  const materials = [
    makeMasonryMaterial('casGraniteL', scene, pbrGraniteLight, { roughness: 0.88, metallic: 0.05 }),
    makeMasonryMaterial('casGraniteD', scene, pbrGraniteDark, { roughness: 0.9, metallic: 0.06 }),
    makeMasonryMaterial('casGraniteW', scene, pbrGraniteWarm, { roughness: 0.86, metallic: 0.05 }),
    makeMasonryMaterial('casBrick', scene, pbrBrick, { roughness: 0.84, metallic: 0.05, bumpLevel: 1.5 }),
    oakMat,
    makeMasonryMaterial('casCylGranite', scene, pbrCylinder, { roughness: 0.88, metallic: 0.05 }),
  ];

  const group = new BABYLON.TransformNode('hammershusRoot', scene);

  // Master prototype meshes per shape+material for ultra-fast hardware instancing!
  const protoCache = new Map();
  function getProto(kind, matIdx) {
    const key = `${kind}_${matIdx}`;
    if (protoCache.has(key)) return protoCache.get(key);
    const mat = materials[matIdx % materials.length];
    let mesh;
    if (kind === 'box') {
      mesh = BABYLON.MeshBuilder.CreateBox(`proto_${key}`, { size: 1 }, scene);
      mesh.material = mat;
    } else if (kind === 'winArch') {
      mesh = createStoneArchMesh(`proto_${key}`, 3.3, 3.7, 2.2, 1.15, scene, mat);
    } else if (kind === 'gateArch') {
      mesh = createStoneArchMesh(`proto_${key}`, 7.6, 6.2, 4.6, 2.9, scene, mat);
    } else if (kind === 'bridgeArch') {
      mesh = createStoneArchMesh(`proto_${key}`, 8.2, 6.4, 5.6, 3.4, scene, mat);
    } else if (kind === 'drumBase') {
      mesh = BABYLON.MeshBuilder.CreateCylinder(`proto_${key}`, { diameterTop: 9.6, diameterBottom: 10.8, height: 4.4, tessellation: 14 }, scene);
      mesh.material = mat;
    } else if (kind === 'drumMid') {
      mesh = BABYLON.MeshBuilder.CreateCylinder(`proto_${key}`, { diameterTop: 9.0, diameterBottom: 9.6, height: 4.4, tessellation: 14 }, scene);
      mesh.material = mat;
    } else if (kind === 'drumTop') {
      mesh = BABYLON.MeshBuilder.CreateCylinder(`proto_${key}`, { diameterTop: 9.6, diameterBottom: 8.8, height: 2.2, tessellation: 14 }, scene);
      mesh.material = mat;
    }
    mesh.parent = group;
    mesh.isVisible = false;
    mesh.isPickable = false;
    mesh.receiveShadows = true;
    if (shadowGen) shadowGen.addShadowCaster(mesh, false);
    protoCache.set(key, mesh);
    return mesh;
  }

  const SHAPE_DIMS = {
    winArch: [3.3, 3.7, 2.2],
    gateArch: [7.6, 6.2, 4.6],
    bridgeArch: [8.2, 6.4, 5.6],
    drumBase: [10.4, 4.4, 10.4],
    drumMid: [9.4, 4.4, 9.4],
    drumTop: [9.4, 2.2, 9.4],
  };

  const blocks = [];
  const scorches = [];
  const braziers = [];
  let partCounter = 0;

  function addPart(kind, x, y, z, sx, sy, sz, rotY = 0, matIdx = 0, zone = 'wall', valueDKK = 220000) {
    const proto = getProto(kind, matIdx);
    const inst = proto.createInstance(`cas_${partCounter++}`);
    inst.parent = group;
    inst.scaling.set(sx, sy, sz);
    inst.position.set(x, y, z);
    inst.rotation.set(0, rotY, 0);
    inst.isPickable = false;
    inst.receiveShadows = true;

    const baseDim = SHAPE_DIMS[kind];
    const bbox = baseDim
      ? new BABYLON.Vector3(sx * baseDim[0], sy * baseDim[1], sz * baseDim[2])
      : new BABYLON.Vector3(sx, sy, sz);

    blocks.push({
      mesh: inst,
      zone,
      valueDKK,
      size: bbox,
      homePos: new BABYLON.Vector3(x, y, z),
      homeRotY: rotY,
      vel: new BABYLON.Vector3(),
      angVel: new BABYLON.Vector3(),
      dynamic: false,
      collapseDelay: -1,
      settled: false,
      splashed: false,
    });
  }

  // =========================================================================
  // 1. MANTELTÅRNET — Architectural Medieval Keep
  // =========================================================================
  const keepX = -2;
  const keepZ = -3;
  const keepBase = getTerrainHeight(keepX, keepZ) - 1.6;
  const keepFloors = 8;
  const courseH = 3.75;

  addPart('box', keepX, keepBase + 1.4, keepZ - 7.1, 17.5, 3.0, 2.8, 0, 1, 'keep', 450000);
  addPart('box', keepX, keepBase + 1.4, keepZ + 7.1, 17.5, 3.0, 2.8, 0, 1, 'keep', 450000);
  addPart('box', keepX - 8.2, keepBase + 1.4, keepZ, 2.8, 3.0, 15.2, 0, 1, 'keep', 450000);
  addPart('box', keepX + 8.2, keepBase + 1.4, keepZ, 2.8, 3.0, 15.2, 0, 1, 'keep', 450000);

  for (let fl = 0; fl < keepFloors; fl++) {
    const y = keepBase + 1.5 + fl * courseH + courseH * 0.5;
    const isBrick = fl >= 4;
    const isRoof = fl === keepFloors - 1;

    for (let i = 0; i < 5; i++) {
      const bx = keepX - 6.4 + i * 3.2;
      if (isRoof && (i === 1 || i === 3)) continue;
      if ((fl === 2 || fl === 5) && (i === 1 || i === 3)) {
        addPart('winArch', bx, y, keepZ - 6.4, 1, 1, 1, 0, isBrick ? 3 : 0, 'keep', 520000);
        addPart('winArch', bx, y, keepZ + 6.4, 1, 1, 1, 0, isBrick ? 3 : 2, 'keep', 520000);
        continue;
      }
      const m1 = isBrick ? (i === 0 || i === 4 ? 0 : 3) : (fl + i) % 3;
      const m2 = isBrick ? (i === 0 || i === 4 ? 2 : 3) : (fl + i + 1) % 3;
      addPart('box', bx, y, keepZ - 6.4, 3.18, courseH - 0.04, 2.25, 0, m1, 'keep', 420000);
      addPart('box', bx, y, keepZ + 6.4, 3.18, courseH - 0.04, 2.25, 0, m2, 'keep', 420000);
    }

    for (let j = 0; j < 4; j++) {
      const bz = keepZ - 4.5 + j * 3.0;
      if (isRoof && (j === 1 || j === 2)) continue;
      if ((fl === 3 || fl === 5) && j === 2) {
        addPart('winArch', keepX - 7.6, y, bz, 0.94, 1, 1, Math.PI / 2, 3, 'keep', 520000);
        addPart('winArch', keepX + 7.6, y, bz, 0.94, 1, 1, Math.PI / 2, 3, 'keep', 520000);
        continue;
      }
      const mW = isBrick ? 3 : (fl + j) % 3;
      const mE = isBrick ? (j % 2 === 0 ? 3 : 0) : (fl + j + 2) % 3;
      addPart('box', keepX - 7.6, y, bz, 2.25, courseH - 0.04, 2.98, 0, mW, 'keep', 420000);
      addPart('box', keepX + 7.6, y, bz, 2.25, courseH - 0.04, 2.98, 0, mE, 'keep', 420000);
    }
  }

  const corniceY = keepBase + 1.5 + (keepFloors - 1) * courseH;
  addPart('box', keepX, corniceY, keepZ - 7.0, 16.8, 0.9, 1.2, 0, 2, 'keep', 380000);
  addPart('box', keepX, corniceY, keepZ + 7.0, 16.8, 0.9, 1.2, 0, 2, 'keep', 380000);
  addPart('box', keepX - 8.2, corniceY, keepZ, 1.2, 0.9, 14.8, 0, 2, 'keep', 380000);
  addPart('box', keepX + 8.2, corniceY, keepZ, 1.2, 0.9, 14.8, 0, 2, 'keep', 380000);

  for (let b = 0; b < 3; b++) {
    addPart('box', keepX, keepBase + 9.5 + b * 6.5, keepZ - 2.3, 13.0, 0.85, 0.9, 0, 4, 'keep', 180000);
    addPart('box', keepX, keepBase + 9.5 + b * 6.5, keepZ + 2.3, 13.0, 0.85, 0.9, 0, 4, 'keep', 180000);
  }
  addPart('box', keepX, keepBase + 10, keepZ, 12.2, 15.5, 1.8, 0, 3, 'keep', 480000);

  [[-8.9, -7.2], [8.9, -7.2], [-8.9, 7.2], [8.9, 7.2]].forEach(([ox, oz], idx) => {
    for (let fl = 0; fl < 4; fl++) {
      const taper = 1 - fl * 0.08;
      addPart('box', keepX + ox, keepBase + fl * 3.8 + 1.9, keepZ + oz, 2.7 * taper, 3.7, 2.7 * taper, 0, idx % 3, 'keep', 290000);
    }
  });

  // =========================================================================
  // 2. CYLINDRICAL MEDIEVAL BASTION TOWERS
  // =========================================================================
  function buildRoundTower(tx, tz, stories, zone = 'tower') {
    const ty = getTerrainHeight(tx, tz) - 2.2;
    for (let fl = 0; fl < stories; fl++) {
      const y = ty + fl * 4.35 + 2.2;
      addPart(fl === 0 ? 'drumBase' : 'drumMid', tx, y, tz, 1, 1, 1, fl * 0.6, fl === stories - 1 ? 3 : 5, zone, 650000);
    }
    const topY = ty + stories * 4.35 + 1.0;
    addPart('drumTop', tx, topY, tz, 1, 1, 1, 0, 2, zone, 480000);
    for (let m = 0; m < 8; m++) {
      if (m === 2 || m === 6) continue;
      const ang = (m / 8) * Math.PI * 2;
      addPart('box', tx + Math.cos(ang) * 4.0, topY + 2.0, tz + Math.sin(ang) * 4.0, 1.7, 2.1, 1.5, -ang, m % 3, zone, 180000);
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

      addPart('box', wx, wy + 2.3, wz, 2.6, 4.6, segLen, angle, (i + s) % 3, 'wall', 240000);
      addPart('box', wx, wy + 6.4, wz, 2.2, 3.8, segLen * 0.96, angle, (i + s + 1) % 3, 'wall', 220000);
      if ((i * 3 + s) % 3 !== 0) {
        const mh = 1.9 + ((i + s) % 2) * 1.1;
        addPart('box', wx, wy + 8.3 + mh * 0.5, wz, 1.85, mh, segLen * 0.58, angle, (i + s + 2) % 3, 'wall', 140000);
      }
    }
  }

  // =========================================================================
  // 4. PORTTÅRNET — East Archway Gatehouse
  // =========================================================================
  const gx = 31.5;
  const gz = 4.8;
  const gy = getTerrainHeight(gx, gz) - 1.6;

  for (let fl = 0; fl < 4; fl++) {
    const y = gy + fl * 3.8 + 1.9;
    const matL = fl >= 2 ? 3 : fl % 3;
    addPart('box', gx, y, gz - 5.2, 4.8, 3.75, 3.8, 0, matL, 'gate', 380000);
    addPart('box', gx, y, gz + 5.2, 4.8, 3.75, 3.8, 0, (matL + 1) % 3, 'gate', 380000);
  }
  addPart('gateArch', gx, gy + 9.2, gz, 1, 1, 1, Math.PI / 2, 3, 'gate', 750000);
  addPart('box', gx, gy + 14.2, gz - 2.8, 4.0, 3.4, 3.4, 0, 0, 'gate', 320000);
  addPart('box', gx, gy + 14.2, gz + 2.8, 4.0, 3.0, 3.4, 0, 1, 'gate', 320000);

  // =========================================================================
  // 5. SLOTSBROEN — Iconic Multi-Arch Stone Viaduct
  // =========================================================================
  const deckY = getTerrainHeight(0, 0) - 1.2;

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
        addPart('box', bx - 4.0, groundY + (k + 0.5) * segH, bz, 2.4, segH - 0.04, 5.6, 0, (p + k) % 3, 'bridge', 310000);
      }
    }

    addPart('bridgeArch', bx, deckY - 2.6, bz, 1, 1, 1, 0, p % 2 === 0 ? 0 : 2, 'bridge', 580000);
    addPart('box', bx, deckY + 1.2, bz, 8.2, 1.3, 6.0, 0, 2, 'bridge', 260000);
    addPart('box', bx, deckY + 2.6, bz - 2.7, 7.8, 1.45, 0.72, 0, 0, 'bridge', 140000);
    addPart('box', bx, deckY + 2.6, bz + 2.7, 7.8, 1.45, 0.72, 0, 1, 'bridge', 140000);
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
    addPart('box', hx, hy + sy * 0.5, hz, sx, sy, sz, rot, idx % 4, 'hall', 210000);
  });

  // =========================================================================
  // 7. GLOWING MEDIEVAL IRON FIRE BRAZIERS
  // =========================================================================
  const brazierBowlMat = new BABYLON.PBRMaterial('brazierBowl', scene);
  brazierBowlMat.albedoColor = c3('#1c1917'); brazierBowlMat.roughness = 0.4; brazierBowlMat.metallic = 0.85;
  const brazierFireMat = new BABYLON.PBRMaterial('brazierFire', scene);
  brazierFireMat.albedoColor = c3('#ffd166'); brazierFireMat.emissiveColor = c3('#ff6b00'); brazierFireMat.emissiveIntensity = 3.8;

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
    const bg = new BABYLON.TransformNode(`brazier_${idx}`, scene);
    bg.parent = group;
    bg.position.set(bx, by, bz);
    const bowl = BABYLON.MeshBuilder.CreateCylinder(`bBowl_${idx}`, { diameterTop: 1.9, diameterBottom: 1.0, height: 1.1, tessellation: 8 }, scene);
    bowl.material = brazierBowlMat; bowl.parent = bg;
    const flame = BABYLON.MeshBuilder.CreatePolyhedron(`bFlame_${idx}`, { type: 1, size: 0.72 }, scene);
    flame.position.y = 0.85; flame.material = brazierFireMat; flame.parent = bg;
    let light = null;
    if (idx < 3) {
      light = new BABYLON.PointLight(`bLight_${idx}`, new BABYLON.Vector3(0, 1.6, 0), scene);
      light.diffuse = c3('#ff7b1a'); light.range = 36; light.intensity = 6;
      light.parent = bg;
    }
    braziers.push({ group: bg, flame, light, phase: idx * 1.9, alive: true });
  });

  // =========================================================================
  // 8. 8 EXPLOSIVE BLACK-POWDER KEGS (Chain-Reaction Weak Points!)
  // =========================================================================
  const powderKegs = [];
  const kegMat = new BABYLON.PBRMaterial('kegMat', scene);
  kegMat.albedoColor = c3('#d9261c'); kegMat.emissiveColor = c3('#7a1208'); kegMat.emissiveIntensity = 0.75; kegMat.roughness = 0.45; kegMat.metallic = 0.25;
  const kegBandMat = new BABYLON.PBRMaterial('kegBandMat', scene);
  kegBandMat.albedoColor = c3('#fbbf24'); kegBandMat.metallic = 0.8; kegBandMat.roughness = 0.3;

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
    const kg = new BABYLON.TransformNode(`keg_${i}`, scene);
    kg.parent = group;
    const ky = ks.fixedY !== undefined ? ks.fixedY : getTerrainHeight(ks.x, ks.z) + ks.yOff;
    kg.position.set(ks.x, ky, ks.z);

    const barrel = BABYLON.MeshBuilder.CreateCylinder(`kBar_${i}`, { diameter: 2.6, height: 2.5, tessellation: 10 }, scene);
    barrel.material = kegMat; barrel.parent = kg;
    const b1 = BABYLON.MeshBuilder.CreateTorus(`kB1_${i}`, { diameter: 2.66, thickness: 0.26, tessellation: 14 }, scene);
    b1.position.y = 0.65; b1.material = kegBandMat; b1.parent = kg;
    const b2 = BABYLON.MeshBuilder.CreateTorus(`kB2_${i}`, { diameter: 2.66, thickness: 0.26, tessellation: 14 }, scene);
    b2.position.y = -0.65; b2.material = kegBandMat; b2.parent = kg;

    const haloMat = new BABYLON.StandardMaterial(`kHaloMat_${i}`, scene);
    haloMat.disableLighting = true; haloMat.emissiveColor = c3('#ff6a1a'); haloMat.alpha = 0.72; haloMat.backFaceCulling = false;
    const halo = BABYLON.MeshBuilder.CreateTorus(`kHalo_${i}`, { diameter: 4.5, thickness: 0.35, tessellation: 20 }, scene);
    halo.position.y = -1.1; halo.material = haloMat; halo.parent = kg;

    powderKegs.push({ group: kg, halo, haloMat, pos: kg.position, label: ks.label, armed: true, phase: i * 1.1 });
  });

  // =========================================================================
  // 9. THIN-INSTANCED JAGGED STONE DEBRIS POOL (500 Rock Shards!)
  // =========================================================================
  const MAX_DEBRIS = 500;
  const shardMat = new BABYLON.PBRMaterial('casDebrisMat', scene);
  shardMat.albedoColor = c3('#8e7d6c'); shardMat.roughness = 0.9; shardMat.metallic = 0.05;
  const debrisMesh = BABYLON.MeshBuilder.CreatePolyhedron('casDebris', { type: 2, size: 0.62 }, scene);
  debrisMesh.material = shardMat;
  debrisMesh.parent = group;
  debrisMesh.isPickable = false;
  debrisMesh.alwaysSelectAsActiveMesh = true;

  const debrisPool = [];
  const debrisBuf = new Float32Array(MAX_DEBRIS * 16);
  const tmpM = new BABYLON.Matrix();
  const hideQ = BABYLON.Quaternion.Identity();
  const hidePos = new BABYLON.Vector3(0, -500, 0);
  const hideScale = new BABYLON.Vector3(0.001, 0.001, 0.001);

  for (let i = 0; i < MAX_DEBRIS; i++) {
    debrisPool.push({
      active: false,
      pos: new BABYLON.Vector3(0, -500, 0),
      vel: new BABYLON.Vector3(),
      rot: new BABYLON.Vector3(),
      angVel: new BABYLON.Vector3(),
      scale: new BABYLON.Vector3(1, 1, 1),
      age: 0,
      maxAge: 7,
    });
    BABYLON.Matrix.ComposeToRef(hideScale, hideQ, hidePos, tmpM);
    tmpM.copyToArray(debrisBuf, i * 16);
  }
  debrisMesh.thinInstanceSetBuffer('matrix', debrisBuf, 16, false);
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
      d.rot.set(Math.random() * 6, Math.random() * 6, Math.random() * 6);
      d.angVel.set((Math.random() - 0.5) * 14, (Math.random() - 0.5) * 14, (Math.random() - 0.5) * 14);
      const s = 0.55 + Math.random() * 1.45;
      d.scale.set(s * (0.7 + Math.random() * 0.6), s * (0.6 + Math.random() * 0.6), s * (0.7 + Math.random() * 0.6));
    }
  }

  // Scorch marks
  const scorchMat = new BABYLON.StandardMaterial('scorchMat', scene);
  scorchMat.disableLighting = true; scorchMat.emissiveColor = c3('#161210'); scorchMat.alpha = 0.72; scorchMat.disableDepthWrite = true;
  function addScorchMark(pos, radius) {
    const gyY = getTerrainHeight(pos.x, pos.z);
    if (gyY < 1) return;
    const m = BABYLON.MeshBuilder.CreateDisc(`scorch_${scorches.length}`, { radius: 1, tessellation: 18 }, scene);
    m.rotation.x = Math.PI / 2;
    m.position.set(pos.x, gyY + 0.35, pos.z);
    m.scaling.set(radius, radius, radius);
    m.material = scorchMat;
    m.parent = group;
    m.isPickable = false;
    scorches.push(m);
  }

  let totalDamageDKK = 0;

  function blast(origin, impactSpeed, blastMultiplier = 1.0, radiusOverride = null) {
    const power = Math.min(2.2, Math.max(0.75, (impactSpeed / 64) * blastMultiplier));
    const blastRadius = radiusOverride || 46 * power;
    let newlyBlasted = 0;
    let addedDKK = 0;

    for (const b of blocks) {
      const pos = b.mesh.position;
      const delta = pos.subtract(origin);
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
        const dir = dist > 0.2
          ? delta.scale(1 / dist)
          : new BABYLON.Vector3(Math.random() - 0.5, 1, Math.random() - 0.5).normalize();
        const impulse = (16 + 64 * falloff) * power;

        b.vel.addInPlace(dir.scale(impulse));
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

    for (const b of blocks) {
      if (b.dynamic) continue;
      const distXZ = Math.hypot(b.mesh.position.x - origin.x, b.mesh.position.z - origin.z);
      if (distXZ < blastRadius * 1.2 && b.mesh.position.y > origin.y - 4.0) {
        b.collapseDelay = 0.08 + (distXZ / (blastRadius * 1.2)) * 0.4 + Math.random() * 0.14;
        newlyBlasted++;
        addedDKK += b.valueDKK;
      }
    }

    braziers.forEach((br) => {
      if (br.alive && BABYLON.Vector3.Distance(br.group.position, origin) < blastRadius * 0.9) {
        br.alive = false;
        br.group.setEnabled(false);
      }
    });

    const triggeredKegs = [];
    for (const keg of powderKegs) {
      if (keg.armed && BABYLON.Vector3.Distance(keg.pos, origin) < Math.max(19, blastRadius * 0.72)) {
        keg.armed = false;
        keg.group.setEnabled(false);
        triggeredKegs.push({ pos: keg.pos.clone(), label: keg.label });
      }
    }

    totalDamageDKK += addedDKK;
    spawnRockDebris(origin, Math.min(200, Math.round(65 + newlyBlasted * 1.4)), power);
    addScorchMark(origin, Math.min(28, blastRadius * 0.34));
    return { blocksBlasted: newlyBlasted, addedDKK, totalDamageDKK, triggeredKegs };
  }

  function updatePhysics(dt, elapsed, onSplash) {
    if (!group.isEnabled()) return;

    for (const br of braziers) {
      if (!br.alive) continue;
      const flick = 0.85 + Math.sin(elapsed * 14 + br.phase) * 0.18 + Math.sin(elapsed * 23 + br.phase) * 0.1;
      br.flame.scaling.set(0.95, flick * 1.35, 0.95);
      br.flame.rotation.y += dt * 4;
      if (br.light) br.light.intensity = 6 * flick;
    }

    for (const keg of powderKegs) {
      if (!keg.armed) continue;
      const p = 0.9 + Math.sin(elapsed * 6.5 + keg.phase) * 0.25;
      keg.halo.scaling.set(p, p, p);
      keg.haloMat.alpha = 0.45 + Math.sin(elapsed * 6.5 + keg.phase) * 0.3;
    }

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
      b.mesh.position.addInPlaceFromFloats(b.vel.x * dt, b.vel.y * dt, b.vel.z * dt);
      b.mesh.rotation.x += b.angVel.x * dt;
      b.mesh.rotation.y += b.angVel.y * dt;
      b.mesh.rotation.z += b.angVel.z * dt;

      if (!b.splashed && b.mesh.position.y <= 0.4) {
        b.splashed = true;
        b.vel.scaleInPlace(0.24);
        if (onSplash) onSplash(b.mesh.position);
      }

      const groundY = getTerrainHeight(b.mesh.position.x, b.mesh.position.z);
      const minY = groundY + Math.min(b.size.x, b.size.y, b.size.z) * 0.4;
      if (b.mesh.position.y < minY) {
        b.mesh.position.y = minY;
        const gxH = getTerrainHeight(b.mesh.position.x + 1.5, b.mesh.position.z) - groundY;
        const gzH = getTerrainHeight(b.mesh.position.x, b.mesh.position.z + 1.5) - groundY;
        b.vel.x -= gxH * 8.2 * dt;
        b.vel.z -= gzH * 8.2 * dt;

        if (Math.abs(b.vel.y) > 4.2) {
          b.vel.y *= -0.3;
          b.vel.x *= 0.72;
          b.vel.z *= 0.72;
          b.angVel.scaleInPlace(0.68);
        } else {
          b.vel.y = 0;
          b.vel.x *= 0.84;
          b.vel.z *= 0.84;
          b.angVel.scaleInPlace(0.78);
          if (b.vel.lengthSquared() < 0.25 && Math.hypot(gxH, gzH) < 0.35) b.settled = true;
        }
      }
    }

    let debrisDirty = false;
    const tmpScale = new BABYLON.Vector3();
    for (let i = 0; i < MAX_DEBRIS; i++) {
      const d = debrisPool[i];
      if (!d.active) continue;
      debrisDirty = true;
      d.age += dt;
      if (d.age >= d.maxAge) {
        d.active = false;
        BABYLON.Matrix.ComposeToRef(hideScale, hideQ, hidePos, tmpM);
        tmpM.copyToArray(debrisBuf, i * 16);
        continue;
      }
      d.vel.y -= 32 * dt;
      d.pos.addInPlaceFromFloats(d.vel.x * dt, d.vel.y * dt, d.vel.z * dt);
      d.rot.x += d.angVel.x * dt;
      d.rot.y += d.angVel.y * dt;
      d.rot.z += d.angVel.z * dt;

      const gyT = getTerrainHeight(d.pos.x, d.pos.z);
      if (d.pos.y < gyT + 0.5) {
        d.pos.y = gyT + 0.5;
        d.vel.y *= -0.35;
        d.vel.x *= 0.7;
        d.vel.z *= 0.7;
        d.angVel.scaleInPlace(0.65);
      }

      const fade = d.age > d.maxAge - 1.2 ? Math.max(0.001, (d.maxAge - d.age) / 1.2) : 1;
      tmpScale.copyFrom(d.scale).scaleInPlace(fade);
      const q = BABYLON.Quaternion.RotationYawPitchRoll(d.rot.y, d.rot.x, d.rot.z);
      BABYLON.Matrix.ComposeToRef(tmpScale, q, d.pos, tmpM);
      tmpM.copyToArray(debrisBuf, i * 16);
    }
    if (debrisDirty) debrisMesh.thinInstanceBufferUpdated('matrix');
  }

  function rebuild() {
    totalDamageDKK = 0;
    for (const b of blocks) {
      b.mesh.position.copyFrom(b.homePos);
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
      br.group.setEnabled(true);
    });
    powderKegs.forEach((keg) => {
      keg.armed = true;
      keg.group.setEnabled(true);
    });
    scorches.forEach((s) => s.dispose());
    scorches.length = 0;
  }

  function checkHit(px, py, pz, radius) {
    if (!group.isEnabled()) return null;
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
    defaultTarget: new BABYLON.Vector3(-2, 86, -3),
    startPos: new BABYLON.Vector3(-235, 118, -220),
  };
}
