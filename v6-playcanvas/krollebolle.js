import * as pc from 'playcanvas';
import {
  RAD2DEG,
  hexColor,
  makeStandardMat,
  makeMeshEntity,
  createBoxMesh,
  createSphereMesh,
  createCylinderMesh,
  createConeMesh,
  createTorusMesh,
  createRockMesh,
} from './pbr.js?v=22';

// ============================================================================
// LEVEL 3 · SECRET BOSS: GIGANTISK KRØLLEBØLLE (BORNHOLMS TROLD)
// 65m underground troll rising from Langebjerg granite crags!
// Features: Curly coiled tail & belly 2x crit weakpoints, Phase 2 enrage at
// 50% HP, predictive multi-boulder barrages, & epic collapse!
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

export function createKrollebolleBoss(app) {
  const device = app.graphicsDevice;
  const root = new pc.Entity('KrollebolleBossArena');
  root.enabled = false;
  app.root.addChild(root);

  // Granite Langebjerg Boss Arena Island
  const geom = new pc.PlaneGeometry({
    halfExtents: new pc.Vec2(260, 260),
    widthSegments: 90,
    lengthSegments: 90,
  });
  const pos = geom.positions;
  const vCount = pos.length / 3;
  const cols = new Float32Array(vCount * 4);
  const col = new pc.Color();
  for (let i = 0; i < vCount; i++) {
    const x = pos[i * 3], z = pos[i * 3 + 2];
    const y = getBossTerrainHeight(x, z);
    pos[i * 3 + 1] = y;
    if (y < 0.5) col.copy(hexColor(0x161224));
    else if (y < 14) col.copy(hexColor(0x4c4252));
    else col.copy(hexColor(0x3a4d34));
    cols[i * 4] = col.r; cols[i * 4 + 1] = col.g; cols[i * 4 + 2] = col.b; cols[i * 4 + 3] = 1;
  }
  const terrainMesh = new pc.Mesh(device);
  terrainMesh.setPositions(pos);
  terrainMesh.setNormals(pc.calculateNormals(pos, geom.indices));
  terrainMesh.setColors(cols);
  terrainMesh.setIndices(geom.indices);
  terrainMesh.update();

  makeMeshEntity('BossTerrain', terrainMesh, makeStandardMat({ color: 0xffffff, diffuseVertexColor: true, roughness: 0.92 }), {
    parent: root, receiveShadows: true,
  });

  // Standing ancient granite monoliths around Krøllebølle's lair
  const unitBox = createBoxMesh(device, 1, 1, 1);
  const pillarMat = makeStandardMat({ color: 0x57534e, roughness: 0.9 });
  const runeMat = makeStandardMat({ color: 0xf59e0b, emissive: 0xd97706, emissiveIntensity: 2.2 });
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const px = Math.cos(a) * 44, pz = Math.sin(a) * 44;
    const py = getBossTerrainHeight(px, pz);
    makeMeshEntity(`Monolith_${i}`, unitBox, pillarMat, {
      parent: root, pos: [px, py + 8, pz], scale: [4.5, 18, 4.5], rot: [0, a * RAD2DEG, 0], castShadows: true,
    });
    makeMeshEntity(`RuneBand_${i}`, unitBox, runeMat, {
      parent: root, pos: [px, py + 13, pz], scale: [4.8, 1.4, 4.8], rot: [0, a * RAD2DEG, 0],
    });
  }

  // =========================================================================
  // THE GIGANTIC KRØLLEBØLLE (65m tall Bornholm Troll!)
  // =========================================================================
  const bossGroup = new pc.Entity('KrollebolleTroll');
  const baseY = getBossTerrainHeight(0, 0) + 1;
  bossGroup.setLocalPosition(0, baseY, 0);
  root.addChild(bossGroup);

  const skinMat = makeStandardMat({ color: 0xb88b6a, roughness: 0.82 });
  const bellyMat = makeStandardMat({ color: 0xd4a882, emissive: 0x6b21a8, emissiveIntensity: 0.35, roughness: 0.78 });
  const vestMat = makeStandardMat({ color: 0x3f6212, roughness: 0.88 });
  const noseMat = makeStandardMat({ color: 0xd9756c, roughness: 0.7 });
  const hatRedMat = makeStandardMat({ color: 0xc8102e, roughness: 0.72 });
  const whiteMat = makeStandardMat({ color: 0xf8fafc, roughness: 0.75 });
  const eyeMat = makeStandardMat({ color: 0xfef08a, emissive: 0xf59e0b, emissiveIntensity: 3.4 });
  const darkMat = makeStandardMat({ color: 0x1e1b18, roughness: 0.9 });
  const tailMat = makeStandardMat({ color: 0x9a6b4c, emissive: 0xea580c, emissiveIntensity: 0.5, roughness: 0.75 });

  function addPart(parent, mesh, mat, x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) {
    return makeMeshEntity('BossPart', mesh, mat, {
      parent,
      pos: [x, y, z],
      rot: [rx * RAD2DEG, ry * RAD2DEG, rz * RAD2DEG],
      scale: [sx, sy, sz],
      castShadows: true,
    });
  }

  // Legs & boots
  const legMesh = createCylinderMesh(device, 5.2, 6.2, 16, 12);
  addPart(bossGroup, legMesh, vestMat, -8.5, 8, 0);
  addPart(bossGroup, legMesh, vestMat, 8.5, 8, 0);
  addPart(bossGroup, unitBox, darkMat, -8.5, 2.5, 3, 0, 0, 0, 10, 5.5, 14);
  addPart(bossGroup, unitBox, darkMat, 8.5, 2.5, 3, 0, 0, 0, 10, 5.5, 14);

  // Round troll torso + glowing belly weakpoint!
  addPart(bossGroup, createSphereMesh(device, 17, 16, 16), vestMat, 0, 27, 0);
  const bellyWeak = addPart(bossGroup, createSphereMesh(device, 12.2, 14, 14), bellyMat, 0, 25, 8.5);
  addPart(bossGroup, createTorusMesh(device, 16.2, 1.5, 22, 8), darkMat, 0, 19, 0);
  addPart(bossGroup, unitBox, runeMat, 0, 19, 16.5, 0, 0, 0, 6, 5, 2.5);

  // Expressive Troll Head
  const headGroup = new pc.Entity('BossHead');
  headGroup.setLocalPosition(0, 47, 1.5);
  bossGroup.addChild(headGroup);
  addPart(headGroup, createSphereMesh(device, 11.5, 16, 16), skinMat, 0, 0, 0);
  addPart(headGroup, createSphereMesh(device, 4.4, 12, 12), noseMat, 0, -1, 11.2);
  const earMesh = createConeMesh(device, 3.2, 8.5, 8);
  addPart(headGroup, earMesh, skinMat, -12.5, 1, 0, 0, 0, 1.2);
  addPart(headGroup, earMesh, skinMat, 12.5, 1, 0, 0, 0, -1.2);
  const eyeMesh = createSphereMesh(device, 2.1, 10, 10);
  addPart(headGroup, eyeMesh, eyeMat, -4.4, 2.6, 9.8);
  addPart(headGroup, eyeMesh, eyeMat, 4.4, 2.6, 9.8);
  addPart(headGroup, unitBox, darkMat, -4.5, 5.4, 10.2, 0, 0, -0.22, 5.5, 1.6, 2.2);
  addPart(headGroup, unitBox, darkMat, 4.5, 5.4, 10.2, 0, 0, 0.22, 5.5, 1.6, 2.2);
  addPart(headGroup, unitBox, whiteMat, 0, -5.2, 9.8, 0, 0, 0, 8.5, 2.0, 2.0);

  // Floppy Red-and-White Bornholm Troll Hat
  addPart(headGroup, createTorusMesh(device, 10.8, 2.2, 20, 8), whiteMat, 0, 7.2, 0);
  addPart(headGroup, createConeMesh(device, 10.6, 19, 14), hatRedMat, 0, 16, -2.5, -0.32, 0, 0);
  addPart(headGroup, createSphereMesh(device, 3.4, 10, 10), whiteMat, 0, 24.5, -7.2);

  // Articulated Giant Arms
  const armCyl = createCylinderMesh(device, 3.8, 3.2, 20, 10);
  const fistMesh = createSphereMesh(device, 4.6, 10, 10);

  const leftArm = new pc.Entity('BossLeftArm');
  leftArm.setLocalPosition(-18, 36, 0);
  bossGroup.addChild(leftArm);
  addPart(leftArm, armCyl, skinMat, -3, -8, 2, 0.3, 0, 0.25);
  addPart(leftArm, fistMesh, skinMat, -5.5, -18, 5);

  const rightArm = new pc.Entity('BossRightArm');
  rightArm.setLocalPosition(18, 36, 0);
  bossGroup.addChild(rightArm);
  addPart(rightArm, armCyl, skinMat, 3, -8, 2, 0.3, 0, -0.25);
  const rightHand = addPart(rightArm, fistMesh, skinMat, 5.5, -18, 5);

  // THE FAMOUS CURLY TROLL TAIL (2x Critical Weakpoint!)
  const tailGroup = new pc.Entity('BossCurlyTail');
  tailGroup.setLocalPosition(0, 16, -15);
  bossGroup.addChild(tailGroup);
  addPart(tailGroup, createTorusMesh(device, 6.8, 2.0, 18, 10, 295), tailMat, 0, 2, -6, Math.PI / 2 + 0.2, Math.PI / 2, 0);
  addPart(tailGroup, createTorusMesh(device, 4.2, 1.5, 16, 10, 315), tailMat, 0, 8, -11, Math.PI / 2 + 0.2, Math.PI / 2, 0.4);
  const tailTip = addPart(tailGroup, createSphereMesh(device, 3.2, 10, 10), runeMat, 0, 12, -13);

  // Thrown Flaming Granite Boulders
  const boulders = [];
  const boulderMesh = createRockMesh(device, 3.8, 0.28, 1.0, 5);
  const boulderMat = makeStandardMat({ color: 0x57534e, emissive: 0xea580c, emissiveIntensity: 1.8, roughness: 0.85 });

  let maxHp = 1000;
  let hp = maxHp;
  let bossFireRate = 1.0;
  let bossBurst = 1;
  let bossYaw = 0;
  let defeated = false;
  let enraged = false;
  let hitFlash = 0;
  let throwTimer = 2.2;
  let armThrowAnim = 0;
  let collapseProgress = 0;
  let totalDamageDKK = 0;

  function blast(origin, impactSpeed, blastMultiplier = 1.0, radiusOverride = null) {
    if (defeated) return { blocksBlasted: 0, addedDKK: 0, totalDamageDKK, triggeredKegs: [] };
    const bp = bossGroup.getPosition();
    const bossCenter = new pc.Vec3(bp.x, bp.y + 32, bp.z);
    const dist = origin.distance(bossCenter);
    const hitRange = Math.max(46, (radiusOverride || 42) + 22);
    if (dist > hitRange) return { blocksBlasted: 0, addedDKK: 0, totalDamageDKK, triggeredKegs: [] };

    const tailWorld = tailTip.getPosition();
    const bellyWorld = bellyWeak.getPosition();
    const isCrit = origin.distance(tailWorld) < 22 || origin.distance(bellyWorld) < 18;

    const rawDmg = Math.round((48 + (impactSpeed / 55) * 42) * blastMultiplier * (isCrit ? 1.85 : 1.0));
    hp = Math.max(0, hp - rawDmg);
    hitFlash = 1.0;
    const addedDKK = rawDmg * 250000;
    totalDamageDKK += addedDKK;

    let justEnraged = false;
    if (!enraged && hp > 0 && hp <= maxHp * 0.5) {
      enraged = true;
      justEnraged = true;
      eyeMat.diffuse = hexColor(0xff3b30);
      eyeMat.emissive = hexColor(0xdc2626);
      eyeMat.emissiveIntensity = 5.2;
      eyeMat.update();
      runeMat.diffuse = hexColor(0xef4444);
      runeMat.emissive = hexColor(0xdc2626);
      runeMat.emissiveIntensity = 3.8;
      runeMat.update();
    }

    const triggeredKegs = [];
    if (hp <= 0 && !defeated) {
      defeated = true;
      triggeredKegs.push({ pos: bossCenter.clone(), label: '👑 KRØLLEBØLLE BESEJRET!' });
      triggeredKegs.push({ pos: new pc.Vec3(bossCenter.x + 12, bossCenter.y + 10, bossCenter.z + 6), label: 'BORNHOLM ER FRI!' });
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
    if (!root.enabled || defeated) return null;
    const bp = bossGroup.getPosition();
    const dx = px - bp.x;
    const dz = pz - bp.z;
    const dy = py - (bp.y + 32);
    if (Math.hypot(dx, dz) < 21 + radius && Math.abs(dy) < 33 + radius) {
      return { zone: 'krollebolle', entity: bossGroup };
    }
    return null;
  }

  function updatePhysics(dt, elapsed, onSplash, playerPos, onBoulderHit, playerVel = null) {
    if (!root.enabled) return;

    if (defeated) {
      collapseProgress = Math.min(1, collapseProgress + dt * 0.45);
      bossGroup.setLocalEulerAngles(collapseProgress * 83, bossYaw * RAD2DEG, Math.sin(collapseProgress * 9) * 8.5);
      bossGroup.setLocalPosition(0, baseY - collapseProgress * 22, 0);
    } else {
      const bp = bossGroup.getPosition();
      if (playerPos) {
        const targetRot = Math.atan2(playerPos.x - bp.x, playerPos.z - bp.z);
        let diff = targetRot - bossYaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        bossYaw += diff * Math.min(1, dt * 1.9);
      }

      const pace = enraged ? 3.8 : 2.4;
      bossGroup.setLocalPosition(0, baseY + Math.abs(Math.sin(elapsed * pace)) * (enraged ? 3.4 : 2.2), 0);
      bossGroup.setLocalEulerAngles(0, bossYaw * RAD2DEG, 0);
      headGroup.setLocalEulerAngles(0, 0, Math.sin(elapsed * (enraged ? 3.2 : 1.7)) * (enraged ? 8 : 4.5));
      tailGroup.setLocalEulerAngles(0, Math.sin(elapsed * (enraged ? 6.4 : 4.2)) * 27, 0);
      leftArm.setLocalEulerAngles(Math.sin(elapsed * pace) * (enraged ? 31 : 20), 0, 0);

      if (hitFlash > 0) {
        hitFlash = Math.max(0, hitFlash - dt * 3.8);
        skinMat.emissive.set(hitFlash * 0.85, hitFlash * 0.22, hitFlash * 0.08);
        skinMat.emissiveIntensity = 1.2;
        skinMat.update();
      } else if (enraged) {
        const pulse = 0.08 + Math.sin(elapsed * 7) * 0.05;
        skinMat.emissive.set(pulse * 2.2, pulse * 0.3, 0);
        skinMat.emissiveIntensity = 1.0;
        skinMat.update();
      } else if (skinMat.emissive.r > 0.001) {
        skinMat.emissive.set(0, 0, 0);
        skinMat.update();
      }

      if (playerPos && playerPos.distance(bp) < 390) {
        throwTimer -= dt * bossFireRate;
        if (throwTimer < 0.7) {
          armThrowAnim = Math.min(1, armThrowAnim + dt * (enraged ? 5.2 : 3.8));
          rightArm.setLocalEulerAngles(-armThrowAnim * 143, 0, 0);
        }
        if (throwTimer <= 0) {
          throwTimer = enraged ? 1.45 + Math.random() * 0.55 : 2.2 + Math.random() * 0.9;
          armThrowAnim = 0;
          rightArm.setLocalEulerAngles(34, 0, 0);
          const handWorld = rightHand.getPosition().clone();
          const spd = (enraged ? 142 : 128) + (bossFireRate - 1) * 26;
          const distToP = handWorld.distance(playerPos);
          const leadT = Math.min(1.6, distToP / spd) * 0.52;
          const leadX = playerVel ? playerVel.x * leadT : 0;
          const leadY = playerVel ? playerVel.y * leadT : 0;
          const leadZ = playerVel ? playerVel.z * leadT : 0;
          const count = Math.min(4, bossBurst + (enraged ? 1 : 0));
          for (let k = 0; k < count; k++) {
            const m = makeMeshEntity('BossBoulder', boulderMesh, boulderMat, { parent: root, pos: [handWorld.x, handWorld.y, handWorld.z] });
            const offset = count > 1 ? (k - (count - 1) * 0.5) * 15 : 0;
            const aim = new pc.Vec3(
              playerPos.x + leadX + offset - handWorld.x,
              playerPos.y + leadY + Math.abs(offset) * 0.15 - handWorld.y,
              playerPos.z + leadZ - offset * 0.6 - handWorld.z
            ).normalize().scale(spd);
            aim.y += 14;
            boulders.push({ entity: m, pos: handWorld.clone(), vel: aim, age: 0 });
          }
        }
      } else {
        const curRx = rightArm.getLocalEulerAngles().x;
        rightArm.setLocalEulerAngles(curRx * Math.pow(0.1, dt), 0, 0);
      }
    }

    for (let i = boulders.length - 1; i >= 0; i--) {
      const b = boulders[i];
      b.age += dt;
      b.vel.y -= 14 * dt;
      b.pos.x += b.vel.x * dt;
      b.pos.y += b.vel.y * dt;
      b.pos.z += b.vel.z * dt;
      b.entity.setLocalPosition(b.pos.x, b.pos.y, b.pos.z);
      b.entity.rotateLocal(280 * dt, 220 * dt, 0);

      if (playerPos && b.pos.distance(playerPos) < 10.5) {
        if (onBoulderHit) onBoulderHit(b.pos);
        b.entity.destroy();
        boulders.splice(i, 1);
        continue;
      }
      if (b.age > 5.5 || b.pos.y < -2) {
        if (b.pos.y < 1 && onSplash) onSplash(b.pos);
        b.entity.destroy();
        boulders.splice(i, 1);
      }
    }
  }

  function rebuild(tierSpec = null) {
    maxHp = Math.round(1000 * (tierSpec?.bossHpMult || 1.0));
    bossFireRate = tierSpec?.bossFireRate || 1.0;
    bossBurst = tierSpec?.bossBurst || 1;
    hp = maxHp;
    bossYaw = 0;
    defeated = false;
    enraged = false;
    hitFlash = 0;
    collapseProgress = 0;
    throwTimer = 2.2;
    totalDamageDKK = 0;
    eyeMat.diffuse = hexColor(0xfef08a);
    eyeMat.emissive = hexColor(0xf59e0b);
    eyeMat.emissiveIntensity = 3.4;
    eyeMat.update();
    runeMat.diffuse = hexColor(0xf59e0b);
    runeMat.emissive = hexColor(0xd97706);
    runeMat.emissiveIntensity = 2.2;
    runeMat.update();
    skinMat.emissive.set(0, 0, 0);
    skinMat.update();
    bossGroup.setLocalPosition(0, baseY, 0);
    bossGroup.setLocalEulerAngles(0, 0, 0);
    boulders.forEach((b) => b.entity.destroy());
    boulders.length = 0;
  }

  function getIncomingThreats() {
    return boulders.map((b) => b.pos);
  }

  function deflectNear(origin, radius) {
    let deflected = 0;
    for (let i = boulders.length - 1; i >= 0; i--) {
      if (boulders[i].pos.distance(origin) < radius) {
        boulders[i].entity.destroy();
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
    return [
      { pos: bellyWeak.getPosition().clone(), label: '👑 KRØLLEBØLLE (2× CRIT)', isKeg: true },
      { pos: tailTip.getPosition().clone(), label: '🌀 KRØLLEDE HALE (2× CRIT)', isKeg: true },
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
    defaultTarget: new pc.Vec3(0, baseY + 34, 0),
    startPos: new pc.Vec3(-210, 92, 185),
  };
}
