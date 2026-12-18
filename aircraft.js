import * as THREE from 'three';

export const AIRCRAFT_SPECS = {
  prop: {
    id: 'prop',
    cruiseSpeed: 62,
    boostSpeed: 98,
    turnRate: 1.55,
    pitchRate: 1.35,
    blastMult: 1.0,
    radius: 3.3,
    camDist: 15.5,
    camHeight: 4.5,
    cockpitOffset: new THREE.Vector3(0, 0.92, -0.7),
    wingTips: [new THREE.Vector3(-4.5, 0.08, -0.45), new THREE.Vector3(4.5, 0.08, -0.45)],
  },
  jet: {
    id: 'jet',
    cruiseSpeed: 108,
    boostSpeed: 178,
    turnRate: 1.85,
    pitchRate: 1.65,
    blastMult: 1.45,
    radius: 3.6,
    camDist: 17.5,
    camHeight: 4.8,
    cockpitOffset: new THREE.Vector3(0, 0.88, -1.6),
    wingTips: [new THREE.Vector3(-4.4, -0.05, 1.5), new THREE.Vector3(4.4, -0.05, 1.5)],
  },
  heavy: {
    id: 'heavy',
    cruiseSpeed: 54,
    boostSpeed: 84,
    turnRate: 1.12,
    pitchRate: 1.02,
    blastMult: 1.85,
    radius: 5.2,
    camDist: 23.5,
    camHeight: 6.5,
    cockpitOffset: new THREE.Vector3(0, 1.35, -3.4),
    wingTips: [new THREE.Vector3(-7.6, 0.55, -0.4), new THREE.Vector3(7.6, 0.55, -0.4)],
  },
};

export function createAircraftManager(scene) {
  const root = new THREE.Group();
  scene.add(root);

  const models = {};
  const propellers = { prop: [], jet: [], heavy: [] };
  let afterburnerMesh = null;
  let afterburnerLight = null;
  const wreckageTemplates = {};

  const redMat = new THREE.MeshPhysicalMaterial({
    color: 0xd93829,
    roughness: 0.22,
    metalness: 0.28,
    clearcoat: 1.0,
    clearcoatRoughness: 0.12,
    envMapIntensity: 1.35,
  });
  const creamMat = new THREE.MeshPhysicalMaterial({
    color: 0xf4efe6,
    roughness: 0.26,
    metalness: 0.15,
    clearcoat: 0.9,
    clearcoatRoughness: 0.16,
    envMapIntensity: 1.2,
  });
  const darkMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.32,
    metalness: 0.72,
    envMapIntensity: 1.3,
  });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0xbae6fd,
    roughness: 0.04,
    metalness: 0.15,
    transmission: 0.35,
    clearcoat: 1.0,
    reflectivity: 1.0,
    envMapIntensity: 2.2,
  });
  const jetGreyMat = new THREE.MeshPhysicalMaterial({
    color: 0x7b8ea3,
    roughness: 0.26,
    metalness: 0.82,
    clearcoat: 0.55,
    clearcoatRoughness: 0.2,
    envMapIntensity: 1.65,
  });
  const jetDarkMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.3,
    metalness: 0.78,
    envMapIntensity: 1.4,
  });
  const heavyMat = new THREE.MeshPhysicalMaterial({
    color: 0xe2e8f0,
    roughness: 0.32,
    metalness: 0.35,
    clearcoat: 0.75,
    envMapIntensity: 1.2,
  });
  const navyMat = new THREE.MeshPhysicalMaterial({
    color: 0x1d4ed8,
    roughness: 0.24,
    metalness: 0.3,
    clearcoat: 0.95,
    envMapIntensity: 1.3,
  });

  function makePropeller(scale = 1) {
    const g = new THREE.Group();
    const b1 = new THREE.Mesh(new THREE.BoxGeometry(2.3 * scale, 0.17 * scale, 0.06), darkMat);
    const b2 = new THREE.Mesh(new THREE.BoxGeometry(0.17 * scale, 2.3 * scale, 0.06), darkMat);
    const hub = new THREE.Mesh(new THREE.SphereGeometry(0.22 * scale, 8, 8), darkMat);
    const disc = new THREE.Mesh(
      new THREE.CircleGeometry(1.12 * scale, 18),
      new THREE.MeshBasicMaterial({ color: 0x1e293b, transparent: true, opacity: 0.18, side: THREE.DoubleSide })
    );
    g.add(b1, b2, hub, disc);
    return g;
  }

  // =========================================================================
  // 1. BORNHOLM PROP PLANE (Nimble red-and-cream coastal aircraft)
  // =========================================================================
  {
    const g = new THREE.Group();
    const fuse = new THREE.Mesh(new THREE.BoxGeometry(1.18, 1.08, 5.5), creamMat);
    fuse.castShadow = true;
    const nose = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.66, 1.2, 12), redMat);
    nose.rotation.x = Math.PI / 2;
    nose.position.z = -3.2;
    const canopy = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.65, 1.9), glassMat);
    canopy.position.set(0, 0.68, -0.35);
    const wing = new THREE.Mesh(new THREE.BoxGeometry(9.0, 0.18, 1.55), redMat);
    wing.position.set(0, 0.08, -0.5);
    wing.castShadow = true;
    const stripeL = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.21, 1.58), creamMat);
    stripeL.position.set(-2.9, 0.08, -0.5);
    const stripeR = stripeL.clone();
    stripeR.position.x = 2.9;
    const tailH = new THREE.Mesh(new THREE.BoxGeometry(3.3, 0.14, 0.88), redMat);
    tailH.position.set(0, 0.15, 2.4);
    const tailV = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.6, 1.1), redMat);
    tailV.position.set(0, 0.88, 2.35);
    const prop = makePropeller(1.0);
    prop.position.set(0, 0, -3.85);
    propellers.prop.push(prop);

    const navL = new THREE.Mesh(
      new THREE.SphereGeometry(0.14, 6, 6),
      new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xff2222, emissiveIntensity: 4.0 })
    );
    navL.position.set(-4.52, 0.08, -0.5);
    const navR = new THREE.Mesh(
      new THREE.SphereGeometry(0.14, 6, 6),
      new THREE.MeshStandardMaterial({ color: 0x22c55e, emissive: 0x22ff55, emissiveIntensity: 4.0 })
    );
    navR.position.set(4.52, 0.08, -0.5);

    g.add(fuse, nose, canopy, wing, stripeL, stripeR, tailH, tailV, prop, navL, navR);
    root.add(g);
    models.prop = g;

    wreckageTemplates.prop = [
      { geo: new THREE.BoxGeometry(4.2, 0.2, 1.5), mat: redMat },
      { geo: new THREE.BoxGeometry(4.2, 0.2, 1.5), mat: redMat },
      { geo: new THREE.BoxGeometry(1.1, 1.0, 2.8), mat: creamMat },
      { geo: new THREE.BoxGeometry(1.1, 0.9, 2.2), mat: darkMat },
      { geo: new THREE.BoxGeometry(0.2, 1.5, 1.0), mat: redMat },
      { geo: new THREE.BoxGeometry(2.2, 0.18, 0.12), mat: darkMat },
    ];
  }

  // =========================================================================
  // 2. F-16 FIGHTER JET (Supersonic delta-wing with glowing afterburner!)
  // =========================================================================
  {
    const g = new THREE.Group();
    const fuse = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.72, 6.4, 12), jetGreyMat);
    fuse.rotation.x = Math.PI / 2;
    fuse.castShadow = true;

    const noseCone = new THREE.Mesh(new THREE.ConeGeometry(0.55, 2.8, 12), jetDarkMat);
    noseCone.rotation.x = -Math.PI / 2;
    noseCone.position.z = -4.6;

    const canopy = new THREE.Mesh(new THREE.CapsuleGeometry(0.44, 1.35, 6, 10), glassMat);
    canopy.rotation.x = Math.PI / 2;
    canopy.position.set(0, 0.56, -1.6);

    // Swept delta wings via ExtrudeGeometry
    const wingShape = new THREE.Shape();
    wingShape.moveTo(0, 0.8);
    wingShape.lineTo(4.4, 2.3);
    wingShape.lineTo(4.4, 1.4);
    wingShape.lineTo(0.8, -1.7);
    wingShape.lineTo(-0.8, -1.7);
    wingShape.lineTo(-4.4, 1.4);
    wingShape.lineTo(-4.4, 2.3);
    wingShape.closePath();

    const wingGeo = new THREE.ExtrudeGeometry(wingShape, { depth: 0.14, bevelEnabled: false });
    wingGeo.rotateX(Math.PI / 2);
    const wings = new THREE.Mesh(wingGeo, jetGreyMat);
    wings.position.set(0, 0.05, 0.1);
    wings.castShadow = true;

    // Red Danish roundel / squadron accent stripes
    const accentL = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.18, 0.5), redMat);
    accentL.position.set(-2.5, 0.02, 1.1);
    const accentR = accentL.clone();
    accentR.position.x = 2.5;

    // Swept vertical tail fin
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.1, 1.7), jetDarkMat);
    fin.position.set(0, 1.1, 2.45);
    fin.rotation.x = -0.35;

    const tailH = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.12, 1.1), jetDarkMat);
    tailH.position.set(0, 0.05, 2.9);

    // Jet engine nozzle + glowing afterburner cone!
    const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.48, 0.9, 12), darkMat);
    nozzle.rotation.x = Math.PI / 2;
    nozzle.position.z = 3.45;

    const abGeo = new THREE.ConeGeometry(0.45, 3.8, 12);
    abGeo.rotateX(Math.PI / 2);
    abGeo.translate(0, 0, 1.9);
    afterburnerMesh = new THREE.Mesh(
      abGeo,
      new THREE.MeshStandardMaterial({
        color: 0xff9f1c,
        emissive: 0xff6b00,
        emissiveIntensity: 4.5,
        transparent: true,
        opacity: 0.92,
      })
    );
    afterburnerMesh.position.set(0, 0, 3.7);

    const abCore = new THREE.Mesh(
      new THREE.ConeGeometry(0.24, 2.3, 10),
      new THREE.MeshStandardMaterial({
        color: 0xe0f2fe,
        emissive: 0x7dd3fc,
        emissiveIntensity: 5.5,
        transparent: true,
        opacity: 0.98,
      })
    );
    abCore.rotation.x = Math.PI / 2;
    abCore.position.z = 1.0;
    afterburnerMesh.add(abCore);

    afterburnerLight = new THREE.PointLight(0xff8c1a, 0, 18);
    afterburnerLight.position.set(0, 0, 4.4);

    g.add(fuse, noseCone, canopy, wings, accentL, accentR, fin, tailH, nozzle, afterburnerMesh, afterburnerLight);
    g.visible = false;
    root.add(g);
    models.jet = g;

    wreckageTemplates.jet = [
      { geo: new THREE.BoxGeometry(3.4, 0.16, 2.1), mat: jetGreyMat },
      { geo: new THREE.BoxGeometry(3.4, 0.16, 2.1), mat: jetGreyMat },
      { geo: new THREE.CylinderGeometry(0.5, 0.65, 3.0, 8), mat: jetGreyMat },
      { geo: new THREE.ConeGeometry(0.5, 2.4, 8), mat: jetDarkMat },
      { geo: new THREE.BoxGeometry(0.15, 2.0, 1.5), mat: jetDarkMat },
      { geo: new THREE.BoxGeometry(1.2, 0.4, 0.6), mat: redMat },
    ];
  }

  // =========================================================================
  // 3. HEAVY TWIN-ENGINE CARGO PLANE (Colossal wingspan & maximum demolition!)
  // =========================================================================
  {
    const g = new THREE.Group();
    const fuse = new THREE.Mesh(new THREE.BoxGeometry(2.1, 2.0, 9.6), heavyMat);
    fuse.castShadow = true;
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(2.16, 0.45, 9.4), navyMat);
    stripe.position.y = -0.15;
    const nose = new THREE.Mesh(new THREE.BoxGeometry(1.9, 1.55, 1.8), heavyMat);
    nose.position.set(0, -0.15, -5.4);
    const cockpit = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.72, 1.4), glassMat);
    cockpit.position.set(0, 0.78, -4.35);

    const wing = new THREE.Mesh(new THREE.BoxGeometry(15.2, 0.34, 2.4), heavyMat);
    wing.position.set(0, 0.62, -0.6);
    wing.castShadow = true;

    const wingTipL = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.36, 2.42), redMat);
    wingTipL.position.set(-6.8, 0.62, -0.6);
    const wingTipR = wingTipL.clone();
    wingTipR.position.x = 6.8;

    // Twin engine nacelles + spinning props
    [-3.6, 3.6].forEach((ex) => {
      const nac = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.56, 2.5, 10), darkMat);
      nac.rotation.x = Math.PI / 2;
      nac.position.set(ex, 0.35, -1.65);
      g.add(nac);
      const pr = makePropeller(1.25);
      pr.position.set(ex, 0.35, -3.0);
      g.add(pr);
      propellers.heavy.push(pr);
    });

    const tailH = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.22, 1.4), navyMat);
    tailH.position.set(0, 0.7, 4.4);
    const tailV = new THREE.Mesh(new THREE.BoxGeometry(0.28, 3.1, 2.1), navyMat);
    tailV.position.set(0, 2.15, 4.2);

    g.add(fuse, stripe, nose, cockpit, wing, wingTipL, wingTipR, tailH, tailV);
    g.visible = false;
    root.add(g);
    models.heavy = g;

    wreckageTemplates.heavy = [
      { geo: new THREE.BoxGeometry(6.2, 0.35, 2.3), mat: heavyMat },
      { geo: new THREE.BoxGeometry(6.2, 0.35, 2.3), mat: heavyMat },
      { geo: new THREE.BoxGeometry(2.0, 1.9, 4.4), mat: heavyMat },
      { geo: new THREE.BoxGeometry(2.0, 1.8, 3.8), mat: navyMat },
      { geo: new THREE.BoxGeometry(0.3, 3.0, 2.0), mat: navyMat },
      { geo: new THREE.CylinderGeometry(0.5, 0.5, 2.3, 8), mat: darkMat },
      { geo: new THREE.CylinderGeometry(0.5, 0.5, 2.3, 8), mat: darkMat },
    ];
  }

  // =========================================================================
  // Wingtip Vapor / Contrail Ribbons
  // =========================================================================
  const TRAIL_LEN = 32;
  const trails = [0, 1].map(() => {
    const positions = new Float32Array(TRAIL_LEN * 3);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const mat = new THREE.LineBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.42,
    });
    const line = new THREE.Line(geo, mat);
    line.frustumCulled = false;
    scene.add(line);
    return { line, positions, initialized: false };
  });

  let currentId = 'prop';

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

  function updateVisuals(dt, boosting, visible, isCockpit) {
    root.visible = visible && !isCockpit;

    // Spin propellers
    const props = propellers[currentId];
    if (props && props.length) {
      const spin = dt * (boosting ? 62 : 38);
      props.forEach((p, idx) => {
        p.rotation.z += idx % 2 === 0 ? spin : -spin;
      });
    }

    // Animate fighter jet HDR afterburner cone!
    if (currentId === 'jet' && afterburnerMesh) {
      const scaleZ = boosting ? 1.6 + Math.random() * 0.45 : 0.48 + Math.random() * 0.15;
      const scaleXY = boosting ? 1.18 + Math.random() * 0.18 : 0.65;
      afterburnerMesh.scale.set(scaleXY, scaleXY, scaleZ);
      afterburnerMesh.material.emissive.setHex(boosting ? 0xff5e00 : 0x38bdf8);
      afterburnerMesh.material.emissiveIntensity = boosting ? 5.8 : 2.6;
      afterburnerLight.intensity = boosting ? 42 : 8;
    }

    // Update wingtip trails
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
        // Shift trail backwards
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
      t.line.material.opacity = boosting ? 0.62 : 0.26;
    });
  }

  return {
    root,
    getSpec: () => AIRCRAFT_SPECS[currentId],
    getType: () => currentId,
    getWreckageParts: () => wreckageTemplates[currentId],
    setType,
    resetTrails,
    updateVisuals,
  };
}
