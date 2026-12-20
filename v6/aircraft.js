import * as THREE from 'three';
import { getPBRSet } from './pbr.js?v=40';

// Real brushed aerospace metal PBR (Poly Haven 'metal' set). Null until preloaded.
const metalPBR = getPBRSet('metal');

function metalMap(name) {
  return metalPBR ? metalPBR[name] : null;
}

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
    cockpitOffset: new THREE.Vector3(0, 0.85, -1.9),
    wingTips: [new THREE.Vector3(-4.8, -0.02, 1.5), new THREE.Vector3(4.8, -0.02, 1.5)],
    missileMounts: [new THREE.Vector3(-2.6, -0.35, 0.3), new THREE.Vector3(2.6, -0.35, 0.3)],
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
    cockpitOffset: new THREE.Vector3(0, 0.9, -0.7),
    wingTips: [new THREE.Vector3(-4.7, 0.1, -0.45), new THREE.Vector3(4.7, 0.1, -0.45)],
    missileMounts: [new THREE.Vector3(-2.2, -0.25, -0.4), new THREE.Vector3(2.2, -0.25, -0.4)],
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
    cockpitOffset: new THREE.Vector3(0, 1.35, -3.8),
    wingTips: [new THREE.Vector3(-8.2, 0.6, -0.4), new THREE.Vector3(8.2, 0.6, -0.4)],
    missileMounts: [new THREE.Vector3(-4.5, -0.1, -0.6), new THREE.Vector3(4.5, -0.1, -0.6)],
  },
};

function createLatheFuselage(profilePoints, segments = 18) {
  const pts = profilePoints.map(([r, y]) => new THREE.Vector2(r, y));
  const geo = new THREE.LatheGeometry(pts, segments);
  // Rotate so nose (+Y of lathe) points forward along -Z
  geo.rotateX(-Math.PI / 2);
  geo.computeVertexNormals();
  return geo;
}

export function createAircraftManager(scene) {
  const root = new THREE.Group();
  scene.add(root);

  const models = {};
  const propellers = { prop: [], jet: [], heavy: [] };
  let afterburners = [];
  let afterburnerLight = null;
  let machCone = null;
  const wreckageTemplates = {};

  // Procedural 512x512 Brushed Aerospace Panel-Line & Rivet Bump Map (zero runtime cost!)
  function createAerospacePanelBump() {
    const c = document.createElement('canvas'); c.width = 512; c.height = 512;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#808080'; ctx.fillRect(0, 0, 512, 512);
    // Subtle brushed titanium sheen
    for (let y = 0; y < 512; y += 2) {
      const v = 122 + Math.floor(Math.random() * 14);
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.fillRect(0, y, 512, 1);
    }
    // Recessed aerospace panel seams
    ctx.strokeStyle = '#3a3a3a'; ctx.lineWidth = 2;
    for (let i = 64; i < 512; i += 64) {
      ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(512, i); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, 512); ctx.stroke();
    }
    // Micro rivets along seams
    ctx.fillStyle = '#a8a8a8';
    for (let y = 64; y < 512; y += 64) {
      for (let x = 8; x < 512; x += 16) {
        ctx.fillRect(x, y - 5, 2, 2);
        ctx.fillRect(x, y + 4, 2, 2);
      }
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(2, 2);
    return tex;
  }
  const panelBump = createAerospacePanelBump();

  const mMetalness = metalMap('roughnessMap');
  const mRoughness = metalMap('roughnessMap');
  const mNormal = metalMap('normalMap');
  const mEnv = metalPBR ? 2.2 : 1.75;

  const redPaint = new THREE.MeshPhysicalMaterial({
    color: 0xd92d20,
    roughness: 0.16,
    metalness: 0.28,
    bumpMap: panelBump,
    bumpScale: 0.04,
    normalMap: mNormal,
    roughnessMap: mRoughness,
    metalnessMap: mMetalness,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
    envMapIntensity: mEnv,
  });
  const creamPaint = new THREE.MeshPhysicalMaterial({
    color: 0xf8f3eb,
    roughness: 0.2,
    metalness: 0.14,
    bumpMap: panelBump,
    bumpScale: 0.03,
    normalMap: mNormal,
    roughnessMap: mRoughness,
    metalnessMap: mMetalness,
    clearcoat: 0.95,
    clearcoatRoughness: 0.08,
    envMapIntensity: mEnv,
  });
  const stealthTitanium = new THREE.MeshPhysicalMaterial({
    color: 0x73859c,
    roughness: 0.22,
    metalness: 0.88,
    bumpMap: panelBump,
    bumpScale: 0.08,
    normalMap: mNormal,
    roughnessMap: mRoughness,
    metalnessMap: mMetalness,
    clearcoat: 0.72,
    clearcoatRoughness: 0.14,
    envMapIntensity: 2.15,
  });
  const stealthDark = new THREE.MeshPhysicalMaterial({
    color: 0x334154,
    roughness: 0.26,
    metalness: 0.84,
    bumpMap: panelBump,
    bumpScale: 0.07,
    normalMap: mNormal,
    roughnessMap: mRoughness,
    metalnessMap: mMetalness,
    clearcoat: 0.55,
    clearcoatRoughness: 0.16,
    envMapIntensity: 1.85,
  });
  // Iridescent fighter canopy: clearcoat 1.0, iridescence 0.85, ior 1.5
  const goldCanopy = new THREE.MeshPhysicalMaterial({
    color: 0xfde68a,
    roughness: 0.02,
    metalness: 0.55,
    clearcoat: 1.0,
    clearcoatRoughness: 0.02,
    iridescence: 0.85,
    iridescenceIOR: 1.5,
    iridescenceThicknessRange: [120, 700],
    envMapIntensity: 2.6,
  });
  const glassCanopy = new THREE.MeshPhysicalMaterial({
    color: 0xbae6fd,
    roughness: 0.04,
    metalness: 0.15,
    transmission: 0.32,
    clearcoat: 1.0,
    envMapIntensity: 2.3,
  });
  const heavyWhite = new THREE.MeshPhysicalMaterial({
    color: 0xe6ecf2,
    roughness: 0.28,
    metalness: 0.35,
    normalMap: mNormal,
    roughnessMap: mRoughness,
    metalnessMap: mMetalness,
    clearcoat: 0.8,
    envMapIntensity: 1.35,
  });
  const navyPaint = new THREE.MeshPhysicalMaterial({
    color: 0x1d4ed8,
    roughness: 0.22,
    metalness: 0.32,
    normalMap: mNormal,
    roughnessMap: mRoughness,
    metalnessMap: mMetalness,
    clearcoat: 0.95,
    envMapIntensity: 1.4,
  });

  function makePropeller(scale = 1) {
    const g = new THREE.Group();
    const b1 = new THREE.Mesh(new THREE.BoxGeometry(2.4 * scale, 0.16 * scale, 0.05), stealthDark);
    const b2 = new THREE.Mesh(new THREE.BoxGeometry(0.16 * scale, 2.4 * scale, 0.05), stealthDark);
    const spinner = new THREE.Mesh(new THREE.ConeGeometry(0.26 * scale, 0.55 * scale, 12), redPaint);
    spinner.rotation.x = -Math.PI / 2;
    spinner.position.z = -0.15 * scale;
    const blur = new THREE.Mesh(
      new THREE.CircleGeometry(1.18 * scale, 20),
      new THREE.MeshBasicMaterial({ color: 0x1e293b, transparent: true, opacity: 0.16, side: THREE.DoubleSide })
    );
    g.add(b1, b2, spinner, blur);
    return g;
  }

  // =========================================================================
  // 1. SCULPTED F-22 / F-35 STEALTH FIGHTER JET (Default Hero Aircraft!)
  // =========================================================================
  {
    const g = new THREE.Group();

    // Smooth tapered Lathe fuselage
    const fuseGeo = createLatheFuselage([
      [0.01, 5.8],
      [0.24, 4.7],
      [0.52, 3.2],
      [0.78, 1.4],
      [0.92, -0.6],
      [0.86, -2.5],
      [0.62, -3.7],
      [0.01, -3.75],
    ]);
    fuseGeo.scale(1.28, 0.72, 1.0);
    const fuse = new THREE.Mesh(fuseGeo, stealthTitanium);
    fuse.castShadow = true;

    // Gold-tinted stealth radar canopy bubble
    const canopy = new THREE.Mesh(new THREE.CapsuleGeometry(0.42, 1.55, 8, 14), goldCanopy);
    canopy.rotation.x = Math.PI / 2;
    canopy.scale.set(1.0, 1.0, 0.78);
    canopy.position.set(0, 0.52, -1.75);

    // Swept diamond stealth delta wings
    const wingShape = new THREE.Shape();
    wingShape.moveTo(0, -1.4);
    wingShape.lineTo(4.85, 1.85);
    wingShape.lineTo(4.85, 2.45);
    wingShape.lineTo(1.1, 2.15);
    wingShape.lineTo(-1.1, 2.15);
    wingShape.lineTo(-4.85, 2.45);
    wingShape.lineTo(-4.85, 1.85);
    wingShape.closePath();

    const wingGeo = new THREE.ExtrudeGeometry(wingShape, {
      depth: 0.13,
      bevelEnabled: true,
      bevelThickness: 0.03,
      bevelSize: 0.03,
      bevelSegments: 2,
    });
    wingGeo.rotateX(Math.PI / 2);
    const wings = new THREE.Mesh(wingGeo, stealthTitanium);
    wings.position.set(0, 0.04, -0.35);
    wings.castShadow = true;

    // Danish Royal Air Force red/white squadron stripes on wings
    const stripeL = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.21, 0.42), redPaint);
    stripeL.position.set(-2.9, 0.02, 1.15);
    const stripeR = stripeL.clone();
    stripeR.position.x = 2.9;

    // Twin canted stealth vertical tail fins (V-tail!)
    const finShape = new THREE.Shape();
    finShape.moveTo(0, 0);
    finShape.lineTo(1.7, 0);
    finShape.lineTo(1.2, 1.95);
    finShape.lineTo(0.45, 1.95);
    finShape.closePath();
    const finGeo = new THREE.ExtrudeGeometry(finShape, { depth: 0.1, bevelEnabled: false });
    finGeo.rotateY(-Math.PI / 2);

    const finL = new THREE.Mesh(finGeo, stealthDark);
    finL.position.set(-0.78, 0.18, 2.0);
    finL.rotation.z = 0.34;
    const finR = new THREE.Mesh(finGeo, stealthDark);
    finR.position.set(0.78, 0.18, 2.0);
    finR.rotation.z = -0.34;

    // Swept tailplanes
    const tailH = new THREE.Mesh(new THREE.BoxGeometry(4.1, 0.1, 1.15), stealthDark);
    tailH.position.set(0, 0.02, 3.05);

    // Twin afterburner vectoring nozzles + HDR flames
    [-0.46, 0.46].forEach((nx) => {
      const noz = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.32, 0.85, 12), stealthDark);
      noz.rotation.x = Math.PI / 2;
      noz.position.set(nx, 0.0, 3.65);
      g.add(noz);

      const abGeo = new THREE.ConeGeometry(0.34, 3.8, 12);
      abGeo.rotateX(Math.PI / 2);
      abGeo.translate(0, 0, 1.9);
      const ab = new THREE.Mesh(
        abGeo,
        new THREE.MeshStandardMaterial({
          color: 0xff9f1c,
          emissive: 0xff5e00,
          emissiveIntensity: 5.5,
          transparent: true,
          opacity: 0.92,
        })
      );
      ab.position.set(nx, 0.0, 3.9);

      const core = new THREE.Mesh(
        new THREE.ConeGeometry(0.18, 2.2, 10),
        new THREE.MeshStandardMaterial({
          color: 0xe0f2fe,
          emissive: 0x7dd3fc,
          emissiveIntensity: 6.5,
          transparent: true,
          opacity: 0.98,
        })
      );
      core.rotation.x = Math.PI / 2;
      core.position.z = 1.05;
      ab.add(core);
      g.add(ab);
      afterburners.push(ab);
    });

    afterburnerLight = new THREE.PointLight(0xff7b1a, 0, 24);
    afterburnerLight.position.set(0, 0, 4.8);

    // Prandtl-Glauert Mach 1 Sonic Boom Vapor Cone!
    const coneGeo = new THREE.ConeGeometry(4.6, 5.2, 28, 1, true);
    coneGeo.rotateX(-Math.PI / 2);
    machCone = new THREE.Mesh(
      coneGeo,
      new THREE.MeshBasicMaterial({
        color: 0xf0f9ff,
        transparent: true,
        opacity: 0.0,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    machCone.position.set(0, 0, 0.9);

    // Nav lights
    const navL = new THREE.Mesh(
      new THREE.SphereGeometry(0.13, 6, 6),
      new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xff2222, emissiveIntensity: 4.5 })
    );
    navL.position.set(-4.85, 0.0, 1.9);
    const navR = new THREE.Mesh(
      new THREE.SphereGeometry(0.13, 6, 6),
      new THREE.MeshStandardMaterial({ color: 0x22c55e, emissive: 0x22ff55, emissiveIntensity: 4.5 })
    );
    navR.position.set(4.85, 0.0, 1.9);

    g.add(fuse, canopy, wings, stripeL, stripeR, finL, finR, tailH, afterburnerLight, machCone, navL, navR);
    root.add(g);
    models.jet = g;

    wreckageTemplates.jet = [
      { geo: new THREE.BoxGeometry(3.6, 0.16, 2.2), mat: stealthTitanium },
      { geo: new THREE.BoxGeometry(3.6, 0.16, 2.2), mat: stealthTitanium },
      { geo: new THREE.CylinderGeometry(0.55, 0.7, 3.2, 10), mat: stealthTitanium },
      { geo: new THREE.ConeGeometry(0.5, 2.4, 10), mat: stealthDark },
      { geo: new THREE.BoxGeometry(0.15, 2.0, 1.5), mat: stealthDark },
      { geo: new THREE.BoxGeometry(1.2, 0.4, 0.6), mat: redPaint },
    ];
  }

  // =========================================================================
  // 2. SCULPTED AEROBATIC PROP PLANE (Tapered vintage racer!)
  // =========================================================================
  {
    const g = new THREE.Group();
    const fuseGeo = createLatheFuselage([
      [0.01, 3.55],
      [0.48, 3.3],
      [0.64, 2.4],
      [0.68, 0.8],
      [0.54, -1.0],
      [0.24, -2.75],
      [0.01, -2.9],
    ]);
    const fuse = new THREE.Mesh(fuseGeo, creamPaint);
    fuse.castShadow = true;

    const cowl = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.64, 1.15, 16), redPaint);
    cowl.rotation.x = Math.PI / 2;
    cowl.position.z = -2.85;

    const canopy = new THREE.Mesh(new THREE.CapsuleGeometry(0.42, 1.0, 6, 12), glassCanopy);
    canopy.rotation.x = Math.PI / 2;
    canopy.position.set(0, 0.58, -0.2);

    const wing = new THREE.Mesh(new THREE.BoxGeometry(9.4, 0.18, 1.55), redPaint);
    wing.position.set(0, 0.04, -0.5);
    wing.castShadow = true;
    const stripeL = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.21, 1.58), creamPaint);
    stripeL.position.set(-3.0, 0.04, -0.5);
    const stripeR = stripeL.clone();
    stripeR.position.x = 3.0;

    const tailH = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.13, 0.9), redPaint);
    tailH.position.set(0, 0.12, 2.45);
    const tailV = new THREE.Mesh(new THREE.BoxGeometry(0.15, 1.65, 1.1), redPaint);
    tailV.position.set(0, 0.88, 2.4);

    const prop = makePropeller(1.05);
    prop.position.set(0, 0, -3.55);
    propellers.prop.push(prop);

    const navL = new THREE.Mesh(
      new THREE.SphereGeometry(0.14, 6, 6),
      new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xff2222, emissiveIntensity: 4.5 })
    );
    navL.position.set(-4.72, 0.04, -0.5);
    const navR = new THREE.Mesh(
      new THREE.SphereGeometry(0.14, 6, 6),
      new THREE.MeshStandardMaterial({ color: 0x22c55e, emissive: 0x22ff55, emissiveIntensity: 4.5 })
    );
    navR.position.set(4.72, 0.04, -0.5);

    g.add(fuse, cowl, canopy, wing, stripeL, stripeR, tailH, tailV, prop, navL, navR);
    g.visible = false;
    root.add(g);
    models.prop = g;

    wreckageTemplates.prop = [
      { geo: new THREE.BoxGeometry(4.4, 0.2, 1.5), mat: redPaint },
      { geo: new THREE.BoxGeometry(4.4, 0.2, 1.5), mat: redPaint },
      { geo: new THREE.CylinderGeometry(0.55, 0.65, 2.8, 10), mat: creamPaint },
      { geo: new THREE.BoxGeometry(0.2, 1.5, 1.0), mat: redPaint },
      { geo: new THREE.BoxGeometry(2.2, 0.18, 0.12), mat: stealthDark },
    ];
  }

  // =========================================================================
  // 3. HEAVY TWIN-PROP CARGO / BOMBER (Colossal Demolition Power!)
  // =========================================================================
  {
    const g = new THREE.Group();
    const fuseGeo = createLatheFuselage([
      [0.01, 5.8],
      [0.85, 5.1],
      [1.22, 3.8],
      [1.3, 0.5],
      [1.22, -2.5],
      [0.65, -4.8],
      [0.01, -5.2],
    ]);
    const fuse = new THREE.Mesh(fuseGeo, heavyWhite);
    fuse.castShadow = true;

    const cockpit = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.72, 1.5), glassCanopy);
    cockpit.position.set(0, 0.92, -3.9);

    const wing = new THREE.Mesh(new THREE.BoxGeometry(16.4, 0.34, 2.5), heavyWhite);
    wing.position.set(0, 0.65, -0.5);
    wing.castShadow = true;
    const tipL = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.36, 2.52), redPaint);
    tipL.position.set(-7.4, 0.65, -0.5);
    const tipR = tipL.clone();
    tipR.position.x = 7.4;

    [-3.8, 3.8].forEach((ex) => {
      const nac = new THREE.Mesh(new THREE.CylinderGeometry(0.54, 0.58, 2.7, 12), stealthDark);
      nac.rotation.x = Math.PI / 2;
      nac.position.set(ex, 0.32, -1.6);
      g.add(nac);
      const pr = makePropeller(1.3);
      pr.position.set(ex, 0.32, -3.05);
      g.add(pr);
      propellers.heavy.push(pr);
    });

    const tailH = new THREE.Mesh(new THREE.BoxGeometry(6.0, 0.22, 1.45), navyPaint);
    tailH.position.set(0, 0.65, 4.4);
    const tailV = new THREE.Mesh(new THREE.BoxGeometry(0.28, 3.3, 2.2), navyPaint);
    tailV.position.set(0, 2.2, 4.2);

    g.add(fuse, cockpit, wing, tipL, tipR, tailH, tailV);
    g.visible = false;
    root.add(g);
    models.heavy = g;

    wreckageTemplates.heavy = [
      { geo: new THREE.BoxGeometry(6.6, 0.35, 2.4), mat: heavyWhite },
      { geo: new THREE.BoxGeometry(6.6, 0.35, 2.4), mat: heavyWhite },
      { geo: new THREE.CylinderGeometry(1.1, 1.2, 4.5, 10), mat: heavyWhite },
      { geo: new THREE.BoxGeometry(0.3, 3.0, 2.0), mat: navyPaint },
      { geo: new THREE.CylinderGeometry(0.5, 0.5, 2.4, 8), mat: stealthDark },
      { geo: new THREE.CylinderGeometry(0.5, 0.5, 2.4, 8), mat: stealthDark },
    ];
  }

  // =========================================================================
  // 3D FIGHTER COCKPIT INTERIOR (Camera Mode 'C' -> Cockpit!)
  // Sleek canopy bow, illuminated MFD dash, HUD glass & swinging Lidl air freshener!
  // =========================================================================
  const cockpitGroup = new THREE.Group();
  const dashMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.45, metalness: 0.65 });
  const hudGlassMat = new THREE.MeshBasicMaterial({
    color: 0x22d3ee,
    transparent: true,
    opacity: 0.16,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const mfdGreen = new THREE.MeshBasicMaterial({ color: 0x10b981 });
  const mfdAmber = new THREE.MeshBasicMaterial({ color: 0xf59e0b });

  // Lower glare shield / cockpit dashboard (framed cleanly in 60° FOV)
  const glareShield = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.2, 0.55), dashMat);
  glareShield.position.set(0, -0.52, -1.22);
  cockpitGroup.add(glareShield);

  // Twin MFD glowing tactical screens angled up toward pilot
  const mfdL = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 0.12), mfdGreen);
  mfdL.position.set(-0.36, -0.43, -0.94);
  mfdL.rotation.x = -0.32;
  const mfdR = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 0.12), mfdAmber);
  mfdR.position.set(0.36, -0.43, -0.94);
  mfdR.rotation.x = -0.32;
  cockpitGroup.add(mfdL, mfdR);

  // Sleek Holographic HUD combiner glass + frame struts
  const hudCombiner = new THREE.Mesh(new THREE.PlaneGeometry(0.36, 0.24), hudGlassMat);
  hudCombiner.material.opacity = 0.08;
  hudCombiner.position.set(0, -0.22, -1.12);
  hudCombiner.rotation.x = -0.35;
  cockpitGroup.add(hudCombiner);

  // Curved Fighter Canopy Arch Bow framing the top & sides of the view
  const canopyBow = new THREE.Mesh(new THREE.TorusGeometry(0.84, 0.028, 8, 24, Math.PI), dashMat);
  canopyBow.position.set(0, -0.28, -1.04);
  cockpitGroup.add(canopyBow);

  // Side canopy sills
  const sillL = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.07, 1.4), dashMat);
  sillL.position.set(-0.82, -0.34, -0.6);
  const sillR = sillL.clone();
  sillR.position.x = 0.82;
  cockpitGroup.add(sillL, sillR);

  // Dangling Lidl-themed Bornholm Air Freshener hanging cleanly inside the top canopy bow!
  const freshenerPivot = new THREE.Group();
  freshenerPivot.position.set(0, 0.54, -1.04);
  const cord = new THREE.Mesh(
    new THREE.CylinderGeometry(0.004, 0.004, 0.14, 4),
    new THREE.MeshBasicMaterial({ color: 0xe2e8f0 })
  );
  cord.position.y = -0.07;
  const lidlTag = new THREE.Mesh(
    new THREE.BoxGeometry(0.11, 0.11, 0.012),
    new THREE.MeshBasicMaterial({ color: 0x0050aa })
  );
  lidlTag.position.y = -0.17;
  const lidlDot = new THREE.Mesh(
    new THREE.CircleGeometry(0.038, 12),
    new THREE.MeshBasicMaterial({ color: 0xfff000, side: THREE.DoubleSide })
  );
  lidlDot.position.set(0, -0.17, 0.008);
  const lidlRed = new THREE.Mesh(
    new THREE.BoxGeometry(0.045, 0.014, 0.015),
    new THREE.MeshBasicMaterial({ color: 0xe60a14 })
  );
  lidlRed.position.set(0, -0.17, 0.009);
  freshenerPivot.add(cord, lidlTag, lidlDot, lidlRed);
  cockpitGroup.add(freshenerPivot);

  cockpitGroup.visible = false;
  scene.add(cockpitGroup);

  // =========================================================================
  // Wingtip Vapor Ribbons
  // =========================================================================
  const TRAIL_LEN = 36;
  const trails = [0, 1].map(() => {
    const positions = new Float32Array(TRAIL_LEN * 3);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const mat = new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.45 });
    const line = new THREE.Line(geo, mat);
    line.frustumCulled = false;
    scene.add(line);
    return { line, positions, initialized: false };
  });

  // =========================================================================
  // Eject Pilot + Parachute Group (GTA Eject-and-Watch Mode!)
  // =========================================================================
  const parachuteGroup = new THREE.Group();
  const chuteGeo = new THREE.SphereGeometry(3.2, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.55);
  const chuteMat = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.6, side: THREE.DoubleSide });
  const chuteCanopy = new THREE.Mesh(chuteGeo, chuteMat);
  chuteCanopy.position.y = 4.2;
  const pilotBody = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.35, 0.9, 4, 8),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.7 })
  );
  const pilotHelmet = new THREE.Mesh(
    new THREE.SphereGeometry(0.32, 8, 8),
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.3 })
  );
  pilotHelmet.position.y = 0.85;
  parachuteGroup.add(chuteCanopy, pilotBody, pilotHelmet);
  parachuteGroup.visible = false;
  scene.add(parachuteGroup);

  let currentId = 'jet'; // Start with the F-22 Stealth Jet hero aircraft!

  function setType(id) {
    if (!models[id]) return;
    currentId = id;
    Object.keys(models).forEach((k) => {
      models[k].visible = k === id;
    });
    resetTrails();
  }

  function resetTrails() {
    trails.forEach((t) => {
      t.initialized = false;
      t.line.visible = false;
    });
  }

  function updateVisuals(dt, boosting, speed, visible, isCockpit, rollRad = 0) {
    root.visible = visible && !isCockpit;
    cockpitGroup.visible = visible && isCockpit;
    if (cockpitGroup.visible) {
      const spec = AIRCRAFT_SPECS[currentId];
      root.updateMatrixWorld(true);
      const eyeWorld = spec.cockpitOffset.clone().applyMatrix4(root.matrixWorld);
      cockpitGroup.position.copy(eyeWorld);
      cockpitGroup.quaternion.copy(root.quaternion);
      // Swing the Lidl air freshener naturally with aircraft roll + turbulence!
      const targetSwing = THREE.MathUtils.clamp(-rollRad * 0.55 + (boosting ? Math.sin(performance.now() * 0.03) * 0.08 : 0), -0.75, 0.75);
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
        ab.scale.set(scaleXY, scaleXY, scaleZ);
        ab.material.emissive.setHex(boosting ? 0xff5a00 : 0x38bdf8);
        ab.material.emissiveIntensity = boosting ? 6.2 : 2.8;
      });
      afterburnerLight.intensity = boosting ? 48 : 8;

      // Mach 1 Prandtl-Glauert Vapor Cone bursts around wings near 180+ m/s!
      if (machCone) {
        const machFactor = THREE.MathUtils.clamp((speed - 165) / 40, 0, 1);
        machCone.material.opacity = machFactor * (0.34 + Math.random() * 0.1);
        machCone.scale.setScalar(0.85 + machFactor * 0.35);
      }
    }

    const spec = AIRCRAFT_SPECS[currentId];
    if (!visible) {
      trails.forEach((t) => (t.line.visible = false));
      return;
    }

    root.updateMatrixWorld(true);
    trails.forEach((t, idx) => {
      const tipWorld = spec.wingTips[idx].clone().applyMatrix4(root.matrixWorld);
      if (!t.initialized) {
        for (let i = 0; i < TRAIL_LEN; i++) {
          t.positions[i * 3] = tipWorld.x;
          t.positions[i * 3 + 1] = tipWorld.y;
          t.positions[i * 3 + 2] = tipWorld.z;
        }
        t.initialized = true;
      } else {
        for (let i = TRAIL_LEN - 1; i > 0; i--) {
          t.positions[i * 3] = t.positions[(i - 1) * 3];
          t.positions[i * 3 + 1] = t.positions[(i - 1) * 3 + 1];
          t.positions[i * 3 + 2] = t.positions[(i - 1) * 3 + 2];
        }
        t.positions[0] = tipWorld.x;
        t.positions[1] = tipWorld.y;
        t.positions[2] = tipWorld.z;
      }
      t.line.geometry.attributes.position.needsUpdate = true;
      t.line.visible = !isCockpit;
      const gFactor = Math.min(1, Math.abs(rollRad) * 1.15);
      t.line.material.opacity = boosting ? 0.78 : Math.min(0.68, 0.22 + gFactor * 0.45);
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
