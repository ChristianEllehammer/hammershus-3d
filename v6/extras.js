import * as THREE from 'three';

// ============================================================================
// BORNHOLM EXTRA ENEMIES & ANTI-AIR FLAK SYSTEM
// 1. Bornholmslinjen Express Ferry ("Færgen") steaming across the Baltic Sea
// 2. Keramikværksted ("Keramikerne") — coastal ceramics studio + exploding pots
// 3. Anti-Air Flak Batteries ("Antiluftskyts") — activates after 1st target hit!
// ============================================================================

export function createBornholmExtras(scene) {
  const root = new THREE.Group();
  scene.add(root);

  // =========================================================================
  // 1. BORNHOLMSLINJEN EXPRESS FERRY ("FÆRGEN") — Destructible Sea Target!
  // =========================================================================
  const ferry = new THREE.Group();
  const hullRed = new THREE.MeshStandardMaterial({ color: 0xc8102e, roughness: 0.38, metalness: 0.18 });
  const deckWhite = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.35, metalness: 0.12 });
  const glassDark = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.15, metalness: 0.7 });

  const hull = new THREE.Mesh(new THREE.BoxGeometry(10, 4.2, 34), hullRed);
  hull.position.y = 2.0; hull.castShadow = true;
  const super1 = new THREE.Mesh(new THREE.BoxGeometry(8.8, 3.8, 24), deckWhite);
  super1.position.set(0, 5.8, -1); super1.castShadow = true;
  const bridge = new THREE.Mesh(new THREE.BoxGeometry(7.2, 2.4, 7), glassDark);
  bridge.position.set(0, 8.6, 5.5);
  const funnel = new THREE.Mesh(new THREE.BoxGeometry(3.2, 3.6, 4.5), hullRed);
  funnel.position.set(0, 9.2, -6.5);
  ferry.add(hull, super1, bridge, funnel);
  root.add(ferry);

  const ferryState = {
    alive: true,
    sinking: 0,
    angle: 0.8,
    radius: 145,
    hp: 100,
  };

  // =========================================================================
  // 2. KERAMIKVÆRKSTED ("KERAMIKERNE") — Bornholm Ceramics Workshop + Vases!
  // =========================================================================
  const pottery = new THREE.Group();
  const studioWall = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.85 });
  const studioRoof = new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.82 });
  const kilnBrick = new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.86 });
  const glazeCols = [0x0284c7, 0xd97706, 0x059669, 0xdb2777, 0x7c3aed];

  const mainHouse = new THREE.Mesh(new THREE.BoxGeometry(15, 6.5, 11), studioWall);
  mainHouse.position.y = 3.25; mainHouse.castShadow = true;
  const roof = new THREE.Mesh(new THREE.ConeGeometry(11.5, 5, 4), studioRoof);
  roof.rotation.y = Math.PI / 4; roof.position.y = 8.8; roof.castShadow = true;
  const kiln = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.8, 12, 10), kilnBrick);
  kiln.position.set(8.5, 6, -2);
  pottery.add(mainHouse, roof, kiln);

  // Giant decorative ceramic vases & pottery market display!
  const vases = [];
  for (let i = 0; i < 8; i++) {
    const vMat = new THREE.MeshStandardMaterial({ color: glazeCols[i % glazeCols.length], roughness: 0.2, metalness: 0.15 });
    const v = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.35, 2.8, 10), vMat);
    const vx = -10 + (i % 4) * 3.2;
    const vz = 7.5 + Math.floor(i / 4) * 3.0;
    v.position.set(vx, 1.4, vz);
    pottery.add(v);
    vases.push({ mesh: v, home: v.position.clone(), vel: new THREE.Vector3(), dynamic: false });
  }
  root.add(pottery);

  const potteryState = {
    alive: true,
    collapse: 0,
  };

  // =========================================================================
  // 3. ANTI-AIRCRAFT FLAK BATTERIES ("ANTILUFTSKYTS")
  // Dormant until first target is destroyed — then fires flak airbursts!
  // =========================================================================
  const turrets = [];
  const flakShells = [];
  const flakPuffs = [];

  const turretBaseMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.65, metalness: 0.45 });
  const barrelMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.4, metalness: 0.7 });
  const radarMat = new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xdc2626, emissiveIntensity: 2.2 });

  const shellGeo = new THREE.SphereGeometry(1.75, 8, 8);
  const shellMat = new THREE.MeshBasicMaterial({ color: 0xff3b1f });
  const puffGeo = new THREE.DodecahedronGeometry(4.6, 0);
  const beaconBeamGeo = new THREE.CylinderGeometry(0.45, 1.3, 42, 8, 1, true);
  const beaconBeamMat = new THREE.MeshBasicMaterial({ color: 0xef4444, transparent: true, opacity: 0.32, side: THREE.DoubleSide, depthWrite: false });

  let activeTier = {
    extraTurrets: 0,
    flakFireRate: 1.0,
    flakShellSpeed: 138,
    flakLeadFactor: 0.42,
  };

  function buildTurretsForLevel(level, terrainHeightFn, tierSpec = activeTier) {
    activeTier = { ...activeTier, ...(tierSpec || {}) };
    turrets.forEach((t) => root.remove(t.group));
    turrets.length = 0;
    flakShells.forEach((s) => root.remove(s.mesh));
    flakShells.length = 0;
    flakPuffs.forEach((p) => { root.remove(p.mesh); p.mesh.material.dispose(); });
    flakPuffs.length = 0;

    // Position pottery workshop nicely on Level 1 & Level 2 (hidden on Boss Level 3)
    pottery.visible = (level === 1 || level === 2);
    ferry.visible = (level === 1 || level === 2);
    if (level === 1) {
      const px = 86, pz = 34;
      pottery.position.set(px, terrainHeightFn(px, pz) - 0.5, pz);
    } else if (level === 2) {
      const px = -52, pz = -36;
      pottery.position.set(px, Math.max(5.0, terrainHeightFn(px, pz)), pz);
    }

    const baseSpots =
      level === 1
        ? [[-22, 16], [24, -18], [76, 6], [-48, -14], [46, 26], [12, 34]]
        : level === 2
          ? [[36, -8], [-58, 12], [-18, -54], [26, 24], [-42, -32], [50, -24]]
          : [[-38, -24], [38, 24], [-34, 34], [36, -34], [0, -46]];

    const baseCount = level === 3 ? 2 : 3;
    const spots = baseSpots.slice(0, Math.min(baseSpots.length, baseCount + (activeTier.extraTurrets || 0)));

    spots.forEach(([tx, tz], idx) => {
      const ty = Math.max(4.8, terrainHeightFn(tx, tz));
      const g = new THREE.Group();
      g.position.set(tx, ty, tz);
      const base = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 4.0, 3.0, 10), turretBaseMat);
      base.position.y = 1.5;
      const head = new THREE.Group();
      head.position.y = 3.2;
      const b1 = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.4, 6.5, 6), barrelMat);
      b1.rotation.x = -Math.PI / 3; b1.position.set(-0.9, 2.2, 2.2);
      const b2 = b1.clone(); b2.position.x = 0.9;
      const radar = new THREE.Mesh(new THREE.SphereGeometry(1.2, 8, 8), radarMat);
      radar.position.set(0, 2.2, -1.2);
      const beam = new THREE.Mesh(beaconBeamGeo, beaconBeamMat.clone());
      beam.position.y = 22;
      beam.visible = false;
      head.add(b1, b2, radar);
      g.add(base, head, beam);
      root.add(g);
      turrets.push({ group: g, head, radar, beam, pos: g.position, alive: true, cd: 1.6 + idx * 0.9 });
    });
  }

  let flakActive = false;

  function activateFlak() {
    if (flakActive) return false;
    flakActive = true;
    return true;
  }

  function resetAll(level, terrainHeightFn, tierSpec = null) {
    flakActive = false;
    ferryState.alive = true; ferryState.sinking = 0; ferryState.hp = 100;
    ferry.rotation.set(0, 0, 0);
    potteryState.alive = true; potteryState.collapse = 0;
    mainHouse.visible = true; roof.visible = true; kiln.visible = true;
    vases.forEach((v) => { v.dynamic = false; v.mesh.position.copy(v.home); v.mesh.rotation.set(0, 0, 0); v.vel.set(0, 0, 0); });
    buildTurretsForLevel(level, terrainHeightFn, tierSpec);
  }

  function checkBlastOnExtras(origin, radius, onEvent) {
    const rad = Math.max(20, radius);
    // 1. Ferry
    if (ferry.visible && ferryState.alive && ferry.position.distanceTo(origin) < rad + 16) {
      ferryState.alive = false;
      if (onEvent) onEvent({ kind: 'ferry', pos: ferry.position.clone(), pts: 3000, label: '⛴️ FÆRGEN SÆNKET' });
    }
    // 2. Ceramics Studio ("Keramikerne")
    if (pottery.visible && potteryState.alive && pottery.position.distanceTo(origin) < rad + 12) {
      potteryState.alive = false;
      mainHouse.visible = false; roof.visible = false; kiln.visible = false;
      vases.forEach((v) => {
        v.dynamic = true;
        v.vel.set((Math.random() - 0.5) * 32, 18 + Math.random() * 24, (Math.random() - 0.5) * 32);
      });
      if (onEvent) onEvent({ kind: 'pottery', pos: pottery.position.clone().add(new THREE.Vector3(0, 4, 0)), pts: 2000, label: '🏺 KERAMIKERNE' });
    }
    // 3. AA Flak Turrets
    for (const t of turrets) {
      if (t.alive && t.pos.distanceTo(origin) < rad + 6) {
        t.alive = false;
        t.group.visible = false;
        if (onEvent) onEvent({ kind: 'flak', pos: t.pos.clone(), pts: 1500, label: '🎯 ANTILUFTSKYTS' });
      }
    }
  }

  function getExtraTargets() {
    const out = [];
    if (ferry.visible && ferryState.alive) out.push({ pos: ferry.position.clone().add(new THREE.Vector3(0, 6, 0)), label: '⛴️ FÆRGEN', isKeg: true });
    if (pottery.visible && potteryState.alive) out.push({ pos: pottery.position.clone().add(new THREE.Vector3(0, 6, 0)), label: '🏺 KERAMIKERNE', isKeg: true });
    for (const t of turrets) {
      if (t.alive && flakActive) out.push({ pos: t.pos.clone().add(new THREE.Vector3(0, 4, 0)), label: '🎯 ANTILUFTSKYTS', isKeg: true });
    }
    return out;
  }

  function update(dt, elapsed, playerPos, isFlying, onFlakHit, playerVel = null) {
    // 1. Express Ferry steaming in a smooth Baltic Sea arc!
    if (ferry.visible) {
      if (ferryState.alive) {
        ferryState.angle += dt * 0.085;
        const fx = Math.cos(ferryState.angle) * ferryState.radius + 15;
        const fz = Math.sin(ferryState.angle) * ferryState.radius - 15;
        ferry.position.set(fx, Math.sin(elapsed * 2.1) * 0.4, fz);
        ferry.rotation.y = -ferryState.angle;
      } else if (ferryState.sinking < 1) {
        ferryState.sinking = Math.min(1, ferryState.sinking + dt * 0.22);
        ferry.position.y = -ferryState.sinking * 11;
        ferry.rotation.z = ferryState.sinking * 0.65;
        ferry.rotation.x = ferryState.sinking * 0.25;
      }
    }

    // 2. Exploding ceramic vases
    if (pottery.visible && !potteryState.alive) {
      for (const v of vases) {
        if (!v.dynamic) continue;
        v.vel.y -= 28 * dt;
        v.mesh.position.addScaledVector(v.vel, dt);
        v.mesh.rotation.x += 6 * dt; v.mesh.rotation.z += 5 * dt;
        if (v.mesh.position.y < 0.8) { v.mesh.position.y = 0.8; v.vel.y *= -0.3; v.vel.x *= 0.7; v.vel.z *= 0.7; }
      }
    }

    // 3. Anti-Air Flak Turrets
    for (const t of turrets) {
      if (!t.alive) continue;
      t.radar.visible = flakActive && (Math.floor(elapsed * 6) % 2 === 0);
      if (t.beam) {
        t.beam.visible = flakActive;
        t.beam.material.opacity = 0.2 + Math.sin(elapsed * 5) * 0.12;
      }
      if (!flakActive || !isFlying || !playerPos) continue;

      t.head.lookAt(playerPos);
      t.cd -= dt * (activeTier.flakFireRate || 1.0);
      const dist = t.pos.distanceTo(playerPos);
      if (t.cd <= 0 && dist < 430 && dist > 26) {
        t.cd = 1.85 + Math.random() * 0.9;
        const start = t.pos.clone().add(new THREE.Vector3(0, 5, 0));
        const shellSpd = activeTier.flakShellSpeed || 138;
        const travelT = Math.min(2.2, dist / shellSpd);
        const lead = playerVel ? playerVel.clone().multiplyScalar(travelT * (activeTier.flakLeadFactor || 0.42)) : new THREE.Vector3();
        const jitter = Math.max(7, 22 - (activeTier.flakLeadFactor || 0.42) * 14);
        const aimPt = playerPos.clone().add(lead).add(new THREE.Vector3((Math.random() - 0.5) * jitter, (Math.random() - 0.5) * (jitter * 0.65), (Math.random() - 0.5) * jitter));
        const vel = aimPt.clone().sub(start).normalize().multiplyScalar(shellSpd);
        const m = new THREE.Mesh(shellGeo, shellMat);
        m.position.copy(start);
        root.add(m);
        flakShells.push({ mesh: m, pos: start, vel, targetDist: start.distanceTo(aimPt), traveled: 0 });
      }
    }

    // Update Flak Shells -> Airburst Puffs!
    for (let i = flakShells.length - 1; i >= 0; i--) {
      const s = flakShells[i];
      const step = s.vel.clone().multiplyScalar(dt);
      s.pos.add(step);
      s.traveled += step.length();
      s.mesh.position.copy(s.pos);

      const nearPlayer = isFlying && playerPos && s.pos.distanceTo(playerPos) < 13.5;
      if (nearPlayer || s.traveled >= s.targetDist) {
        // Spawn dark iconic flak airburst cloud!
        const pm = new THREE.Mesh(puffGeo, new THREE.MeshBasicMaterial({ color: nearPlayer ? 0xff5500 : 0x262626, transparent: true, opacity: 0.85 }));
        pm.position.copy(s.pos);
        root.add(pm);
        flakPuffs.push({ mesh: pm, age: 0, maxAge: 1.5 });
        if (isFlying && playerPos && s.pos.distanceTo(playerPos) < 18 && onFlakHit) {
          onFlakHit(s.pos);
        }
        root.remove(s.mesh);
        flakShells.splice(i, 1);
      }
    }

    for (let i = flakPuffs.length - 1; i >= 0; i--) {
      const p = flakPuffs[i];
      p.age += dt;
      if (p.age >= p.maxAge) { root.remove(p.mesh); p.mesh.material.dispose(); flakPuffs.splice(i, 1); continue; }
      p.mesh.scale.addScalar(2.4 * dt);
      p.mesh.material.opacity = (1 - p.age / p.maxAge) * 0.82;
    }
  }

  function getIncomingThreats() {
    return flakShells.map((s) => s.pos);
  }

  function deflectNear(origin, radius) {
    let deflected = 0;
    for (let i = flakShells.length - 1; i >= 0; i--) {
      if (flakShells[i].pos.distanceTo(origin) < radius) {
        const pm = new THREE.Mesh(puffGeo, new THREE.MeshBasicMaterial({ color: 0xfde047, transparent: true, opacity: 0.9 }));
        pm.position.copy(flakShells[i].pos);
        root.add(pm);
        flakPuffs.push({ mesh: pm, age: 0, maxAge: 0.7 });
        root.remove(flakShells[i].mesh);
        flakShells.splice(i, 1);
        deflected++;
      }
    }
    return deflected;
  }

  return {
    root,
    resetAll,
    activateFlak,
    isFlakActive: () => flakActive,
    checkBlastOnExtras,
    getExtraTargets,
    getIncomingThreats,
    deflectNear,
    update,
  };
}
