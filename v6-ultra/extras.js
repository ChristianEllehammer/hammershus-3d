import * as BABYLON from '@babylonjs/core';

// ============================================================================
// BORNHOLM EXTRA ENEMIES & ANTI-AIR FLAK SYSTEM
// 1. Bornholmslinjen Express Ferry ("Færgen") — feeds live position & heading
//    into the Baltic Sea Gerstner shader for real-time Kelvin Foam Wake!
// 2. Keramikværksted ("Keramikerne") — coastal ceramics studio + exploding vases
// 3. Anti-Air Flak Batteries ("Antiluftskyts") — activates after 1st hit!
// ============================================================================

export function createBornholmExtras(scene, gfx) {
  const root = new BABYLON.TransformNode('bornholmExtras', scene);

  const makePBR = (name, hex, rough = 0.6, metal = 0.15, emHex = null, emScale = 1) => {
    const m = new BABYLON.PBRMaterial(name, scene);
    m.albedoColor = BABYLON.Color3.FromHexString(hex);
    m.roughness = rough; m.metallic = metal;
    if (emHex) m.emissiveColor = BABYLON.Color3.FromHexString(emHex).scale(emScale);
    return m;
  };

  // =========================================================================
  // 1. BORNHOLMSLINJEN EXPRESS FERRY ("FÆRGEN")
  // =========================================================================
  const ferry = new BABYLON.TransformNode('expressFerry', scene);
  ferry.parent = root;
  const hullRed = makePBR('efHullRed', '#c8102e', 0.36, 0.2);
  const deckWhite = makePBR('efDeckW', '#f8fafc', 0.34, 0.12);
  const glassDark = makePBR('efGlassD', '#0f172a', 0.12, 0.78);

  const hull = BABYLON.MeshBuilder.CreateBox('efHull', { width: 10, height: 4.2, depth: 34 }, scene);
  hull.position.y = 2.0; hull.material = hullRed; hull.parent = ferry;
  const super1 = BABYLON.MeshBuilder.CreateBox('efSuper', { width: 8.8, height: 3.8, depth: 24 }, scene);
  super1.position.set(0, 5.8, -1); super1.material = deckWhite; super1.parent = ferry;
  const bridge = BABYLON.MeshBuilder.CreateBox('efBridge', { width: 7.2, height: 2.4, depth: 7 }, scene);
  bridge.position.set(0, 8.6, 5.5); bridge.material = glassDark; bridge.parent = ferry;
  const funnel = BABYLON.MeshBuilder.CreateBox('efFunnel', { width: 3.2, height: 3.6, depth: 4.5 }, scene);
  funnel.position.set(0, 9.2, -6.5); funnel.material = hullRed; funnel.parent = ferry;

  const ferryState = {
    alive: true,
    sinking: 0,
    angle: 0.8,
    radius: 145,
    hp: 100,
    dirX: 0,
    dirZ: 1,
  };

  // =========================================================================
  // 2. KERAMIKVÆRKSTED ("KERAMIKERNE")
  // =========================================================================
  const pottery = new BABYLON.TransformNode('keramikerne', scene);
  pottery.parent = root;
  const studioWall = makePBR('potWall', '#fef3c7', 0.85, 0.03);
  const studioRoof = makePBR('potRoof', '#b45309', 0.82, 0.04);
  const kilnBrick = makePBR('potKiln', '#991b1b', 0.86, 0.04);
  const glazeCols = ['#0284c7', '#d97706', '#059669', '#db2777', '#7c3aed'];

  const mainHouse = BABYLON.MeshBuilder.CreateBox('potHouse', { width: 15, height: 6.5, depth: 11 }, scene);
  mainHouse.position.y = 3.25; mainHouse.material = studioWall; mainHouse.parent = pottery;
  const roof = BABYLON.MeshBuilder.CreateCylinder('potRoofM', { diameterTop: 0, diameterBottom: 23, height: 5, tessellation: 4 }, scene);
  roof.rotation.y = Math.PI / 4; roof.position.y = 8.8; roof.material = studioRoof; roof.parent = pottery;
  const kiln = BABYLON.MeshBuilder.CreateCylinder('potKilnM', { diameterTop: 2.8, diameterBottom: 3.6, height: 12, tessellation: 10 }, scene);
  kiln.position.set(8.5, 6, -2); kiln.material = kilnBrick; kiln.parent = pottery;

  const vases = [];
  for (let i = 0; i < 8; i++) {
    const vMat = makePBR(`potVaseM_${i}`, glazeCols[i % glazeCols.length], 0.18, 0.18);
    const v = BABYLON.MeshBuilder.CreateCylinder(`potVase_${i}`, { diameterTop: 1.8, diameterBottom: 2.7, height: 2.8, tessellation: 10 }, scene);
    const vx = -10 + (i % 4) * 3.2;
    const vz = 7.5 + Math.floor(i / 4) * 3.0;
    v.position.set(vx, 1.4, vz); v.material = vMat; v.parent = pottery;
    vases.push({ mesh: v, home: v.position.clone(), vel: new BABYLON.Vector3(), dynamic: false });
  }
  const potteryState = { alive: true, collapse: 0 };

  // =========================================================================
  // 3. ANTI-AIRCRAFT FLAK BATTERIES ("ANTILUFTSKYTS")
  // =========================================================================
  const turrets = [];
  const flakShells = [];
  const flakPuffs = [];

  const turretBaseMat = makePBR('flakBaseM', '#334155', 0.65, 0.45);
  const barrelMat = makePBR('flakBarM', '#0f172a', 0.4, 0.72);
  const radarMat = makePBR('flakRadM', '#ef4444', 0.3, 0.1, '#dc2626', 2.4);

  const shellMat = new BABYLON.StandardMaterial('flakShellM', scene);
  shellMat.emissiveColor = new BABYLON.Color3(2.8, 0.45, 0.15);
  shellMat.disableLighting = true;

  let activeTier = {
    extraTurrets: 0,
    flakFireRate: 1.0,
    flakShellSpeed: 138,
    flakLeadFactor: 0.42,
  };

  function buildTurretsForLevel(level, terrainHeightFn, tierSpec = activeTier) {
    activeTier = { ...activeTier, ...(tierSpec || {}) };
    turrets.forEach((t) => t.group.dispose());
    turrets.length = 0;
    flakShells.forEach((s) => s.mesh.dispose());
    flakShells.length = 0;
    flakPuffs.forEach((p) => { p.mesh.dispose(); p.mat.dispose(); });
    flakPuffs.length = 0;

    pottery.setEnabled(level === 1 || level === 2);
    ferry.setEnabled(level === 1 || level === 2);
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
      const g = new BABYLON.TransformNode(`aaTurret_${idx}`, scene);
      g.position.set(tx, ty, tz); g.parent = root;

      const base = BABYLON.MeshBuilder.CreateCylinder(`aaB_${idx}`, { diameterTop: 6.4, diameterBottom: 8.0, height: 3.0, tessellation: 10 }, scene);
      base.position.y = 1.5; base.material = turretBaseMat; base.parent = g;

      const head = new BABYLON.TransformNode(`aaH_${idx}`, scene);
      head.position.y = 3.2; head.parent = g;

      for (const side of [-0.9, 0.9]) {
        const bar = BABYLON.MeshBuilder.CreateCylinder(`aaBar_${idx}_${side}`, { diameterTop: 0.64, diameterBottom: 0.8, height: 6.5, tessellation: 6 }, scene);
        bar.rotation.x = Math.PI / 3; bar.position.set(side, 2.2, 2.2);
        bar.material = barrelMat; bar.parent = head;
      }

      const radar = BABYLON.MeshBuilder.CreateSphere(`aaRad_${idx}`, { diameter: 2.4, segments: 8 }, scene);
      radar.position.set(0, 2.2, -1.2); radar.material = radarMat; radar.parent = head;

      const beamMat = new BABYLON.StandardMaterial(`aaBeamM_${idx}`, scene);
      beamMat.emissiveColor = BABYLON.Color3.FromHexString('#ef4444');
      beamMat.disableLighting = true; beamMat.alpha = 0.28;
      beamMat.backFaceCulling = false; beamMat.disableDepthWrite = true;
      const beam = BABYLON.MeshBuilder.CreateCylinder(`aaBeam_${idx}`, { diameterTop: 0.9, diameterBottom: 2.6, height: 42, tessellation: 8, sideOrientation: BABYLON.Mesh.DOUBLESIDE }, scene);
      beam.position.y = 22; beam.material = beamMat; beam.setEnabled(false); beam.parent = g;

      turrets.push({ group: g, head, radar, beam, beamMat, pos: g.position, alive: true, cd: 1.6 + idx * 0.9 });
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
    mainHouse.setEnabled(true); roof.setEnabled(true); kiln.setEnabled(true);
    vases.forEach((v) => { v.dynamic = false; v.mesh.position.copyFrom(v.home); v.mesh.rotation.set(0, 0, 0); v.vel.set(0, 0, 0); });
    buildTurretsForLevel(level, terrainHeightFn, tierSpec);
  }

  function checkBlastOnExtras(origin, radius, onEvent) {
    const rad = Math.max(20, radius);
    if (ferry.isEnabled() && ferryState.alive && BABYLON.Vector3.Distance(ferry.position, origin) < rad + 16) {
      ferryState.alive = false;
      if (onEvent) onEvent({ kind: 'ferry', pos: ferry.position.clone(), pts: 3000, label: '⛴️ FÆRGEN SÆNKET' });
    }
    if (pottery.isEnabled() && potteryState.alive && BABYLON.Vector3.Distance(pottery.position, origin) < rad + 12) {
      potteryState.alive = false;
      mainHouse.setEnabled(false); roof.setEnabled(false); kiln.setEnabled(false);
      vases.forEach((v) => {
        v.dynamic = true;
        v.vel.set((Math.random() - 0.5) * 32, 18 + Math.random() * 24, (Math.random() - 0.5) * 32);
      });
      if (onEvent) onEvent({ kind: 'pottery', pos: pottery.position.add(new BABYLON.Vector3(0, 4, 0)), pts: 2000, label: '🏺 KERAMIKERNE' });
    }
    for (const t of turrets) {
      if (t.alive && BABYLON.Vector3.Distance(t.pos, origin) < rad + 6) {
        t.alive = false;
        t.group.setEnabled(false);
        if (onEvent) onEvent({ kind: 'flak', pos: t.pos.clone(), pts: 1500, label: '🎯 ANTILUFTSKYTS' });
      }
    }
  }

  function getExtraTargets() {
    const out = [];
    if (ferry.isEnabled() && ferryState.alive) out.push({ pos: ferry.position.add(new BABYLON.Vector3(0, 6, 0)), label: '⛴️ FÆRGEN', isKeg: true });
    if (pottery.isEnabled() && potteryState.alive) out.push({ pos: pottery.position.add(new BABYLON.Vector3(0, 6, 0)), label: '🏺 KERAMIKERNE', isKeg: true });
    for (const t of turrets) {
      if (t.alive && flakActive) out.push({ pos: t.pos.add(new BABYLON.Vector3(0, 4, 0)), label: '🎯 ANTILUFTSKYTS', isKeg: true });
    }
    return out;
  }

  function getFerryWakeInfo() {
    return {
      x: ferry.position.x,
      z: ferry.position.z,
      dirX: ferryState.dirX,
      dirZ: ferryState.dirZ,
      active: ferry.isEnabled() && ferryState.alive,
    };
  }

  function spawnFlakPuff(pos, hex, maxAge) {
    const mat = new BABYLON.StandardMaterial(`flakPuffM_${Date.now()}`, scene);
    mat.emissiveColor = BABYLON.Color3.FromHexString(hex);
    mat.disableLighting = true;
    mat.alpha = 0.85;
    const pm = BABYLON.MeshBuilder.CreatePolyhedron(`flakPuff_${Date.now()}`, { type: 2, size: 4.2 }, scene);
    pm.position.copyFrom(pos);
    pm.material = mat;
    pm.parent = root;
    flakPuffs.push({ mesh: pm, mat, age: 0, maxAge });
  }

  function update(dt, elapsed, playerPos, isFlying, onFlakHit, playerVel = null) {
    // 1. Express Ferry ("Færgen") steaming smoothly across the Baltic Sea!
    if (ferry.isEnabled()) {
      if (ferryState.alive) {
        ferryState.angle += dt * 0.085;
        const fx = Math.cos(ferryState.angle) * ferryState.radius + 15;
        const fz = Math.sin(ferryState.angle) * ferryState.radius - 15;
        const dx = -Math.sin(ferryState.angle);
        const dz = Math.cos(ferryState.angle);
        ferryState.dirX = dx;
        ferryState.dirZ = dz;
        ferry.position.set(fx, Math.sin(elapsed * 2.1) * 0.4, fz);
        ferry.rotation.y = Math.atan2(dx, dz);
      } else if (ferryState.sinking < 1) {
        ferryState.sinking = Math.min(1, ferryState.sinking + dt * 0.22);
        ferry.position.y = -ferryState.sinking * 11;
        ferry.rotation.z = ferryState.sinking * 0.65;
        ferry.rotation.x = ferryState.sinking * 0.25;
      }
    }

    // 2. Exploding ceramic vases
    if (pottery.isEnabled() && !potteryState.alive) {
      for (const v of vases) {
        if (!v.dynamic) continue;
        v.vel.y -= 28 * dt;
        v.mesh.position.x += v.vel.x * dt;
        v.mesh.position.y += v.vel.y * dt;
        v.mesh.position.z += v.vel.z * dt;
        v.mesh.rotation.x += 6 * dt; v.mesh.rotation.z += 5 * dt;
        if (v.mesh.position.y < 0.8) {
          v.mesh.position.y = 0.8; v.vel.y *= -0.3; v.vel.x *= 0.7; v.vel.z *= 0.7;
        }
      }
    }

    // 3. Anti-Air Flak Turrets
    for (const t of turrets) {
      if (!t.alive) continue;
      t.radar.setEnabled(flakActive && (Math.floor(elapsed * 6) % 2 === 0));
      t.beam.setEnabled(flakActive);
      if (flakActive) t.beamMat.alpha = 0.2 + Math.sin(elapsed * 5) * 0.12;
      if (!flakActive || !isFlying || !playerPos) continue;

      t.head.lookAt(playerPos);
      t.cd -= dt * (activeTier.flakFireRate || 1.0);
      const dist = BABYLON.Vector3.Distance(t.pos, playerPos);
      if (t.cd <= 0 && dist < 430 && dist > 26) {
        t.cd = 1.85 + Math.random() * 0.9;
        const start = t.pos.add(new BABYLON.Vector3(0, 5, 0));
        const shellSpd = activeTier.flakShellSpeed || 138;
        const travelT = Math.min(2.2, dist / shellSpd);
        const lead = playerVel ? playerVel.scale(travelT * (activeTier.flakLeadFactor || 0.42)) : BABYLON.Vector3.Zero();
        const jitter = Math.max(7, 22 - (activeTier.flakLeadFactor || 0.42) * 14);
        const aimPt = playerPos.add(lead).add(new BABYLON.Vector3(
          (Math.random() - 0.5) * jitter,
          (Math.random() - 0.5) * (jitter * 0.65),
          (Math.random() - 0.5) * jitter
        ));
        const vel = aimPt.subtract(start).normalize().scale(shellSpd);
        const m = BABYLON.MeshBuilder.CreateSphere(`flakSh_${Date.now()}`, { diameter: 3.5, segments: 6 }, scene);
        m.material = shellMat; m.position.copyFrom(start); m.parent = root;
        flakShells.push({ mesh: m, pos: start, vel, targetDist: BABYLON.Vector3.Distance(start, aimPt), traveled: 0 });
      }
    }

    // Update Flak Shells -> Airburst Puffs + Dynamic PointLight flash!
    for (let i = flakShells.length - 1; i >= 0; i--) {
      const s = flakShells[i];
      const step = s.vel.scale(dt);
      s.pos.addInPlace(step);
      s.traveled += step.length();
      s.mesh.position.copyFrom(s.pos);

      const nearPlayer = isFlying && playerPos && BABYLON.Vector3.Distance(s.pos, playerPos) < 13.5;
      if (nearPlayer || s.traveled >= s.targetDist) {
        spawnFlakPuff(s.pos, nearPlayer ? '#ff5500' : '#262626', 1.5);
        if (gfx) gfx.burstFlakAirburst(s.pos, nearPlayer);
        if (isFlying && playerPos && BABYLON.Vector3.Distance(s.pos, playerPos) < 18 && onFlakHit) {
          onFlakHit(s.pos);
        }
        s.mesh.dispose();
        flakShells.splice(i, 1);
      }
    }

    for (let i = flakPuffs.length - 1; i >= 0; i--) {
      const p = flakPuffs[i];
      p.age += dt;
      if (p.age >= p.maxAge) {
        p.mesh.dispose(); p.mat.dispose();
        flakPuffs.splice(i, 1);
        continue;
      }
      const sc = p.mesh.scaling.x + 2.4 * dt;
      p.mesh.scaling.setAll(sc);
      p.mat.alpha = (1 - p.age / p.maxAge) * 0.82;
    }
  }

  function getIncomingThreats() {
    return flakShells.map((s) => s.pos);
  }

  function deflectNear(origin, radius) {
    let deflected = 0;
    for (let i = flakShells.length - 1; i >= 0; i--) {
      if (BABYLON.Vector3.Distance(flakShells[i].pos, origin) < radius) {
        spawnFlakPuff(flakShells[i].pos, '#fde047', 0.7);
        if (gfx) gfx.triggerExplosionLight(flakShells[i].pos, 1800, new BABYLON.Color3(1.0, 0.88, 0.35), 9);
        flakShells[i].mesh.dispose();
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
    getFerryWakeInfo,
    deflectNear,
    update,
  };
}
