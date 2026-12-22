import * as THREE from 'three';
import { getPBRSet, applyWorldTriplanar } from './pbr.js?v=46';

// ============================================================================
// LEVEL 3 · SECRET BOSS: GIGANTISK KRØLLEBØLLE (BORNHOLMS TROLD)
// Colossal 65m underground troll rising from Langebjerg granite crags!
// Features: Curly coiled tail, floppy red Bornholm troll hat, glowing gold
// eyes, boulder-hurling boss attacks, 2x critical weakpoints, & epic collapse!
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

export function createKrollebolleBoss(scene) {
  const root = new THREE.Group();
  root.visible = false;
  scene.add(root);

  // Granite Langebjerg Boss Arena Island
  const tGeo = new THREE.PlaneGeometry(520, 520, 100, 100);
  tGeo.rotateX(-Math.PI / 2);
  const pAttr = tGeo.attributes.position;
  const cols = new Float32Array(pAttr.count * 3);
  const c = new THREE.Color();
  for (let i = 0; i < pAttr.count; i++) {
    const x = pAttr.getX(i), z = pAttr.getZ(i);
    const y = getBossTerrainHeight(x, z);
    pAttr.setY(i, y);
    if (y < 0.5) c.setHex(0x161224);
    else if (y < 14) c.setHex(0x4c4252);
    else c.setHex(0x3a4d34);
    cols[i * 3] = c.r; cols[i * 3 + 1] = c.g; cols[i * 3 + 2] = c.b;
  }
  tGeo.setAttribute('color', new THREE.BufferAttribute(cols, 3));
  tGeo.computeVertexNormals();
  const bossTerrainMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1.0, metalness: 0.0, envMapIntensity: 0.7 });
  const rockSet = getPBRSet('rock') || getPBRSet('grass');
  if (rockSet) {
    applyWorldTriplanar(bossTerrainMat, rockSet, {
      scale: 0.036, bump: 1.2, roughMul: 0.95, mottle: 0.28, moss: 0.1, tint: new THREE.Color(0xb5b3b8),
    });
  }
  const terrain = new THREE.Mesh(tGeo, bossTerrainMat);
  terrain.receiveShadow = true;
  terrain.castShadow = true;
  root.add(terrain);

  // Standing ancient granite monoliths around Krøllebølle's lair
  const pillarMat = new THREE.MeshStandardMaterial({ color: 0x57534e, roughness: 0.9 });
  const runeMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xd97706, emissiveIntensity: 2.2 });
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const px = Math.cos(a) * 44, pz = Math.sin(a) * 44;
    const py = getBossTerrainHeight(px, pz);
    const p = new THREE.Mesh(new THREE.BoxGeometry(4.5, 18, 4.5), pillarMat);
    p.position.set(px, py + 8, pz);
    p.rotation.y = a;
    p.castShadow = true;
    root.add(p);
    const rBand = new THREE.Mesh(new THREE.BoxGeometry(4.8, 1.4, 4.8), runeMat);
    rBand.position.set(px, py + 13, pz);
    rBand.rotation.y = a;
    root.add(rBand);
  }

  // =========================================================================
  // THE GIGANTIC KRØLLEBØLLE (65m tall iconic Bornholm Troll!)
  // =========================================================================
  const bossGroup = new THREE.Group();
  const baseY = getBossTerrainHeight(0, 0) + 1;
  bossGroup.position.set(0, baseY, 0);
  root.add(bossGroup);

  const skinMat = new THREE.MeshStandardMaterial({ color: 0xb88b6a, roughness: 0.82 });
  const bellyMat = new THREE.MeshStandardMaterial({ color: 0xd4a882, emissive: 0x6b21a8, emissiveIntensity: 0.28, roughness: 0.78 });
  const vestMat = new THREE.MeshStandardMaterial({ color: 0x3f6212, roughness: 0.88 });
  const noseMat = new THREE.MeshStandardMaterial({ color: 0xd9756c, roughness: 0.7 });
  const hatRedMat = new THREE.MeshStandardMaterial({ color: 0xc8102e, roughness: 0.72 });
  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.75 });
  const eyeMat = new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xf59e0b, emissiveIntensity: 3.4 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x1e1b18, roughness: 0.9 });
  const tailMat = new THREE.MeshStandardMaterial({ color: 0x9a6b4c, emissive: 0xea580c, emissiveIntensity: 0.45, roughness: 0.75 });

  const allBossMeshes = [];
  function addPart(parent, geo, mat, x, y, z, rx = 0, ry = 0, rz = 0) {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.rotation.set(rx, ry, rz);
    m.castShadow = true;
    parent.add(m);
    allBossMeshes.push(m);
    return m;
  }

  // Sturdy troll legs & oversized boots
  addPart(bossGroup, new THREE.CylinderGeometry(5.2, 6.2, 16, 12), vestMat, -8.5, 8, 0);
  addPart(bossGroup, new THREE.CylinderGeometry(5.2, 6.2, 16, 12), vestMat, 8.5, 8, 0);
  addPart(bossGroup, new THREE.BoxGeometry(10, 5.5, 14), darkMat, -8.5, 2.5, 3);
  addPart(bossGroup, new THREE.BoxGeometry(10, 5.5, 14), darkMat, 8.5, 2.5, 3);

  // Huge round troll torso + glowing belly weakpoint!
  addPart(bossGroup, new THREE.SphereGeometry(17, 18, 16), vestMat, 0, 27, 0);
  const bellyWeak = addPart(bossGroup, new THREE.SphereGeometry(12.2, 16, 14), bellyMat, 0, 25, 8.5);
  // Leather belt with golden Bornholm buckle
  addPart(bossGroup, new THREE.TorusGeometry(16.2, 1.5, 8, 24), darkMat, 0, 19, 0, Math.PI / 2);
  addPart(bossGroup, new THREE.BoxGeometry(6, 5, 2.5), runeMat, 0, 19, 16.5);

  // Expressive Troll Head
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 47, 1.5);
  bossGroup.add(headGroup);
  addPart(headGroup, new THREE.SphereGeometry(11.5, 18, 16), skinMat, 0, 0, 0);
  // Big iconic bulbous troll nose + pointy ears!
  addPart(headGroup, new THREE.SphereGeometry(4.4, 14, 12), noseMat, 0, -1, 11.2);
  addPart(headGroup, new THREE.ConeGeometry(3.2, 8.5, 8), skinMat, -12.5, 1, 0, 0, 0, 1.2);
  addPart(headGroup, new THREE.ConeGeometry(3.2, 8.5, 8), skinMat, 12.5, 1, 0, 0, 0, -1.2);
  // Glowing golden eyes + thick bushy troll eyebrows + mischievous grin
  addPart(headGroup, new THREE.SphereGeometry(2.1, 10, 10), eyeMat, -4.4, 2.6, 9.8);
  addPart(headGroup, new THREE.SphereGeometry(2.1, 10, 10), eyeMat, 4.4, 2.6, 9.8);
  addPart(headGroup, new THREE.BoxGeometry(5.5, 1.6, 2.2), darkMat, -4.5, 5.4, 10.2, 0, 0, -0.22);
  addPart(headGroup, new THREE.BoxGeometry(5.5, 1.6, 2.2), darkMat, 4.5, 5.4, 10.2, 0, 0, 0.22);
  addPart(headGroup, new THREE.BoxGeometry(8.5, 2.0, 2.0), whiteMat, 0, -5.2, 9.8);

  // Iconic floppy red-and-white Bornholm Krøllebølle Troll Hat!
  addPart(headGroup, new THREE.TorusGeometry(10.8, 2.2, 10, 22), whiteMat, 0, 7.2, 0, Math.PI / 2);
  addPart(headGroup, new THREE.ConeGeometry(10.6, 19, 14), hatRedMat, 0, 16, -2.5, -0.32, 0, 0);
  addPart(headGroup, new THREE.SphereGeometry(3.4, 10, 10), whiteMat, 0, 24.5, -7.2);

  // Articulated Giant Arms (Right arm throws flaming granite boulders!)
  const leftArm = new THREE.Group();
  leftArm.position.set(-18, 36, 0);
  bossGroup.add(leftArm);
  addPart(leftArm, new THREE.CylinderGeometry(3.8, 3.2, 20, 10), skinMat, -3, -8, 2, 0.3, 0, 0.25);
  addPart(leftArm, new THREE.SphereGeometry(4.6, 10, 10), skinMat, -5.5, -18, 5);

  const rightArm = new THREE.Group();
  rightArm.position.set(18, 36, 0);
  bossGroup.add(rightArm);
  addPart(rightArm, new THREE.CylinderGeometry(3.8, 3.2, 20, 10), skinMat, 3, -8, 2, 0.3, 0, -0.25);
  const rightHand = addPart(rightArm, new THREE.SphereGeometry(4.6, 10, 10), skinMat, 5.5, -18, 5);

  // THE FAMOUS CURLY TROLL TAIL (KRØLLEDE HALE!) — Glowing 2× Critical Weakpoint!
  const tailGroup = new THREE.Group();
  tailGroup.position.set(0, 16, -15);
  bossGroup.add(tailGroup);
  addPart(tailGroup, new THREE.TorusGeometry(6.8, 2.0, 10, 18, Math.PI * 1.65), tailMat, 0, 2, -6, 0.2, Math.PI / 2, 0);
  addPart(tailGroup, new THREE.TorusGeometry(4.2, 1.5, 10, 16, Math.PI * 1.75), tailMat, 0, 8, -11, 0.2, Math.PI / 2, 0.4);
  const tailTip = addPart(tailGroup, new THREE.SphereGeometry(3.2, 10, 10), runeMat, 0, 12, -13);

  // Thrown Flaming Granite Boulders
  const boulders = [];
  const boulderGeo = new THREE.DodecahedronGeometry(3.8, 0);
  const boulderMat = new THREE.MeshStandardMaterial({
    color: 0x57534e,
    emissive: 0xea580c,
    emissiveIntensity: 1.8,
    roughness: 0.85,
  });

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
    const bossCenter = bossGroup.position.clone().add(new THREE.Vector3(0, 32, 0));
    const dist = origin.distanceTo(bossCenter);
    const hitRange = Math.max(46, (radiusOverride || 42) + 22);
    if (dist > hitRange) return { blocksBlasted: 0, addedDKK: 0, totalDamageDKK, triggeredKegs: [] };

    // Check 2x crit on Curly Tail or Belly!
    const tailWorld = new THREE.Vector3();
    tailTip.getWorldPosition(tailWorld);
    const bellyWorld = new THREE.Vector3();
    bellyWeak.getWorldPosition(bellyWorld);
    const isCrit = origin.distanceTo(tailWorld) < 22 || origin.distanceTo(bellyWorld) < 18;

    const rawDmg = Math.round((48 + (impactSpeed / 55) * 42) * blastMultiplier * (isCrit ? 1.85 : 1.0));
    hp = Math.max(0, hp - rawDmg);
    hitFlash = 1.0;
    const addedDKK = rawDmg * 250000;
    totalDamageDKK += addedDKK;

    let justEnraged = false;
    if (!enraged && hp > 0 && hp <= maxHp * 0.5) {
      enraged = true;
      justEnraged = true;
      eyeMat.color.setHex(0xff3b30);
      eyeMat.emissive.setHex(0xdc2626);
      eyeMat.emissiveIntensity = 5.2;
      runeMat.color.setHex(0xef4444);
      runeMat.emissive.setHex(0xdc2626);
      runeMat.emissiveIntensity = 3.8;
    }

    const triggeredKegs = [];
    if (hp <= 0 && !defeated) {
      defeated = true;
      triggeredKegs.push({ pos: bossCenter.clone(), label: '👑 KRØLLEBØLLE BESEJRET!' });
      triggeredKegs.push({ pos: bossCenter.clone().add(new THREE.Vector3(12, 10, 6)), label: 'BORNHOLM ER FRI!' });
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
    if (!root.visible || defeated) return null;
    const dx = px - bossGroup.position.x;
    const dz = pz - bossGroup.position.z;
    const dy = py - (bossGroup.position.y + 32);
    if (Math.hypot(dx, dz) < 21 + radius && Math.abs(dy) < 33 + radius) {
      return { zone: 'krollebolle', mesh: bossGroup };
    }
    return null;
  }

  function updatePhysics(dt, elapsed, onSplash, playerPos, onBoulderHit, playerVel = null) {
    if (!root.visible) return;

    if (defeated) {
      collapseProgress = Math.min(1, collapseProgress + dt * 0.45);
      bossGroup.rotation.x = collapseProgress * 1.45;
      bossGroup.position.y = baseY - collapseProgress * 22;
      bossGroup.rotation.z = Math.sin(collapseProgress * 9) * 0.15;
    } else {
      // Face toward player jet smoothly!
      if (playerPos) {
        const targetRot = Math.atan2(playerPos.x - bossGroup.position.x, playerPos.z - bossGroup.position.z);
        let diff = targetRot - bossGroup.rotation.y;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        bossGroup.rotation.y += diff * Math.min(1, dt * 1.9);
      }

      // Idle troll stomp / breathing + swinging curly tail (faster & angrier in Phase 2!)
      const pace = enraged ? 3.8 : 2.4;
      bossGroup.position.y = baseY + Math.abs(Math.sin(elapsed * pace)) * (enraged ? 3.4 : 2.2);
      headGroup.rotation.z = Math.sin(elapsed * (enraged ? 3.2 : 1.7)) * (enraged ? 0.14 : 0.08);
      tailGroup.rotation.y = Math.sin(elapsed * (enraged ? 6.4 : 4.2)) * 0.48;
      leftArm.rotation.x = Math.sin(elapsed * pace) * (enraged ? 0.55 : 0.35);

      // Hit flash feedback (or pulsing enraged glow)
      if (hitFlash > 0) {
        hitFlash = Math.max(0, hitFlash - dt * 3.8);
        skinMat.emissive.setRGB(hitFlash * 0.85, hitFlash * 0.22, hitFlash * 0.08);
      } else if (enraged) {
        const pulse = 0.08 + Math.sin(elapsed * 7) * 0.05;
        skinMat.emissive.setRGB(pulse * 2.2, pulse * 0.3, 0);
      } else {
        skinMat.emissive.setRGB(0, 0, 0);
      }

      // Hurl giant flaming granite boulders at the player jet! (Predictive lead + multi-boulder barrages on higher Ladder Tiers!)
      if (playerPos && playerPos.distanceTo(bossGroup.position) < 390) {
        throwTimer -= dt * bossFireRate;
        if (throwTimer < 0.7) {
          armThrowAnim = Math.min(1, armThrowAnim + dt * (enraged ? 5.2 : 3.8));
          rightArm.rotation.x = -armThrowAnim * 2.5;
        }
        if (throwTimer <= 0) {
          throwTimer = enraged ? 1.45 + Math.random() * 0.55 : 2.2 + Math.random() * 0.9;
          armThrowAnim = 0;
          rightArm.rotation.x = 0.6;
          const handWorld = new THREE.Vector3();
          rightHand.getWorldPosition(handWorld);
          const spd = (enraged ? 142 : 128) + (bossFireRate - 1) * 26;
          const distToP = handWorld.distanceTo(playerPos);
          const lead = playerVel ? playerVel.clone().multiplyScalar(Math.min(1.6, distToP / spd) * 0.52) : new THREE.Vector3();
          const count = Math.min(4, bossBurst + (enraged ? 1 : 0));
          for (let k = 0; k < count; k++) {
            const m = new THREE.Mesh(boulderGeo, boulderMat);
            m.position.copy(handWorld);
            root.add(m);
            const offset = count > 1 ? (k - (count - 1) * 0.5) * 15 : 0;
            const spread = new THREE.Vector3(offset, Math.abs(offset) * 0.15, -offset * 0.6);
            const aim = playerPos.clone().add(lead).add(spread).sub(handWorld).normalize().multiplyScalar(spd);
            aim.y += 14;
            boulders.push({ mesh: m, pos: handWorld.clone(), vel: aim, age: 0 });
          }
        }
      } else {
        rightArm.rotation.x *= Math.pow(0.1, dt);
      }
    }

    // Update thrown boulders
    for (let i = boulders.length - 1; i >= 0; i--) {
      const b = boulders[i];
      b.age += dt;
      b.vel.y -= 14 * dt;
      b.pos.addScaledVector(b.vel, dt);
      b.mesh.position.copy(b.pos);
      b.mesh.rotation.x += 5 * dt;
      b.mesh.rotation.y += 4 * dt;

      if (playerPos && b.pos.distanceTo(playerPos) < 10.5) {
        if (onBoulderHit) onBoulderHit(b.pos);
        root.remove(b.mesh);
        boulders.splice(i, 1);
        continue;
      }
      if (b.age > 5.5 || b.pos.y < -2) {
        if (b.pos.y < 1 && onSplash) onSplash(b.pos);
        root.remove(b.mesh);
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
    eyeMat.color.setHex(0xfef08a);
    eyeMat.emissive.setHex(0xf59e0b);
    eyeMat.emissiveIntensity = 3.4;
    runeMat.color.setHex(0xf59e0b);
    runeMat.emissive.setHex(0xd97706);
    runeMat.emissiveIntensity = 2.2;
    skinMat.emissive.setRGB(0, 0, 0);
    bossGroup.position.set(0, baseY, 0);
    bossGroup.rotation.set(0, 0, 0);
    boulders.forEach((b) => root.remove(b.mesh));
    boulders.length = 0;
  }

  function getIncomingThreats() {
    return boulders.map((b) => b.pos);
  }

  function deflectNear(origin, radius) {
    let deflected = 0;
    for (let i = boulders.length - 1; i >= 0; i--) {
      if (boulders[i].pos.distanceTo(origin) < radius) {
        root.remove(boulders[i].mesh);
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
    const tw = new THREE.Vector3();
    tailTip.getWorldPosition(tw);
    const bw = new THREE.Vector3();
    bellyWeak.getWorldPosition(bw);
    return [
      { pos: bw, label: '👑 KRØLLEBØLLE (2× CRIT)', isKeg: true },
      { pos: tw, label: '🌀 KRØLLEDE HALE (2× CRIT)', isKeg: true },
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
    defaultTarget: new THREE.Vector3(0, baseY + 34, 0),
    startPos: new THREE.Vector3(-210, 92, 185),
  };
}
