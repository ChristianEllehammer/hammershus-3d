import * as THREE from 'three';
import { createMasonryPBR, getPBRSet, applyWorldTriplanar } from './pbr.js?v=40';

// ============================================================================
// LEVEL 2: FOLKEMØDET — ALLINGE HARBOUR, BORNHOLM
// Iconic Allinge Havn basin, Domen wooden geodesic pavilion, Kæmpestranden
// Main Stage, rows of white festival debate tents, Allinge Røgeri smokehouse,
// Allinge Kirke, moored harbour ships/yachts, fireworks crates & sky balloons!
// ============================================================================

function smoothstep(e0, e1, x) {
  const k = Math.max(0, Math.min(1, (x - e0) / (e1 - e0)));
  return k * k * (3 - 2 * k);
}

// Low coastal Allinge Harbour topography (water at y=0, quays at y=4.5, town hills up to y=32)
export function getFolkemodetTerrainHeight(x, z) {
  // Sheltered harbour basin centered around (x: 12, z: -16) open toward +X / -Z Baltic Sea
  const harborDist = Math.hypot((x - 16) * 0.85, (z + 18) * 0.9);
  const inBasin = 1 - smoothstep(32, 54, harborDist);

  // Outer sea to the northeast (+X, -Z)
  const seaMask = smoothstep(38, 84, x - z * 0.55);

  // Coastal granite waterfront & Kæmpestranden flat terrace
  const townSlope = smoothstep(-20, -135, x) * 26 + smoothstep(24, 145, z) * 22;
  const ridgeWave = Math.sin(x * 0.025) * 3.5 + Math.cos(z * 0.028) * 3.2;

  // Allinge quay platform (flat y=4.6 along west/south side of harbour)
  const quayMask =
    (1 - smoothstep(20, 44, x)) *
    smoothstep(-90, -55, x) *
    smoothstep(-85, -45, z) *
    (1 - smoothstep(55, 95, z));

  // Breakwater stone mole jutting around the harbour mouth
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

export function createFolkemodet(scene) {
  const root = new THREE.Group();
  root.visible = false;
  scene.add(root);

  // Build Allinge Harbour Coastal Ground Mesh (visible only when Level 2 is active)
  const terrainGeo = new THREE.PlaneGeometry(920, 920, 150, 150);
  terrainGeo.rotateX(-Math.PI / 2);
  const posAttr = terrainGeo.attributes.position;
  const colors = new Float32Array(posAttr.count * 3);
  const col = new THREE.Color();
  for (let i = 0; i < posAttr.count; i++) {
    const x = posAttr.getX(i);
    const z = posAttr.getZ(i);
    const y = getFolkemodetTerrainHeight(x, z);
    posAttr.setY(i, y);
    if (y < 0.5) col.setHex(0x1f3644);
    else if (y < 5.6) col.setHex(0x88847c); // Allinge harbour granite quay
    else if (y < 14) col.setHex(0x4f7842); // Kæmpestranden lush green grass
    else col.setHex(0x416838); // Bornholm summer hillside
    colors[i * 3] = col.r;
    colors[i * 3 + 1] = col.g;
    colors[i * 3 + 2] = col.b;
  }
  terrainGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  terrainGeo.computeVertexNormals();
  const terrainMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1.0, metalness: 0.0, envMapIntensity: 0.8 });
  const grassSet = getPBRSet('grass') || getPBRSet('terrain');
  if (grassSet) {
    applyWorldTriplanar(terrainMat, grassSet, { scale: 0.028, bump: 1.15, roughMul: 0.95, mottle: 0.28, moss: 0.12 });
  }
  const terrainMesh = new THREE.Mesh(terrainGeo, terrainMat);
  terrainMesh.receiveShadow = true;
  terrainMesh.castShadow = true;
  root.add(terrainMesh);

  // Materials
  const pbrBrick = createMasonryPBR('#b8553d', '#943c28', '#51342a', { rows: 7, mossy: false, seed: 41, repeat: 1 });
  const mats = {
    tentWhite: new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.72, metalness: 0.02 }),
    tentRed: new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.65, metalness: 0.05 }),
    tentBlue: new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.65, metalness: 0.05 }),
    tentGold: new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.6, metalness: 0.1 }),
    tentGreen: new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.65, metalness: 0.05 }),
    domeWood: new THREE.MeshStandardMaterial({ color: 0xd9a05b, roughness: 0.58, metalness: 0.08 }),
    domeGlass: new THREE.MeshStandardMaterial({ color: 0x93c5fd, emissive: 0x1d4ed8, emissiveIntensity: 0.35, roughness: 0.15, metalness: 0.2, transparent: true, opacity: 0.85 }),
    stageDark: new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.5, metalness: 0.5 }),
    stageNeon: new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0ea5e9, emissiveIntensity: 2.2, roughness: 0.25 }),
    pierWood: new THREE.MeshStandardMaterial({ color: 0x7c5838, roughness: 0.88, metalness: 0.04 }),
    hullWhite: new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.32, metalness: 0.12 }),
    hullNavy: new THREE.MeshStandardMaterial({ color: 0x1e3a5f, roughness: 0.38, metalness: 0.15 }),
    hullTimber: new THREE.MeshStandardMaterial({ color: 0x6b3e26, roughness: 0.72, metalness: 0.06 }),
    sailCream: new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.8, side: THREE.DoubleSide }),
    bornholmOchre: new THREE.MeshStandardMaterial({ color: 0xe6a845, roughness: 0.84 }),
    brickRoof: new THREE.MeshStandardMaterial({ ...pbrBrick, roughness: 0.82 }),
    whiteWall: new THREE.MeshStandardMaterial({ color: 0xf5f1e8, roughness: 0.86 }),
    flagRed: new THREE.MeshStandardMaterial({ color: 0xc8102e, roughness: 0.65 }),
  };

  const blocks = [];
  const pyroCrates = [];
  const balloons = [];
  const scorches = [];

  const unitBox = new THREE.BoxGeometry(1, 1, 1);
  const pyramidGeo = new THREE.ConeGeometry(0.75, 1, 4);
  pyramidGeo.rotateY(Math.PI / 4);
  const cylGeo = new THREE.CylinderGeometry(0.5, 0.5, 1, 10);

  function addPart(geo, x, y, z, sx, sy, sz, rotY, mat, zone, valueDKK) {
    const mesh = new THREE.Mesh(geo, mat);
    mesh.scale.set(sx, sy, sz);
    mesh.position.set(x, y, z);
    mesh.rotation.set(0, rotY, 0);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    root.add(mesh);

    blocks.push({
      mesh,
      homePos: new THREE.Vector3(x, y, z),
      homeRotY: rotY,
      size: new THREE.Vector3(sx, sy, sz),
      vel: new THREE.Vector3(),
      angVel: new THREE.Vector3(),
      dynamic: false,
      collapseDelay: -1,
      settled: false,
      splashed: false,
      zone,
      valueDKK,
    });
  }

  // =========================================================================
  // 1. DOMEN — Iconic Folkemødet Geodesic Wooden Pavilion on the Harbourfront!
  // =========================================================================
  const domeX = -26, domeZ = -18, domeY = 4.6;
  // Base ring deck
  addPart(cylGeo, domeX, domeY + 1.0, domeZ, 22, 2.0, 22, 0, mats.pierWood, 'domen', 900000);
  // Layered faceted dome panels (breakable ring by ring!)
  for (let i = 0; i < 10; i++) {
    const ang = (i / 10) * Math.PI * 2;
    addPart(unitBox, domeX + Math.cos(ang) * 9.5, domeY + 4.8, domeZ + Math.sin(ang) * 9.5, 6.2, 5.6, 1.4, -ang + Math.PI / 2, i % 2 === 0 ? mats.domeWood : mats.domeGlass, 'domen', 650000);
  }
  for (let i = 0; i < 8; i++) {
    const ang = (i / 8) * Math.PI * 2 + 0.2;
    addPart(unitBox, domeX + Math.cos(ang) * 6.5, domeY + 9.2, domeZ + Math.sin(ang) * 6.5, 5.4, 4.2, 1.4, -ang + Math.PI / 2, i % 2 === 0 ? mats.domeGlass : mats.domeWood, 'domen', 700000);
  }
  addPart(new THREE.IcosahedronGeometry(0.55, 1), domeX, domeY + 12.6, domeZ, 10.5, 6.2, 10.5, 0, mats.domeWood, 'domen', 1800000);

  // =========================================================================
  // 1B. GIANT GLOWING "FOLKEMØDET" HARBOUR ARCH + FESTIVE BUNTING STRINGS!
  // =========================================================================
  const archMat = new THREE.MeshStandardMaterial({ color: 0xe11d48, emissive: 0x9f1239, emissiveIntensity: 0.65, roughness: 0.4 });
  const archGold = new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xca8a04, emissiveIntensity: 1.4, roughness: 0.3 });
  // Twin tall crimson harbour entrance towers + overhead banner span
  addPart(unitBox, -16, 13.5, 10, 2.2, 18, 2.2, 0.2, archMat, 'stage', 450000);
  addPart(unitBox, 10, 13.5, 16, 2.2, 18, 2.2, 0.2, archMat, 'stage', 450000);
  addPart(unitBox, -3, 21.5, 13, 28, 3.6, 2.4, -0.22, archGold, 'stage', 950000);

  // Festive colored pennant bunting flags strung across the harbour promenade
  const buntingCols = [mats.tentRed, mats.tentBlue, mats.tentGold, mats.tentGreen, mats.tentWhite];
  for (let i = 0; i < 16; i++) {
    const t = i / 15;
    const bx = -44 + t * 52;
    const bz = -16 + Math.sin(t * Math.PI) * 14;
    const sag = Math.sin(t * Math.PI) * 3.2;
    addPart(pyramidGeo, bx, 15.5 - sag, bz, 1.8, 2.2, 1.8, 0, buntingCols[i % buntingCols.length], 'tent', 120000);
  }

  // =========================================================================
  // 2. HOVEDSCENEN — Main Festival Concert & Debate Stage (Kæmpestranden)
  // =========================================================================
  const stX = -46, stZ = 24, stY = Math.max(5.2, getFolkemodetTerrainHeight(stX, stZ));
  addPart(unitBox, stX, stY + 1.2, stZ, 26, 2.4, 14, 0.25, mats.stageDark, 'stage', 600000);
  // 4 truss towers
  for (const [dx, dz] of [[-11, -5], [11, -5], [-11, 5], [11, 5]]) {
    addPart(unitBox, stX + dx, stY + 8.5, stZ + dz, 1.8, 13.5, 1.8, 0.25, mats.stageDark, 'stage', 350000);
  }
  // Stage canopy & glowing LED backdrop screen
  addPart(unitBox, stX, stY + 15.8, stZ, 27, 2.0, 15, 0.25, mats.tentBlue, 'stage', 1200000);
  addPart(unitBox, stX - 1.5, stY + 9.2, stZ - 4.2, 18, 8.5, 1.2, 0.25, mats.stageNeon, 'stage', 1400000);
  // Giant speaker stacks flanking Main Stage
  addPart(unitBox, stX - 15, stY + 5.5, stZ + 2, 4.2, 9.5, 4.2, 0.25, mats.stageDark, 'stage', 450000);
  addPart(unitBox, stX + 15, stY + 5.5, stZ - 1, 4.2, 9.5, 4.2, 0.25, mats.stageDark, 'stage', 450000);

  // Sweeping Folkemødet Sky Spotlights above Hovedscenen (zero-cost additive light cones!)
  const stageBeams = [];
  const beamGeo = new THREE.ConeGeometry(8.5, 92, 14, 1, true);
  beamGeo.translate(0, 46, 0);
  [
    { dx: -11, dz: -5, col: 0x38bdf8, ph: 0 },
    { dx: 11, dz: -5, col: 0xf97316, ph: 1.8 },
    { dx: -11, dz: 5, col: 0xfacc15, ph: 3.1 },
    { dx: 11, dz: 5, col: 0xa855f7, ph: 4.6 },
  ].forEach((sb) => {
    const bm = new THREE.Mesh(
      beamGeo,
      new THREE.MeshBasicMaterial({
        color: sb.col,
        transparent: true,
        opacity: 0.13,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    bm.position.set(stX + sb.dx, stY + 15, stZ + sb.dz);
    root.add(bm);
    stageBeams.push({ mesh: bm, phase: sb.ph });
  });

  // =========================================================================
  // 3. FESTIVAL DEBATE & ORGANIZATION TENTS (20 Iconic White & Colored Pavilions!)
  // =========================================================================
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
    addPart(pyramidGeo, tx, ty + 6.0, tz, w * 1.08, 3.6, w * 1.08, rot, accentMat, 'tent', 280000);
  });

  // =========================================================================
  // 4. ALLINGE HARBOUR PIERS, PONTOONS & 14 MOORED SHIPS / SCHOONERS!
  // =========================================================================
  // Floating wooden harbour piers jutting into Allinge basin
  const piers = [
    { x: -12, z: -24, sx: 24, sz: 4.2, rot: 0 },
    { x: -8, z: -6, sx: 26, sz: 4.2, rot: 0.08 },
    { x: 18, z: 12, sx: 4.4, sz: 24, rot: 0.1 },
    { x: 38, z: -4, sx: 22, sz: 4.5, rot: -0.35 },
  ];
  piers.forEach((p) => {
    addPart(unitBox, p.x, 1.3, p.z, p.sx, 2.2, p.sz, p.rot, mats.pierWood, 'pier', 320000);
  });

  // Moored Ships, Sailboats & Classic Bornholm Wooden Schooners packed in the harbour!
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
    // Hull
    addPart(unitBox, b.x, 1.2, b.z, wid, 2.2, len, b.rot, hMat, 'ship', b.big ? 850000 : 420000);
    // Cabin / wheelhouse
    addPart(unitBox, b.x, 3.0, b.z, wid * 0.72, 1.8, len * 0.42, b.rot, mats.hullWhite, 'ship', 280000);
    // Tall mast + billowing sail banner
    addPart(cylGeo, b.x, b.big ? 9.5 : 6.8, b.z, 0.38, b.big ? 13 : 8.5, 0.38, b.rot, mats.pierWood, 'ship', 220000);
    if (b.big || idx % 2 === 0) {
      addPart(unitBox, b.x + Math.sin(b.rot) * 1.4, b.big ? 10.2 : 7.4, b.z + Math.cos(b.rot) * 1.4, 0.25, b.big ? 7.5 : 4.8, b.big ? 5.2 : 3.4, b.rot, mats.sailCream, 'ship', 260000);
    }
  });

  // =========================================================================
  // 5. ALLINGE RØGERI (Smokehouse Chimneys) & ALLINGE KIRKE (Hillside Church)
  // =========================================================================
  // Allinge Røgeri by the northern waterfront
  const rgX = -18, rgZ = -62, rgY = Math.max(5.0, getFolkemodetTerrainHeight(rgX, rgZ));
  addPart(unitBox, rgX, rgY + 3.0, rgZ, 18, 6.0, 10, 0.15, mats.whiteWall, 'rogeri', 550000);
  addPart(pyramidGeo, rgX, rgY + 8.0, rgZ, 19, 4.4, 11, 0.15, mats.brickRoof, 'rogeri', 480000);
  // Iconic twin white Bornholm smokehouse chimneys!
  addPart(unitBox, rgX - 5, rgY + 12.0, rgZ, 2.6, 11, 2.6, 0.15, mats.whiteWall, 'rogeri', 420000);
  addPart(unitBox, rgX + 5, rgY + 12.0, rgZ, 2.6, 11, 2.6, 0.15, mats.whiteWall, 'rogeri', 420000);

  // Allinge Kirke uphill overlooking the harbour
  const chX = -78, chZ = -6, chY = Math.max(12, getFolkemodetTerrainHeight(chX, chZ));
  addPart(unitBox, chX, chY + 4.5, chZ, 12, 9.0, 22, 0.05, mats.bornholmOchre, 'kirke', 800000);
  addPart(unitBox, chX, chY + 11.5, chZ - 8, 9.5, 16, 9.5, 0.05, mats.whiteWall, 'kirke', 950000);
  addPart(pyramidGeo, chX, chY + 23.0, chZ - 8, 10.5, 8.5, 10.5, 0.05, mats.brickRoof, 'kirke', 900000);

  // Colorful Bornholm harbourfront cottages along Strandvejen
  const cottages = [[-56, -42], [-58, -28], [-62, -12], [-58, 40], [-42, 52], [-22, 56]];
  cottages.forEach(([cx, cz], idx) => {
    const cy = Math.max(5.5, getFolkemodetTerrainHeight(cx, cz));
    addPart(unitBox, cx, cy + 3.0, cz, 10, 6.0, 8, (idx % 2) * 0.12, idx % 2 === 0 ? mats.bornholmOchre : mats.whiteWall, 'town', 320000);
    addPart(pyramidGeo, cx, cy + 7.8, cz, 11, 3.8, 9, (idx % 2) * 0.12, mats.brickRoof, 'town', 280000);
  });

  // =========================================================================
  // 6. EXPLOSIVE FOLKEMØDET FIREWORKS CRATES (Chain-Reaction Pyro!)
  // =========================================================================
  const crateGeo = new THREE.BoxGeometry(2.6, 2.6, 2.6);
  const crateMat = new THREE.MeshStandardMaterial({ color: 0xe11d48, emissive: 0x9f1239, emissiveIntensity: 0.9, roughness: 0.4 });
  const haloGeo = new THREE.RingGeometry(2.2, 2.85, 20);
  haloGeo.rotateX(-Math.PI / 2);
  const haloMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, side: THREE.DoubleSide, transparent: true, opacity: 0.8, depthWrite: false });

  const crateSpots = [
    { x: domeX, z: domeZ, y: domeY + 2.6, label: 'DOMEN PYRO CRATE' },
    { x: stX, z: stZ, y: stY + 3.2, label: 'MAIN STAGE PYRO' },
    { x: 14, z: -18, y: 2.6, label: 'HARBOUR BARGE PYRO' },
    { x: -12, z: 24, y: 6.2, label: 'TENT ROW PYRO' },
    { x: rgX, z: rgZ, y: rgY + 7.0, label: 'RØGERI PYRO' },
    { x: 36, z: -8, y: 5.5, label: 'BREAKWATER PYRO' },
  ];
  crateSpots.forEach((cs, i) => {
    const g = new THREE.Group();
    g.position.set(cs.x, cs.y, cs.z);
    const box = new THREE.Mesh(crateGeo, crateMat);
    const halo = new THREE.Mesh(haloGeo, haloMat.clone());
    halo.position.y = -1.1;
    g.add(box, halo);
    root.add(g);
    pyroCrates.push({ group: g, halo, pos: g.position, label: cs.label, armed: true, phase: i * 1.2 });
  });

  // =========================================================================
  // 7. FLOATING FESTIVAL SKY BALLOONS (Fly through or Snipe for Bonus Points!)
  // =========================================================================
  // Giant Festival Sky Balloons (easier to see & super fun to pop!)
  const balGeo = new THREE.SphereGeometry(7.2, 18, 14);
  const balCols = [0xef4444, 0x3b82f6, 0xf59e0b, 0x10b981, 0xec4899, 0x06b6d4];
  const balSpots = [
    [-26, 44, -18], [-46, 50, 24], [14, 40, -16], [-10, 48, 26], [30, 46, 8], [-35, 56, -40],
  ];
  balSpots.forEach(([bx, by, bz], i) => {
    const m = new THREE.Mesh(balGeo, new THREE.MeshStandardMaterial({
      color: balCols[i % balCols.length],
      emissive: balCols[i % balCols.length],
      emissiveIntensity: 0.55,
      roughness: 0.3,
    }));
    m.position.set(bx, by, bz);
    root.add(m);
    balloons.push({ mesh: m, homeY: by, alive: true, phase: i * 1.4 });
  });

  // Instanced Festival Debris / Confetti Shards
  const MAX_DEBRIS = 420;
  const shardGeo = new THREE.BoxGeometry(0.95, 0.7, 0.95);
  const shardMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.7 });
  const debrisMesh = new THREE.InstancedMesh(shardGeo, shardMat, MAX_DEBRIS);
  debrisMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  debrisMesh.frustumCulled = false;
  root.add(debrisMesh);

  const debrisPool = [];
  const dDummy = new THREE.Object3D();
  for (let i = 0; i < MAX_DEBRIS; i++) {
    debrisPool.push({ active: false, pos: new THREE.Vector3(0, -500, 0), vel: new THREE.Vector3(), rot: new THREE.Euler(), angVel: new THREE.Vector3(), scale: 1, age: 0, maxAge: 5 });
    dDummy.position.set(0, -500, 0); dDummy.scale.setScalar(0.001); dDummy.updateMatrix();
    debrisMesh.setMatrixAt(i, dDummy.matrix);
  }
  let debrisCursor = 0;

  function spawnDebris(origin, count, power) {
    for (let i = 0; i < count; i++) {
      const d = debrisPool[debrisCursor];
      debrisCursor = (debrisCursor + 1) % MAX_DEBRIS;
      d.active = true; d.age = 0; d.maxAge = 4.2 + Math.random() * 3.0;
      d.pos.copy(origin).add(new THREE.Vector3((Math.random() - 0.5) * 10, Math.random() * 6, (Math.random() - 0.5) * 10));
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
      const delta = b.mesh.position.clone().sub(origin);
      const dist = delta.length();
      if (dist < blastRadius) {
        if (!b.dynamic) { newlyBlasted++; addedDKK += b.valueDKK; }
        b.dynamic = true; b.collapseDelay = -1; b.settled = false;
        const falloff = Math.pow(1 - dist / blastRadius, 1.1);
        const dir = dist > 0.2 ? delta.normalize() : new THREE.Vector3(Math.random() - 0.5, 1, Math.random() - 0.5).normalize();
        const impulse = (16 + 58 * falloff) * power;
        b.vel.addScaledVector(dir, impulse);
        b.vel.y += (12 + 28 * falloff) * power + Math.random() * 8;
        b.angVel.set((Math.random() - 0.5) * 9, (Math.random() - 0.5) * 9, (Math.random() - 0.5) * 9);
      }
    }

    // Pop any sky balloons caught in blast!
    for (const bal of balloons) {
      if (bal.alive && bal.mesh.position.distanceTo(origin) < Math.max(22, blastRadius * 0.9)) {
        bal.alive = false;
        bal.mesh.visible = false;
        addedDKK += 400000;
        newlyBlasted++;
      }
    }

    // Trigger Fireworks Pyro Crates!
    const triggeredKegs = [];
    for (const pc of pyroCrates) {
      if (pc.armed && pc.pos.distanceTo(origin) < Math.max(22, blastRadius * 0.78)) {
        pc.armed = false;
        pc.group.visible = false;
        triggeredKegs.push({ pos: pc.pos.clone(), label: pc.label });
      }
    }

    totalDamageDKK += addedDKK;
    spawnDebris(origin, Math.min(180, Math.round(55 + newlyBlasted * 1.4)), power);
    return { blocksBlasted: newlyBlasted, addedDKK, totalDamageDKK, triggeredKegs };
  }

  function checkBalloonPop(px, py, pz) {
    for (const bal of balloons) {
      if (bal.alive && bal.mesh.position.distanceTo(new THREE.Vector3(px, py, pz)) < 9.5) {
        bal.alive = false;
        bal.mesh.visible = false;
        totalDamageDKK += 500000;
        spawnDebris(bal.mesh.position, 28, 1.1);
        return bal.mesh.position.clone();
      }
    }
    return null;
  }

  function updatePhysics(dt, elapsed, onSplash) {
    if (!root.visible) return;

    for (const pc of pyroCrates) {
      if (!pc.armed) continue;
      const p = 0.9 + Math.sin(elapsed * 6.5 + pc.phase) * 0.25;
      pc.halo.scale.setScalar(p);
      pc.halo.material.opacity = 0.45 + Math.sin(elapsed * 6.5 + pc.phase) * 0.3;
    }

    for (const bal of balloons) {
      if (!bal.alive) continue;
      bal.mesh.position.y = bal.homeY + Math.sin(elapsed * 1.8 + bal.phase) * 3.0;
    }

    // Animate sweeping Folkemødet Main Stage festival spotlights!
    for (const sb of stageBeams) {
      sb.mesh.rotation.x = Math.sin(elapsed * 0.9 + sb.phase) * 0.36;
      sb.mesh.rotation.z = Math.cos(elapsed * 0.72 + sb.phase) * 0.36;
    }

    // Gentle Baltic wave bobbing on intact moored harbour ships!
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
      b.mesh.position.addScaledVector(b.vel, dt);
      b.mesh.rotation.x += b.angVel.x * dt;
      b.mesh.rotation.y += b.angVel.y * dt;
      b.mesh.rotation.z += b.angVel.z * dt;

      if (!b.splashed && b.mesh.position.y <= 0.4) {
        b.splashed = true;
        b.vel.multiplyScalar(0.28);
        if (onSplash) onSplash(b.mesh.position);
      }
      const gy = Math.max(-1.5, getFolkemodetTerrainHeight(b.mesh.position.x, b.mesh.position.z));
      if (b.mesh.position.y < gy + b.size.y * 0.4) {
        b.mesh.position.y = gy + b.size.y * 0.4;
        b.vel.y *= -0.26;
        b.vel.x *= 0.68;
        b.vel.z *= 0.68;
        b.angVel.multiplyScalar(0.6);
        if (b.vel.lengthSq() < 0.8 && Math.abs(b.vel.y) < 0.8) b.settled = true;
      }
    }

    let dirty = false;
    for (let i = 0; i < MAX_DEBRIS; i++) {
      const d = debrisPool[i];
      if (!d.active) continue;
      dirty = true;
      d.age += dt;
      if (d.age >= d.maxAge) {
        d.active = false;
        dDummy.position.set(0, -500, 0); dDummy.scale.setScalar(0.001); dDummy.updateMatrix();
        debrisMesh.setMatrixAt(i, dDummy.matrix);
        continue;
      }
      d.vel.y -= 26 * dt;
      d.pos.addScaledVector(d.vel, dt);
      d.rot.x += d.angVel.x * dt; d.rot.y += d.angVel.y * dt;
      const fade = d.age > d.maxAge - 1.0 ? Math.max(0.001, d.maxAge - d.age) : 1;
      dDummy.position.copy(d.pos); dDummy.rotation.copy(d.rot); dDummy.scale.setScalar(d.scale * fade);
      dDummy.updateMatrix();
      debrisMesh.setMatrixAt(i, dDummy.matrix);
    }
    if (dirty) debrisMesh.instanceMatrix.needsUpdate = true;
  }

  function rebuild() {
    totalDamageDKK = 0;
    for (const b of blocks) {
      b.mesh.position.copy(b.homePos);
      b.mesh.rotation.set(0, b.homeRotY, 0);
      b.vel.set(0, 0, 0); b.angVel.set(0, 0, 0);
      b.dynamic = false; b.collapseDelay = -1; b.settled = false; b.splashed = false;
    }
    pyroCrates.forEach((p) => { p.armed = true; p.group.visible = true; });
    balloons.forEach((b) => { b.alive = true; b.mesh.visible = true; });
  }

  function checkHit(px, py, pz, radius) {
    if (!root.visible) return null;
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
    defaultTarget: new THREE.Vector3(domeX, domeY + 8, domeZ),
    startPos: new THREE.Vector3(210, 68, -175),
  };
}
