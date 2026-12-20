import * as pc from 'playcanvas';
import {
  RAD2DEG,
  makeStandardMat,
  makeMeshEntity,
  createBoxMesh,
  createSphereMesh,
  createCylinderMesh,
  createConeMesh,
  createRockMesh,
} from './pbr.js?v=22';

// ============================================================================
// BORNHOLM EXTRA ENEMIES & VELOCITY-LEADING ANTI-AIR FLAK SYSTEM
// 1. Bornholmslinjen Express Ferry ("Færgen") steaming across the Baltic Sea
// 2. Keramikværksted ("Keramikerne") — coastal ceramics studio + exploding vases
// 3. Anti-Air Flak Batteries ("Antiluftskyts") w/ velocity lead & flare deflect
// ============================================================================

export function createBornholmExtras(app) {
  const device = app.graphicsDevice;
  const root = new pc.Entity('BornholmExtras');
  app.root.addChild(root);

  const unitBox = createBoxMesh(device, 1, 1, 1);

  // =========================================================================
  // 1. BORNHOLMSLINJEN EXPRESS FERRY ("FÆRGEN")
  // =========================================================================
  const ferry = new pc.Entity('ExpressFerry');
  root.addChild(ferry);
  const hullRed = makeStandardMat({ color: 0xc8102e, roughness: 0.38, metalness: 0.18 });
  const deckWhite = makeStandardMat({ color: 0xf8fafc, roughness: 0.35, metalness: 0.12 });
  const glassDark = makeStandardMat({ color: 0x0f172a, roughness: 0.15, metalness: 0.7 });

  makeMeshEntity('FHull', unitBox, hullRed, { parent: ferry, pos: [0, 2.0, 0], scale: [10, 4.2, 34], castShadows: true });
  makeMeshEntity('FSuper', unitBox, deckWhite, { parent: ferry, pos: [0, 5.8, -1], scale: [8.8, 3.8, 24], castShadows: true });
  makeMeshEntity('FBridge', unitBox, glassDark, { parent: ferry, pos: [0, 8.6, 5.5], scale: [7.2, 2.4, 7] });
  makeMeshEntity('FFunnel', unitBox, hullRed, { parent: ferry, pos: [0, 9.2, -6.5], scale: [3.2, 3.6, 4.5] });

  const ferryState = { alive: true, sinking: 0, angle: 0.8, radius: 145, hp: 100 };

  // =========================================================================
  // 2. KERAMIKVÆRKSTED ("KERAMIKERNE")
  // =========================================================================
  const pottery = new pc.Entity('Keramikerne');
  root.addChild(pottery);
  const studioWall = makeStandardMat({ color: 0xfef3c7, roughness: 0.85 });
  const studioRoof = makeStandardMat({ color: 0xb45309, roughness: 0.82 });
  const kilnBrick = makeStandardMat({ color: 0x991b1b, roughness: 0.86 });
  const glazeCols = [0x0284c7, 0xd97706, 0x059669, 0xdb2777, 0x7c3aed];

  const mainHouse = makeMeshEntity('StudioHouse', unitBox, studioWall, { parent: pottery, pos: [0, 3.25, 0], scale: [15, 6.5, 11], castShadows: true });
  const roof = makeMeshEntity('StudioRoof', createConeMesh(device, 11.5, 5, 4), studioRoof, { parent: pottery, pos: [0, 8.8, 0], rot: [0, 45, 0], castShadows: true });
  const kiln = makeMeshEntity('StudioKiln', createCylinderMesh(device, 1.4, 1.8, 12, 10), kilnBrick, { parent: pottery, pos: [8.5, 6, -2] });

  const vases = [];
  const vaseMesh = createCylinderMesh(device, 0.9, 1.35, 2.8, 10);
  for (let i = 0; i < 8; i++) {
    const vMat = makeStandardMat({ color: glazeCols[i % glazeCols.length], roughness: 0.2, metalness: 0.15 });
    const vx = -10 + (i % 4) * 3.2;
    const vz = 7.5 + Math.floor(i / 4) * 3.0;
    const v = makeMeshEntity(`Vase_${i}`, vaseMesh, vMat, { parent: pottery, pos: [vx, 1.4, vz] });
    vases.push({ entity: v, pos: new pc.Vec3(vx, 1.4, vz), home: new pc.Vec3(vx, 1.4, vz), vel: new pc.Vec3(), dynamic: false });
  }
  const potteryState = { alive: true };

  // =========================================================================
  // 3. ANTI-AIRCRAFT FLAK BATTERIES ("ANTILUFTSKYTS")
  // =========================================================================
  const turrets = [];
  const flakShells = [];
  const flakPuffs = [];

  const turretBaseMat = makeStandardMat({ color: 0x334155, roughness: 0.65, metalness: 0.45 });
  const barrelMat = makeStandardMat({ color: 0x0f172a, roughness: 0.4, metalness: 0.7 });
  const radarMat = makeStandardMat({ color: 0xef4444, emissive: 0xdc2626, emissiveIntensity: 2.2 });
  const shellMesh = createSphereMesh(device, 1.75, 8, 8);
  const shellMat = makeStandardMat({ color: 0xff3b1f, emissive: 0xff3b1f, emissiveIntensity: 3.5, useLighting: false });
  const puffMesh = createRockMesh(device, 4.6, 0.28, 1.0, 4);
  const beaconBeamMesh = createCylinderMesh(device, 0.45, 1.3, 42, 8);
  const turretBaseMesh = createCylinderMesh(device, 3.2, 4.0, 3.0, 10);
  const barrelMesh = createCylinderMesh(device, 0.32, 0.4, 6.5, 6);
  const radarMesh = createSphereMesh(device, 1.2, 8, 8);

  let activeTier = {
    extraTurrets: 0,
    flakFireRate: 1.0,
    flakShellSpeed: 138,
    flakLeadFactor: 0.42,
  };

  function buildTurretsForLevel(level, terrainHeightFn, tierSpec = activeTier) {
    activeTier = { ...activeTier, ...(tierSpec || {}) };
    turrets.forEach((t) => t.entity.destroy());
    turrets.length = 0;
    flakShells.forEach((s) => s.entity.destroy());
    flakShells.length = 0;
    flakPuffs.forEach((p) => p.entity.destroy());
    flakPuffs.length = 0;

    pottery.enabled = level === 1 || level === 2;
    ferry.enabled = level === 1 || level === 2;
    if (level === 1) {
      const px = 86, pz = 34;
      pottery.setLocalPosition(px, terrainHeightFn(px, pz) - 0.5, pz);
    } else if (level === 2) {
      const px = -52, pz = -36;
      pottery.setLocalPosition(px, Math.max(5.0, terrainHeightFn(px, pz)), pz);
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
      const g = new pc.Entity(`AATurret_${idx}`);
      g.setLocalPosition(tx, ty, tz);
      root.addChild(g);

      makeMeshEntity('Base', turretBaseMesh, turretBaseMat, { parent: g, pos: [0, 1.5, 0] });
      const head = new pc.Entity('TurretHead');
      head.setLocalPosition(0, 3.2, 0);
      g.addChild(head);
      // Point twin barrels along -Z (matches PlayCanvas Entity.lookAt!)
      makeMeshEntity('BarrelL', barrelMesh, barrelMat, { parent: head, pos: [-0.9, 2.2, -2.2], rot: [60, 0, 0] });
      makeMeshEntity('BarrelR', barrelMesh, barrelMat, { parent: head, pos: [0.9, 2.2, -2.2], rot: [60, 0, 0] });
      const radar = makeMeshEntity('Radar', radarMesh, radarMat, { parent: head, pos: [0, 2.2, 1.2] });

      const beamMat = makeStandardMat({
        color: 0xef4444, emissive: 0xef4444, emissiveIntensity: 1.4,
        opacity: 0.3, blendType: pc.BLEND_ADDITIVEALPHA, depthWrite: false, useLighting: false, cull: pc.CULLFACE_NONE,
      });
      const beam = makeMeshEntity('FlakBeacon', beaconBeamMesh, beamMat, { parent: g, pos: [0, 22, 0] });
      beam.enabled = false;

      turrets.push({ entity: g, head, radar, beam, beamMat, pos: new pc.Vec3(tx, ty, tz), alive: true, cd: 1.6 + idx * 0.9 });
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
    ferry.setLocalEulerAngles(0, 0, 0);
    potteryState.alive = true;
    mainHouse.enabled = true; roof.enabled = true; kiln.enabled = true;
    vases.forEach((v) => {
      v.dynamic = false;
      v.pos.copy(v.home);
      v.entity.setLocalPosition(v.home.x, v.home.y, v.home.z);
      v.entity.setLocalEulerAngles(0, 0, 0);
      v.vel.set(0, 0, 0);
    });
    buildTurretsForLevel(level, terrainHeightFn, tierSpec);
  }

  function checkBlastOnExtras(origin, radius, onEvent) {
    const rad = Math.max(20, radius);
    const ferryPos = ferry.getPosition();
    if (ferry.enabled && ferryState.alive && ferryPos.distance(origin) < rad + 16) {
      ferryState.alive = false;
      if (onEvent) onEvent({ kind: 'ferry', pos: ferryPos.clone(), pts: 3000, label: '⛴️ FÆRGEN SÆNKET' });
    }
    const potPos = pottery.getPosition();
    if (pottery.enabled && potteryState.alive && potPos.distance(origin) < rad + 12) {
      potteryState.alive = false;
      mainHouse.enabled = false; roof.enabled = false; kiln.enabled = false;
      vases.forEach((v) => {
        v.dynamic = true;
        v.vel.set((Math.random() - 0.5) * 32, 18 + Math.random() * 24, (Math.random() - 0.5) * 32);
      });
      if (onEvent) onEvent({ kind: 'pottery', pos: new pc.Vec3(potPos.x, potPos.y + 4, potPos.z), pts: 2000, label: '🏺 KERAMIKERNE' });
    }
    for (const t of turrets) {
      if (t.alive && t.pos.distance(origin) < rad + 6) {
        t.alive = false;
        t.entity.enabled = false;
        if (onEvent) onEvent({ kind: 'flak', pos: t.pos.clone(), pts: 1500, label: '🎯 ANTILUFTSKYTS' });
      }
    }
  }

  function getExtraTargets() {
    const out = [];
    if (ferry.enabled && ferryState.alive) {
      const fp = ferry.getPosition();
      out.push({ pos: new pc.Vec3(fp.x, fp.y + 6, fp.z), label: '⛴️ FÆRGEN', isKeg: true });
    }
    if (pottery.enabled && potteryState.alive) {
      const pp = pottery.getPosition();
      out.push({ pos: new pc.Vec3(pp.x, pp.y + 6, pp.z), label: '🏺 KERAMIKERNE', isKeg: true });
    }
    for (const t of turrets) {
      if (t.alive && flakActive) out.push({ pos: new pc.Vec3(t.pos.x, t.pos.y + 4, t.pos.z), label: '🎯 ANTILUFTSKYTS', isKeg: true });
    }
    return out;
  }

  function spawnPuff(pos, colorHex, maxAge) {
    const pMat = makeStandardMat({
      color: colorHex,
      emissive: colorHex === 0x262626 ? 0x111111 : colorHex,
      emissiveIntensity: colorHex === 0x262626 ? 0.1 : 1.8,
      opacity: 0.85,
      blendType: pc.BLEND_NORMAL,
      depthWrite: false,
      useLighting: false,
    });
    const pm = makeMeshEntity('FlakPuff', puffMesh, pMat, { parent: root, pos: [pos.x, pos.y, pos.z] });
    flakPuffs.push({ entity: pm, mat: pMat, scale: 1, age: 0, maxAge });
  }

  function update(dt, elapsed, playerPos, isFlying, onFlakHit, playerVel = null) {
    // 1. Express Ferry steaming in a smooth Baltic Sea arc
    if (ferry.enabled) {
      if (ferryState.alive) {
        ferryState.angle += dt * 0.085;
        const fx = Math.cos(ferryState.angle) * ferryState.radius + 15;
        const fz = Math.sin(ferryState.angle) * ferryState.radius - 15;
        ferry.setLocalPosition(fx, Math.sin(elapsed * 2.1) * 0.4, fz);
        ferry.setLocalEulerAngles(0, -ferryState.angle * RAD2DEG, 0);
      } else if (ferryState.sinking < 1) {
        ferryState.sinking = Math.min(1, ferryState.sinking + dt * 0.22);
        const cur = ferry.getLocalPosition();
        ferry.setLocalPosition(cur.x, -ferryState.sinking * 11, cur.z);
        ferry.setLocalEulerAngles(ferryState.sinking * 14, -ferryState.angle * RAD2DEG, ferryState.sinking * 37);
      }
    }

    // 2. Exploding ceramic vases
    if (pottery.enabled && !potteryState.alive) {
      for (const v of vases) {
        if (!v.dynamic) continue;
        v.vel.y -= 28 * dt;
        v.pos.x += v.vel.x * dt; v.pos.y += v.vel.y * dt; v.pos.z += v.vel.z * dt;
        if (v.pos.y < 0.8) { v.pos.y = 0.8; v.vel.y *= -0.3; v.vel.x *= 0.7; v.vel.z *= 0.7; }
        v.entity.setLocalPosition(v.pos.x, v.pos.y, v.pos.z);
        v.entity.rotateLocal(340 * dt, 0, 280 * dt);
      }
    }

    // 3. Velocity-leading Anti-Air Flak Turrets
    for (const t of turrets) {
      if (!t.alive) continue;
      t.radar.enabled = flakActive && (Math.floor(elapsed * 6) % 2 === 0);
      t.beam.enabled = flakActive;
      if (!flakActive || !isFlying || !playerPos) continue;

      t.head.lookAt(playerPos);
      t.cd -= dt * (activeTier.flakFireRate || 1.0);
      const dist = t.pos.distance(playerPos);
      if (t.cd <= 0 && dist < 430 && dist > 26) {
        t.cd = 1.85 + Math.random() * 0.9;
        const start = new pc.Vec3(t.pos.x, t.pos.y + 5, t.pos.z);
        const shellSpd = activeTier.flakShellSpeed || 138;
        const travelT = Math.min(2.2, dist / shellSpd);
        const lf = activeTier.flakLeadFactor || 0.42;
        const jitter = Math.max(7, 22 - lf * 14);
        const aimPt = new pc.Vec3(
          playerPos.x + (playerVel ? playerVel.x * travelT * lf : 0) + (Math.random() - 0.5) * jitter,
          playerPos.y + (playerVel ? playerVel.y * travelT * lf : 0) + (Math.random() - 0.5) * jitter * 0.65,
          playerPos.z + (playerVel ? playerVel.z * travelT * lf : 0) + (Math.random() - 0.5) * jitter
        );
        const vel = new pc.Vec3().sub2(aimPt, start).normalize().scale(shellSpd);
        const m = makeMeshEntity('FlakShell', shellMesh, shellMat, { parent: root, pos: [start.x, start.y, start.z] });
        flakShells.push({ entity: m, pos: start, vel, targetDist: start.distance(aimPt), traveled: 0 });
      }
    }

    // Update Flak Shells -> Airburst Puffs
    for (let i = flakShells.length - 1; i >= 0; i--) {
      const s = flakShells[i];
      const dx = s.vel.x * dt, dy = s.vel.y * dt, dz = s.vel.z * dt;
      s.pos.x += dx; s.pos.y += dy; s.pos.z += dz;
      s.traveled += Math.hypot(dx, dy, dz);
      s.entity.setLocalPosition(s.pos.x, s.pos.y, s.pos.z);

      const nearPlayer = isFlying && playerPos && s.pos.distance(playerPos) < 13.5;
      if (nearPlayer || s.traveled >= s.targetDist) {
        spawnPuff(s.pos, nearPlayer ? 0xff5500 : 0x262626, 1.5);
        if (isFlying && playerPos && s.pos.distance(playerPos) < 18 && onFlakHit) {
          onFlakHit(s.pos);
        }
        s.entity.destroy();
        flakShells.splice(i, 1);
      }
    }

    for (let i = flakPuffs.length - 1; i >= 0; i--) {
      const p = flakPuffs[i];
      p.age += dt;
      if (p.age >= p.maxAge) {
        p.entity.destroy();
        flakPuffs.splice(i, 1);
        continue;
      }
      p.scale += 2.4 * dt;
      p.entity.setLocalScale(p.scale, p.scale, p.scale);
      p.mat.opacity = (1 - p.age / p.maxAge) * 0.82;
      p.mat.update();
    }
  }

  function getIncomingThreats() {
    return flakShells.map((s) => s.pos);
  }

  function deflectNear(origin, radius) {
    let deflected = 0;
    for (let i = flakShells.length - 1; i >= 0; i--) {
      if (flakShells[i].pos.distance(origin) < radius) {
        spawnPuff(flakShells[i].pos, 0xfde047, 0.7);
        flakShells[i].entity.destroy();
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
