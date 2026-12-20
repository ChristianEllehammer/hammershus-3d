import * as BABYLON from '@babylonjs/core';
import { createAerospacePanelPBR } from './pbr.js?v=22';

export const AIRCRAFT_SPECS = {
  jet: {
    id: 'jet',
    cruiseSpeed: 68,
    boostSpeed: 152,
    turnRate: 1.9,
    pitchRate: 1.65,
    blastMult: 1.55,
    radius: 3.6,
    camDist: 17.5,
    camHeight: 4.6,
    cockpitOffset: new BABYLON.Vector3(0, 0.85, -1.9),
    wingTips: [new BABYLON.Vector3(-4.8, -0.02, 1.5), new BABYLON.Vector3(4.8, -0.02, 1.5)],
    missileMounts: [new BABYLON.Vector3(-2.6, -0.35, 0.3), new BABYLON.Vector3(2.6, -0.35, 0.3)],
  },
  prop: {
    id: 'prop',
    cruiseSpeed: 48,
    boostSpeed: 88,
    turnRate: 1.65,
    pitchRate: 1.45,
    blastMult: 1.05,
    radius: 3.3,
    camDist: 15.0,
    camHeight: 4.3,
    cockpitOffset: new BABYLON.Vector3(0, 0.9, -0.7),
    wingTips: [new BABYLON.Vector3(-4.7, 0.1, -0.45), new BABYLON.Vector3(4.7, 0.1, -0.45)],
    missileMounts: [new BABYLON.Vector3(-2.2, -0.25, -0.4), new BABYLON.Vector3(2.2, -0.25, -0.4)],
  },
  heavy: {
    id: 'heavy',
    cruiseSpeed: 42,
    boostSpeed: 76,
    turnRate: 1.15,
    pitchRate: 1.05,
    blastMult: 2.0,
    radius: 5.2,
    camDist: 24.0,
    camHeight: 6.4,
    cockpitOffset: new BABYLON.Vector3(0, 1.35, -3.8),
    wingTips: [new BABYLON.Vector3(-8.2, 0.6, -0.4), new BABYLON.Vector3(8.2, 0.6, -0.4)],
    missileMounts: [new BABYLON.Vector3(-4.5, -0.1, -0.6), new BABYLON.Vector3(4.5, -0.1, -0.6)],
  },
};

function c3(hex) {
  return BABYLON.Color3.FromHexString(hex);
}

// Create a tapered fuselage via CreateLathe rotated so +Y nose points along -Z
function createLatheFuselage(name, profilePoints, scene, tessellation = 18) {
  const shape = profilePoints.map(([r, y]) => new BABYLON.Vector3(r, y, 0));
  const mesh = BABYLON.MeshBuilder.CreateLathe(name, {
    shape,
    tessellation,
    sideOrientation: BABYLON.Mesh.DOUBLESIDE,
  }, scene);
  mesh.rotation.x = -Math.PI / 2;
  return mesh;
}

// Zero-dependency extruded convex polygon prism (in XZ plane, extruded along Y by `height`)
function createConvexPrismXZ(name, ptsXZ, height, scene) {
  const n = ptsXZ.length;
  const halfH = height * 0.5;
  const positions = [];
  const uvs = [];
  const indices = [];

  // Centroid for clean fan triangulation
  let cx = 0, cz = 0;
  for (const [x, z] of ptsXZ) { cx += x; cz += z; }
  cx /= n; cz /= n;

  // Top face (y = +halfH)
  const topCenter = 0;
  positions.push(cx, halfH, cz); uvs.push(0.5, 0.5);
  for (let i = 0; i < n; i++) {
    positions.push(ptsXZ[i][0], halfH, ptsXZ[i][1]);
    uvs.push(ptsXZ[i][0] * 0.15 + 0.5, ptsXZ[i][1] * 0.15 + 0.5);
  }
  for (let i = 0; i < n; i++) {
    const next = (i + 1) % n;
    indices.push(topCenter, 1 + next, 1 + i);
  }

  // Bottom face (y = -halfH)
  const botCenter = positions.length / 3;
  positions.push(cx, -halfH, cz); uvs.push(0.5, 0.5);
  for (let i = 0; i < n; i++) {
    positions.push(ptsXZ[i][0], -halfH, ptsXZ[i][1]);
    uvs.push(ptsXZ[i][0] * 0.15 + 0.5, ptsXZ[i][1] * 0.15 + 0.5);
  }
  for (let i = 0; i < n; i++) {
    const next = (i + 1) % n;
    indices.push(botCenter, botCenter + 1 + i, botCenter + 1 + next);
  }

  // Side walls
  for (let i = 0; i < n; i++) {
    const next = (i + 1) % n;
    const [x0, z0] = ptsXZ[i];
    const [x1, z1] = ptsXZ[next];
    const base = positions.length / 3;
    positions.push(x0, halfH, z0, x1, halfH, z1, x1, -halfH, z1, x0, -halfH, z0);
    uvs.push(0, 1, 1, 1, 1, 0, 0, 0);
    indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }

  const normals = [];
  BABYLON.VertexData.ComputeNormals(positions, indices, normals);
  const vd = new BABYLON.VertexData();
  vd.positions = positions;
  vd.indices = indices;
  vd.normals = normals;
  vd.uvs = uvs;

  const mesh = new BABYLON.Mesh(name, scene);
  vd.applyToMesh(mesh);
  return mesh;
}

export function createAircraftManager(scene, shadowGen) {
  const root = new BABYLON.TransformNode('aircraftRoot', scene);
  root.rotationQuaternion = BABYLON.Quaternion.Identity();

  const models = {};
  const propellers = { prop: [], jet: [], heavy: [] };
  const afterburners = [];
  let afterburnerLight = null;
  let machCone = null;
  let machConeMat = null;

  const panelPBR = createAerospacePanelPBR(scene, 1);

  function makeAeroMat(name, hex, { roughness = 0.24, metallic = 0.7, clearcoat = 0.7, ccRough = 0.14, bump = true, bumpLvl = 0.5, envInt = 1.6 } = {}) {
    const m = new BABYLON.PBRMaterial(name, scene);
    m.albedoColor = c3(hex);
    m.roughness = roughness;
    m.metallic = metallic;
    m.environmentIntensity = envInt;
    m.maxSimultaneousLights = 3;
    if (bump) {
      m.bumpTexture = panelPBR.bumpTexture;
      m.bumpTexture.level = bumpLvl;
    }
    if (clearcoat > 0) {
      m.clearCoat.isEnabled = true;
      m.clearCoat.intensity = clearcoat;
      m.clearCoat.roughness = ccRough;
    }
    return m;
  }

  const redPaint = makeAeroMat('redPaint', '#d92d20', { roughness: 0.22, metallic: 0.28, clearcoat: 1.0, ccRough: 0.06, bumpLvl: 0.35, envInt: 1.5 });
  const creamPaint = makeAeroMat('creamPaint', '#f8f3eb', { roughness: 0.26, metallic: 0.14, clearcoat: 0.9, ccRough: 0.08, bumpLvl: 0.25, envInt: 1.3 });
  const stealthTitanium = makeAeroMat('stealthTitanium', '#73859c', { roughness: 0.28, metallic: 0.86, clearcoat: 0.7, ccRough: 0.14, bumpLvl: 0.65, envInt: 1.9 });
  const stealthDark = makeAeroMat('stealthDark', '#334154', { roughness: 0.32, metallic: 0.82, clearcoat: 0.5, ccRough: 0.16, bumpLvl: 0.55, envInt: 1.6 });
  const goldCanopy = makeAeroMat('goldCanopy', '#fde68a', { roughness: 0.06, metallic: 0.55, clearcoat: 1.0, ccRough: 0.04, bump: false, envInt: 2.2 });
  const glassCanopy = makeAeroMat('glassCanopy', '#bae6fd', { roughness: 0.06, metallic: 0.18, clearcoat: 1.0, ccRough: 0.04, bump: false, envInt: 2.0 });
  glassCanopy.alpha = 0.72;
  const heavyWhite = makeAeroMat('heavyWhite', '#e6ecf2', { roughness: 0.3, metallic: 0.35, clearcoat: 0.75, ccRough: 0.12, bumpLvl: 0.3, envInt: 1.3 });
  const navyPaint = makeAeroMat('navyPaint', '#1d4ed8', { roughness: 0.25, metallic: 0.32, clearcoat: 0.9, ccRough: 0.08, bumpLvl: 0.3, envInt: 1.3 });

  const navRedMat = new BABYLON.PBRMaterial('navRed', scene);
  navRedMat.albedoColor = c3('#ef4444'); navRedMat.emissiveColor = c3('#ff2222'); navRedMat.emissiveIntensity = 3.5;
  const navGreenMat = new BABYLON.PBRMaterial('navGreen', scene);
  navGreenMat.albedoColor = c3('#22c55e'); navGreenMat.emissiveColor = c3('#22ff55'); navGreenMat.emissiveIntensity = 3.5;

  function makePropeller(prefix, scale = 1) {
    const g = new BABYLON.TransformNode(`${prefix}_prop`, scene);
    const b1 = BABYLON.MeshBuilder.CreateBox(`${prefix}_b1`, { width: 2.4 * scale, height: 0.16 * scale, depth: 0.05 }, scene);
    b1.material = stealthDark; b1.parent = g;
    const b2 = BABYLON.MeshBuilder.CreateBox(`${prefix}_b2`, { width: 0.16 * scale, height: 2.4 * scale, depth: 0.05 }, scene);
    b2.material = stealthDark; b2.parent = g;
    const spinner = BABYLON.MeshBuilder.CreateCylinder(`${prefix}_spin`, { diameterTop: 0, diameterBottom: 0.52 * scale, height: 0.55 * scale, tessellation: 10 }, scene);
    spinner.rotation.x = -Math.PI / 2;
    spinner.position.z = -0.15 * scale;
    spinner.material = redPaint; spinner.parent = g;
    const blur = BABYLON.MeshBuilder.CreateDisc(`${prefix}_blur`, { radius: 1.18 * scale, tessellation: 18, sideOrientation: BABYLON.Mesh.DOUBLESIDE }, scene);
    const blurMat = new BABYLON.StandardMaterial(`${prefix}_blurMat`, scene);
    blurMat.disableLighting = true; blurMat.emissiveColor = c3('#1e293b'); blurMat.alpha = 0.16;
    blur.material = blurMat; blur.parent = g;
    return g;
  }

  // =========================================================================
  // 1. F-22 STEALTH FIGHTER JET (Default Hero Aircraft)
  // =========================================================================
  {
    const g = new BABYLON.TransformNode('modelJet', scene);
    g.parent = root;

    const fuse = createLatheFuselage('jetFuse', [
      [0.01, 5.8], [0.24, 4.7], [0.52, 3.2], [0.78, 1.4],
      [0.92, -0.6], [0.86, -2.5], [0.62, -3.7], [0.01, -3.75],
    ], scene);
    fuse.scaling.set(1.28, 1.0, 0.72); // note: scaled in local lathe frame (Y is length, Z becomes height after rotX)
    fuse.material = stealthTitanium;
    fuse.parent = g;

    const canopy = BABYLON.MeshBuilder.CreateCapsule('jetCanopy', { radius: 0.42, height: 2.35, tessellation: 14 }, scene);
    canopy.rotation.x = Math.PI / 2;
    canopy.scaling.set(1.0, 1.0, 0.78);
    canopy.position.set(0, 0.52, -1.75);
    canopy.material = goldCanopy;
    canopy.parent = g;

    // Swept diamond stealth delta wings (nose at -Z, trailing edge at +Z)
    const wingL = createConvexPrismXZ('jetWingL', [
      [0, -1.75], [-4.85, 1.5], [-4.85, 2.1], [-1.1, 1.8], [0, 1.8],
    ], 0.14, scene);
    wingL.position.set(0, 0.04, 0); wingL.material = stealthTitanium; wingL.parent = g;

    const wingR = createConvexPrismXZ('jetWingR', [
      [0, -1.75], [0, 1.8], [1.1, 1.8], [4.85, 2.1], [4.85, 1.5],
    ], 0.14, scene);
    wingR.position.set(0, 0.04, 0); wingR.material = stealthTitanium; wingR.parent = g;

    // Danish Royal Air Force red stripes on wings
    const stripeL = BABYLON.MeshBuilder.CreateBox('jetStripeL', { width: 1.15, height: 0.2, depth: 0.42 }, scene);
    stripeL.position.set(-2.9, 0.04, 1.15); stripeL.material = redPaint; stripeL.parent = g;
    const stripeR = stripeL.clone('jetStripeR');
    stripeR.position.x = 2.9; stripeR.parent = g;

    // Twin canted stealth vertical tail fins (V-tail)
    const finL = BABYLON.MeshBuilder.CreateBox('jetFinL', { width: 0.11, height: 1.95, depth: 1.45 }, scene);
    finL.position.set(-1.12, 1.05, 2.8);
    finL.rotation.z = 0.34;
    finL.rotation.x = -0.22;
    finL.material = stealthDark; finL.parent = g;

    const finR = BABYLON.MeshBuilder.CreateBox('jetFinR', { width: 0.11, height: 1.95, depth: 1.45 }, scene);
    finR.position.set(1.12, 1.05, 2.8);
    finR.rotation.z = -0.34;
    finR.rotation.x = -0.22;
    finR.material = stealthDark; finR.parent = g;

    const tailH = BABYLON.MeshBuilder.CreateBox('jetTailH', { width: 4.1, height: 0.1, depth: 1.15 }, scene);
    tailH.position.set(0, 0.02, 3.05); tailH.material = stealthDark; tailH.parent = g;

    // Twin vectoring afterburner nozzles + additive flames
    [-0.46, 0.46].forEach((nx, i) => {
      const noz = BABYLON.MeshBuilder.CreateCylinder(`jetNoz_${i}`, { diameterTop: 0.64, diameterBottom: 0.72, height: 0.85, tessellation: 12 }, scene);
      noz.rotation.x = Math.PI / 2;
      noz.position.set(nx, 0, 3.65);
      noz.material = stealthDark; noz.parent = g;

      const abPivot = new BABYLON.TransformNode(`abPivot_${i}`, scene);
      abPivot.position.set(nx, 0, 3.9);
      abPivot.parent = g;

      const abMat = new BABYLON.StandardMaterial(`abMat_${i}`, scene);
      abMat.disableLighting = true;
      abMat.emissiveColor = c3('#ff6a00');
      abMat.alpha = 0.9;
      abMat.alphaMode = BABYLON.Constants.ALPHA_ADD;
      abMat.backFaceCulling = false;

      const ab = BABYLON.MeshBuilder.CreateCylinder(`abOuter_${i}`, { diameterTop: 0, diameterBottom: 0.68, height: 3.8, tessellation: 10 }, scene);
      ab.rotation.x = Math.PI / 2;
      ab.position.z = 1.9;
      ab.material = abMat; ab.parent = abPivot; ab.isPickable = false;

      const coreMat = new BABYLON.StandardMaterial(`abCoreMat_${i}`, scene);
      coreMat.disableLighting = true;
      coreMat.emissiveColor = c3('#7dd3fc');
      coreMat.alpha = 0.95;
      coreMat.alphaMode = BABYLON.Constants.ALPHA_ADD;

      const core = BABYLON.MeshBuilder.CreateCylinder(`abCore_${i}`, { diameterTop: 0, diameterBottom: 0.36, height: 2.2, tessellation: 8 }, scene);
      core.rotation.x = Math.PI / 2;
      core.position.z = 1.05;
      core.material = coreMat; core.parent = abPivot; core.isPickable = false;

      afterburners.push({ pivot: abPivot, mat: abMat });
    });

    afterburnerLight = new BABYLON.PointLight('abLight', new BABYLON.Vector3(0, 0, 4.8), scene);
    afterburnerLight.diffuse = c3('#ff7b1a');
    afterburnerLight.range = 26;
    afterburnerLight.intensity = 0;
    afterburnerLight.parent = g;

    // Prandtl-Glauert Mach 1 Vapor Cone
    machConeMat = new BABYLON.StandardMaterial('machConeMat', scene);
    machConeMat.disableLighting = true;
    machConeMat.emissiveColor = c3('#f0f9ff');
    machConeMat.alpha = 0;
    machConeMat.alphaMode = BABYLON.Constants.ALPHA_COMBINE;
    machConeMat.backFaceCulling = false;
    machConeMat.disableDepthWrite = true;

    machCone = BABYLON.MeshBuilder.CreateCylinder('machCone', { diameterTop: 0.6, diameterBottom: 9.0, height: 5.2, tessellation: 24, hasRings: false }, scene);
    machCone.rotation.x = -Math.PI / 2;
    machCone.position.set(0, 0, 0.9);
    machCone.material = machConeMat;
    machCone.parent = g;
    machCone.isPickable = false;

    const navL = BABYLON.MeshBuilder.CreateSphere('jetNavL', { diameter: 0.26, segments: 6 }, scene);
    navL.position.set(-4.85, 0, 1.9); navL.material = navRedMat; navL.parent = g;
    const navR = BABYLON.MeshBuilder.CreateSphere('jetNavR', { diameter: 0.26, segments: 6 }, scene);
    navR.position.set(4.85, 0, 1.9); navR.material = navGreenMat; navR.parent = g;

    if (shadowGen) {
      shadowGen.addShadowCaster(fuse, false);
      shadowGen.addShadowCaster(wingL, false);
      shadowGen.addShadowCaster(wingR, false);
    }
    models.jet = g;
  }

  // =========================================================================
  // 2. AEROBATIC PROP RACER (Sportsfly)
  // =========================================================================
  {
    const g = new BABYLON.TransformNode('modelProp', scene);
    g.parent = root;

    const fuse = createLatheFuselage('propFuse', [
      [0.01, 3.55], [0.48, 3.3], [0.64, 2.4], [0.68, 0.8],
      [0.54, -1.0], [0.24, -2.75], [0.01, -2.9],
    ], scene);
    fuse.material = creamPaint; fuse.parent = g;

    const cowl = BABYLON.MeshBuilder.CreateCylinder('propCowl', { diameterTop: 0.92, diameterBottom: 1.28, height: 1.15, tessellation: 14 }, scene);
    cowl.rotation.x = -Math.PI / 2;
    cowl.position.z = -2.85;
    cowl.material = redPaint; cowl.parent = g;

    const canopy = BABYLON.MeshBuilder.CreateCapsule('propCanopy', { radius: 0.42, height: 1.8, tessellation: 12 }, scene);
    canopy.rotation.x = Math.PI / 2;
    canopy.position.set(0, 0.58, -0.2);
    canopy.material = glassCanopy; canopy.parent = g;

    const wing = BABYLON.MeshBuilder.CreateBox('propWing', { width: 9.4, height: 0.18, depth: 1.55 }, scene);
    wing.position.set(0, 0.04, -0.5); wing.material = redPaint; wing.parent = g;
    const stripeL = BABYLON.MeshBuilder.CreateBox('propStrL', { width: 1.3, height: 0.21, depth: 1.58 }, scene);
    stripeL.position.set(-3.0, 0.04, -0.5); stripeL.material = creamPaint; stripeL.parent = g;
    const stripeR = stripeL.clone('propStrR'); stripeR.position.x = 3.0; stripeR.parent = g;

    const tailH = BABYLON.MeshBuilder.CreateBox('propTailH', { width: 3.4, height: 0.13, depth: 0.9 }, scene);
    tailH.position.set(0, 0.12, 2.45); tailH.material = redPaint; tailH.parent = g;
    const tailV = BABYLON.MeshBuilder.CreateBox('propTailV', { width: 0.15, height: 1.65, depth: 1.1 }, scene);
    tailV.position.set(0, 0.88, 2.4); tailV.material = redPaint; tailV.parent = g;

    const prop = makePropeller('sport', 1.05);
    prop.position.set(0, 0, -3.55); prop.parent = g;
    propellers.prop.push(prop);

    const navL = BABYLON.MeshBuilder.CreateSphere('propNavL', { diameter: 0.28, segments: 6 }, scene);
    navL.position.set(-4.72, 0.04, -0.5); navL.material = navRedMat; navL.parent = g;
    const navR = BABYLON.MeshBuilder.CreateSphere('propNavR', { diameter: 0.28, segments: 6 }, scene);
    navR.position.set(4.72, 0.04, -0.5); navR.material = navGreenMat; navR.parent = g;

    if (shadowGen) {
      shadowGen.addShadowCaster(fuse, false);
      shadowGen.addShadowCaster(wing, false);
    }
    g.setEnabled(false);
    models.prop = g;
  }

  // =========================================================================
  // 3. HEAVY TWIN-PROP CARGO / BOMBER (Tungt Fly)
  // =========================================================================
  {
    const g = new BABYLON.TransformNode('modelHeavy', scene);
    g.parent = root;

    const fuse = createLatheFuselage('heavyFuse', [
      [0.01, 5.8], [0.85, 5.1], [1.22, 3.8], [1.3, 0.5],
      [1.22, -2.5], [0.65, -4.8], [0.01, -5.2],
    ], scene);
    fuse.material = heavyWhite; fuse.parent = g;

    const cockpit = BABYLON.MeshBuilder.CreateBox('heavyCockpit', { width: 1.7, height: 0.72, depth: 1.5 }, scene);
    cockpit.position.set(0, 0.92, -3.9); cockpit.material = glassCanopy; cockpit.parent = g;

    const wing = BABYLON.MeshBuilder.CreateBox('heavyWing', { width: 16.4, height: 0.34, depth: 2.5 }, scene);
    wing.position.set(0, 0.65, -0.5); wing.material = heavyWhite; wing.parent = g;
    const tipL = BABYLON.MeshBuilder.CreateBox('heavyTipL', { width: 1.6, height: 0.36, depth: 2.52 }, scene);
    tipL.position.set(-7.4, 0.65, -0.5); tipL.material = redPaint; tipL.parent = g;
    const tipR = tipL.clone('heavyTipR'); tipR.position.x = 7.4; tipR.parent = g;

    [-3.8, 3.8].forEach((ex, i) => {
      const nac = BABYLON.MeshBuilder.CreateCylinder(`heavyNac_${i}`, { diameterTop: 1.08, diameterBottom: 1.16, height: 2.7, tessellation: 10 }, scene);
      nac.rotation.x = Math.PI / 2; nac.position.set(ex, 0.32, -1.6); nac.material = stealthDark; nac.parent = g;
      const pr = makePropeller(`heavy_${i}`, 1.3);
      pr.position.set(ex, 0.32, -3.05); pr.parent = g;
      propellers.heavy.push(pr);
    });

    const tailH = BABYLON.MeshBuilder.CreateBox('heavyTailH', { width: 6.0, height: 0.22, depth: 1.45 }, scene);
    tailH.position.set(0, 0.65, 4.4); tailH.material = navyPaint; tailH.parent = g;
    const tailV = BABYLON.MeshBuilder.CreateBox('heavyTailV', { width: 0.28, height: 3.3, depth: 2.2 }, scene);
    tailV.position.set(0, 2.2, 4.2); tailV.material = navyPaint; tailV.parent = g;

    if (shadowGen) {
      shadowGen.addShadowCaster(fuse, false);
      shadowGen.addShadowCaster(wing, false);
    }
    g.setEnabled(false);
    models.heavy = g;
  }

  // =========================================================================
  // 4. 3D FIGHTER COCKPIT INTERIOR (Canopy Bow, Dual MFDs, HUD Glass & Lidl Air Freshener!)
  // =========================================================================
  const cockpitGroup = new BABYLON.TransformNode('cockpitGroup', scene);
  cockpitGroup.rotationQuaternion = BABYLON.Quaternion.Identity();

  const dashMat = new BABYLON.PBRMaterial('cockpitDashMat', scene);
  dashMat.albedoColor = c3('#0f172a'); dashMat.roughness = 0.45; dashMat.metallic = 0.65;
  const hudGlassMat = new BABYLON.StandardMaterial('hudGlassMat', scene);
  hudGlassMat.disableLighting = true; hudGlassMat.emissiveColor = c3('#22d3ee'); hudGlassMat.alpha = 0.1; hudGlassMat.backFaceCulling = false;
  const mfdGreen = new BABYLON.StandardMaterial('mfdGreen', scene);
  mfdGreen.disableLighting = true; mfdGreen.emissiveColor = c3('#10b981');
  const mfdAmber = new BABYLON.StandardMaterial('mfdAmber', scene);
  mfdAmber.disableLighting = true; mfdAmber.emissiveColor = c3('#f59e0b');

  const glareShield = BABYLON.MeshBuilder.CreateBox('glareShield', { width: 1.55, height: 0.2, depth: 0.55 }, scene);
  glareShield.position.set(0, -0.52, -1.22); glareShield.material = dashMat; glareShield.parent = cockpitGroup;

  const mfdL = BABYLON.MeshBuilder.CreatePlane('mfdL', { width: 0.24, height: 0.12, sideOrientation: BABYLON.Mesh.DOUBLESIDE }, scene);
  mfdL.position.set(-0.36, -0.43, -0.94); mfdL.rotation.x = -0.32; mfdL.material = mfdGreen; mfdL.parent = cockpitGroup;
  const mfdR = BABYLON.MeshBuilder.CreatePlane('mfdR', { width: 0.24, height: 0.12, sideOrientation: BABYLON.Mesh.DOUBLESIDE }, scene);
  mfdR.position.set(0.36, -0.43, -0.94); mfdR.rotation.x = -0.32; mfdR.material = mfdAmber; mfdR.parent = cockpitGroup;

  const hudCombiner = BABYLON.MeshBuilder.CreatePlane('hudCombiner', { width: 0.36, height: 0.24, sideOrientation: BABYLON.Mesh.DOUBLESIDE }, scene);
  hudCombiner.position.set(0, -0.22, -1.12); hudCombiner.rotation.x = -0.35; hudCombiner.material = hudGlassMat; hudCombiner.parent = cockpitGroup;

  // Curved canopy bow built from 14 arc segments around top & sides
  const bowSegs = 14;
  for (let i = 0; i < bowSegs; i++) {
    const a = ((i + 0.5) / bowSegs) * Math.PI;
    const seg = BABYLON.MeshBuilder.CreateBox(`canopyBow_${i}`, { width: 0.21, height: 0.05, depth: 0.055 }, scene);
    seg.position.set(Math.cos(a) * 0.84, -0.28 + Math.sin(a) * 0.84, -1.04);
    seg.rotation.z = a - Math.PI / 2;
    seg.material = dashMat; seg.parent = cockpitGroup;
  }

  const sillL = BABYLON.MeshBuilder.CreateBox('sillL', { width: 0.05, height: 0.07, depth: 1.4 }, scene);
  sillL.position.set(-0.82, -0.34, -0.6); sillL.material = dashMat; sillL.parent = cockpitGroup;
  const sillR = sillL.clone('sillR'); sillR.position.x = 0.82; sillR.parent = cockpitGroup;

  // G-force swinging Lidl Air Freshener hanging from the top canopy bow!
  const freshenerPivot = new BABYLON.TransformNode('freshenerPivot', scene);
  freshenerPivot.position.set(0, 0.54, -1.04);
  freshenerPivot.parent = cockpitGroup;

  const cordMat = new BABYLON.StandardMaterial('cordMat', scene); cordMat.disableLighting = true; cordMat.emissiveColor = c3('#e2e8f0');
  const lidlBMat = new BABYLON.StandardMaterial('lidlBMat', scene); lidlBMat.disableLighting = true; lidlBMat.emissiveColor = c3('#0050aa');
  const lidlYMat = new BABYLON.StandardMaterial('lidlYMat', scene); lidlYMat.disableLighting = true; lidlYMat.emissiveColor = c3('#fff000');
  const lidlRMat = new BABYLON.StandardMaterial('lidlRMat', scene); lidlRMat.disableLighting = true; lidlRMat.emissiveColor = c3('#e60a14');

  const cord = BABYLON.MeshBuilder.CreateCylinder('cord', { diameter: 0.008, height: 0.14, tessellation: 4 }, scene);
  cord.position.y = -0.07; cord.material = cordMat; cord.parent = freshenerPivot;
  const lidlTag = BABYLON.MeshBuilder.CreateBox('lidlTag', { width: 0.11, height: 0.11, depth: 0.012 }, scene);
  lidlTag.position.y = -0.17; lidlTag.material = lidlBMat; lidlTag.parent = freshenerPivot;
  const lidlDot = BABYLON.MeshBuilder.CreateDisc('lidlDot', { radius: 0.038, tessellation: 12, sideOrientation: BABYLON.Mesh.DOUBLESIDE }, scene);
  lidlDot.position.set(0, -0.17, 0.008); lidlDot.material = lidlYMat; lidlDot.parent = freshenerPivot;
  const lidlRed = BABYLON.MeshBuilder.CreateBox('lidlRed', { width: 0.045, height: 0.014, depth: 0.015 }, scene);
  lidlRed.position.set(0, -0.17, 0.009); lidlRed.material = lidlRMat; lidlRed.parent = freshenerPivot;

  cockpitGroup.setEnabled(false);

  // =========================================================================
  // 5. Babylon TrailMesh Wingtip Condensation Trails
  // =========================================================================
  const trailMat = new BABYLON.StandardMaterial('wingTrailMat', scene);
  trailMat.disableLighting = true;
  trailMat.emissiveColor = new BABYLON.Color3(0.95, 0.98, 1.0);
  trailMat.alpha = 0.3;
  trailMat.backFaceCulling = false;

  const wingTipNodes = [0, 1].map((idx) => {
    const n = new BABYLON.TransformNode(`wingTip_${idx}`, scene);
    n.parent = root;
    n.position.copyFrom(AIRCRAFT_SPECS.jet.wingTips[idx]);
    return n;
  });

  const trails = wingTipNodes.map((tipNode, idx) => {
    const tm = new BABYLON.TrailMesh(`wingTrail_${idx}`, tipNode, scene, 0.075, 34, false);
    tm.material = trailMat;
    tm.isPickable = false;
    tm.isVisible = false;
    return { mesh: tm, started: false };
  });

  // =========================================================================
  // 6. Eject Pilot + Parachute Group
  // =========================================================================
  const parachuteGroup = new BABYLON.TransformNode('parachuteGroup', scene);
  const chuteMat = new BABYLON.PBRMaterial('chuteMat', scene);
  chuteMat.albedoColor = c3('#f97316'); chuteMat.roughness = 0.6; chuteMat.metallic = 0.05; chuteMat.backFaceCulling = false;
  const suitMat = new BABYLON.PBRMaterial('suitMat', scene);
  suitMat.albedoColor = c3('#1e293b'); suitMat.roughness = 0.7; suitMat.metallic = 0.05;
  const helmMat = new BABYLON.PBRMaterial('helmMat', scene);
  helmMat.albedoColor = c3('#f8fafc'); helmMat.roughness = 0.3; helmMat.metallic = 0.1;

  const chuteCanopy = BABYLON.MeshBuilder.CreateSphere('chuteCanopy', { diameter: 6.4, slice: 0.52, segments: 12, sideOrientation: BABYLON.Mesh.DOUBLESIDE }, scene);
  chuteCanopy.position.y = 4.2; chuteCanopy.material = chuteMat; chuteCanopy.parent = parachuteGroup;
  const pilotBody = BABYLON.MeshBuilder.CreateCapsule('pilotBody', { radius: 0.35, height: 1.5, tessellation: 8 }, scene);
  pilotBody.material = suitMat; pilotBody.parent = parachuteGroup;
  const pilotHelmet = BABYLON.MeshBuilder.CreateSphere('pilotHelmet', { diameter: 0.64, segments: 8 }, scene);
  pilotHelmet.position.y = 0.9; pilotHelmet.material = helmMat; pilotHelmet.parent = parachuteGroup;
  parachuteGroup.setEnabled(false);

  let currentId = 'jet';

  function setType(id) {
    if (!models[id]) return;
    currentId = id;
    Object.keys(models).forEach((k) => {
      models[k].setEnabled(k === id);
    });
    const spec = AIRCRAFT_SPECS[id];
    wingTipNodes[0].position.copyFrom(spec.wingTips[0]);
    wingTipNodes[1].position.copyFrom(spec.wingTips[1]);
    resetTrails();
  }

  function resetTrails() {
    trails.forEach((t) => {
      if (t.started) {
        t.mesh.stop();
        t.started = false;
      }
      t.mesh.reset();
      t.mesh.isVisible = false;
    });
  }

  function updateVisuals(dt, boosting, speed, visible, isCockpit, rollRad = 0) {
    root.setEnabled(visible && !isCockpit);
    cockpitGroup.setEnabled(visible && isCockpit);

    if (visible && isCockpit) {
      const spec = AIRCRAFT_SPECS[currentId];
      root.computeWorldMatrix(true);
      const eyeWorld = BABYLON.Vector3.TransformCoordinates(spec.cockpitOffset, root.getWorldMatrix());
      cockpitGroup.position.copyFrom(eyeWorld);
      if (root.rotationQuaternion) {
        cockpitGroup.rotationQuaternion.copyFrom(root.rotationQuaternion);
      }
      const targetSwing = Math.max(-0.75, Math.min(0.75, -rollRad * 0.55 + (boosting ? Math.sin(performance.now() * 0.03) * 0.08 : 0)));
      freshenerPivot.rotation.z += (targetSwing - freshenerPivot.rotation.z) * Math.min(1, dt * 9);
    }

    const props = propellers[currentId];
    if (props && props.length) {
      const spin = dt * (boosting ? 64 : 40);
      props.forEach((p, idx) => {
        p.rotation.z += idx % 2 === 0 ? spin : -spin;
      });
    }

    if (currentId === 'jet') {
      afterburners.forEach((ab) => {
        const scaleZ = boosting ? 1.65 + Math.random() * 0.5 : 0.48 + Math.random() * 0.14;
        const scaleXY = boosting ? 1.2 + Math.random() * 0.2 : 0.68;
        ab.pivot.scaling.set(scaleXY, scaleXY, scaleZ);
        ab.mat.emissiveColor = boosting ? c3('#ff5a00') : c3('#38bdf8');
      });
      if (afterburnerLight) afterburnerLight.intensity = boosting ? 12 : 2;

      if (machCone && machConeMat) {
        const machFactor = Math.max(0, Math.min(1, (speed - 165) / 40));
        machConeMat.alpha = machFactor * (0.34 + Math.random() * 0.1);
        const sc = 0.85 + machFactor * 0.35;
        machCone.scaling.set(sc, sc, sc);
      }
    }

    const showTrails = visible && !isCockpit;
    const gFactor = Math.min(1, Math.abs(rollRad) * 1.15);
    trailMat.alpha = boosting ? 0.72 : Math.min(0.62, 0.22 + gFactor * 0.42);
    trails.forEach((t) => {
      if (showTrails) {
        if (!t.started) {
          root.computeWorldMatrix(true);
          t.mesh.reset();
          t.mesh.start();
          t.started = true;
        }
        t.mesh.isVisible = true;
      } else {
        t.mesh.isVisible = false;
      }
    });
  }

  function createWreckageMeshes(origin, power) {
    const specs = currentId === 'heavy'
      ? [
        { w: 6.6, h: 0.35, d: 2.4, mat: heavyWhite },
        { w: 6.6, h: 0.35, d: 2.4, mat: heavyWhite },
        { w: 2.2, h: 2.2, d: 4.5, mat: heavyWhite },
        { w: 0.3, h: 3.0, d: 2.0, mat: navyPaint },
        { w: 1.0, h: 1.0, d: 2.4, mat: stealthDark },
      ]
      : currentId === 'prop'
        ? [
          { w: 4.4, h: 0.2, d: 1.5, mat: redPaint },
          { w: 4.4, h: 0.2, d: 1.5, mat: redPaint },
          { w: 1.1, h: 1.1, d: 2.8, mat: creamPaint },
          { w: 0.2, h: 1.5, d: 1.0, mat: redPaint },
          { w: 2.2, h: 0.18, d: 0.12, mat: stealthDark },
        ]
        : [
          { w: 3.6, h: 0.16, d: 2.2, mat: stealthTitanium },
          { w: 3.6, h: 0.16, d: 2.2, mat: stealthTitanium },
          { w: 1.2, h: 1.2, d: 3.2, mat: stealthTitanium },
          { w: 0.9, h: 0.9, d: 2.4, mat: stealthDark },
          { w: 0.15, h: 2.0, d: 1.5, mat: stealthDark },
          { w: 1.2, h: 0.4, d: 0.6, mat: redPaint },
        ];

    return specs.map((sp, i) => {
      const m = BABYLON.MeshBuilder.CreateBox(`wreck_${i}_${Date.now()}`, { width: sp.w, height: sp.h, depth: sp.d }, scene);
      m.material = sp.mat;
      m.position.set(
        origin.x + (Math.random() - 0.5) * 4,
        origin.y + (Math.random() - 0.5) * 2.5,
        origin.z + (Math.random() - 0.5) * 4
      );
      const theta = Math.random() * Math.PI * 2;
      const spd = 18 + Math.random() * 32 * power;
      return {
        mesh: m,
        vel: new BABYLON.Vector3(Math.cos(theta) * spd, 15 + Math.random() * 24, Math.sin(theta) * spd),
        angVel: new BABYLON.Vector3((Math.random() - 0.5) * 11, (Math.random() - 0.5) * 11, (Math.random() - 0.5) * 11),
      };
    });
  }

  return {
    root,
    cockpitGroup,
    parachuteGroup,
    getSpec: () => AIRCRAFT_SPECS[currentId],
    getType: () => currentId,
    createWreckageMeshes,
    setType,
    resetTrails,
    updateVisuals,
  };
}
