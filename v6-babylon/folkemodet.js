import * as BABYLON from '@babylonjs/core';
import { createMasonryPBR, makeMasonryMaterial } from './pbr.js?v=22';

// ============================================================================
// LEVEL 2: FOLKEMØDET — ALLINGE HARBOUR, BORNHOLM (Babylon.js)
// Domen geodesic pavilion, Hovedscenen + 4 sky spotlights, 20 festival tents,
// 14 wave-bobbing harbour ships/schooners, Allinge Røgeri, Allinge Kirke,
// 6 Fireworks Pyro Crates & 6 Floating Sky Balloons!
// ============================================================================

function c3(hex) {
  return BABYLON.Color3.FromHexString(hex);
}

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

  let h = (6.2 + townSlope + ridgeWave) * (1 - seaMask) - 4.8 * seaMask;
  h = h * (1 - inBasin) + (-5.2) * inBasin;
  if (quayMask > 0.25 && inBasin < 0.35) h = Math.max(h, 4.6);
  h = Math.max(h, mole > 0.05 ? mole : -6.0);
  return h;
}

export function createFolkemodet(scene, shadowGen) {
  const root = new BABYLON.TransformNode('folkemodetRoot', scene);
  root.setEnabled(false);

  // Allinge Harbour Coastal Ground Mesh
  const terrain = BABYLON.MeshBuilder.CreateGround('fmTerrain', { width: 920, height: 920, subdivisions: 120, updatable: true }, scene);
  terrain.parent = root;
  const posArr = terrain.getVerticesData(BABYLON.VertexBuffer.PositionKind);
  const count = posArr.length / 3;
  const norms = new Float32Array(posArr.length);
  const cols = new Float32Array(count * 4);
  const cSea = c3('#1f3644');
  const cQuay = c3('#88847c');
  const cGrass = c3('#4f7842');
  const cHill = c3('#416838');
  const eps = 2.0;

  for (let i = 0; i < count; i++) {
    const x = posArr[i * 3];
    const z = posArr[i * 3 + 2];
    const y = getFolkemodetTerrainHeight(x, z);
    posArr[i * 3 + 1] = y;

    const nx = getFolkemodetTerrainHeight(x - eps, z) - getFolkemodetTerrainHeight(x + eps, z);
    const nz = getFolkemodetTerrainHeight(x, z - eps) - getFolkemodetTerrainHeight(x, z + eps);
    const ny = 2 * eps;
    const len = Math.hypot(nx, ny, nz) || 1;
    norms[i * 3] = nx / len; norms[i * 3 + 1] = ny / len; norms[i * 3 + 2] = nz / len;

    const tc = y < 0.5 ? cSea : y < 5.6 ? cQuay : y < 14 ? cGrass : cHill;
    cols[i * 4] = tc.r; cols[i * 4 + 1] = tc.g; cols[i * 4 + 2] = tc.b; cols[i * 4 + 3] = 1;
  }
  terrain.updateVerticesData(BABYLON.VertexBuffer.PositionKind, posArr);
  terrain.updateVerticesData(BABYLON.VertexBuffer.NormalKind, norms);
  terrain.setVerticesData(BABYLON.VertexBuffer.ColorKind, cols);
  terrain.refreshBoundingInfo();

  const tMat = new BABYLON.PBRMaterial('fmTerrainMat', scene);
  tMat.albedoColor = new BABYLON.Color3(1, 1, 1);
  tMat.roughness = 0.9;
  tMat.metallic = 0.04;
  terrain.material = tMat;
  terrain.receiveShadows = true;
  terrain.isPickable = false;

  function pbr(name, hex, roughness = 0.68, metallic = 0.05) {
    const m = new BABYLON.PBRMaterial(name, scene);
    m.albedoColor = c3(hex);
    m.roughness = roughness;
    m.metallic = metallic;
    return m;
  }

  const pbrBrick = createMasonryPBR(scene, '#b8553d', '#943c28', '#51342a', { rows: 7, mossy: false, seed: 41, repeat: 1 });
  const mats = {
    tentWhite: pbr('fmTentW', '#f8fafc', 0.72, 0.02),
    tentRed: pbr('fmTentR', '#dc2626', 0.65, 0.05),
    tentBlue: pbr('fmTentB', '#2563eb', 0.65, 0.05),
    tentGold: pbr('fmTentG', '#f59e0b', 0.6, 0.1),
    tentGreen: pbr('fmTentGr', '#16a34a', 0.65, 0.05),
    domeWood: pbr('fmDomeW', '#d9a05b', 0.58, 0.08),
    domeGlass: (() => {
      const m = pbr('fmDomeG', '#93c5fd', 0.18, 0.2);
      m.emissiveColor = c3('#1d4ed8'); m.emissiveIntensity = 0.35; m.alpha = 0.85;
      return m;
    })(),
    stageDark: pbr('fmStageD', '#1e293b', 0.5, 0.5),
    stageNeon: (() => {
      const m = pbr('fmStageN', '#38bdf8', 0.25, 0.1);
      m.emissiveColor = c3('#0ea5e9'); m.emissiveIntensity = 2.0;
      return m;
    })(),
    pierWood: pbr('fmPier', '#7c5838', 0.88, 0.04),
    hullWhite: pbr('fmHullW', '#f1f5f9', 0.32, 0.12),
    hullNavy: pbr('fmHullN', '#1e3a5f', 0.38, 0.15),
    hullTimber: pbr('fmHullT', '#6b3e26', 0.72, 0.06),
    sailCream: pbr('fmSail', '#fef3c7', 0.8, 0.02),
    bornholmOchre: pbr('fmOchre', '#e6a845', 0.84, 0.04),
    brickRoof: makeMasonryMaterial('fmBrickRoof', scene, pbrBrick, { roughness: 0.82, metallic: 0.04 }),
    whiteWall: pbr('fmWhiteWall', '#f5f1e8', 0.86, 0.04),
    archRed: (() => {
      const m = pbr('fmArchR', '#e11d48', 0.4, 0.1);
      m.emissiveColor = c3('#9f1239'); m.emissiveIntensity = 0.65;
      return m;
    })(),
    archGold: (() => {
      const m = pbr('fmArchG', '#facc15', 0.3, 0.2);
      m.emissiveColor = c3('#ca8a04'); m.emissiveIntensity = 1.4;
      return m;
    })(),
  };

  // Master prototypes for instancing
  const protoCache = new Map();
  function getProto(kind, matKey) {
    const key = `${kind}_${matKey}`;
    if (protoCache.has(key)) return protoCache.get(key);
    let m;
    if (kind === 'box') {
      m = BABYLON.MeshBuilder.CreateBox(`fmP_${key}`, { size: 1 }, scene);
    } else if (kind === 'pyr') {
      m = BABYLON.MeshBuilder.CreateCylinder(`fmP_${key}`, { diameterTop: 0, diameterBottom: 1.5, height: 1, tessellation: 4 }, scene);
      m.bakeTransformIntoVertices(BABYLON.Matrix.RotationY(Math.PI / 4));
    } else if (kind === 'cyl') {
      m = BABYLON.MeshBuilder.CreateCylinder(`fmP_${key}`, { diameter: 1, height: 1, tessellation: 10 }, scene);
    } else {
      m = BABYLON.MeshBuilder.CreateIcoSphere(`fmP_${key}`, { radius: 0.55, subdivisions: 1 }, scene);
    }
    m.material = mats[matKey];
    m.parent = root;
    m.isVisible = false;
    m.isPickable = false;
    m.receiveShadows = true;
    if (shadowGen) shadowGen.addShadowCaster(m, false);
    protoCache.set(key, m);
    return m;
  }

  const blocks = [];
  const pyroCrates = [];
  const balloons = [];
  let partCounter = 0;

  function addPart(kind, x, y, z, sx, sy, sz, rotY, matKey, zone, valueDKK) {
    const proto = getProto(kind, matKey);
    const mesh = proto.createInstance(`fm_${partCounter++}`);
    mesh.parent = root;
    mesh.scaling.set(sx, sy, sz);
    mesh.position.set(x, y, z);
    mesh.rotation.set(0, rotY, 0);
    mesh.isPickable = false;
    mesh.receiveShadows = true;

    blocks.push({
      mesh,
      homePos: new BABYLON.Vector3(x, y, z),
      homeRotY: rotY,
      size: new BABYLON.Vector3(sx, sy, sz),
      vel: new BABYLON.Vector3(),
      angVel: new BABYLON.Vector3(),
      dynamic: false,
      collapseDelay: -1,
      settled: false,
      splashed: false,
      zone,
      valueDKK,
    });
  }

  // 1. DOMEN
  const domeX = -26, domeZ = -18, domeY = 4.6;
  addPart('cyl', domeX, domeY + 1.0, domeZ, 22, 2.0, 22, 0, 'pierWood', 'domen', 900000);
  for (let i = 0; i < 10; i++) {
    const ang = (i / 10) * Math.PI * 2;
    addPart('box', domeX + Math.cos(ang) * 9.5, domeY + 4.8, domeZ + Math.sin(ang) * 9.5, 6.2, 5.6, 1.4, -ang + Math.PI / 2, i % 2 === 0 ? 'domeWood' : 'domeGlass', 'domen', 650000);
  }
  for (let i = 0; i < 8; i++) {
    const ang = (i / 8) * Math.PI * 2 + 0.2;
    addPart('box', domeX + Math.cos(ang) * 6.5, domeY + 9.2, domeZ + Math.sin(ang) * 6.5, 5.4, 4.2, 1.4, -ang + Math.PI / 2, i % 2 === 0 ? 'domeGlass' : 'domeWood', 'domen', 700000);
  }
  addPart('ico', domeX, domeY + 12.6, domeZ, 10.5, 6.2, 10.5, 0, 'domeWood', 'domen', 1800000);

  // 1B. HARBOUR ARCH + BUNTING
  addPart('box', -16, 13.5, 10, 2.2, 18, 2.2, 0.2, 'archRed', 'stage', 450000);
  addPart('box', 10, 13.5, 16, 2.2, 18, 2.2, 0.2, 'archRed', 'stage', 450000);
  addPart('box', -3, 21.5, 13, 28, 3.6, 2.4, -0.22, 'archGold', 'stage', 950000);

  const buntingKeys = ['tentRed', 'tentBlue', 'tentGold', 'tentGreen', 'tentWhite'];
  for (let i = 0; i < 16; i++) {
    const t = i / 15;
    const bx = -44 + t * 52;
    const bz = -16 + Math.sin(t * Math.PI) * 14;
    const sag = Math.sin(t * Math.PI) * 3.2;
    addPart('pyr', bx, 15.5 - sag, bz, 1.8, 2.2, 1.8, 0, buntingKeys[i % buntingKeys.length], 'tent', 120000);
  }

  // 2. HOVEDSCENEN + 4 SWEEPING SPOTLIGHTS
  const stX = -46, stZ = 24, stY = Math.max(5.2, getFolkemodetTerrainHeight(stX, stZ));
  addPart('box', stX, stY + 1.2, stZ, 26, 2.4, 14, 0.25, 'stageDark', 'stage', 600000);
  for (const [dx, dz] of [[-11, -5], [11, -5], [-11, 5], [11, 5]]) {
    addPart('box', stX + dx, stY + 8.5, stZ + dz, 1.8, 13.5, 1.8, 0.25, 'stageDark', 'stage', 350000);
  }
  addPart('box', stX, stY + 15.8, stZ, 27, 2.0, 15, 0.25, 'tentBlue', 'stage', 1200000);
  addPart('box', stX - 1.5, stY + 9.2, stZ - 4.2, 18, 8.5, 1.2, 0.25, 'stageNeon', 'stage', 1400000);
  addPart('box', stX - 15, stY + 5.5, stZ + 2, 4.2, 9.5, 4.2, 0.25, 'stageDark', 'stage', 450000);
  addPart('box', stX + 15, stY + 5.5, stZ - 1, 4.2, 9.5, 4.2, 0.25, 'stageDark', 'stage', 450000);

  const stageBeams = [];
  [
    { dx: -11, dz: -5, col: '#38bdf8', ph: 0 },
    { dx: 11, dz: -5, col: '#f97316', ph: 1.8 },
    { dx: -11, dz: 5, col: '#facc15', ph: 3.1 },
    { dx: 11, dz: 5, col: '#a855f7', ph: 4.6 },
  ].forEach((sb, i) => {
    const piv = new BABYLON.TransformNode(`fmBeamPiv_${i}`, scene);
    piv.position.set(stX + sb.dx, stY + 15, stZ + sb.dz);
    piv.parent = root;
    const bMat = new BABYLON.StandardMaterial(`fmBeamMat_${i}`, scene);
    bMat.disableLighting = true; bMat.emissiveColor = c3(sb.col); bMat.alpha = 0.14;
    bMat.alphaMode = BABYLON.Constants.ALPHA_ADD; bMat.backFaceCulling = false; bMat.disableDepthWrite = true;
    const bm = BABYLON.MeshBuilder.CreateCylinder(`fmBeam_${i}`, { diameterTop: 17, diameterBottom: 0.4, height: 92, tessellation: 12 }, scene);
    bm.position.y = 46; bm.material = bMat; bm.parent = piv; bm.isPickable = false;
    stageBeams.push({ pivot: piv, phase: sb.ph });
  });

  // 3. 20 FESTIVAL DEBATE TENTS
  const tentKeys = ['tentWhite', 'tentWhite', 'tentRed', 'tentBlue', 'tentGold', 'tentGreen'];
  const tentSpots = [
    [-34, -42, 0.1], [-22, -46, -0.1], [-10, -48, 0.0], [4, -52, 0.2],
    [-46, -24, 0.3], [-48, -10, 0.1], [-46, 4, -0.15],
    [-32, 14, 0.2], [-18, 22, -0.1], [-6, 26, 0.15], [8, 28, -0.2], [22, 26, 0.1],
    [-26, 38, 0.0], [-12, 42, 0.2], [4, 42, -0.1], [18, 40, 0.25],
    [-64, 6, 0.2], [-64, 22, -0.15], [-60, -14, 0.1], [34, 16, -0.3],
  ];
  tentSpots.forEach(([tx, tz, rot], idx) => {
    const ty = Math.max(4.6, getFolkemodetTerrainHeight(tx, tz));
    const accentKey = tentKeys[idx % tentKeys.length];
    const w = 7.5 + (idx % 3) * 1.4;
    addPart('box', tx, ty + 2.2, tz, w, 4.2, w, rot, 'tentWhite', 'tent', 240000);
    addPart('pyr', tx, ty + 6.0, tz, w * 1.08, 3.6, w * 1.08, rot, accentKey, 'tent', 280000);
  });

  // 4. PIERS & 14 MOORED SHIPS / SCHOONERS
  [
    { x: -12, z: -24, sx: 24, sz: 4.2, rot: 0 },
    { x: -8, z: -6, sx: 26, sz: 4.2, rot: 0.08 },
    { x: 18, z: 12, sx: 4.4, sz: 24, rot: 0.1 },
    { x: 38, z: -4, sx: 22, sz: 4.5, rot: -0.35 },
  ].forEach((p) => addPart('box', p.x, 1.3, p.z, p.sx, 2.2, p.sz, p.rot, 'pierWood', 'pier', 320000));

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
    const hKey = b.big ? 'hullTimber' : (idx % 2 === 0 ? 'hullWhite' : 'hullNavy');
    addPart('box', b.x, 1.2, b.z, wid, 2.2, len, b.rot, hKey, 'ship', b.big ? 850000 : 420000);
    addPart('box', b.x, 3.0, b.z, wid * 0.72, 1.8, len * 0.42, b.rot, 'hullWhite', 'ship', 280000);
    addPart('cyl', b.x, b.big ? 9.5 : 6.8, b.z, 0.38, b.big ? 13 : 8.5, 0.38, b.rot, 'pierWood', 'ship', 220000);
    if (b.big || idx % 2 === 0) {
      addPart('box', b.x + Math.sin(b.rot) * 1.4, b.big ? 10.2 : 7.4, b.z + Math.cos(b.rot) * 1.4, 0.25, b.big ? 7.5 : 4.8, b.big ? 5.2 : 3.4, b.rot, 'sailCream', 'ship', 260000);
    }
  });

  // 5. ALLINGE RØGERI & ALLINGE KIRKE & COTTAGES
  const rgX = -18, rgZ = -62, rgY = Math.max(5.0, getFolkemodetTerrainHeight(rgX, rgZ));
  addPart('box', rgX, rgY + 3.0, rgZ, 18, 6.0, 10, 0.15, 'whiteWall', 'rogeri', 550000);
  addPart('pyr', rgX, rgY + 8.0, rgZ, 19, 4.4, 11, 0.15, 'brickRoof', 'rogeri', 480000);
  addPart('box', rgX - 5, rgY + 12.0, rgZ, 2.6, 11, 2.6, 0.15, 'whiteWall', 'rogeri', 420000);
  addPart('box', rgX + 5, rgY + 12.0, rgZ, 2.6, 11, 2.6, 0.15, 'whiteWall', 'rogeri', 420000);

  const chX = -78, chZ = -6, chY = Math.max(12, getFolkemodetTerrainHeight(chX, chZ));
  addPart('box', chX, chY + 4.5, chZ, 12, 9.0, 22, 0.05, 'bornholmOchre', 'kirke', 800000);
  addPart('box', chX, chY + 11.5, chZ - 8, 9.5, 16, 9.5, 0.05, 'whiteWall', 'kirke', 950000);
  addPart('pyr', chX, chY + 23.0, chZ - 8, 10.5, 8.5, 10.5, 0.05, 'brickRoof', 'kirke', 900000);

  [[-56, -42], [-58, -28], [-62, -12], [-58, 40], [-42, 52], [-22, 56]].forEach(([cx, cz], idx) => {
    const cy = Math.max(5.5, getFolkemodetTerrainHeight(cx, cz));
    addPart('box', cx, cy + 3.0, cz, 10, 6.0, 8, (idx % 2) * 0.12, idx % 2 === 0 ? 'bornholmOchre' : 'whiteWall', 'town', 320000);
    addPart('pyr', cx, cy + 7.8, cz, 11, 3.8, 9, (idx % 2) * 0.12, 'brickRoof', 'town', 280000);
  });

  // 6. 6 EXPLOSIVE FIREWORKS PYRO CRATES
  const crateMat = pbr('fmPyroMat', '#e11d48', 0.4, 0.1);
  crateMat.emissiveColor = c3('#9f1239'); crateMat.emissiveIntensity = 0.9;

  [
    { x: domeX, z: domeZ, y: domeY + 2.6, label: 'DOMEN PYRO CRATE' },
    { x: stX, z: stZ, y: stY + 3.2, label: 'MAIN STAGE PYRO' },
    { x: 14, z: -18, y: 2.6, label: 'HARBOUR BARGE PYRO' },
    { x: -12, z: 24, y: 6.2, label: 'TENT ROW PYRO' },
    { x: rgX, z: rgZ, y: rgY + 7.0, label: 'RØGERI PYRO' },
    { x: 36, z: -8, y: 5.5, label: 'BREAKWATER PYRO' },
  ].forEach((cs, i) => {
    const g = new BABYLON.TransformNode(`fmPyro_${i}`, scene);
    g.parent = root;
    g.position.set(cs.x, cs.y, cs.z);
    const box = BABYLON.MeshBuilder.CreateBox(`fmPBox_${i}`, { size: 2.6 }, scene);
    box.material = crateMat; box.parent = g;
    const hMat = new BABYLON.StandardMaterial(`fmPHaloM_${i}`, scene);
    hMat.disableLighting = true; hMat.emissiveColor = c3('#38bdf8'); hMat.alpha = 0.8; hMat.backFaceCulling = false;
    const halo = BABYLON.MeshBuilder.CreateTorus(`fmPHalo_${i}`, { diameter: 5.0, thickness: 0.35, tessellation: 18 }, scene);
    halo.position.y = -1.1; halo.material = hMat; halo.parent = g;
    pyroCrates.push({ group: g, halo, haloMat: hMat, pos: g.position, label: cs.label, armed: true, phase: i * 1.2 });
  });

  // 7. 6 FLOATING FESTIVAL SKY BALLOONS
  const balCols = ['#ef4444', '#3b82f6', '#f59e0b', '#10b981', '#ec4899', '#06b6d4'];
  [
    [-26, 44, -18], [-46, 50, 24], [14, 40, -16], [-10, 48, 26], [30, 46, 8], [-35, 56, -40],
  ].forEach(([bx, by, bz], i) => {
    const bm = pbr(`fmBalMat_${i}`, balCols[i], 0.3, 0.05);
    bm.emissiveColor = c3(balCols[i]); bm.emissiveIntensity = 0.55;
    const m = BABYLON.MeshBuilder.CreateSphere(`fmBal_${i}`, { diameter: 14.4, segments: 14 }, scene);
    m.material = bm; m.position.set(bx, by, bz); m.parent = root;
    balloons.push({ mesh: m, homeY: by, alive: true, phase: i * 1.4 });
  });

  // Thin-Instanced Festival Debris Pool (380 shards)
  const MAX_DEBRIS = 380;
  const debrisMesh = BABYLON.MeshBuilder.CreateBox('fmDebris', { width: 0.95, height: 0.7, depth: 0.95 }, scene);
  debrisMesh.material = mats.tentWhite;
  debrisMesh.parent = root;
  debrisMesh.isPickable = false;
  debrisMesh.alwaysSelectAsActiveMesh = true;

  const debrisPool = [];
  const debrisBuf = new Float32Array(MAX_DEBRIS * 16);
  const tmpM = new BABYLON.Matrix();
  const hideQ = BABYLON.Quaternion.Identity();
  const hidePos = new BABYLON.Vector3(0, -500, 0);
  const hideScale = new BABYLON.Vector3(0.001, 0.001, 0.001);

  for (let i = 0; i < MAX_DEBRIS; i++) {
    debrisPool.push({ active: false, pos: new BABYLON.Vector3(0, -500, 0), vel: new BABYLON.Vector3(), rot: new BABYLON.Vector3(), angVel: new BABYLON.Vector3(), scale: 1, age: 0, maxAge: 5 });
    BABYLON.Matrix.ComposeToRef(hideScale, hideQ, hidePos, tmpM);
    tmpM.copyToArray(debrisBuf, i * 16);
  }
  debrisMesh.thinInstanceSetBuffer('matrix', debrisBuf, 16, false);
  let debrisCursor = 0;

  function spawnDebris(origin, cnt, power) {
    for (let i = 0; i < cnt; i++) {
      const d = debrisPool[debrisCursor];
      debrisCursor = (debrisCursor + 1) % MAX_DEBRIS;
      d.active = true; d.age = 0; d.maxAge = 4.2 + Math.random() * 3.0;
      d.pos.set(origin.x + (Math.random() - 0.5) * 10, origin.y + Math.random() * 6, origin.z + (Math.random() - 0.5) * 10);
      const a = Math.random() * Math.PI * 2, sp = (16 + Math.random() * 44) * power;
      d.vel.set(Math.cos(a) * sp, (15 + Math.random() * 34) * power, Math.sin(a) * sp);
      d.rot.set(Math.random() * 6, Math.random() * 6, Math.random() * 6);
      d.angVel.set((Math.random() - 0.5) * 14, (Math.random() - 0.5) * 14, (Math.random() - 0.5) * 14);
      d.scale = 0.6 + Math.random() * 1.3;
    }
  }

  let totalDamageDKK = 0;

  function blast(origin, impactSpeed, blastMultiplier = 1.0, radiusOverride = null) {
    const power = Math.min(2.2, Math.max(0.75, (impactSpeed / 64) * blastMultiplier));
    const blastRadius = radiusOverride || 48 * power;
    let newlyBlasted = 0;
    let addedDKK = 0;

    for (const b of blocks) {
      const delta = b.mesh.position.subtract(origin);
      const dist = delta.length();
      if (dist < blastRadius) {
        if (!b.dynamic) { newlyBlasted++; addedDKK += b.valueDKK; }
        b.dynamic = true; b.collapseDelay = -1; b.settled = false;
        const falloff = Math.pow(1 - dist / blastRadius, 1.1);
        const dir = dist > 0.2 ? delta.scale(1 / dist) : new BABYLON.Vector3(Math.random() - 0.5, 1, Math.random() - 0.5).normalize();
        const impulse = (16 + 58 * falloff) * power;
        b.vel.addInPlace(dir.scale(impulse));
        b.vel.y += (12 + 28 * falloff) * power + Math.random() * 8;
        b.angVel.set((Math.random() - 0.5) * 9, (Math.random() - 0.5) * 9, (Math.random() - 0.5) * 9);
      }
    }

    for (const bal of balloons) {
      if (bal.alive && BABYLON.Vector3.Distance(bal.mesh.position, origin) < Math.max(22, blastRadius * 0.9)) {
        bal.alive = false;
        bal.mesh.isVisible = false;
        addedDKK += 400000;
        newlyBlasted++;
      }
    }

    const triggeredKegs = [];
    for (const pc of pyroCrates) {
      if (pc.armed && BABYLON.Vector3.Distance(pc.pos, origin) < Math.max(22, blastRadius * 0.78)) {
        pc.armed = false;
        pc.group.setEnabled(false);
        triggeredKegs.push({ pos: pc.pos.clone(), label: pc.label });
      }
    }

    totalDamageDKK += addedDKK;
    spawnDebris(origin, Math.min(160, Math.round(55 + newlyBlasted * 1.3)), power);
    return { blocksBlasted: newlyBlasted, addedDKK, totalDamageDKK, triggeredKegs };
  }

  function checkBalloonPop(px, py, pz) {
    for (const bal of balloons) {
      if (bal.alive && Math.hypot(bal.mesh.position.x - px, bal.mesh.position.y - py, bal.mesh.position.z - pz) < 9.5) {
        bal.alive = false;
        bal.mesh.isVisible = false;
        totalDamageDKK += 500000;
        spawnDebris(bal.mesh.position, 28, 1.1);
        return bal.mesh.position.clone();
      }
    }
    return null;
  }

  function updatePhysics(dt, elapsed, onSplash) {
    if (!root.isEnabled()) return;

    for (const pc of pyroCrates) {
      if (!pc.armed) continue;
      const p = 0.9 + Math.sin(elapsed * 6.5 + pc.phase) * 0.25;
      pc.halo.scaling.set(p, p, p);
      pc.haloMat.alpha = 0.45 + Math.sin(elapsed * 6.5 + pc.phase) * 0.3;
    }

    for (const bal of balloons) {
      if (!bal.alive) continue;
      bal.mesh.position.y = bal.homeY + Math.sin(elapsed * 1.8 + bal.phase) * 3.0;
    }

    for (const sb of stageBeams) {
      sb.pivot.rotation.x = Math.sin(elapsed * 0.9 + sb.phase) * 0.36;
      sb.pivot.rotation.z = Math.cos(elapsed * 0.72 + sb.phase) * 0.36;
    }

    for (const b of blocks) {
      if (b.zone === 'ship' && !b.dynamic) {
        const phase = b.homePos.x * 0.15 + b.homePos.z * 0.12;
        b.mesh.position.y = b.homePos.y + Math.sin(elapsed * 1.9 + phase) * 0.28;
        b.mesh.rotation.z = Math.sin(elapsed * 1.4 + phase) * 0.035;
      }
    }

    for (const b of blocks) {
      if (!b.dynamic || b.settled) continue;
      b.vel.y -= 28 * dt;
      b.mesh.position.addInPlaceFromFloats(b.vel.x * dt, b.vel.y * dt, b.vel.z * dt);
      b.mesh.rotation.x += b.angVel.x * dt;
      b.mesh.rotation.y += b.angVel.y * dt;
      b.mesh.rotation.z += b.angVel.z * dt;

      if (!b.splashed && b.mesh.position.y <= 0.4) {
        b.splashed = true;
        b.vel.scaleInPlace(0.28);
        if (onSplash) onSplash(b.mesh.position);
      }
      const gy = Math.max(-1.5, getFolkemodetTerrainHeight(b.mesh.position.x, b.mesh.position.z));
      if (b.mesh.position.y < gy + b.size.y * 0.4) {
        b.mesh.position.y = gy + b.size.y * 0.4;
        b.vel.y *= -0.26;
        b.vel.x *= 0.68;
        b.vel.z *= 0.68;
        b.angVel.scaleInPlace(0.6);
        if (b.vel.lengthSquared() < 0.8 && Math.abs(b.vel.y) < 0.8) b.settled = true;
      }
    }

    let dirty = false;
    const scV = new BABYLON.Vector3();
    for (let i = 0; i < MAX_DEBRIS; i++) {
      const d = debrisPool[i];
      if (!d.active) continue;
      dirty = true;
      d.age += dt;
      if (d.age >= d.maxAge) {
        d.active = false;
        BABYLON.Matrix.ComposeToRef(hideScale, hideQ, hidePos, tmpM);
        tmpM.copyToArray(debrisBuf, i * 16);
        continue;
      }
      d.vel.y -= 26 * dt;
      d.pos.addInPlaceFromFloats(d.vel.x * dt, d.vel.y * dt, d.vel.z * dt);
      d.rot.x += d.angVel.x * dt; d.rot.y += d.angVel.y * dt;
      const fade = d.age > d.maxAge - 1.0 ? Math.max(0.001, d.maxAge - d.age) : 1;
      scV.set(d.scale * fade, d.scale * fade, d.scale * fade);
      const q = BABYLON.Quaternion.RotationYawPitchRoll(d.rot.y, d.rot.x, d.rot.z);
      BABYLON.Matrix.ComposeToRef(scV, q, d.pos, tmpM);
      tmpM.copyToArray(debrisBuf, i * 16);
    }
    if (dirty) debrisMesh.thinInstanceBufferUpdated('matrix');
  }

  function rebuild() {
    totalDamageDKK = 0;
    for (const b of blocks) {
      b.mesh.position.copyFrom(b.homePos);
      b.mesh.rotation.set(0, b.homeRotY, 0);
      b.vel.set(0, 0, 0); b.angVel.set(0, 0, 0);
      b.dynamic = false; b.collapseDelay = -1; b.settled = false; b.splashed = false;
    }
    pyroCrates.forEach((p) => { p.armed = true; p.group.setEnabled(true); });
    balloons.forEach((b) => { b.alive = true; b.mesh.isVisible = true; });
  }

  function checkHit(px, py, pz, radius) {
    if (!root.isEnabled()) return null;
    if (px < -105 || px > 85 || pz < -85 || pz > 80 || py < -2 || py > 58) return null;
    for (const b of blocks) {
      if (b.dynamic) continue;
      const bp = b.mesh.position;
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
    for (const pc of pyroCrates) if (pc.armed) out.push({ pos: pc.pos, label: pc.label, isKeg: true });
    for (const bal of balloons) if (bal.alive) out.push({ pos: bal.mesh.position, label: 'FESTIVAL BALLOON', isKeg: true });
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
    defaultTarget: new BABYLON.Vector3(domeX, domeY + 8, domeZ),
    startPos: new BABYLON.Vector3(210, 68, -175),
  };
}
