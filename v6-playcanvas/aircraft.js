import * as pc from 'playcanvas';
import {
  clamp,
  hexColor,
  RAD2DEG,
  createAerospacePanelMaps,
  makeStandardMat,
  makeMeshEntity,
  createBoxMesh,
  createSphereMesh,
  createCylinderMesh,
  createConeMesh,
  createQuadMesh,
  createTorusMesh,
  createCapsuleMesh,
  createLatheFuselageMesh,
  createExtrudedPolyMesh,
} from './pbr.js?v=22';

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
    cockpitOffset: new pc.Vec3(0, 0.85, -1.9),
    wingTips: [new pc.Vec3(-4.8, -0.02, 1.5), new pc.Vec3(4.8, -0.02, 1.5)],
    missileMounts: [new pc.Vec3(-2.6, -0.35, 0.3), new pc.Vec3(2.6, -0.35, 0.3)],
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
    cockpitOffset: new pc.Vec3(0, 0.9, -0.7),
    wingTips: [new pc.Vec3(-4.7, 0.1, -0.45), new pc.Vec3(4.7, 0.1, -0.45)],
    missileMounts: [new pc.Vec3(-2.2, -0.25, -0.4), new pc.Vec3(2.2, -0.25, -0.4)],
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
    cockpitOffset: new pc.Vec3(0, 1.35, -3.8),
    wingTips: [new pc.Vec3(-8.2, 0.6, -0.4), new pc.Vec3(8.2, 0.6, -0.4)],
    missileMounts: [new pc.Vec3(-4.5, -0.1, -0.6), new pc.Vec3(4.5, -0.1, -0.6)],
  },
};

export function createAircraftManager(app) {
  const device = app.graphicsDevice;
  const root = new pc.Entity('AircraftRoot');
  app.root.addChild(root);

  const models = {};
  const propellers = { prop: [], jet: [], heavy: [] };
  const afterburners = [];
  let afterburnerLight = null;
  let machCone = null;
  let machConeMat = null;
  const wreckageTemplates = {};

  // Procedural 512x512 Aerospace Panel-Line & Rivet Normal + Gloss Maps
  const panelMaps = createAerospacePanelMaps(device);
  const unitBox = createBoxMesh(device, 1, 1, 1);

  const redPaint = makeStandardMat({
    color: 0xd92d20,
    roughness: 0.18,
    metalness: 0.28,
    normalMap: panelMaps.normalMap,
    glossMap: panelMaps.glossMap,
    bumpiness: 0.45,
    clearCoat: 1.0,
    clearCoatGloss: 0.94,
    tiling: [2, 2],
  });
  const creamPaint = makeStandardMat({
    color: 0xf8f3eb,
    roughness: 0.22,
    metalness: 0.14,
    normalMap: panelMaps.normalMap,
    glossMap: panelMaps.glossMap,
    bumpiness: 0.35,
    clearCoat: 0.95,
    clearCoatGloss: 0.92,
    tiling: [2, 2],
  });
  const stealthTitanium = makeStandardMat({
    color: 0x73859c,
    roughness: 0.24,
    metalness: 0.86,
    normalMap: panelMaps.normalMap,
    glossMap: panelMaps.glossMap,
    bumpiness: 0.75,
    clearCoat: 0.72,
    clearCoatGloss: 0.86,
    tiling: [2, 2],
  });
  const stealthDark = makeStandardMat({
    color: 0x334154,
    roughness: 0.28,
    metalness: 0.82,
    normalMap: panelMaps.normalMap,
    glossMap: panelMaps.glossMap,
    bumpiness: 0.65,
    clearCoat: 0.55,
    clearCoatGloss: 0.84,
    tiling: [2, 2],
  });
  const goldCanopy = makeStandardMat({
    color: 0xfde68a,
    roughness: 0.06,
    metalness: 0.55,
    clearCoat: 1.0,
    clearCoatGloss: 0.98,
  });
  const glassCanopy = makeStandardMat({
    color: 0xbae6fd,
    roughness: 0.08,
    metalness: 0.22,
    clearCoat: 1.0,
    clearCoatGloss: 0.96,
    opacity: 0.78,
    blendType: pc.BLEND_NORMAL,
  });
  const heavyWhite = makeStandardMat({
    color: 0xe6ecf2,
    roughness: 0.28,
    metalness: 0.35,
    normalMap: panelMaps.normalMap,
    bumpiness: 0.3,
    clearCoat: 0.8,
    tiling: [2, 2],
  });
  const navyPaint = makeStandardMat({
    color: 0x1d4ed8,
    roughness: 0.22,
    metalness: 0.32,
    clearCoat: 0.95,
  });
  const navRedMat = makeStandardMat({ color: 0xef4444, emissive: 0xff2222, emissiveIntensity: 4.5, useLighting: false });
  const navGreenMat = makeStandardMat({ color: 0x22c55e, emissive: 0x22ff55, emissiveIntensity: 4.5, useLighting: false });
  const navSphereMesh = createSphereMesh(device, 0.13, 6, 6);

  function makePropeller(scale = 1) {
    const g = new pc.Entity('Propeller');
    makeMeshEntity('Blade1', unitBox, stealthDark, { parent: g, scale: [2.4 * scale, 0.16 * scale, 0.05] });
    makeMeshEntity('Blade2', unitBox, stealthDark, { parent: g, scale: [0.16 * scale, 2.4 * scale, 0.05] });
    makeMeshEntity('Spinner', createConeMesh(device, 0.26 * scale, 0.55 * scale, 10), redPaint, {
      parent: g, pos: [0, 0, -0.15 * scale], rot: [-90, 0, 0],
    });
    const blurMat = makeStandardMat({
      color: 0x1e293b, opacity: 0.16, blendType: pc.BLEND_NORMAL, depthWrite: false, useLighting: false, cull: pc.CULLFACE_NONE,
    });
    makeMeshEntity('PropBlur', createCylinderMesh(device, 1.15 * scale, 1.15 * scale, 0.02, 16), blurMat, {
      parent: g, rot: [90, 0, 0],
    });
    return g;
  }

  // =========================================================================
  // 1. SCULPTED F-22 / F-35 STEALTH FIGHTER JET (Default Hero Aircraft)
  // =========================================================================
  {
    const g = new pc.Entity('F22Stealth');
    root.addChild(g);

    const fuseMesh = createLatheFuselageMesh(device, [
      [0.01, 5.8],
      [0.24, 4.7],
      [0.52, 3.2],
      [0.78, 1.4],
      [0.92, -0.6],
      [0.86, -2.5],
      [0.62, -3.7],
      [0.01, -3.75],
    ], 18, 1.28, 0.72);
    makeMeshEntity('JetFuse', fuseMesh, stealthTitanium, { parent: g, castShadows: true });

    // Gold-tinted stealth radar canopy bubble
    const canopyMesh = createCapsuleMesh(device, 0.42, 2.2, 12);
    makeMeshEntity('JetCanopy', canopyMesh, goldCanopy, {
      parent: g, pos: [0, 0.52, -1.75], rot: [90, 0, 0], scale: [1.0, 1.0, 0.78],
    });

    // Swept diamond stealth delta wings
    const wingMesh = createExtrudedPolyMesh(device, [
      [0, -1.4],
      [4.85, 1.85],
      [4.85, 2.45],
      [1.1, 2.15],
      [-1.1, 2.15],
      [-4.85, 2.45],
      [-4.85, 1.85],
    ], 0.15);
    makeMeshEntity('JetWings', wingMesh, stealthTitanium, { parent: g, pos: [0, 0.04, -0.35], castShadows: true });

    // Royal Danish Air Force squadron stripes
    makeMeshEntity('StripeL', unitBox, redPaint, { parent: g, pos: [-2.9, 0.04, 1.15], scale: [1.15, 0.21, 0.42] });
    makeMeshEntity('StripeR', unitBox, redPaint, { parent: g, pos: [2.9, 0.04, 1.15], scale: [1.15, 0.21, 0.42] });

    // Twin canted stealth V-tail vertical fins
    const finMesh = createBoxMesh(device, 0.12, 1.9, 1.55);
    makeMeshEntity('FinL', finMesh, stealthDark, { parent: g, pos: [-1.05, 0.95, 2.85], rot: [-14, 0, 22], castShadows: true });
    makeMeshEntity('FinR', finMesh, stealthDark, { parent: g, pos: [1.05, 0.95, 2.85], rot: [-14, 0, -22], castShadows: true });

    // Swept tailplanes
    makeMeshEntity('TailH', unitBox, stealthDark, { parent: g, pos: [0, 0.02, 3.05], scale: [4.1, 0.1, 1.15] });

    // Twin vectoring afterburner nozzles + HDR flames
    const nozMesh = createCylinderMesh(device, 0.36, 0.32, 0.85, 12);
    const abMesh = createConeMesh(device, 0.34, 3.8, 12);
    const coreMesh = createConeMesh(device, 0.18, 2.2, 10);

    [-0.46, 0.46].forEach((nx, i) => {
      makeMeshEntity(`Nozzle_${i}`, nozMesh, stealthDark, { parent: g, pos: [nx, 0, 3.65], rot: [90, 0, 0] });

      const abPivot = new pc.Entity(`Afterburner_${i}`);
      abPivot.setLocalPosition(nx, 0, 3.9);
      g.addChild(abPivot);

      const abMat = makeStandardMat({
        color: 0xff9f1c,
        emissive: 0xff5e00,
        emissiveIntensity: 5.5,
        opacity: 0.9,
        blendType: pc.BLEND_ADDITIVE,
        depthWrite: false,
        useLighting: false,
      });
      makeMeshEntity('OuterFlame', abMesh, abMat, { parent: abPivot, pos: [0, 0, 1.9], rot: [90, 0, 0] });

      const coreMat = makeStandardMat({
        color: 0xe0f2fe,
        emissive: 0x7dd3fc,
        emissiveIntensity: 6.5,
        opacity: 0.95,
        blendType: pc.BLEND_ADDITIVE,
        depthWrite: false,
        useLighting: false,
      });
      makeMeshEntity('InnerCore', coreMesh, coreMat, { parent: abPivot, pos: [0, 0, 1.05], rot: [90, 0, 0] });
      afterburners.push({ pivot: abPivot, mat: abMat });
    });

    // Dynamic clustered point light for afterburner glow
    afterburnerLight = new pc.Entity('AfterburnerLight');
    afterburnerLight.setLocalPosition(0, 0, 4.8);
    afterburnerLight.addComponent('light', {
      type: 'point',
      color: hexColor(0xff7b1a),
      intensity: 0,
      range: 24,
      castShadows: false,
    });
    g.addChild(afterburnerLight);

    // Prandtl-Glauert Mach 1 Vapor Cone
    machConeMat = makeStandardMat({
      color: 0xf0f9ff,
      emissive: 0xe0f2fe,
      emissiveIntensity: 0.6,
      opacity: 0.0,
      blendType: pc.BLEND_NORMAL,
      depthWrite: false,
      useLighting: false,
      cull: pc.CULLFACE_NONE,
    });
    machCone = makeMeshEntity('MachCone', createConeMesh(device, 4.6, 5.2, 24), machConeMat, {
      parent: g, pos: [0, 0, 0.9], rot: [-90, 0, 0],
    });
    machCone.enabled = false;

    // Wingtip Nav lights
    makeMeshEntity('NavL', navSphereMesh, navRedMat, { parent: g, pos: [-4.85, 0, 1.9] });
    makeMeshEntity('NavR', navSphereMesh, navGreenMat, { parent: g, pos: [4.85, 0, 1.9] });

    models.jet = g;
    wreckageTemplates.jet = [
      { mesh: createBoxMesh(device, 3.6, 0.16, 2.2), mat: stealthTitanium },
      { mesh: createBoxMesh(device, 3.6, 0.16, 2.2), mat: stealthTitanium },
      { mesh: createCylinderMesh(device, 0.55, 0.7, 3.2, 10), mat: stealthTitanium },
      { mesh: createConeMesh(device, 0.5, 2.4, 10), mat: stealthDark },
      { mesh: createBoxMesh(device, 0.15, 2.0, 1.5), mat: stealthDark },
      { mesh: createBoxMesh(device, 1.2, 0.4, 0.6), mat: redPaint },
    ];
  }

  // =========================================================================
  // 2. SCULPTED AEROBATIC PROP PLANE (Sportsfly)
  // =========================================================================
  {
    const g = new pc.Entity('PropRacer');
    root.addChild(g);

    const fuseMesh = createLatheFuselageMesh(device, [
      [0.01, 3.55],
      [0.48, 3.3],
      [0.64, 2.4],
      [0.68, 0.8],
      [0.54, -1.0],
      [0.24, -2.75],
      [0.01, -2.9],
    ], 16);
    makeMeshEntity('PropFuse', fuseMesh, creamPaint, { parent: g, castShadows: true });
    makeMeshEntity('Cowl', createCylinderMesh(device, 0.46, 0.64, 1.15, 14), redPaint, {
      parent: g, pos: [0, 0, -2.85], rot: [90, 0, 0],
    });
    makeMeshEntity('PropCanopy', createCapsuleMesh(device, 0.42, 1.5, 10), glassCanopy, {
      parent: g, pos: [0, 0.58, -0.2], rot: [90, 0, 0],
    });
    makeMeshEntity('PropWing', unitBox, redPaint, { parent: g, pos: [0, 0.04, -0.5], scale: [9.4, 0.18, 1.55], castShadows: true });
    makeMeshEntity('PStripeL', unitBox, creamPaint, { parent: g, pos: [-3.0, 0.04, -0.5], scale: [1.3, 0.21, 1.58] });
    makeMeshEntity('PStripeR', unitBox, creamPaint, { parent: g, pos: [3.0, 0.04, -0.5], scale: [1.3, 0.21, 1.58] });
    makeMeshEntity('PTailH', unitBox, redPaint, { parent: g, pos: [0, 0.12, 2.45], scale: [3.4, 0.13, 0.9] });
    makeMeshEntity('PTailV', unitBox, redPaint, { parent: g, pos: [0, 0.88, 2.4], scale: [0.15, 1.65, 1.1] });

    const prop = makePropeller(1.05);
    prop.setLocalPosition(0, 0, -3.55);
    g.addChild(prop);
    propellers.prop.push(prop);

    makeMeshEntity('PNavL', navSphereMesh, navRedMat, { parent: g, pos: [-4.72, 0.04, -0.5] });
    makeMeshEntity('PNavR', navSphereMesh, navGreenMat, { parent: g, pos: [4.72, 0.04, -0.5] });

    g.enabled = false;
    models.prop = g;
    wreckageTemplates.prop = [
      { mesh: createBoxMesh(device, 4.4, 0.2, 1.5), mat: redPaint },
      { mesh: createBoxMesh(device, 4.4, 0.2, 1.5), mat: redPaint },
      { mesh: createCylinderMesh(device, 0.55, 0.65, 2.8, 10), mat: creamPaint },
      { mesh: createBoxMesh(device, 0.2, 1.5, 1.0), mat: redPaint },
      { mesh: createBoxMesh(device, 2.2, 0.18, 0.12), mat: stealthDark },
    ];
  }

  // =========================================================================
  // 3. HEAVY TWIN-PROP CARGO / BOMBER (Tungt Fly)
  // =========================================================================
  {
    const g = new pc.Entity('HeavyCargo');
    root.addChild(g);

    const fuseMesh = createLatheFuselageMesh(device, [
      [0.01, 5.8],
      [0.85, 5.1],
      [1.22, 3.8],
      [1.3, 0.5],
      [1.22, -2.5],
      [0.65, -4.8],
      [0.01, -5.2],
    ], 16);
    makeMeshEntity('HeavyFuse', fuseMesh, heavyWhite, { parent: g, castShadows: true });
    makeMeshEntity('HeavyCockpit', unitBox, glassCanopy, { parent: g, pos: [0, 0.92, -3.9], scale: [1.7, 0.72, 1.5] });
    makeMeshEntity('HeavyWing', unitBox, heavyWhite, { parent: g, pos: [0, 0.65, -0.5], scale: [16.4, 0.34, 2.5], castShadows: true });
    makeMeshEntity('TipL', unitBox, redPaint, { parent: g, pos: [-7.4, 0.65, -0.5], scale: [1.6, 0.36, 2.52] });
    makeMeshEntity('TipR', unitBox, redPaint, { parent: g, pos: [7.4, 0.65, -0.5], scale: [1.6, 0.36, 2.52] });

    const nacMesh = createCylinderMesh(device, 0.54, 0.58, 2.7, 10);
    [-3.8, 3.8].forEach((ex, i) => {
      makeMeshEntity(`Nacelle_${i}`, nacMesh, stealthDark, { parent: g, pos: [ex, 0.32, -1.6], rot: [90, 0, 0] });
      const pr = makePropeller(1.3);
      pr.setLocalPosition(ex, 0.32, -3.05);
      g.addChild(pr);
      propellers.heavy.push(pr);
    });

    makeMeshEntity('HTailH', unitBox, navyPaint, { parent: g, pos: [0, 0.65, 4.4], scale: [6.0, 0.22, 1.45] });
    makeMeshEntity('HTailV', unitBox, navyPaint, { parent: g, pos: [0, 2.2, 4.2], scale: [0.28, 3.3, 2.2] });

    g.enabled = false;
    models.heavy = g;
    wreckageTemplates.heavy = [
      { mesh: createBoxMesh(device, 6.6, 0.35, 2.4), mat: heavyWhite },
      { mesh: createBoxMesh(device, 6.6, 0.35, 2.4), mat: heavyWhite },
      { mesh: createCylinderMesh(device, 1.1, 1.2, 4.5, 10), mat: heavyWhite },
      { mesh: createBoxMesh(device, 0.3, 3.0, 2.0), mat: navyPaint },
      { mesh: createCylinderMesh(device, 0.5, 0.5, 2.4, 8), mat: stealthDark },
      { mesh: createCylinderMesh(device, 0.5, 0.5, 2.4, 8), mat: stealthDark },
    ];
  }

  // =========================================================================
  // 3D FIGHTER COCKPIT INTERIOR (Canopy bow, dual MFDs, HUD glass, Lidl Air Freshener!)
  // =========================================================================
  const cockpitGroup = new pc.Entity('FighterCockpit');
  app.root.addChild(cockpitGroup);

  const dashMat = makeStandardMat({ color: 0x0f172a, roughness: 0.45, metalness: 0.65 });
  const hudGlassMat = makeStandardMat({
    color: 0x22d3ee,
    emissive: 0x22d3ee,
    emissiveIntensity: 0.8,
    opacity: 0.1,
    blendType: pc.BLEND_NORMAL,
    depthWrite: false,
    useLighting: false,
    cull: pc.CULLFACE_NONE,
  });
  const mfdGreen = makeStandardMat({ color: 0x10b981, emissive: 0x10b981, emissiveIntensity: 1.8, useLighting: false });
  const mfdAmber = makeStandardMat({ color: 0xf59e0b, emissive: 0xf59e0b, emissiveIntensity: 1.8, useLighting: false });

  makeMeshEntity('GlareShield', unitBox, dashMat, { parent: cockpitGroup, pos: [0, -0.52, -1.22], scale: [1.55, 0.2, 0.55] });
  makeMeshEntity('MFD_L', createQuadMesh(device, 0.24, 0.12), mfdGreen, { parent: cockpitGroup, pos: [-0.36, -0.43, -0.94], rot: [-18, 0, 0] });
  makeMeshEntity('MFD_R', createQuadMesh(device, 0.24, 0.12), mfdAmber, { parent: cockpitGroup, pos: [0.36, -0.43, -0.94], rot: [-18, 0, 0] });
  makeMeshEntity('HudCombiner', createQuadMesh(device, 0.36, 0.24), hudGlassMat, { parent: cockpitGroup, pos: [0, -0.22, -1.12], rot: [-20, 0, 0] });

  // Curved Fighter Canopy Arch Bow
  const bowMesh = createTorusMesh(device, 0.84, 0.028, 22, 8, 180);
  makeMeshEntity('CanopyBow', bowMesh, dashMat, { parent: cockpitGroup, pos: [0, -0.28, -1.04], rot: [90, 0, 0] });
  makeMeshEntity('SillL', unitBox, dashMat, { parent: cockpitGroup, pos: [-0.82, -0.34, -0.6], scale: [0.05, 0.07, 1.4] });
  makeMeshEntity('SillR', unitBox, dashMat, { parent: cockpitGroup, pos: [0.82, -0.34, -0.6], scale: [0.05, 0.07, 1.4] });

  // G-Force Swinging Lidl Air Freshener inside top canopy bow!
  const freshenerPivot = new pc.Entity('LidlAirFreshener');
  freshenerPivot.setLocalPosition(0, 0.54, -1.04);
  cockpitGroup.addChild(freshenerPivot);
  makeMeshEntity('Cord', createCylinderMesh(device, 0.004, 0.004, 0.14, 4), makeStandardMat({ color: 0xe2e8f0, useLighting: false }), {
    parent: freshenerPivot, pos: [0, -0.07, 0],
  });
  makeMeshEntity('LidlTag', unitBox, makeStandardMat({ color: 0x0050aa, useLighting: false }), {
    parent: freshenerPivot, pos: [0, -0.17, 0], scale: [0.11, 0.11, 0.012],
  });
  makeMeshEntity('LidlYellow', createCylinderMesh(device, 0.038, 0.038, 0.014, 12), makeStandardMat({ color: 0xfff000, useLighting: false }), {
    parent: freshenerPivot, pos: [0, -0.17, 0.002], rot: [90, 0, 0],
  });
  makeMeshEntity('LidlRed', unitBox, makeStandardMat({ color: 0xe60a14, useLighting: false }), {
    parent: freshenerPivot, pos: [0, -0.17, 0.009], scale: [0.045, 0.014, 0.015],
  });
  let freshenerAngle = 0;

  cockpitGroup.enabled = false;

  // =========================================================================
  // Dynamic Wingtip Vapor Trail Ribbons (In-place Dynamic VertexBuffer!)
  // =========================================================================
  const TRAIL_LEN = 32;
  const trailVFormat = new pc.VertexFormat(device, [
    { semantic: pc.SEMANTIC_POSITION, components: 3, type: pc.TYPE_FLOAT32 },
  ]);
  const trailIndices = new Uint16Array((TRAIL_LEN - 1) * 6);
  for (let i = 0; i < TRAIL_LEN - 1; i++) {
    const a = i * 2, b = a + 1, c = a + 2, d = a + 3;
    const o = i * 6;
    trailIndices[o] = a; trailIndices[o + 1] = c; trailIndices[o + 2] = b;
    trailIndices[o + 3] = b; trailIndices[o + 4] = c; trailIndices[o + 5] = d;
  }
  const trailIB = new pc.IndexBuffer(device, pc.INDEXFORMAT_UINT16, trailIndices.length, pc.BUFFER_STATIC, trailIndices.buffer);

  const trails = [0, 1].map((idx) => {
    const history = Array.from({ length: TRAIL_LEN }, () => new pc.Vec3());
    const positions = new Float32Array(TRAIL_LEN * 2 * 3);
    const vb = new pc.VertexBuffer(device, trailVFormat, TRAIL_LEN * 2, {
      usage: pc.BUFFER_DYNAMIC,
      data: positions.buffer,
    });
    const mesh = new pc.Mesh(device);
    mesh.vertexBuffer = vb;
    mesh.indexBuffer[0] = trailIB;
    mesh.primitive[0].type = pc.PRIMITIVE_TRIANGLES;
    mesh.primitive[0].base = 0;
    mesh.primitive[0].count = trailIndices.length;
    mesh.primitive[0].indexed = true;

    const mat = makeStandardMat({
      color: 0xf0f9ff,
      emissive: 0xffffff,
      emissiveIntensity: 0.45,
      opacity: 0.45,
      blendType: pc.BLEND_NORMAL,
      depthWrite: false,
      useLighting: false,
      cull: pc.CULLFACE_NONE,
    });
    const entity = makeMeshEntity(`WingTrail_${idx}`, mesh, mat, {
      parent: app.root,
      castShadows: false,
      receiveShadows: false,
    });
    entity.render.meshInstances[0].cull = false;
    entity.enabled = false;
    return { entity, mesh, vb, mat, history, positions, initialized: false };
  });

  // =========================================================================
  // Eject Pilot + Parachute Entity
  // =========================================================================
  const parachuteGroup = new pc.Entity('ParachutePilot');
  app.root.addChild(parachuteGroup);

  const chuteMat = makeStandardMat({ color: 0xf97316, roughness: 0.6, cull: pc.CULLFACE_NONE });
  makeMeshEntity('ChuteCanopy', createSphereMesh(device, 3.1, 10, 14), chuteMat, {
    parent: parachuteGroup, pos: [0, 4.4, 0], scale: [1.0, 0.55, 1.0],
  });
  makeMeshEntity('PilotBody', createCapsuleMesh(device, 0.35, 1.5, 8), makeStandardMat({ color: 0x1e293b, roughness: 0.7 }), {
    parent: parachuteGroup, pos: [0, 0, 0],
  });
  makeMeshEntity('PilotHelmet', createSphereMesh(device, 0.32, 8, 8), makeStandardMat({ color: 0xf8fafc, roughness: 0.3 }), {
    parent: parachuteGroup, pos: [0, 0.85, 0],
  });
  parachuteGroup.enabled = false;

  let currentId = 'jet';
  const _tipWorld = new pc.Vec3();
  const _eyeWorld = new pc.Vec3();
  const _right = new pc.Vec3();
  const _matWorld = new pc.Mat4();

  function setType(id) {
    if (!models[id]) return;
    currentId = id;
    Object.keys(models).forEach((k) => {
      models[k].enabled = k === id;
    });
    resetTrails();
  }

  function resetTrails() {
    trails.forEach((t) => {
      t.initialized = false;
      t.entity.enabled = false;
    });
  }

  function updateVisuals(dt, boosting, speed, visible, isCockpit, rollRad = 0) {
    root.enabled = visible && !isCockpit;
    cockpitGroup.enabled = visible && isCockpit;

    const spec = AIRCRAFT_SPECS[currentId];
    _matWorld.copy(root.getWorldTransform());

    if (cockpitGroup.enabled) {
      _matWorld.transformPoint(spec.cockpitOffset, _eyeWorld);
      cockpitGroup.setPosition(_eyeWorld);
      cockpitGroup.setRotation(root.getRotation());
      const targetSwing = clamp(-rollRad * 0.55 + (boosting ? Math.sin(performance.now() * 0.03) * 0.08 : 0), -0.75, 0.75);
      freshenerAngle += (targetSwing - freshenerAngle) * Math.min(1, dt * 9);
      freshenerPivot.setLocalEulerAngles(0, 0, freshenerAngle * RAD2DEG);
    }

    const props = propellers[currentId];
    if (props && props.length) {
      const spin = dt * (boosting ? 3600 : 2200);
      props.forEach((p, idx) => {
        p.rotateLocal(0, 0, idx % 2 === 0 ? spin : -spin);
      });
    }

    if (currentId === 'jet') {
      afterburners.forEach(({ pivot, mat }) => {
        const scaleZ = boosting ? 1.65 + Math.random() * 0.5 : 0.48 + Math.random() * 0.14;
        const scaleXY = boosting ? 1.2 + Math.random() * 0.2 : 0.68;
        pivot.setLocalScale(scaleXY, scaleXY, scaleZ);
        mat.emissive = boosting ? hexColor(0xff5a00) : hexColor(0x38bdf8);
        mat.emissiveIntensity = boosting ? 6.2 : 2.8;
        mat.update();
      });
      if (afterburnerLight) {
        afterburnerLight.light.intensity = boosting ? 14 : 3.5;
      }
      if (machCone && machConeMat) {
        const machFactor = clamp((speed - 165) / 40, 0, 1);
        machCone.enabled = machFactor > 0.02;
        if (machCone.enabled) {
          machConeMat.opacity = machFactor * (0.34 + Math.random() * 0.1);
          machConeMat.update();
          const s = 0.85 + machFactor * 0.35;
          machCone.setLocalScale(s, s, s);
        }
      }
    }

    if (!visible || isCockpit) {
      trails.forEach((t) => { t.entity.enabled = false; });
      return;
    }

    // Update dynamic wingtip vapor trail ribbons
    _right.copy(root.right).scale(0.14);
    trails.forEach((t, idx) => {
      _matWorld.transformPoint(spec.wingTips[idx], _tipWorld);
      if (!t.initialized) {
        for (let i = 0; i < TRAIL_LEN; i++) t.history[i].copy(_tipWorld);
        t.initialized = true;
      } else {
        for (let i = TRAIL_LEN - 1; i > 0; i--) t.history[i].copy(t.history[i - 1]);
        t.history[0].copy(_tipWorld);
      }

      for (let i = 0; i < TRAIL_LEN; i++) {
        const p = t.history[i];
        const w = (1 - i / TRAIL_LEN) * (boosting ? 1.45 : 0.9);
        const rx = _right.x * w, ry = _right.y * w, rz = _right.z * w;
        const off = i * 6;
        t.positions[off] = p.x - rx;
        t.positions[off + 1] = p.y - ry;
        t.positions[off + 2] = p.z - rz;
        t.positions[off + 3] = p.x + rx;
        t.positions[off + 4] = p.y + ry;
        t.positions[off + 5] = p.z + rz;
      }
      const dst = new Float32Array(t.vb.lock());
      dst.set(t.positions);
      t.vb.unlock();
      t.entity.enabled = true;
      const gFactor = Math.min(1, Math.abs(rollRad) * 1.15);
      t.mat.opacity = boosting ? 0.72 : Math.min(0.62, 0.22 + gFactor * 0.4);
      t.mat.update();
    });
  }

  return {
    root,
    cockpitGroup,
    parachuteGroup,
    getSpec: () => AIRCRAFT_SPECS[currentId],
    getType: () => currentId,
    getWreckageParts: () => wreckageTemplates[currentId],
    setType,
    resetTrails,
    updateVisuals,
  };
}
