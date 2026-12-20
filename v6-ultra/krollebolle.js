import * as BABYLON from '@babylonjs/core';

// ============================================================================
// LEVEL 3 · SECRET BOSS: GIGANTISK KRØLLEBØLLE (BORNHOLMS TROLD)
// Colossal 65m underground troll rising from Langebjerg granite crags!
// Curly coiled tail & belly 2× crit weakpoints, Phase 2 Enrage, predictive
// multi-boulder barrages, & dramatic collapse!
// ============================================================================

function smoothstep(e0, e1, x) {
  const k = Math.max(0, Math.min(1, (x - e0) / (e1 - e0)));
  return k * k * (3 - 2 * k);
}

export function getBossTerrainHeight(x, z) {
  const r = Math.hypot(x, z);
  const island = (1 - smoothstep(42, 92, r)) * 28;
  const crags = (Math.sin(x * 0.08) * Math.cos(z * 0.08) * 6 + Math.sin((x + z) * 0.05) * 4) * (1 - smoothstep(35, 85, r));
  const craterDip = Math.exp(-(r * r) / 520) * 6;
  return Math.max(-4, island + crags - craterDip);
}

export function createKrollebolleBoss(scene, gfx) {
  const root = new BABYLON.TransformNode('krollebolleRoot', scene);
  root.setEnabled(false);

  // Granite Langebjerg Boss Arena Island
  const terrain = BABYLON.MeshBuilder.CreateGround('bossTerrain', { width: 520, height: 520, subdivisions: 96, updatable: true }, scene);
  terrain.parent = root;
  const pAttr = terrain.getVerticesData(BABYLON.VertexBuffer.PositionKind);
  const indices = terrain.getIndices();
  const count = pAttr.length / 3;
  const cols = new Float32Array(count * 4);
  const cDark = BABYLON.Color3.FromHexString('#161224');
  const cRock = BABYLON.Color3.FromHexString('#4c4252');
  const cMoss = BABYLON.Color3.FromHexString('#3a4d34');

  for (let i = 0; i < count; i++) {
    const x = pAttr[i * 3], z = pAttr[i * 3 + 2];
    const y = getBossTerrainHeight(x, z);
    pAttr[i * 3 + 1] = y;
    const c = y < 0.5 ? cDark : y < 14 ? cRock : cMoss;
    cols[i * 4] = c.r; cols[i * 4 + 1] = c.g; cols[i * 4 + 2] = c.b; cols[i * 4 + 3] = 1;
  }
  terrain.updateVerticesData(BABYLON.VertexBuffer.PositionKind, pAttr);
  const nrms = new Float32Array(pAttr.length);
  BABYLON.VertexData.ComputeNormals(pAttr, indices, nrms);
  terrain.updateVerticesData(BABYLON.VertexBuffer.NormalKind, nrms);
  terrain.setVerticesData(BABYLON.VertexBuffer.ColorKind, cols);

  const tMat = new BABYLON.PBRMaterial('bossTerrainMat', scene);
  tMat.albedoColor = new BABYLON.Color3(1, 1, 1); tMat.roughness = 0.92; tMat.metallic = 0.04;
  terrain.material = tMat;
  terrain.receiveShadows = true;

  const makePBR = (name, hex, rough = 0.8, metal = 0.06, emHex = null, emScale = 1) => {
    const m = new BABYLON.PBRMaterial(name, scene);
    m.albedoColor = BABYLON.Color3.FromHexString(hex);
    m.roughness = rough; m.metallic = metal;
    if (emHex) m.emissiveColor = BABYLON.Color3.FromHexString(emHex).scale(emScale);
    return m;
  };

  const pillarMat = makePBR('kbPillar', '#57534e', 0.9);
  const runeMat = makePBR('kbRune', '#f59e0b', 0.35, 0.2, '#d97706', 2.2);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const px = Math.cos(a) * 44, pz = Math.sin(a) * 44;
    const py = getBossTerrainHeight(px, pz);
    const p = BABYLON.MeshBuilder.CreateBox(`kbMon_${i}`, { width: 4.5, height: 18, depth: 4.5 }, scene);
    p.position.set(px, py + 8, pz); p.rotation.y = a; p.material = pillarMat; p.parent = root;
    const rBand = BABYLON.MeshBuilder.CreateBox(`kbMonR_${i}`, { width: 4.8, height: 1.4, depth: 4.8 }, scene);
    rBand.position.set(px, py + 13, pz); rBand.rotation.y = a; rBand.material = runeMat; rBand.parent = root;
  }

  // =========================================================================
  // THE GIGANTIC KRØLLEBØLLE (65m tall Bornholm Troll!)
  // =========================================================================
  const bossGroup = new BABYLON.TransformNode('krollebolleBody', scene);
  const baseY = getBossTerrainHeight(0, 0) + 1;
  bossGroup.position.set(0, baseY, 0);
  bossGroup.parent = root;

  const skinMat = makePBR('kbSkin', '#b88b6a', 0.82);
  const bellyMat = makePBR('kbBelly', '#d4a882', 0.78, 0.05, '#6b21a8', 0.35);
  const vestMat = makePBR('kbVest', '#3f6212', 0.88);
  const noseMat = makePBR('kbNose', '#d9756c', 0.7);
  const hatRedMat = makePBR('kbHat', '#c8102e', 0.72);
  const whiteMat = makePBR('kbWhite', '#f8fafc', 0.75);
  const eyeMat = makePBR('kbEye', '#fef08a', 0.2, 0.1, '#f59e0b', 3.4);
  const darkMat = makePBR('kbDark', '#1e1b18', 0.9);
  const tailMat = makePBR('kbTail', '#9a6b4c', 0.75, 0.06, '#ea580c', 0.5);

  function place(mesh, parent, mat, x, y, z, rx = 0, ry = 0, rz = 0) {
    mesh.material = mat;
    mesh.position.set(x, y, z);
    mesh.rotation.set(rx, ry, rz);
    mesh.parent = parent;
    if (gfx) gfx.registerShadowCaster(mesh, false);
    return mesh;
  }

  // Legs & oversized boots
  place(BABYLON.MeshBuilder.CreateCylinder('kbLL', { diameterTop: 10.4, diameterBottom: 12.4, height: 16, tessellation: 12 }, scene), bossGroup, vestMat, -8.5, 8, 0);
  place(BABYLON.MeshBuilder.CreateCylinder('kbRL', { diameterTop: 10.4, diameterBottom: 12.4, height: 16, tessellation: 12 }, scene), bossGroup, vestMat, 8.5, 8, 0);
  place(BABYLON.MeshBuilder.CreateBox('kbLB', { width: 10, height: 5.5, depth: 14 }, scene), bossGroup, darkMat, -8.5, 2.5, 3);
  place(BABYLON.MeshBuilder.CreateBox('kbRB', { width: 10, height: 5.5, depth: 14 }, scene), bossGroup, darkMat, 8.5, 2.5, 3);

  // Huge round torso + glowing belly 2× weakpoint
  place(BABYLON.MeshBuilder.CreateSphere('kbTorso', { diameter: 34, segments: 16 }, scene), bossGroup, vestMat, 0, 27, 0);
  const bellyWeak = place(BABYLON.MeshBuilder.CreateSphere('kbBelly', { diameter: 24.4, segments: 14 }, scene), bossGroup, bellyMat, 0, 25, 8.5);
  place(BABYLON.MeshBuilder.CreateTorus('kbBelt', { diameter: 32.4, thickness: 3.0, tessellation: 24 }, scene), bossGroup, darkMat, 0, 19, 0);
  place(BABYLON.MeshBuilder.CreateBox('kbBuckle', { width: 6, height: 5, depth: 2.5 }, scene), bossGroup, runeMat, 0, 19, 16.5);

  // Expressive Troll Head
  const headGroup = new BABYLON.TransformNode('kbHead', scene);
  headGroup.position.set(0, 47, 1.5); headGroup.parent = bossGroup;
  place(BABYLON.MeshBuilder.CreateSphere('kbHeadS', { diameter: 23, segments: 16 }, scene), headGroup, skinMat, 0, 0, 0);
  place(BABYLON.MeshBuilder.CreateSphere('kbNose', { diameter: 8.8, segments: 12 }, scene), headGroup, noseMat, 0, -1, 11.2);
  place(BABYLON.MeshBuilder.CreateCylinder('kbEarL', { diameterTop: 0, diameterBottom: 6.4, height: 8.5, tessellation: 8 }, scene), headGroup, skinMat, -12.5, 1, 0, 0, 0, 1.2);
  place(BABYLON.MeshBuilder.CreateCylinder('kbEarR', { diameterTop: 0, diameterBottom: 6.4, height: 8.5, tessellation: 8 }, scene), headGroup, skinMat, 12.5, 1, 0, 0, 0, -1.2);
  place(BABYLON.MeshBuilder.CreateSphere('kbEyeL', { diameter: 4.2, segments: 10 }, scene), headGroup, eyeMat, -4.4, 2.6, 9.8);
  place(BABYLON.MeshBuilder.CreateSphere('kbEyeR', { diameter: 4.2, segments: 10 }, scene), headGroup, eyeMat, 4.4, 2.6, 9.8);
  place(BABYLON.MeshBuilder.CreateBox('kbBrowL', { width: 5.5, height: 1.6, depth: 2.2 }, scene), headGroup, darkMat, -4.5, 5.4, 10.2, 0, 0, -0.22);
  place(BABYLON.MeshBuilder.CreateBox('kbBrowR', { width: 5.5, height: 1.6, depth: 2.2 }, scene), headGroup, darkMat, 4.5, 5.4, 10.2, 0, 0, 0.22);
  place(BABYLON.MeshBuilder.CreateBox('kbGrin', { width: 8.5, height: 2.0, depth: 2.0 }, scene), headGroup, whiteMat, 0, -5.2, 9.8);

  // Iconic floppy red-and-white Bornholm Krøllebølle Troll Hat
  place(BABYLON.MeshBuilder.CreateTorus('kbHatTrim', { diameter: 21.6, thickness: 4.4, tessellation: 22 }, scene), headGroup, whiteMat, 0, 7.2, 0);
  place(BABYLON.MeshBuilder.CreateCylinder('kbHatCone', { diameterTop: 0.4, diameterBottom: 21.2, height: 19, tessellation: 14 }, scene), headGroup, hatRedMat, 0, 16, -2.5, -0.32, 0, 0);
  place(BABYLON.MeshBuilder.CreateSphere('kbHatPom', { diameter: 6.8, segments: 10 }, scene), headGroup, whiteMat, 0, 24.5, -7.2);

  // Giant Articulated Arms
  const leftArm = new BABYLON.TransformNode('kbLeftArm', scene);
  leftArm.position.set(-18, 36, 0); leftArm.parent = bossGroup;
  place(BABYLON.MeshBuilder.CreateCylinder('kbLA', { diameterTop: 7.6, diameterBottom: 6.4, height: 20, tessellation: 10 }, scene), leftArm, skinMat, -3, -8, 2, 0.3, 0, 0.25);
  place(BABYLON.MeshBuilder.CreateSphere('kbLH', { diameter: 9.2, segments: 10 }, scene), leftArm, skinMat, -5.5, -18, 5);

  const rightArm = new BABYLON.TransformNode('kbRightArm', scene);
  rightArm.position.set(18, 36, 0); rightArm.parent = bossGroup;
  place(BABYLON.MeshBuilder.CreateCylinder('kbRA', { diameterTop: 7.6, diameterBottom: 6.4, height: 20, tessellation: 10 }, scene), rightArm, skinMat, 3, -8, 2, 0.3, 0, -0.25);
  const rightHand = place(BABYLON.MeshBuilder.CreateSphere('kbRH', { diameter: 9.2, segments: 10 }, scene), rightArm, skinMat, 5.5, -18, 5);

  // THE FAMOUS CURLY TROLL TAIL (2× Critical Weakpoint!)
  const tailGroup = new BABYLON.TransformNode('kbTail', scene);
  tailGroup.position.set(0, 16, -15); tailGroup.parent = bossGroup;
  place(BABYLON.MeshBuilder.CreateTorus('kbTail1', { diameter: 13.6, thickness: 4.0, tessellation: 18 }, scene), tailGroup, tailMat, 0, 2, -6, 0.2, Math.PI / 2, 0);
  place(BABYLON.MeshBuilder.CreateTorus('kbTail2', { diameter: 8.4, thickness: 3.0, tessellation: 16 }, scene), tailGroup, tailMat, 0, 8, -11, 0.2, Math.PI / 2, 0.4);
  const tailTip = place(BABYLON.MeshBuilder.CreateSphere('kbTailTip', { diameter: 6.4, segments: 10 }, scene), tailGroup, runeMat, 0, 12, -13);

  // Thrown Flaming Granite Boulders
  const boulders = [];
  const boulderMat = makePBR('kbBoulderM', '#57534e', 0.85, 0.08, '#ea580c', 1.9);

  let maxHp = 1000;
  let hp = maxHp;
  let bossFireRate = 1.0;
  let bossBurst = 1;
  let defeated = false;
  let enraged = false;
  let hitFlash = 0;
  let throwTimer = 2.2;
  let armThrowAnim = 0;
  let collapseProgress = 0;
  let totalDamageDKK = 0;

  function blast(origin, impactSpeed, blastMultiplier = 1.0, radiusOverride = null) {
    if (defeated) return { blocksBlasted: 0, addedDKK: 0, totalDamageDKK, triggeredKegs: [] };
    const bossCenter = bossGroup.position.add(new BABYLON.Vector3(0, 32, 0));
    const dist = BABYLON.Vector3.Distance(origin, bossCenter);
    const hitRange = Math.max(46, (radiusOverride || 42) + 22);
    if (dist > hitRange) return { blocksBlasted: 0, addedDKK: 0, totalDamageDKK, triggeredKegs: [] };

    tailTip.computeWorldMatrix(true);
    bellyWeak.computeWorldMatrix(true);
    const tailWorld = tailTip.getAbsolutePosition();
    const bellyWorld = bellyWeak.getAbsolutePosition();
    const isCrit = BABYLON.Vector3.Distance(origin, tailWorld) < 22 || BABYLON.Vector3.Distance(origin, bellyWorld) < 18;

    const rawDmg = Math.round((48 + (impactSpeed / 55) * 42) * blastMultiplier * (isCrit ? 1.85 : 1.0));
    hp = Math.max(0, hp - rawDmg);
    hitFlash = 1.0;
    const addedDKK = rawDmg * 250000;
    totalDamageDKK += addedDKK;

    let justEnraged = false;
    if (!enraged && hp > 0 && hp <= maxHp * 0.5) {
      enraged = true;
      justEnraged = true;
      eyeMat.albedoColor = BABYLON.Color3.FromHexString('#ff3b30');
      eyeMat.emissiveColor = BABYLON.Color3.FromHexString('#dc2626').scale(4.8);
      runeMat.albedoColor = BABYLON.Color3.FromHexString('#ef4444');
      runeMat.emissiveColor = BABYLON.Color3.FromHexString('#dc2626').scale(3.6);
    }

    const triggeredKegs = [];
    if (hp <= 0 && !defeated) {
      defeated = true;
      triggeredKegs.push({ pos: bossCenter.clone(), label: '👑 KRØLLEBØLLE BESEJRET!' });
      triggeredKegs.push({ pos: bossCenter.add(new BABYLON.Vector3(12, 10, 6)), label: 'BORNHOLM ER FRI!' });
    }
    return {
      blocksBlasted: Math.max(4, Math.round(rawDmg / 6)),
      addedDKK,
      totalDamageDKK,
      triggeredKegs,
      isCrit,
      bossDmg: rawDmg,
      bossDefeated: defeated,
      bossEnraged: justEnraged,
    };
  }

  function checkHit(px, py, pz, radius) {
    if (!root.isEnabled() || defeated) return null;
    const dx = px - bossGroup.position.x;
    const dz = pz - bossGroup.position.z;
    const dy = py - (bossGroup.position.y + 32);
    if (Math.hypot(dx, dz) < 21 + radius && Math.abs(dy) < 33 + radius) {
      return { zone: 'krollebolle', mesh: bossGroup };
    }
    return null;
  }

  function updatePhysics(dt, elapsed, onSplash, playerPos, onBoulderHit, playerVel = null) {
    if (!root.isEnabled()) return;

    if (defeated) {
      collapseProgress = Math.min(1, collapseProgress + dt * 0.45);
      bossGroup.rotation.x = collapseProgress * 1.45;
      bossGroup.position.y = baseY - collapseProgress * 22;
      bossGroup.rotation.z = Math.sin(collapseProgress * 9) * 0.15;
    } else {
      if (playerPos) {
        const targetRot = Math.atan2(playerPos.x - bossGroup.position.x, playerPos.z - bossGroup.position.z);
        let diff = targetRot - bossGroup.rotation.y;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        bossGroup.rotation.y += diff * Math.min(1, dt * 1.9);
      }

      const pace = enraged ? 3.8 : 2.4;
      bossGroup.position.y = baseY + Math.abs(Math.sin(elapsed * pace)) * (enraged ? 3.4 : 2.2);
      headGroup.rotation.z = Math.sin(elapsed * (enraged ? 3.2 : 1.7)) * (enraged ? 0.14 : 0.08);
      tailGroup.rotation.y = Math.sin(elapsed * (enraged ? 6.4 : 4.2)) * 0.48;
      leftArm.rotation.x = Math.sin(elapsed * pace) * (enraged ? 0.55 : 0.35);

      if (hitFlash > 0) {
        hitFlash = Math.max(0, hitFlash - dt * 3.8);
        skinMat.emissiveColor.set(hitFlash * 0.85, hitFlash * 0.22, hitFlash * 0.08);
      } else if (enraged) {
        const pulse = 0.08 + Math.sin(elapsed * 7) * 0.05;
        skinMat.emissiveColor.set(pulse * 2.2, pulse * 0.3, 0);
      } else {
        skinMat.emissiveColor.set(0, 0, 0);
      }

      if (playerPos && BABYLON.Vector3.Distance(playerPos, bossGroup.position) < 390) {
        throwTimer -= dt * bossFireRate;
        if (throwTimer < 0.7) {
          armThrowAnim = Math.min(1, armThrowAnim + dt * (enraged ? 5.2 : 3.8));
          rightArm.rotation.x = -armThrowAnim * 2.5;
        }
        if (throwTimer <= 0) {
          throwTimer = enraged ? 1.45 + Math.random() * 0.55 : 2.2 + Math.random() * 0.9;
          armThrowAnim = 0;
          rightArm.rotation.x = 0.6;
          rightHand.computeWorldMatrix(true);
          const handWorld = rightHand.getAbsolutePosition().clone();
          const spd = (enraged ? 142 : 128) + (bossFireRate - 1) * 26;
          const distToP = BABYLON.Vector3.Distance(handWorld, playerPos);
          const lead = playerVel ? playerVel.scale(Math.min(1.6, distToP / spd) * 0.52) : BABYLON.Vector3.Zero();
          const countB = Math.min(4, bossBurst + (enraged ? 1 : 0));
          for (let k = 0; k < countB; k++) {
            const m = BABYLON.MeshBuilder.CreatePolyhedron(`kbBld_${Date.now()}_${k}`, { type: 2, size: 3.8 }, scene);
            m.material = boulderMat;
            m.position.copyFrom(handWorld);
            m.parent = root;
            const offset = countB > 1 ? (k - (countB - 1) * 0.5) * 15 : 0;
            const spread = new BABYLON.Vector3(offset, Math.abs(offset) * 0.15, -offset * 0.6);
            const aim = playerPos.add(lead).add(spread).subtract(handWorld).normalize().scale(spd);
            aim.y += 14;
            boulders.push({ mesh: m, pos: handWorld.clone(), vel: aim, age: 0 });
          }
        }
      } else {
        rightArm.rotation.x *= Math.pow(0.1, dt);
      }
    }

    for (let i = boulders.length - 1; i >= 0; i--) {
      const b = boulders[i];
      b.age += dt;
      b.vel.y -= 14 * dt;
      b.pos.x += b.vel.x * dt;
      b.pos.y += b.vel.y * dt;
      b.pos.z += b.vel.z * dt;
      b.mesh.position.copyFrom(b.pos);
      b.mesh.rotation.x += 5 * dt;
      b.mesh.rotation.y += 4 * dt;

      if (playerPos && BABYLON.Vector3.Distance(b.pos, playerPos) < 10.5) {
        if (onBoulderHit) onBoulderHit(b.pos);
        b.mesh.dispose();
        boulders.splice(i, 1);
        continue;
      }
      if (b.age > 5.5 || b.pos.y < -2) {
        if (b.pos.y < 1 && onSplash) onSplash(b.pos);
        b.mesh.dispose();
        boulders.splice(i, 1);
      }
    }
  }

  function rebuild(tierSpec = null) {
    maxHp = Math.round(1000 * (tierSpec?.bossHpMult || 1.0));
    bossFireRate = tierSpec?.bossFireRate || 1.0;
    bossBurst = tierSpec?.bossBurst || 1;
    hp = maxHp;
    defeated = false;
    enraged = false;
    hitFlash = 0;
    collapseProgress = 0;
    throwTimer = 2.2;
    totalDamageDKK = 0;
    eyeMat.albedoColor = BABYLON.Color3.FromHexString('#fef08a');
    eyeMat.emissiveColor = BABYLON.Color3.FromHexString('#f59e0b').scale(3.4);
    runeMat.albedoColor = BABYLON.Color3.FromHexString('#f59e0b');
    runeMat.emissiveColor = BABYLON.Color3.FromHexString('#d97706').scale(2.2);
    skinMat.emissiveColor.set(0, 0, 0);
    bossGroup.position.set(0, baseY, 0);
    bossGroup.rotation.set(0, 0, 0);
    boulders.forEach((b) => b.mesh.dispose());
    boulders.length = 0;
  }

  function getIncomingThreats() {
    return boulders.map((b) => b.pos);
  }

  function deflectNear(origin, radius) {
    let deflected = 0;
    for (let i = boulders.length - 1; i >= 0; i--) {
      if (BABYLON.Vector3.Distance(boulders[i].pos, origin) < radius) {
        boulders[i].mesh.dispose();
        boulders.splice(i, 1);
        deflected++;
      }
    }
    return deflected;
  }

  function getIntegrity() {
    return Math.round((hp / Math.max(1, maxHp)) * 100);
  }

  function getStrategicTargets() {
    if (defeated) return [];
    tailTip.computeWorldMatrix(true);
    bellyWeak.computeWorldMatrix(true);
    return [
      { pos: bellyWeak.getAbsolutePosition().clone(), label: '👑 KRØLLEBØLLE (2× CRIT)', isKeg: true },
      { pos: tailTip.getAbsolutePosition().clone(), label: '🌀 KRØLLEDE HALE (2× CRIT)', isKeg: true },
    ];
  }

  return {
    root,
    blocks: [],
    blast,
    updatePhysics,
    rebuild,
    checkHit,
    getIntegrity,
    getTotalDamageDKK: () => totalDamageDKK,
    getStrategicTargets,
    getIncomingThreats,
    deflectNear,
    isEnraged: () => enraged,
    isDefeated: () => defeated,
    deckY: baseY,
    defaultTarget: new BABYLON.Vector3(0, baseY + 34, 0),
    startPos: new BABYLON.Vector3(-210, 92, 185),
  };
}
