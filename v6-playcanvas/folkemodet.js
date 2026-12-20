import * as pc from 'playcanvas';
import {
  RAD2DEG,
  hexColor,
  createMasonryPBR,
  makeStandardMat,
  makeMeshEntity,
  createBoxMesh,
  createSphereMesh,
  createCylinderMesh,
  createConeMesh,
  createRingMesh,
  createRockMesh,
  createInstancedMeshPool,
} from './pbr.js?v=22';

// ============================================================================
// LEVEL 2: FOLKEMØDET — ALLINGE HARBOUR, BORNHOLM
// Domen geodesic pavilion, Hovedscenen w/ 4 sweeping spotlights, 20 debate
// tents, 4 piers, 14 wave-bobbing ships/schooners, Allinge Røgeri, Allinge
// Kirke, 6 Pyro Crates & 6 Floating Sky Balloons!
// ============================================================================

function smoothstep(e0, e1, x) {
  const k = Math.max(0, Math.min(1, (x - e0) / (e1 - e0)));
  return k * k * (3 - 2 * k);
}

export function getFolkemodetTerrainHeight(x, z) {
  const harborDist = Math.hypot((x - 16) * 0.85, (z + 18) * 0.9);
  const inBasin = 1 - smoothstep(32, 54, harborDist);
  const seaMask = smoothstep(38, 84, x - z * 0.55);

  const townSlope = smoothstep(-20, -135, x) * 26 + smoothstep(24, 145, z) * 22;
  const ridgeWave = Math.sin(x * 0.025) * 3.5 + Math.cos(z * 0.028) * 3.2;

  const quayMask =
    (1 - smoothstep(20, 44, x)) *
    smoothstep(-90, -55, x) *
    smoothstep(-85, -45, z) *
    (1 - smoothstep(55, 95, z));

  const moleDist = Math.abs(Math.hypot(x - 14, z + 18) - 52);
  const moleArc = x > -5 && z < 26 && !(x > 46 && z < -28);
  const mole = moleArc ? (1 - smoothstep(4.5, 9.5, moleDist)) * 5.2 : 0;

  let h = (6.2 + townSlope + ridgeWave) * (1 - seaMask);
  h = h * (1 - inBasin) + (-4.5) * inBasin;
  if (quayMask > 0.25 && inBasin < 0.35) {
    h = Math.max(h, 4.6);
  }
  h = Math.max(h, mole);
  return h;
}

export function createFolkemodet(app) {
  const device = app.graphicsDevice;
  const root = new pc.Entity('FolkemodetAllinge');
  root.enabled = false;
  app.root.addChild(root);

  // Build Allinge Harbour Coastal Ground Mesh
  const geom = new pc.PlaneGeometry({
    halfExtents: new pc.Vec2(460, 460),
    widthSegments: 130,
    lengthSegments: 130,
  });
  const pos = geom.positions;
  const vCount = pos.length / 3;
  const colors = new Float32Array(vCount * 4);
  const c = new pc.Color();
  for (let i = 0; i < vCount; i++) {
    const x = pos[i * 3];
    const z = pos[i * 3 + 2];
    const y = getFolkemodetTerrainHeight(x, z);
    pos[i * 3 + 1] = y;
    if (y < 0.5) c.copy(hexColor(0x1f3644));
    else if (y < 5.6) c.copy(hexColor(0x88847c));
    else if (y < 14) c.copy(hexColor(0x4f7842));
    else c.copy(hexColor(0x416838));
    colors[i * 4] = c.r;
    colors[i * 4 + 1] = c.g;
    colors[i * 4 + 2] = c.b;
    colors[i * 4 + 3] = 1;
  }
  const terrainMesh = new pc.Mesh(device);
  terrainMesh.setPositions(pos);
  terrainMesh.setNormals(pc.calculateNormals(pos, geom.indices));
  terrainMesh.setColors(colors);
  terrainMesh.setIndices(geom.indices);
  terrainMesh.update();

  makeMeshEntity('AllingeTerrain', terrainMesh, makeStandardMat({ color: 0xffffff, diffuseVertexColor: true, roughness: 0.9, metalness: 0.04 }), {
    parent: root, receiveShadows: true,
  });

  const pbrBrick = createMasonryPBR(device, '#b8553d', '#943c28', '#51342a', { rows: 7, mossy: false, seed: 41, repeat: 1 });
  const mats = {
    tentWhite: makeStandardMat({ color: 0xf8fafc, roughness: 0.72, metalness: 0.02 }),
    tentRed: makeStandardMat({ color: 0xdc2626, roughness: 0.65, metalness: 0.05 }),
    tentBlue: makeStandardMat({ color: 0x2563eb, roughness: 0.65, metalness: 0.05 }),
    tentGold: makeStandardMat({ color: 0xf59e0b, roughness: 0.6, metalness: 0.1 }),
    tentGreen: makeStandardMat({ color: 0x16a34a, roughness: 0.65, metalness: 0.05 }),
    domeWood: makeStandardMat({ color: 0xd9a05b, roughness: 0.58, metalness: 0.08 }),
    domeGlass: makeStandardMat({ color: 0x93c5fd, emissive: 0x1d4ed8, emissiveIntensity: 0.35, roughness: 0.15, metalness: 0.2, opacity: 0.85, blendType: pc.BLEND_NORMAL }),
    stageDark: makeStandardMat({ color: 0x1e293b, roughness: 0.5, metalness: 0.5 }),
    stageNeon: makeStandardMat({ color: 0x38bdf8, emissive: 0x0ea5e9, emissiveIntensity: 2.2, roughness: 0.25 }),
    pierWood: makeStandardMat({ color: 0x7c5838, roughness: 0.88, metalness: 0.04 }),
    hullWhite: makeStandardMat({ color: 0xf1f5f9, roughness: 0.32, metalness: 0.12 }),
    hullNavy: makeStandardMat({ color: 0x1e3a5f, roughness: 0.38, metalness: 0.15 }),
    hullTimber: makeStandardMat({ color: 0x6b3e26, roughness: 0.72, metalness: 0.06 }),
    sailCream: makeStandardMat({ color: 0xfef3c7, roughness: 0.8, cull: pc.CULLFACE_NONE }),
    bornholmOchre: makeStandardMat({ color: 0xe6a845, roughness: 0.84 }),
    brickRoof: makeStandardMat({ ...pbrBrick, roughness: 0.82 }),
    whiteWall: makeStandardMat({ color: 0xf5f1e8, roughness: 0.86 }),
  };

  const blocks = [];
  const pyroCrates = [];
  const balloons = [];

  const unitBox = createBoxMesh(device, 1, 1, 1);
  const pyramidMesh = createConeMesh(device, 0.75, 1, 4);
  const cylMesh = createCylinderMesh(device, 0.5, 0.5, 1, 10);
  const domeTopMesh = createRockMesh(device, 0.55, 0.05, 1.0, 6);

  function addPart(mesh, x, y, z, sx, sy, sz, rotY, mat, zone, valueDKK) {
    const rotDeg = rotY * RAD2DEG + (mesh === pyramidMesh ? 45 : 0);
    const entity = makeMeshEntity(`FM_${blocks.length}`, mesh, mat, {
      parent: root,
      pos: [x, y, z],
      scale: [sx, sy, sz],
      rot: [0, rotDeg, 0],
      castShadows: true,
      receiveShadows: true,
    });
    blocks.push({
      entity,
      pos: new pc.Vec3(x, y, z),
      rot: new pc.Vec3(0, rotDeg, 0),
      homePos: new pc.Vec3(x, y, z),
      homeRotYDeg: rotDeg,
      size: new pc.Vec3(sx, sy, sz),
      vel: new pc.Vec3(),
      angVel: new pc.Vec3(),
      dynamic: false,
      settled: false,
      splashed: false,
      zone,
      valueDKK,
    });
  }

  // 1. DOMEN — Iconic Folkemødet Geodesic Wooden Pavilion
  const domeX = -26, domeZ = -18, domeY = 4.6;
  addPart(cylMesh, domeX, domeY + 1.0, domeZ, 22, 2.0, 22, 0, mats.pierWood, 'domen', 900000);
  for (let i = 0; i < 10; i++) {
    const ang = (i / 10) * Math.PI * 2;
    addPart(unitBox, domeX + Math.cos(ang) * 9.5, domeY + 4.8, domeZ + Math.sin(ang) * 9.5, 6.2, 5.6, 1.4, -ang + Math.PI / 2, i % 2 === 0 ? mats.domeWood : mats.domeGlass, 'domen', 650000);
  }
  for (let i = 0; i < 8; i++) {
    const ang = (i / 8) * Math.PI * 2 + 0.2;
    addPart(unitBox, domeX + Math.cos(ang) * 6.5, domeY + 9.2, domeZ + Math.sin(ang) * 6.5, 5.4, 4.2, 1.4, -ang + Math.PI / 2, i % 2 === 0 ? mats.domeGlass : mats.domeWood, 'domen', 700000);
  }
  addPart(domeTopMesh, domeX, domeY + 12.6, domeZ, 10.5, 6.2, 10.5, 0, mats.domeWood, 'domen', 1800000);

  // 1B. Giant Glowing Folkemødet Harbour Arch + Festive Bunting
  const archMat = makeStandardMat({ color: 0xe11d48, emissive: 0x9f1239, emissiveIntensity: 0.65, roughness: 0.4 });
  const archGold = makeStandardMat({ color: 0xfacc15, emissive: 0xca8a04, emissiveIntensity: 1.4, roughness: 0.3 });
  addPart(unitBox, -16, 13.5, 10, 2.2, 18, 2.2, 0.2, archMat, 'stage', 450000);
  addPart(unitBox, 10, 13.5, 16, 2.2, 18, 2.2, 0.2, archMat, 'stage', 450000);
  addPart(unitBox, -3, 21.5, 13, 28, 3.6, 2.4, -0.22, archGold, 'stage', 950000);

  const buntingCols = [mats.tentRed, mats.tentBlue, mats.tentGold, mats.tentGreen, mats.tentWhite];
  for (let i = 0; i < 16; i++) {
    const t = i / 15;
    const bx = -44 + t * 52;
    const bz = -16 + Math.sin(t * Math.PI) * 14;
    const sag = Math.sin(t * Math.PI) * 3.2;
    addPart(pyramidMesh, bx, 15.5 - sag, bz, 1.8, 2.2, 1.8, 0, buntingCols[i % buntingCols.length], 'tent', 120000);
  }

  // 2. HOVEDSCENEN — Main Festival Concert & Debate Stage + Sweeping Spotlights
  const stX = -46, stZ = 24, stY = Math.max(5.2, getFolkemodetTerrainHeight(stX, stZ));
  addPart(unitBox, stX, stY + 1.2, stZ, 26, 2.4, 14, 0.25, mats.stageDark, 'stage', 600000);
  for (const [dx, dz] of [[-11, -5], [11, -5], [-11, 5], [11, 5]]) {
    addPart(unitBox, stX + dx, stY + 8.5, stZ + dz, 1.8, 13.5, 1.8, 0.25, mats.stageDark, 'stage', 350000);
  }
  addPart(unitBox, stX, stY + 15.8, stZ, 27, 2.0, 15, 0.25, mats.tentBlue, 'stage', 1200000);
  addPart(unitBox, stX - 1.5, stY + 9.2, stZ - 4.2, 18, 8.5, 1.2, 0.25, mats.stageNeon, 'stage', 1400000);
  addPart(unitBox, stX - 15, stY + 5.5, stZ + 2, 4.2, 9.5, 4.2, 0.25, mats.stageDark, 'stage', 450000);
  addPart(unitBox, stX + 15, stY + 5.5, stZ - 1, 4.2, 9.5, 4.2, 0.25, mats.stageDark, 'stage', 450000);

  const stageBeams = [];
  const beamMesh = createConeMesh(device, 8.5, 92, 12);
  [
    { dx: -11, dz: -5, col: 0x38bdf8, ph: 0 },
    { dx: 11, dz: -5, col: 0xf97316, ph: 1.8 },
    { dx: -11, dz: 5, col: 0xfacc15, ph: 3.1 },
    { dx: 11, dz: 5, col: 0xa855f7, ph: 4.6 },
  ].forEach((sb, idx) => {
    const pivot = new pc.Entity(`StageBeam_${idx}`);
    pivot.setLocalPosition(stX + sb.dx, stY + 15, stZ + sb.dz);
    root.addChild(pivot);
    const bMat = makeStandardMat({
      color: sb.col, emissive: sb.col, emissiveIntensity: 1.0,
      opacity: 0.16, blendType: pc.BLEND_ADDITIVEALPHA, depthWrite: false, useLighting: false, cull: pc.CULLFACE_NONE,
    });
    makeMeshEntity('Cone', beamMesh, bMat, { parent: pivot, pos: [0, 46, 0], rot: [180, 0, 0] });
    stageBeams.push({ pivot, phase: sb.ph });
  });

  // 3. 20 Festival Debate Tents
  const tentColors = [mats.tentWhite, mats.tentWhite, mats.tentRed, mats.tentBlue, mats.tentGold, mats.tentGreen];
  const tentSpots = [
    [-34, -42, 0.1], [-22, -46, -0.1], [-10, -48, 0.0], [4, -52, 0.2],
    [-46, -24, 0.3], [-48, -10, 0.1], [-46, 4, -0.15],
    [-32, 14, 0.2], [-18, 22, -0.1], [-6, 26, 0.15], [8, 28, -0.2], [22, 26, 0.1],
    [-26, 38, 0.0], [-12, 42, 0.2], [4, 42, -0.1], [18, 40, 0.25],
    [-64, 6, 0.2], [-64, 22, -0.15], [-60, -14, 0.1], [34, 16, -0.3],
  ];
  tentSpots.forEach(([tx, tz, rot], idx) => {
    const ty = Math.max(4.6, getFolkemodetTerrainHeight(tx, tz));
    const accentMat = tentColors[idx % tentColors.length];
    const w = 7.5 + (idx % 3) * 1.4;
    addPart(unitBox, tx, ty + 2.2, tz, w, 4.2, w, rot, mats.tentWhite, 'tent', 240000);
    addPart(pyramidMesh, tx, ty + 6.0, tz, w * 1.08, 3.6, w * 1.08, rot, accentMat, 'tent', 280000);
  });

  // 4. Allinge Harbour Piers & 14 Moored Ships / Schooners
  const piers = [
    { x: -12, z: -24, sx: 24, sz: 4.2, rot: 0 },
    { x: -8, z: -6, sx: 26, sz: 4.2, rot: 0.08 },
    { x: 18, z: 12, sx: 4.4, sz: 24, rot: 0.1 },
    { x: 38, z: -4, sx: 22, sz: 4.5, rot: -0.35 },
  ];
  piers.forEach((p) => addPart(unitBox, p.x, 1.3, p.z, p.sx, 2.2, p.sz, p.rot, mats.pierWood, 'pier', 320000));

  const boats = [
    { x: 4, z: -28, rot: 0.15, big: true },
    { x: 18, z: -24, rot: -0.25, big: true },
    { x: 28, z: -14, rot: 0.4, big: true },
    { x: 8, z: -12, rot: 0.05, big: false },
    { x: -2, z: -14, rot: -0.1, big: false },
    { x: 22, z: -34, rot: 0.3, big: false },
    { x: 34, z: -26, rot: -0.4, big: false },
    { x: 4, z: 2, rot: 0.12, big: false },
    { x: 14, z: 0, rot: -0.15, big: true },
    { x: 26, z: 4, rot: 0.2, big: false },
    { x: 36, z: 12, rot: -0.3, big: false },
    { x: -6, z: -32, rot: 0.0, big: false },
    { x: 46, z: -18, rot: 0.6, big: true },
    { x: 14, z: -40, rot: -0.2, big: false },
  ];
  boats.forEach((b, idx) => {
    const len = b.big ? 14.5 : 8.8;
    const wid = b.big ? 4.4 : 3.0;
    const hMat = b.big ? mats.hullTimber : (idx % 2 === 0 ? mats.hullWhite : mats.hullNavy);
    addPart(unitBox, b.x, 1.2, b.z, wid, 2.2, len, b.rot, hMat, 'ship', b.big ? 850000 : 420000);
    addPart(unitBox, b.x, 3.0, b.z, wid * 0.72, 1.8, len * 0.42, b.rot, mats.hullWhite, 'ship', 280000);
    addPart(cylMesh, b.x, b.big ? 9.5 : 6.8, b.z, 0.38, b.big ? 13 : 8.5, 0.38, b.rot, mats.pierWood, 'ship', 220000);
    if (b.big || idx % 2 === 0) {
      addPart(unitBox, b.x + Math.sin(b.rot) * 1.4, b.big ? 10.2 : 7.4, b.z + Math.cos(b.rot) * 1.4, 0.25, b.big ? 7.5 : 4.8, b.big ? 5.2 : 3.4, b.rot, mats.sailCream, 'ship', 260000);
    }
  });

  // 5. Allinge Røgeri & Allinge Kirke & Harbourfront Cottages
  const rgX = -18, rgZ = -62, rgY = Math.max(5.0, getFolkemodetTerrainHeight(rgX, rgZ));
  addPart(unitBox, rgX, rgY + 3.0, rgZ, 18, 6.0, 10, 0.15, mats.whiteWall, 'rogeri', 550000);
  addPart(pyramidMesh, rgX, rgY + 8.0, rgZ, 19, 4.4, 11, 0.15, mats.brickRoof, 'rogeri', 480000);
  addPart(unitBox, rgX - 5, rgY + 12.0, rgZ, 2.6, 11, 2.6, 0.15, mats.whiteWall, 'rogeri', 420000);
  addPart(unitBox, rgX + 5, rgY + 12.0, rgZ, 2.6, 11, 2.6, 0.15, mats.whiteWall, 'rogeri', 420000);

  const chX = -78, chZ = -6, chY = Math.max(12, getFolkemodetTerrainHeight(chX, chZ));
  addPart(unitBox, chX, chY + 4.5, chZ, 12, 9.0, 22, 0.05, mats.bornholmOchre, 'kirke', 800000);
  addPart(unitBox, chX, chY + 11.5, chZ - 8, 9.5, 16, 9.5, 0.05, mats.whiteWall, 'kirke', 950000);
  addPart(pyramidMesh, chX, chY + 23.0, chZ - 8, 10.5, 8.5, 10.5, 0.05, mats.brickRoof, 'kirke', 900000);

  const cottages = [[-56, -42], [-58, -28], [-62, -12], [-58, 40], [-42, 52], [-22, 56]];
  cottages.forEach(([cx, cz], idx) => {
    const cy = Math.max(5.5, getFolkemodetTerrainHeight(cx, cz));
    addPart(unitBox, cx, cy + 3.0, cz, 10, 6.0, 8, (idx % 2) * 0.12, idx % 2 === 0 ? mats.bornholmOchre : mats.whiteWall, 'town', 320000);
    addPart(pyramidMesh, cx, cy + 7.8, cz, 11, 3.8, 9, (idx % 2) * 0.12, mats.brickRoof, 'town', 280000);
  });

  // 6. 6 Explosive Fireworks Pyro Crates
  const crateMesh = createBoxMesh(device, 2.6, 2.6, 2.6);
  const crateMat = makeStandardMat({ color: 0xe11d48, emissive: 0x9f1239, emissiveIntensity: 0.9, roughness: 0.4 });
  const haloMesh = createRingMesh(device, 2.2, 2.85, 20);
  const crateSpots = [
    { x: domeX, z: domeZ, y: domeY + 2.6, label: 'DOMEN PYRO CRATE' },
    { x: stX, z: stZ, y: stY + 3.2, label: 'MAIN STAGE PYRO' },
    { x: 14, z: -18, y: 2.6, label: 'HARBOUR BARGE PYRO' },
    { x: -12, z: 24, y: 6.2, label: 'TENT ROW PYRO' },
    { x: rgX, z: rgZ, y: rgY + 7.0, label: 'RØGERI PYRO' },
    { x: 36, z: -8, y: 5.5, label: 'BREAKWATER PYRO' },
  ];
  crateSpots.forEach((cs, i) => {
    const g = new pc.Entity(`PyroCrate_${i}`);
    g.setLocalPosition(cs.x, cs.y, cs.z);
    root.addChild(g);
    makeMeshEntity('CrateBox', crateMesh, crateMat, { parent: g });
    const hMat = makeStandardMat({
      color: 0x38bdf8, emissive: 0x38bdf8, emissiveIntensity: 1.5,
      opacity: 0.8, blendType: pc.BLEND_NORMAL, depthWrite: false, useLighting: false, cull: pc.CULLFACE_NONE,
    });
    const halo = makeMeshEntity('CrateHalo', haloMesh, hMat, { parent: g, pos: [0, -1.1, 0] });
    pyroCrates.push({ entity: g, halo, pos: new pc.Vec3(cs.x, cs.y, cs.z), label: cs.label, armed: true, phase: i * 1.2 });
  });

  // 7. 6 Floating Festival Sky Balloons
  const balMesh = createSphereMesh(device, 7.2, 14, 16);
  const balCols = [0xef4444, 0x3b82f6, 0xf59e0b, 0x10b981, 0xec4899, 0x06b6d4];
  const balSpots = [
    [-26, 44, -18], [-46, 50, 24], [14, 40, -16], [-10, 48, 26], [30, 46, 8], [-35, 56, -40],
  ];
  balSpots.forEach(([bx, by, bz], i) => {
    const col = balCols[i % balCols.length];
    const ent = makeMeshEntity(`SkyBalloon_${i}`, balMesh, makeStandardMat({ color: col, emissive: col, emissiveIntensity: 0.55, roughness: 0.3 }), {
      parent: root, pos: [bx, by, bz],
    });
    balloons.push({ entity: ent, pos: new pc.Vec3(bx, by, bz), homeY: by, alive: true, phase: i * 1.4 });
  });

  // 420-Shard GPU-Instanced Festival Debris Pool
  const MAX_DEBRIS = 420;
  const shardMesh = createBoxMesh(device, 0.95, 0.7, 0.95);
  const shardMat = makeStandardMat({ color: 0xf8fafc, roughness: 0.7 });
  const debrisInst = createInstancedMeshPool(device, shardMesh, shardMat, MAX_DEBRIS, root, {
    name: 'FolkemodetDebris',
    dynamic: true,
    castShadows: false,
  });
  const debrisPool = [];
  for (let i = 0; i < MAX_DEBRIS; i++) {
    debrisPool.push({ active: false, pos: new pc.Vec3(0, -500, 0), vel: new pc.Vec3(), rot: new pc.Vec3(), angVel: new pc.Vec3(), scale: 1, age: 0, maxAge: 5 });
  }
  let debrisCursor = 0;

  function spawnDebris(origin, count, power) {
    for (let i = 0; i < count; i++) {
      const d = debrisPool[debrisCursor];
      debrisCursor = (debrisCursor + 1) % MAX_DEBRIS;
      d.active = true; d.age = 0; d.maxAge = 4.2 + Math.random() * 3.0;
      d.pos.set(origin.x + (Math.random() - 0.5) * 10, origin.y + Math.random() * 6, origin.z + (Math.random() - 0.5) * 10);
      const a = Math.random() * Math.PI * 2, sp = (16 + Math.random() * 44) * power;
      d.vel.set(Math.cos(a) * sp, (15 + Math.random() * 34) * power, Math.sin(a) * sp);
      d.rot.set(Math.random() * 360, Math.random() * 360, Math.random() * 360);
      d.angVel.set((Math.random() - 0.5) * 750, (Math.random() - 0.5) * 750, (Math.random() - 0.5) * 750);
      d.scale = 0.6 + Math.random() * 1.3;
    }
  }

  let totalDamageDKK = 0;
  const _delta = new pc.Vec3();

  function blast(origin, impactSpeed, blastMultiplier = 1.0, radiusOverride = null) {
    const power = Math.min(2.2, Math.max(0.75, (impactSpeed / 64) * blastMultiplier));
    const blastRadius = radiusOverride || 48 * power;
    let newlyBlasted = 0;
    let addedDKK = 0;

    for (const b of blocks) {
      _delta.sub2(b.pos, origin);
      const dist = _delta.length();
      if (dist < blastRadius) {
        if (!b.dynamic) { newlyBlasted++; addedDKK += b.valueDKK; }
        b.dynamic = true; b.settled = false;
        const falloff = Math.pow(1 - dist / blastRadius, 1.1);
        if (dist > 0.2) _delta.scale(1 / dist);
        else _delta.set(Math.random() - 0.5, 1, Math.random() - 0.5).normalize();
        const impulse = (16 + 58 * falloff) * power;
        b.vel.x += _delta.x * impulse;
        b.vel.y += _delta.y * impulse + (12 + 28 * falloff) * power + Math.random() * 8;
        b.vel.z += _delta.z * impulse;
        b.angVel.set((Math.random() - 0.5) * 520, (Math.random() - 0.5) * 520, (Math.random() - 0.5) * 520);
      }
    }

    for (const bal of balloons) {
      if (bal.alive && bal.pos.distance(origin) < Math.max(22, blastRadius * 0.9)) {
        bal.alive = false;
        bal.entity.enabled = false;
        addedDKK += 400000;
        newlyBlasted++;
      }
    }

    const triggeredKegs = [];
    for (const pcCrate of pyroCrates) {
      if (pcCrate.armed && pcCrate.pos.distance(origin) < Math.max(22, blastRadius * 0.78)) {
        pcCrate.armed = false;
        pcCrate.entity.enabled = false;
        triggeredKegs.push({ pos: pcCrate.pos.clone(), label: pcCrate.label });
      }
    }

    totalDamageDKK += addedDKK;
    spawnDebris(origin, Math.min(180, Math.round(55 + newlyBlasted * 1.4)), power);
    return { blocksBlasted: newlyBlasted, addedDKK, totalDamageDKK, triggeredKegs };
  }

  function checkBalloonPop(px, py, pz) {
    for (const bal of balloons) {
      if (bal.alive && Math.hypot(bal.pos.x - px, bal.pos.y - py, bal.pos.z - pz) < 9.5) {
        bal.alive = false;
        bal.entity.enabled = false;
        totalDamageDKK += 500000;
        spawnDebris(bal.pos, 28, 1.1);
        return bal.pos.clone();
      }
    }
    return null;
  }

  function updatePhysics(dt, elapsed, onSplash) {
    if (!root.enabled) return;

    for (const pcCrate of pyroCrates) {
      if (!pcCrate.armed) continue;
      const p = 0.9 + Math.sin(elapsed * 6.5 + pcCrate.phase) * 0.25;
      pcCrate.halo.setLocalScale(p, 1, p);
    }

    for (const bal of balloons) {
      if (!bal.alive) continue;
      bal.pos.y = bal.homeY + Math.sin(elapsed * 1.8 + bal.phase) * 3.0;
      bal.entity.setLocalPosition(bal.pos.x, bal.pos.y, bal.pos.z);
    }

    for (const sb of stageBeams) {
      sb.pivot.setLocalEulerAngles(Math.sin(elapsed * 0.9 + sb.phase) * 21, 0, Math.cos(elapsed * 0.72 + sb.phase) * 21);
    }

    // Gentle Baltic wave bobbing on intact moored harbour ships!
    for (const b of blocks) {
      if (b.zone === 'ship' && !b.dynamic) {
        const phase = b.homePos.x * 0.15 + b.homePos.z * 0.12;
        b.pos.y = b.homePos.y + Math.sin(elapsed * 1.9 + phase) * 0.28;
        b.entity.setLocalPosition(b.pos.x, b.pos.y, b.pos.z);
        b.entity.setLocalEulerAngles(0, b.homeRotYDeg, Math.sin(elapsed * 1.4 + phase) * 2.1);
      }
    }

    for (const b of blocks) {
      if (!b.dynamic || b.settled) continue;
      b.vel.y -= 28 * dt;
      b.pos.x += b.vel.x * dt;
      b.pos.y += b.vel.y * dt;
      b.pos.z += b.vel.z * dt;
      b.rot.x += b.angVel.x * dt;
      b.rot.y += b.angVel.y * dt;
      b.rot.z += b.angVel.z * dt;

      if (!b.splashed && b.pos.y <= 0.4) {
        b.splashed = true;
        b.vel.scale(0.28);
        if (onSplash) onSplash(b.pos);
      }
      const gy = Math.max(-1.5, getFolkemodetTerrainHeight(b.pos.x, b.pos.z));
      if (b.pos.y < gy + b.size.y * 0.4) {
        b.pos.y = gy + b.size.y * 0.4;
        b.vel.y *= -0.26;
        b.vel.x *= 0.68;
        b.vel.z *= 0.68;
        b.angVel.scale(0.6);
        if (b.vel.lengthSq() < 0.8 && Math.abs(b.vel.y) < 0.8) b.settled = true;
      }
      b.entity.setLocalPosition(b.pos.x, b.pos.y, b.pos.z);
      b.entity.setLocalEulerAngles(b.rot.x, b.rot.y, b.rot.z);
    }

    let dirty = false;
    for (let i = 0; i < MAX_DEBRIS; i++) {
      const d = debrisPool[i];
      if (!d.active) continue;
      dirty = true;
      d.age += dt;
      if (d.age >= d.maxAge) {
        d.active = false;
        debrisInst.setInstanceTRS(i, 0, -500, 0, 0, 0, 0, 0.001, 0.001, 0.001);
        continue;
      }
      d.vel.y -= 26 * dt;
      d.pos.x += d.vel.x * dt; d.pos.y += d.vel.y * dt; d.pos.z += d.vel.z * dt;
      d.rot.x += d.angVel.x * dt; d.rot.y += d.angVel.y * dt;
      const fade = d.age > d.maxAge - 1.0 ? Math.max(0.001, d.maxAge - d.age) : 1;
      const sc = d.scale * fade;
      debrisInst.setInstanceTRS(i, d.pos.x, d.pos.y, d.pos.z, d.rot.x, d.rot.y, d.rot.z, sc, sc, sc);
    }
    if (dirty) debrisInst.upload();
  }

  function rebuild() {
    totalDamageDKK = 0;
    for (const b of blocks) {
      b.pos.copy(b.homePos);
      b.rot.set(0, b.homeRotYDeg, 0);
      b.entity.setLocalPosition(b.homePos.x, b.homePos.y, b.homePos.z);
      b.entity.setLocalEulerAngles(0, b.homeRotYDeg, 0);
      b.vel.set(0, 0, 0); b.angVel.set(0, 0, 0);
      b.dynamic = false; b.settled = false; b.splashed = false;
    }
    pyroCrates.forEach((p) => { p.armed = true; p.entity.enabled = true; });
    balloons.forEach((b) => { b.alive = true; b.entity.enabled = true; });
  }

  function checkHit(px, py, pz, radius) {
    if (!root.enabled) return null;
    if (px < -105 || px > 85 || pz < -85 || pz > 80 || py < -2 || py > 58) return null;
    for (const b of blocks) {
      if (b.dynamic) continue;
      const bp = b.pos;
      if (
        Math.abs(px - bp.x) < b.size.x * 0.5 + radius &&
        Math.abs(py - bp.y) < b.size.y * 0.5 + radius * 0.8 &&
        Math.abs(pz - bp.z) < b.size.z * 0.5 + radius
      ) {
        return b;
      }
    }
    return null;
  }

  function getIntegrity() {
    let intact = 0;
    for (const b of blocks) if (!b.dynamic) intact++;
    return Math.round((intact / Math.max(1, blocks.length)) * 100);
  }

  function getStrategicTargets() {
    const out = [];
    for (const pcCrate of pyroCrates) if (pcCrate.armed) out.push({ pos: pcCrate.pos, label: pcCrate.label, isKeg: true });
    for (const bal of balloons) if (bal.alive) out.push({ pos: bal.pos, label: 'FESTIVAL BALLOON', isKeg: true });
    return out;
  }

  return {
    root,
    blocks,
    blast,
    checkBalloonPop,
    updatePhysics,
    rebuild,
    checkHit,
    getIntegrity,
    getTotalDamageDKK: () => totalDamageDKK,
    getStrategicTargets,
    deckY: 4.6,
    defaultTarget: new pc.Vec3(domeX, domeY + 8, domeZ),
    startPos: new pc.Vec3(210, 68, -175),
  };
}
