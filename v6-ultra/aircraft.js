import * as BABYLON from '@babylonjs/core';
import { createAerospacePanelBump } from './pbr.js?v=22';

export const AIRCRAFT_SPECS = {
  jet: {
    id: 'jet',
    cruiseSpeed: 68,
    boostSpeed: 152, // Mach 1+ capable on boost!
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

// Create tapered fuselage along -Z (nose at -Z, tail at +Z)
function createLatheFuselage(name, profilePoints, scene, tessellation = 18) {
  const shape = profilePoints.map(([r, y]) => new BABYLON.Vector3(r, y, 0));
  const mesh = BABYLON.MeshBuilder.CreateLathe(name, { shape, tessellation, sideOrientation: BABYLON.Mesh.DOUBLESIDE }, scene);
  // Rotate +Y -> -Z so nose points forward along -Z!
  mesh.rotation.x = -Math.PI / 2;
  mesh.bakeCurrentTransformIntoVertices();
  return mesh;
}

export function createAircraftManager(scene) {
  const root = new BABYLON.TransformNode('aircraftRoot', scene);
  root.rotationQuaternion = BABYLON.Quaternion.Identity();

  const models = {};
  const propellers = { prop: [], jet: [], heavy: [] };
  const afterburners = [];
  let afterburnerLight = null;
  let machCone = null;
  let machConeMat = null;
  const wreckageTemplates = {};
  const reflectionMeshes = [];

  const panelBump = createAerospacePanelBump(scene);

  const makePBR = (name, hex, rough, metal, cc = 0.85, useBump = false, envInt = 1.6) => {
    const m = new BABYLON.PBRMaterial(name, scene);
    m.albedoColor = BABYLON.Color3.FromHexString(hex);
    m.roughness = rough;
    m.metallic = metal;
    m.environmentIntensity = envInt;
    if (cc > 0) {
      m.clearCoat.isEnabled = true;
      m.clearCoat.intensity = cc;
      m.clearCoat.roughness = 0.08;
    }
    if (useBump) {
      m.bumpTexture = panelBump;
      m.bumpTexture.level = 0.55;
    }
    return m;
  };

  const redPaint = makePBR('acRed', '#d92d20', 0.16, 0.28, 1.0, true, 1.75);
  const creamPaint = makePBR('acCream', '#f8f3eb', 0.20, 0.14, 0.95, true, 1.5);
  const stealthTitanium = makePBR('acTitanium', '#73859c', 0.22, 0.88, 0.72, true, 2.2);
  const stealthDark = makePBR('acDark', '#334154', 0.26, 0.84, 0.55, true, 1.85);
  const goldCanopy = makePBR('acGoldCanopy', '#fde68a', 0.05, 0.55, 1.0, false, 2.6);
  const glassCanopy = makePBR('acGlassCanopy', '#bae6fd', 0.05, 0.20, 1.0, false, 2.3);
  glassCanopy.alpha = 0.78;
  const heavyWhite = makePBR('acHeavyWhite', '#e6ecf2', 0.28, 0.35, 0.8, true, 1.35);
  const navyPaint = makePBR('acNavy', '#1d4ed8', 0.22, 0.32, 0.95, false, 1.4);

  const navRedMat = new BABYLON.StandardMaterial('navRedMat', scene);
  navRedMat.emissiveColor = new BABYLON.Color3(2.4, 0.18, 0.12);
  navRedMat.disableLighting = true;

  const navGreenMat = new BABYLON.StandardMaterial('navGreenMat', scene);
  navGreenMat.emissiveColor = new BABYLON.Color3(0.15, 2.4, 0.32);
  navGreenMat.disableLighting = true;

  function makePropeller(name, scale = 1) {
    const g = new BABYLON.TransformNode(name, scene);
    const b1 = BABYLON.MeshBuilder.CreateBox(`${name}_b1`, { width: 2.4 * scale, height: 0.16 * scale, depth: 0.05 }, scene);
    b1.material = stealthDark; b1.parent = g;
    const b2 = BABYLON.MeshBuilder.CreateBox(`${name}_b2`, { width: 0.16 * scale, height: 2.4 * scale, depth: 0.05 }, scene);
    b2.material = stealthDark; b2.parent = g;
    const spinner = BABYLON.MeshBuilder.CreateCylinder(`${name}_sp`, { diameterTop: 0, diameterBottom: 0.52 * scale, height: 0.55 * scale, tessellation: 12 }, scene);
    spinner.rotation.x = -Math.PI / 2; spinner.position.z = -0.15 * scale;
    spinner.material = redPaint; spinner.parent = g;
    const blurMat = new BABYLON.StandardMaterial(`${name}_blurMat`, scene);
    blurMat.diffuseColor = BABYLON.Color3.FromHexString('#1e293b');
    blurMat.alpha = 0.16; blurMat.backFaceCulling = false;
    const blur = BABYLON.MeshBuilder.CreateDisc(`${name}_blur`, { radius: 1.18 * scale, tessellation: 20 }, scene);
    blur.material = blurMat; blur.parent = g;
    return g;
  }

  // =========================================================================
  // 1. SCULPTED F-22 STEALTH FIGHTER JET (Default Hero Aircraft!)
  // =========================================================================
  {
    const g = new BABYLON.TransformNode('acModel_jet', scene);
    g.parent = root;

    const fuse = createLatheFuselage('jetFuse', [
      [0.01, 5.8], [0.24, 4.7], [0.52, 3.2], [0.78, 1.4],
      [0.92, -0.6], [0.86, -2.5], [0.62, -3.7], [0.01, -3.75],
    ], scene, 18);
    fuse.scaling.set(1.28, 0.72, 1.0);
    fuse.material = stealthTitanium; fuse.parent = g;
    reflectionMeshes.push(fuse);

    const canopy = BABYLON.MeshBuilder.CreateCapsule('jetCanopy', { radius: 0.42, height: 2.35, tessellation: 14 }, scene);
    canopy.rotation.x = Math.PI / 2;
    canopy.scaling.set(1.0, 1.0, 0.78);
    canopy.position.set(0, 0.52, -1.75);
    canopy.material = goldCanopy; canopy.parent = g;
    reflectionMeshes.push(canopy);

    // Swept diamond stealth delta wings (center chord + swept left/right panels)
    const wingCenter = BABYLON.MeshBuilder.CreateBox('jetWingCenter', { width: 2.8, height: 0.16, depth: 3.5 }, scene);
    wingCenter.position.set(0, 0.02, 0.35);
    wingCenter.material = stealthTitanium; wingCenter.parent = g;
    reflectionMeshes.push(wingCenter);

    for (const side of [-1, 1]) {
      const wMain = BABYLON.MeshBuilder.CreateBox(`jetWing_${side}`, { width: 4.2, height: 0.14, depth: 2.0 }, scene);
      wMain.position.set(side * 2.55, 0.02, 0.85);
      wMain.rotation.y = side * -0.46;
      wMain.material = stealthTitanium; wMain.parent = g;
      reflectionMeshes.push(wMain);

      const stripe = BABYLON.MeshBuilder.CreateBox(`jetStripe_${side}`, { width: 1.15, height: 0.18, depth: 0.42 }, scene);
      stripe.position.set(side * 2.9, 0.02, 1.15);
      stripe.material = redPaint; stripe.parent = g;

      // Twin canted stealth vertical V-tail fins
      const fin = BABYLON.MeshBuilder.CreateBox(`jetFin_${side}`, { width: 0.12, height: 1.95, depth: 1.55 }, scene);
      fin.position.set(side * 0.92, 0.92, 2.75);
      fin.rotation.z = side * -0.34;
      fin.rotation.x = -0.22;
      fin.material = stealthDark; fin.parent = g;
      reflectionMeshes.push(fin);
    }

    const tailH = BABYLON.MeshBuilder.CreateBox('jetTailH', { width: 4.1, height: 0.1, depth: 1.15 }, scene);
    tailH.position.set(0, 0.02, 3.05);
    tailH.material = stealthDark; tailH.parent = g;

    // Twin afterburner vectoring nozzles + HDR glowing plumes
    [-0.46, 0.46].forEach((nx, i) => {
      const noz = BABYLON.MeshBuilder.CreateCylinder(`jetNoz_${i}`, { diameterTop: 0.72, diameterBottom: 0.64, height: 0.85, tessellation: 12 }, scene);
      noz.rotation.x = Math.PI / 2; noz.position.set(nx, 0.0, 3.65);
      noz.material = stealthDark; noz.parent = g;

      const abPivot = new BABYLON.TransformNode(`jetAbPivot_${i}`, scene);
      abPivot.position.set(nx, 0.0, 3.9);
      abPivot.parent = g;

      const abMat = new BABYLON.StandardMaterial(`jetAbMat_${i}`, scene);
      abMat.emissiveColor = new BABYLON.Color3(2.2, 0.85, 0.12);
      abMat.disableLighting = true;
      abMat.alpha = 0.9;

      const abOuter = BABYLON.MeshBuilder.CreateCylinder(`jetAb_${i}`, { diameterTop: 0.04, diameterBottom: 0.68, height: 3.8, tessellation: 12 }, scene);
      abOuter.rotation.x = Math.PI / 2; abOuter.position.z = 1.9;
      abOuter.material = abMat; abOuter.parent = abPivot;

      const coreMat = new BABYLON.StandardMaterial(`jetAbCoreMat_${i}`, scene);
      coreMat.emissiveColor = new BABYLON.Color3(1.4, 2.2, 3.0);
      coreMat.disableLighting = true;
      coreMat.alpha = 0.95;

      const core = BABYLON.MeshBuilder.CreateCylinder(`jetAbCore_${i}`, { diameterTop: 0.02, diameterBottom: 0.36, height: 2.2, tessellation: 10 }, scene);
      core.rotation.x = Math.PI / 2; core.position.z = 1.05;
      core.material = coreMat; core.parent = abPivot;

      afterburners.push({ pivot: abPivot, mat: abMat });
    });

    afterburnerLight = new BABYLON.PointLight('afterburnerLight', new BABYLON.Vector3(0, 0, 4.8), scene);
    afterburnerLight.diffuse = BABYLON.Color3.FromHexString('#ff7b1a');
    afterburnerLight.intensity = 0;
    afterburnerLight.range = 24;
    afterburnerLight.parent = g;

    // Prandtl-Glauert Mach 1 Sonic Boom Vapor Cone!
    machConeMat = new BABYLON.StandardMaterial('machConeMat', scene);
    machConeMat.emissiveColor = BABYLON.Color3.FromHexString('#f0f9ff');
    machConeMat.disableLighting = true;
    machConeMat.alpha = 0.0;
    machConeMat.backFaceCulling = false;
    machConeMat.disableDepthWrite = true;
    machCone = BABYLON.MeshBuilder.CreateCylinder('machCone', { diameterTop: 0.4, diameterBottom: 9.2, height: 5.2, tessellation: 24, sideOrientation: BABYLON.Mesh.DOUBLESIDE }, scene);
    machCone.rotation.x = -Math.PI / 2;
    machCone.position.set(0, 0, 0.9);
    machCone.material = machConeMat;
    machCone.parent = g;

    const navL = BABYLON.MeshBuilder.CreateSphere('jetNavL', { diameter: 0.26, segments: 6 }, scene);
    navL.position.set(-4.65, 0.0, 1.85); navL.material = navRedMat; navL.parent = g;
    const navR = BABYLON.MeshBuilder.CreateSphere('jetNavR', { diameter: 0.26, segments: 6 }, scene);
    navR.position.set(4.65, 0.0, 1.85); navR.material = navGreenMat; navR.parent = g;

    models.jet = g;
    wreckageTemplates.jet = [
      { kind: 'box', dims: [3.6, 0.16, 2.2], mat: stealthTitanium },
      { kind: 'box', dims: [3.6, 0.16, 2.2], mat: stealthTitanium },
      { kind: 'cyl', dims: [1.1, 1.4, 3.2], mat: stealthTitanium },
      { kind: 'cyl', dims: [0.1, 1.0, 2.4], mat: stealthDark },
      { kind: 'box', dims: [0.15, 2.0, 1.5], mat: stealthDark },
      { kind: 'box', dims: [1.2, 0.4, 0.6], mat: redPaint },
    ];
  }

  // =========================================================================
  // 2. SCULPTED AEROBATIC PROP PLANE
  // =========================================================================
  {
    const g = new BABYLON.TransformNode('acModel_prop', scene);
    g.parent = root;

    const fuse = createLatheFuselage('propFuse', [
      [0.01, 3.55], [0.48, 3.3], [0.64, 2.4], [0.68, 0.8], [0.54, -1.0], [0.24, -2.75], [0.01, -2.9],
    ], scene, 16);
    fuse.material = creamPaint; fuse.parent = g;

    const cowl = BABYLON.MeshBuilder.CreateCylinder('propCowl', { diameterTop: 0.92, diameterBottom: 1.28, height: 1.15, tessellation: 16 }, scene);
    cowl.rotation.x = Math.PI / 2; cowl.position.z = -2.85; cowl.material = redPaint; cowl.parent = g;

    const canopy = BABYLON.MeshBuilder.CreateCapsule('propCanopy', { radius: 0.42, height: 1.8, tessellation: 12 }, scene);
    canopy.rotation.x = Math.PI / 2; canopy.position.set(0, 0.58, -0.2); canopy.material = glassCanopy; canopy.parent = g;

    const wing = BABYLON.MeshBuilder.CreateBox('propWing', { width: 9.4, height: 0.18, depth: 1.55 }, scene);
    wing.position.set(0, 0.04, -0.5); wing.material = redPaint; wing.parent = g;
    for (const side of [-1, 1]) {
      const st = BABYLON.MeshBuilder.CreateBox(`propSt_${side}`, { width: 1.3, height: 0.21, depth: 1.58 }, scene);
      st.position.set(side * 3.0, 0.04, -0.5); st.material = creamPaint; st.parent = g;
    }

    const tailH = BABYLON.MeshBuilder.CreateBox('propTH', { width: 3.4, height: 0.13, depth: 0.9 }, scene);
    tailH.position.set(0, 0.12, 2.45); tailH.material = redPaint; tailH.parent = g;
    const tailV = BABYLON.MeshBuilder.CreateBox('propTV', { width: 0.15, height: 1.65, depth: 1.1 }, scene);
    tailV.position.set(0, 0.88, 2.4); tailV.material = redPaint; tailV.parent = g;

    const prop = makePropeller('propSpin', 1.05);
    prop.position.set(0, 0, -3.55); prop.parent = g;
    propellers.prop.push(prop);

    const navL = BABYLON.MeshBuilder.CreateSphere('propNavL', { diameter: 0.28, segments: 6 }, scene);
    navL.position.set(-4.72, 0.04, -0.5); navL.material = navRedMat; navL.parent = g;
    const navR = BABYLON.MeshBuilder.CreateSphere('propNavR', { diameter: 0.28, segments: 6 }, scene);
    navR.position.set(4.72, 0.04, -0.5); navR.material = navGreenMat; navR.parent = g;

    g.setEnabled(false);
    models.prop = g;
    wreckageTemplates.prop = [
      { kind: 'box', dims: [4.4, 0.2, 1.5], mat: redPaint },
      { kind: 'box', dims: [4.4, 0.2, 1.5], mat: redPaint },
      { kind: 'cyl', dims: [1.1, 1.3, 2.8], mat: creamPaint },
      { kind: 'box', dims: [0.2, 1.5, 1.0], mat: redPaint },
      { kind: 'box', dims: [2.2, 0.18, 0.12], mat: stealthDark },
    ];
  }

  // =========================================================================
  // 3. HEAVY TWIN-PROP CARGO / BOMBER
  // =========================================================================
  {
    const g = new BABYLON.TransformNode('acModel_heavy', scene);
    g.parent = root;

    const fuse = createLatheFuselage('heavyFuse', [
      [0.01, 5.8], [0.85, 5.1], [1.22, 3.8], [1.3, 0.5], [1.22, -2.5], [0.65, -4.8], [0.01, -5.2],
    ], scene, 16);
    fuse.material = heavyWhite; fuse.parent = g;

    const cockpit = BABYLON.MeshBuilder.CreateBox('heavyCockpit', { width: 1.7, height: 0.72, depth: 1.5 }, scene);
    cockpit.position.set(0, 0.92, -3.9); cockpit.material = glassCanopy; cockpit.parent = g;

    const wing = BABYLON.MeshBuilder.CreateBox('heavyWing', { width: 16.4, height: 0.34, depth: 2.5 }, scene);
    wing.position.set(0, 0.65, -0.5); wing.material = heavyWhite; wing.parent = g;
    for (const side of [-1, 1]) {
      const tip = BABYLON.MeshBuilder.CreateBox(`heavyTip_${side}`, { width: 1.6, height: 0.36, depth: 2.52 }, scene);
      tip.position.set(side * 7.4, 0.65, -0.5); tip.material = redPaint; tip.parent = g;

      const nac = BABYLON.MeshBuilder.CreateCylinder(`heavyNac_${side}`, { diameterTop: 1.08, diameterBottom: 1.16, height: 2.7, tessellation: 12 }, scene);
      nac.rotation.x = Math.PI / 2; nac.position.set(side * 3.8, 0.32, -1.6); nac.material = stealthDark; nac.parent = g;
      const pr = makePropeller(`heavyProp_${side}`, 1.3);
      pr.position.set(side * 3.8, 0.32, -3.05); pr.parent = g;
      propellers.heavy.push(pr);
    }

    const tailH = BABYLON.MeshBuilder.CreateBox('heavyTH', { width: 6.0, height: 0.22, depth: 1.45 }, scene);
    tailH.position.set(0, 0.65, 4.4); tailH.material = navyPaint; tailH.parent = g;
    const tailV = BABYLON.MeshBuilder.CreateBox('heavyTV', { width: 0.28, height: 3.3, depth: 2.2 }, scene);
    tailV.position.set(0, 2.2, 4.2); tailV.material = navyPaint; tailV.parent = g;

    g.setEnabled(false);
    models.heavy = g;
    wreckageTemplates.heavy = [
      { kind: 'box', dims: [6.6, 0.35, 2.4], mat: heavyWhite },
      { kind: 'box', dims: [6.6, 0.35, 2.4], mat: heavyWhite },
      { kind: 'cyl', dims: [2.2, 2.4, 4.5], mat: heavyWhite },
      { kind: 'box', dims: [0.3, 3.0, 2.0], mat: navyPaint },
      { kind: 'cyl', dims: [1.0, 1.0, 2.4], mat: stealthDark },
      { kind: 'cyl', dims: [1.0, 1.0, 2.4], mat: stealthDark },
    ];
  }

  // =========================================================================
  // 3D FIGHTER COCKPIT INTERIOR (w/ Swinging Lidl Bornholm Air Freshener!)
  // =========================================================================
  const cockpitGroup = new BABYLON.TransformNode('cockpitInterior', scene);
  cockpitGroup.rotationQuaternion = BABYLON.Quaternion.Identity();

  const dashMat = makePBR('cpDash', '#0f172a', 0.45, 0.65, 0.3, false, 1.0);
  const hudGlassMat = new BABYLON.StandardMaterial('cpHudGlass', scene);
  hudGlassMat.emissiveColor = BABYLON.Color3.FromHexString('#22d3ee');
  hudGlassMat.disableLighting = true;
  hudGlassMat.alpha = 0.09;
  hudGlassMat.backFaceCulling = false;
  hudGlassMat.disableDepthWrite = true;

  const mfdGreen = new BABYLON.StandardMaterial('cpMfdG', scene);
  mfdGreen.emissiveColor = BABYLON.Color3.FromHexString('#10b981'); mfdGreen.disableLighting = true;
  const mfdAmber = new BABYLON.StandardMaterial('cpMfdA', scene);
  mfdAmber.emissiveColor = BABYLON.Color3.FromHexString('#f59e0b'); mfdAmber.disableLighting = true;

  const glareShield = BABYLON.MeshBuilder.CreateBox('cpGlare', { width: 1.55, height: 0.2, depth: 0.55 }, scene);
  glareShield.position.set(0, -0.52, -1.22); glareShield.material = dashMat; glareShield.parent = cockpitGroup;

  const mfdL = BABYLON.MeshBuilder.CreatePlane('cpMfdL', { width: 0.24, height: 0.12, sideOrientation: BABYLON.Mesh.DOUBLESIDE }, scene);
  mfdL.position.set(-0.36, -0.43, -0.94); mfdL.rotation.x = -0.32; mfdL.material = mfdGreen; mfdL.parent = cockpitGroup;

  const mfdR = BABYLON.MeshBuilder.CreatePlane('cpMfdR', { width: 0.24, height: 0.12, sideOrientation: BABYLON.Mesh.DOUBLESIDE }, scene);
  mfdR.position.set(0.36, -0.43, -0.94); mfdR.rotation.x = -0.32; mfdR.material = mfdAmber; mfdR.parent = cockpitGroup;

  const hudCombiner = BABYLON.MeshBuilder.CreatePlane('cpHudComb', { width: 0.36, height: 0.24, sideOrientation: BABYLON.Mesh.DOUBLESIDE }, scene);
  hudCombiner.position.set(0, -0.22, -1.12); hudCombiner.rotation.x = -0.35; hudCombiner.material = hudGlassMat; hudCombiner.parent = cockpitGroup;

  // Curved Fighter Canopy Arch Bow
  const bowPts = [];
  for (let i = 0; i <= 20; i++) {
    const a = (i / 20) * Math.PI;
    bowPts.push(new BABYLON.Vector3(Math.cos(a) * 0.84, Math.sin(a) * 0.84, 0));
  }
  const canopyBow = BABYLON.MeshBuilder.CreateTube('cpCanopyBow', { path: bowPts, radius: 0.028, tessellation: 8 }, scene);
  canopyBow.position.set(0, -0.28, -1.04); canopyBow.material = dashMat; canopyBow.parent = cockpitGroup;

  for (const side of [-1, 1]) {
    const sill = BABYLON.MeshBuilder.CreateBox(`cpSill_${side}`, { width: 0.05, height: 0.07, depth: 1.4 }, scene);
    sill.position.set(side * 0.82, -0.34, -0.6); sill.material = dashMat; sill.parent = cockpitGroup;
  }

  // Swinging Lidl Bornholm Air Freshener hanging cleanly inside top canopy bow!
  const freshenerPivot = new BABYLON.TransformNode('lidlFreshenerPivot', scene);
  freshenerPivot.position.set(0, 0.54, -1.04);
  freshenerPivot.parent = cockpitGroup;

  const makeBasic = (name, hex) => {
    const m = new BABYLON.StandardMaterial(name, scene);
    m.emissiveColor = BABYLON.Color3.FromHexString(hex);
    m.disableLighting = true;
    m.backFaceCulling = false;
    return m;
  };
  const cord = BABYLON.MeshBuilder.CreateCylinder('lidlCord', { diameter: 0.008, height: 0.14, tessellation: 4 }, scene);
  cord.position.y = -0.07; cord.material = makeBasic('lCordM', '#e2e8f0'); cord.parent = freshenerPivot;
  const lidlTag = BABYLON.MeshBuilder.CreateBox('lidlTag', { width: 0.11, height: 0.11, depth: 0.012 }, scene);
  lidlTag.position.y = -0.17; lidlTag.material = makeBasic('lBlueM', '#0050aa'); lidlTag.parent = freshenerPivot;
  const lidlDot = BABYLON.MeshBuilder.CreateDisc('lidlDot', { radius: 0.038, tessellation: 12 }, scene);
  lidlDot.position.set(0, -0.17, 0.008); lidlDot.material = makeBasic('lYelM', '#fff000'); lidlDot.parent = freshenerPivot;
  const lidlRed = BABYLON.MeshBuilder.CreateBox('lidlRed', { width: 0.045, height: 0.014, depth: 0.015 }, scene);
  lidlRed.position.set(0, -0.17, 0.009); lidlRed.material = makeBasic('lRedM', '#e60a14'); lidlRed.parent = freshenerPivot;

  cockpitGroup.setEnabled(false);

  // =========================================================================
  // Wingtip Vapor Ribbons
  // =========================================================================
  const TRAIL_LEN = 32;
  const trails = [0, 1].map((idx) => {
    const pts = Array.from({ length: TRAIL_LEN }, () => new BABYLON.Vector3(0, -500, 0));
    const line = BABYLON.MeshBuilder.CreateLines(`wingTrail_${idx}`, { points: pts, updatable: true }, scene);
    line.color = new BABYLON.Color3(1, 1, 1);
    line.alpha = 0.45;
    line.isPickable = false;
    line.setEnabled(false);
    return { line, pts, initialized: false };
  });

  // =========================================================================
  // Eject Pilot + Parachute Group (GTA Eject-and-Watch Mode!)
  // =========================================================================
  const parachuteGroup = new BABYLON.TransformNode('ejectParachute', scene);
  const chuteMat = makePBR('chuteMat', '#f97316', 0.6, 0.05, 0, false, 0.8);
  chuteMat.backFaceCulling = false;
  const chuteCanopy = BABYLON.MeshBuilder.CreateSphere('chuteCanopy', { diameter: 6.4, slice: 0.55, segments: 12, sideOrientation: BABYLON.Mesh.DOUBLESIDE }, scene);
  chuteCanopy.position.y = 4.2; chuteCanopy.material = chuteMat; chuteCanopy.parent = parachuteGroup;
  const pilotBody = BABYLON.MeshBuilder.CreateCapsule('pilotBody', { radius: 0.35, height: 1.5 }, scene);
  pilotBody.material = dashMat; pilotBody.parent = parachuteGroup;
  const pilotHelmet = BABYLON.MeshBuilder.CreateSphere('pilotHelmet', { diameter: 0.64, segments: 8 }, scene);
  pilotHelmet.position.y = 0.85; pilotHelmet.material = heavyWhite; pilotHelmet.parent = parachuteGroup;
  parachuteGroup.setEnabled(false);

  let currentId = 'jet';

  function setType(id) {
    if (!models[id]) return;
    currentId = id;
    Object.keys(models).forEach((k) => models[k].setEnabled(k === id));
    resetTrails();
  }

  function resetTrails() {
    trails.forEach((t) => {
      t.initialized = false;
      t.line.setEnabled(false);
    });
  }

  function getWorldPoint(localVec) {
    root.computeWorldMatrix(true);
    return BABYLON.Vector3.TransformCoordinates(localVec, root.getWorldMatrix());
  }

  function updateVisuals(dt, boosting, speed, visible, isCockpit, rollRad = 0) {
    root.setEnabled(visible && !isCockpit);
    cockpitGroup.setEnabled(visible && isCockpit);

    if (visible && isCockpit) {
      const spec = AIRCRAFT_SPECS[currentId];
      const eyeWorld = getWorldPoint(spec.cockpitOffset);
      cockpitGroup.position.copyFrom(eyeWorld);
      cockpitGroup.rotationQuaternion.copyFrom(root.rotationQuaternion);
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
      afterburners.forEach(({ pivot, mat }) => {
        const scaleZ = boosting ? 1.65 + Math.random() * 0.5 : 0.48 + Math.random() * 0.14;
        const scaleXY = boosting ? 1.2 + Math.random() * 0.2 : 0.68;
        pivot.scaling.set(scaleXY, scaleXY, scaleZ);
        if (boosting) mat.emissiveColor.set(2.4, 0.88, 0.12);
        else mat.emissiveColor.set(0.42, 1.35, 2.2);
      });
      afterburnerLight.intensity = boosting ? 180 : 28;

      if (machCone && machConeMat) {
        const machFactor = Math.max(0, Math.min(1, (speed - 165) / 40));
        machConeMat.alpha = machFactor * (0.34 + Math.random() * 0.1);
        machCone.scaling.setAll(0.85 + machFactor * 0.35);
      }
    }

    const spec = AIRCRAFT_SPECS[currentId];
    if (!visible || isCockpit) {
      trails.forEach((t) => t.line.setEnabled(false));
      return;
    }

    root.computeWorldMatrix(true);
    const wm = root.getWorldMatrix();
    trails.forEach((t, idx) => {
      const tipWorld = BABYLON.Vector3.TransformCoordinates(spec.wingTips[idx], wm);
      if (!t.initialized) {
        for (let i = 0; i < TRAIL_LEN; i++) t.pts[i].copyFrom(tipWorld);
        t.initialized = true;
      } else {
        for (let i = TRAIL_LEN - 1; i > 0; i--) t.pts[i].copyFrom(t.pts[i - 1]);
        t.pts[0].copyFrom(tipWorld);
      }
      BABYLON.MeshBuilder.CreateLines(null, { points: t.pts, instance: t.line });
      t.line.setEnabled(true);
      const gFactor = Math.min(1, Math.abs(rollRad) * 1.15);
      t.line.alpha = boosting ? 0.78 : Math.min(0.68, 0.22 + gFactor * 0.45);
    });
  }

  function registerShadows(gfx) {
    Object.values(models).forEach((m) => gfx.registerShadowCaster(m, true));
  }

  function getReflectionMeshes() {
    return root.getChildMeshes(false);
  }

  return {
    root,
    cockpitGroup,
    parachuteGroup,
    getSpec: () => AIRCRAFT_SPECS[currentId],
    getType: () => currentId,
    getWreckageParts: () => wreckageTemplates[currentId],
    getWorldPoint,
    setType,
    resetTrails,
    updateVisuals,
    registerShadows,
    getReflectionMeshes,
  };
}
