import * as THREE from 'three';
import { getTerrainHeight } from './world.js';

function createMasonryTexture(baseHex, accentHex, mortarHex, mossy = false) {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d');

  ctx.fillStyle = mortarHex;
  ctx.fillRect(0, 0, 128, 128);

  const rows = 5;
  const rowH = 128 / rows;
  for (let r = 0; r < rows; r++) {
    const cols = 3 + (r % 2);
    const offset = (r % 2) * 16;
    const colW = 128 / cols;
    for (let col = -1; col <= cols; col++) {
      const x = col * colW + offset;
      const y = r * rowH;
      const pick = (r * 5 + col * 3 + 11) % 4;
      ctx.fillStyle = pick === 0 ? accentHex : baseHex;
      ctx.fillRect(x + 2, y + 2, colW - 4, rowH - 4);

      // Highlight top edge & shadow bottom edge of each stone block
      ctx.fillStyle = 'rgba(255,255,255,0.12)';
      ctx.fillRect(x + 2, y + 2, colW - 4, 2);
      ctx.fillStyle = 'rgba(0,0,0,0.16)';
      ctx.fillRect(x + 2, y + rowH - 4, colW - 4, 2);

      for (let s = 0; s < 12; s++) {
        ctx.fillStyle = s % 2 === 0 ? 'rgba(255,255,255,0.07)' : 'rgba(0,0,0,0.12)';
        ctx.fillRect(
          x + 3 + Math.random() * Math.max(1, colW - 8),
          y + 3 + Math.random() * Math.max(1, rowH - 8),
          3,
          2
        );
      }
    }
  }

  if (mossy) {
    ctx.fillStyle = 'rgba(62, 92, 48, 0.28)';
    for (let m = 0; m < 10; m++) {
      ctx.beginPath();
      ctx.arc(Math.random() * 128, Math.random() * 128, 6 + Math.random() * 14, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createHammershus(scene) {
  const materials = [
    new THREE.MeshStandardMaterial({
      map: createMasonryTexture('#a39682', '#8e816e', '#564f44', true),
      roughness: 0.9,
      metalness: 0.04,
    }),
    new THREE.MeshStandardMaterial({
      map: createMasonryTexture('#8d7c6b', '#796858', '#4b4137', false),
      roughness: 0.92,
      metalness: 0.04,
    }),
    new THREE.MeshStandardMaterial({
      map: createMasonryTexture('#b2a896', '#9b917f', '#645d51', true),
      roughness: 0.88,
      metalness: 0.05,
    }),
    new THREE.MeshStandardMaterial({
      // Authentic medieval Bornholm red brick (upper Manteltårnet & arches)
      map: createMasonryTexture('#a45a44', '#8b4633', '#52382e', false),
      roughness: 0.86,
      metalness: 0.05,
    }),
    new THREE.MeshStandardMaterial({
      // Dark weathered oak beams & archway lintels
      color: 0x4b3626,
      roughness: 0.94,
      metalness: 0.02,
    }),
  ];

  const group = new THREE.Group();
  scene.add(group);

  const unitBox = new THREE.BoxGeometry(1, 1, 1);
  const blocks = [];
  const scorches = [];

  function addBlock(x, y, z, sx, sy, sz, rotY = 0, matIdx = 0, zone = 'wall') {
    const mesh = new THREE.Mesh(unitBox, materials[matIdx % materials.length]);
    mesh.scale.set(sx, sy, sz);
    mesh.position.set(x, y, z);
    mesh.rotation.set(0, rotY, 0);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);

    blocks.push({
      mesh,
      zone,
      size: new THREE.Vector3(sx, sy, sz),
      homePos: new THREE.Vector3(x, y, z),
      homeRotY: rotY,
      vel: new THREE.Vector3(),
      angVel: new THREE.Vector3(),
      dynamic: false,
      collapseDelay: -1,
      settled: false,
      splashed: false,
    });
  }

  // =========================================================================
  // 1. MANTELTÅRNET — The iconic towering 31m medieval central keep
  // Granite base courses + red medieval brick upper tiers + gothic window voids
  // =========================================================================
  const keepX = -2;
  const keepZ = -3;
  const keepBase = getTerrainHeight(keepX, keepZ) - 1.5;
  const keepFloors = 8;
  const courseH = 3.7;

  for (let fl = 0; fl < keepFloors; fl++) {
    const y = keepBase + fl * courseH + courseH * 0.5;
    const isUpperBrick = fl >= 4;
    const isRoof = fl === keepFloors - 1;

    // North & South facades (5 blocks across)
    for (let i = 0; i < 5; i++) {
      const bx = keepX - 6.4 + i * 3.2;
      if (isRoof && (i === 1 || i === 3)) continue;
      // Gothic window recesses on middle & upper stories
      if ((fl === 2 || fl === 5) && (i === 1 || i === 3)) {
        addBlock(bx, y + 1.0, keepZ - 6.4, 3.15, 1.4, 2.1, 0, isUpperBrick ? 3 : 0, 'keep');
        addBlock(bx, y + 1.0, keepZ + 6.4, 3.15, 1.4, 2.1, 0, isUpperBrick ? 3 : 1, 'keep');
        continue;
      }
      const m1 = isUpperBrick ? (i === 0 || i === 4 ? 0 : 3) : (fl + i) % 3;
      const m2 = isUpperBrick ? (i === 0 || i === 4 ? 2 : 3) : (fl + i + 1) % 3;
      addBlock(bx, y, keepZ - 6.4, 3.18, courseH - 0.04, 2.25, 0, m1, 'keep');
      addBlock(bx, y, keepZ + 6.4, 3.18, courseH - 0.04, 2.25, 0, m2, 'keep');
    }

    // West & East facades (4 blocks deep)
    for (let j = 0; j < 4; j++) {
      const bz = keepZ - 4.5 + j * 3.0;
      if (isRoof && (j === 1 || j === 2)) continue;
      if ((fl === 3 || fl === 5) && j === 2) {
        addBlock(keepX - 7.6, y + 1.0, bz, 2.2, 1.4, 2.95, 0, 3, 'keep');
        addBlock(keepX + 7.6, y + 1.0, bz, 2.2, 1.4, 2.95, 0, 3, 'keep');
        continue;
      }
      const mW = isUpperBrick ? 3 : (fl + j) % 3;
      const mE = isUpperBrick ? (j % 2 === 0 ? 3 : 0) : (fl + j + 2) % 3;
      addBlock(keepX - 7.6, y, bz, 2.25, courseH - 0.04, 2.98, 0, mW, 'keep');
      addBlock(keepX + 7.6, y, bz, 2.25, courseH - 0.04, 2.98, 0, mE, 'keep');
    }
  }

  // Interior timber floor beams & ruined inner masonry spine
  for (let b = 0; b < 3; b++) {
    addBlock(keepX, keepBase + 8 + b * 6.5, keepZ - 2.2, 13.0, 0.85, 0.9, 0, 4, 'keep');
    addBlock(keepX, keepBase + 8 + b * 6.5, keepZ + 2.2, 13.0, 0.85, 0.9, 0, 4, 'keep');
  }
  addBlock(keepX, keepBase + 8.5, keepZ, 12.2, 14.5, 1.8, 0, 3, 'keep');

  // Heavy granite corner buttresses reinforcing Manteltårnet
  const buttOffsets = [
    [-8.9, -7.2],
    [8.9, -7.2],
    [-8.9, 7.2],
    [8.9, 7.2],
  ];
  buttOffsets.forEach(([ox, oz], idx) => {
    for (let fl = 0; fl < 3; fl++) {
      addBlock(keepX + ox, keepBase + fl * 3.8 + 1.9, keepZ + oz, 2.6, 3.7, 2.6, 0, idx % 3, 'keep');
    }
  });

  // =========================================================================
  // 2. RINGMUREN — Polygonal outer defensive curtain wall around cliff rim
  // =========================================================================
  const ringNodes = [
    [-27, -20],
    [-14, -30],
    [9, -30],
    [25, -20],
    [31, -4],
    [30, 14],
    [18, 27],
    [-5, 31],
    [-24, 23],
    [-31, 4],
  ];

  for (let i = 0; i < ringNodes.length; i++) {
    const [x1, z1] = ringNodes[i];
    const [x2, z2] = ringNodes[(i + 1) % ringNodes.length];
    const isGateGap = i === 4;
    const dist = Math.hypot(x2 - x1, z2 - z1);
    const angle = Math.atan2(x2 - x1, z2 - z1);
    const steps = Math.max(3, Math.round(dist / 4.2));

    for (let s = 0; s < steps; s++) {
      if (isGateGap && s === Math.floor(steps / 2)) continue;
      const frac = (s + 0.5) / steps;
      const wx = x1 + (x2 - x1) * frac;
      const wz = z1 + (z2 - z1) * frac;
      const wy = getTerrainHeight(wx, wz) - 1.6;
      const segLen = dist / steps + 0.18;

      // Foundation course
      addBlock(wx, wy + 2.2, wz, 2.5, 4.4, segLen, angle, (i + s) % 3, 'wall');
      // Mid wall course
      addBlock(wx, wy + 6.2, wz, 2.2, 3.8, segLen * 0.96, angle, (i + s + 1) % 3, 'wall');
      // Crenellated ruined merlons on alternating segments
      if ((i * 3 + s) % 3 !== 0) {
        const mh = 2.0 + ((i + s) % 2) * 1.1;
        addBlock(wx, wy + 8.1 + mh * 0.5, wz, 1.85, mh, segLen * 0.62, angle, (i + s + 2) % 3, 'wall');
      }
    }
  }

  // =========================================================================
  // 3. VESTTÅRNET / JOMFRUTÅRNET — Dramatic sea-cliff corner watchtowers
  // =========================================================================
  function buildCornerTower(tx, tz, floors, rot = 0.2, zone = 'tower') {
    const ty = getTerrainHeight(tx, tz) - 2.0;
    for (let fl = 0; fl < floors; fl++) {
      const y = ty + fl * 3.7 + 1.85;
      const isTop = fl === floors - 1;
      const m = fl >= floors - 2 ? 3 : fl % 3;
      addBlock(tx - 2.3, y, tz - 2.3, 3.5, 3.65, 3.5, rot, m, zone);
      addBlock(tx + 2.3, y, tz - 2.3, 3.5, 3.65, 3.5, rot, (m + 1) % 3, zone);
      addBlock(tx - 2.3, y, tz + 2.3, 3.5, 3.65, 3.5, rot, (m + 2) % 3, zone);
      if (!isTop) {
        addBlock(tx + 2.3, y, tz + 2.3, 3.5, 3.65, 3.5, rot, 3, zone);
      }
    }
  }

  buildCornerTower(-26, -19, 5, 0.25, 'tower'); // Sea-cliff bastion
  buildCornerTower(-24, 22, 4, -0.3, 'tower');  // South-west bastion
  buildCornerTower(24, -19, 4, 0.15, 'tower');  // North-east tower

  // =========================================================================
  // 4. PORTTÅRNET — East Gatehouse welcoming Slotsbroen
  // =========================================================================
  const gx = 30.5;
  const gz = 4.8;
  const gy = getTerrainHeight(gx, gz) - 1.6;
  for (let fl = 0; fl < 4; fl++) {
    const y = gy + fl * 3.7 + 1.85;
    const matL = fl >= 2 ? 3 : fl % 3;
    addBlock(gx, y, gz - 4.8, 4.6, 3.65, 3.6, 0, matL, 'gate');
    addBlock(gx, y, gz + 4.8, 4.6, 3.65, 3.6, 0, (matL + 1) % 3, 'gate');
  }
  // Archway bridge & upper battlements
  addBlock(gx, gy + 11.4, gz, 4.4, 3.2, 6.4, 0, 3, 'gate');
  addBlock(gx, gy + 14.8, gz - 2.6, 3.8, 3.0, 3.2, 0, 0, 'gate');
  addBlock(gx, gy + 14.8, gz + 2.6, 3.8, 2.6, 3.2, 0, 1, 'gate');
  addBlock(gx, gy + 14.5, gz, 3.6, 2.0, 2.4, 0, 3, 'gate');

  // =========================================================================
  // 5. SLOTSBROEN — Iconic multi-arch medieval stone bridge spanning ravine
  // =========================================================================
  const deckY = getTerrainHeight(0, 0) - 1.5;
  for (let p = 0; p < 6; p++) {
    const bx = 35 + p * 6.5;
    const bz = 4.8 + p * 0.28;
    const groundY = getTerrainHeight(bx, bz) - 2.4;
    const pierH = Math.max(4, deckY - groundY);

    // Segmented stone piers so the bridge actually shatters into tumbling pier blocks!
    const pierSegs = Math.max(1, Math.min(4, Math.round(pierH / 5.5)));
    const segH = pierH / pierSegs;
    for (let k = 0; k < pierSegs; k++) {
      addBlock(bx, groundY + (k + 0.5) * segH, bz, 2.8, segH - 0.05, 5.4, 0, (p + k) % 3, 'bridge');
    }

    // Bridge roadbed slab
    addBlock(bx, deckY + 0.9, bz, 6.55, 1.8, 5.8, 0, 2, 'bridge');
    // Stone side parapets
    addBlock(bx, deckY + 2.55, bz - 2.6, 6.2, 1.55, 0.75, 0, 0, 'bridge');
    addBlock(bx, deckY + 2.55, bz + 2.6, 6.2, 1.55, 0.75, 0, 1, 'bridge');
  }

  // =========================================================================
  // 6. BORGGÅRDEN — Ruined courtyard gables, chapel wall & stone arches
  // =========================================================================
  const hallWalls = [
    [-16, 10, 4.4, 4.0, 2.0, 0.28],
    [-11.8, 11.4, 4.4, 3.8, 2.0, 0.28],
    [-15.6, 10, 4.0, 3.6, 1.9, 0.28, 4.0],
    [-5, 18, 4.6, 4.2, 2.0, -0.18],
    [-0.4, 17.2, 4.6, 3.4, 2.0, -0.18],
    [13, -14, 4.5, 4.2, 2.1, -0.35],
    [16.8, -12.2, 4.5, 3.6, 2.1, -0.35],
    [13.4, -14, 4.0, 3.4, 1.9, -0.35, 4.2],
    [17, 14, 4.4, 4.5, 2.2, 0.12],
    [17, 14, 3.8, 3.5, 2.0, 0.12, 4.5],
  ];
  hallWalls.forEach(([hx, hz, sx, sy, sz, rot, extraY = 0], idx) => {
    const hy = getTerrainHeight(hx, hz) - 1.0 + extraY;
    addBlock(hx, hy + sy * 0.5, hz, sx, sy, sz, rot, idx % 4, 'hall');
  });

  // =========================================================================
  // Scorch mark helper
  // =========================================================================
  const scorchGeo = new THREE.CircleGeometry(1, 20);
  scorchGeo.rotateX(-Math.PI / 2);

  function addScorchMark(pos, radius) {
    const gy = getTerrainHeight(pos.x, pos.z);
    if (gy < 1) return;
    const mat = new THREE.MeshBasicMaterial({
      color: 0x171412,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
    });
    const m = new THREE.Mesh(scorchGeo, mat);
    m.position.set(pos.x, gy + 0.35, pos.z);
    m.scale.setScalar(radius);
    scene.add(m);
    scorches.push(m);
  }

  // =========================================================================
  // Blast & Structural Collapse Cascade
  // =========================================================================
  function blast(origin, impactSpeed, blastMultiplier = 1.0) {
    const power = Math.min(2.15, Math.max(0.9, (impactSpeed / 62) * blastMultiplier));
    const blastRadius = 46 * power;
    let newlyBlasted = 0;

    // 1. Direct blast wave
    for (const b of blocks) {
      const pos = b.mesh.position;
      const delta = pos.clone().sub(origin);
      const dist = delta.length();

      if (dist < blastRadius) {
        if (!b.dynamic) newlyBlasted++;
        b.dynamic = true;
        b.collapseDelay = -1;
        b.settled = false;

        const falloff = Math.pow(1 - dist / blastRadius, 1.12);
        const dir =
          dist > 0.2
            ? delta.normalize()
            : new THREE.Vector3(Math.random() - 0.5, 1, Math.random() - 0.5).normalize();
        const impulse = (16 + 62 * falloff) * power;

        b.vel.addScaledVector(dir, impulse);
        b.vel.y += (12 + 30 * falloff) * power + Math.random() * 8;
        b.vel.x += (Math.random() - 0.5) * 12;
        b.vel.z += (Math.random() - 0.5) * 12;

        b.angVel.set(
          (Math.random() - 0.5) * 10 * (0.4 + falloff),
          (Math.random() - 0.5) * 10 * (0.4 + falloff),
          (Math.random() - 0.5) * 10 * (0.4 + falloff)
        );
      }
    }

    // 2. Structural collapse cascade: unsupported masonry above or adjacent to blast collapses moments later!
    for (const b of blocks) {
      if (b.dynamic) continue;
      const distXZ = Math.hypot(b.mesh.position.x - origin.x, b.mesh.position.z - origin.z);
      if (distXZ < blastRadius * 1.25 && b.mesh.position.y > origin.y - 4.5) {
        b.collapseDelay = 0.08 + (distXZ / (blastRadius * 1.25)) * 0.42 + Math.random() * 0.14;
        newlyBlasted++;
      }
    }

    addScorchMark(origin, Math.min(26, 11 * power));
    return newlyBlasted;
  }

  function updatePhysics(dt, onSplash) {
    for (const b of blocks) {
      // Trigger delayed structural collapse
      if (!b.dynamic && b.collapseDelay >= 0) {
        b.collapseDelay -= dt;
        if (b.collapseDelay <= 0) {
          b.dynamic = true;
          b.collapseDelay = -1;
          b.settled = false;
          b.vel.set((Math.random() - 0.5) * 9, 1.5 + Math.random() * 6, (Math.random() - 0.5) * 9);
          b.angVel.set((Math.random() - 0.5) * 5, (Math.random() - 0.5) * 5, (Math.random() - 0.5) * 5);
        }
        continue;
      }

      if (!b.dynamic || b.settled) continue;

      b.vel.y -= 31 * dt;
      b.mesh.position.addScaledVector(b.vel, dt);
      b.mesh.rotation.x += b.angVel.x * dt;
      b.mesh.rotation.y += b.angVel.y * dt;
      b.mesh.rotation.z += b.angVel.z * dt;

      if (!b.splashed && b.mesh.position.y <= 0.4) {
        b.splashed = true;
        b.vel.multiplyScalar(0.24);
        if (onSplash) onSplash(b.mesh.position);
      }

      const groundY = getTerrainHeight(b.mesh.position.x, b.mesh.position.z);
      const minY = groundY + Math.min(b.size.x, b.size.y, b.size.z) * 0.42;
      if (b.mesh.position.y < minY) {
        b.mesh.position.y = minY;
        const gx = getTerrainHeight(b.mesh.position.x + 1.5, b.mesh.position.z) - groundY;
        const gz = getTerrainHeight(b.mesh.position.x, b.mesh.position.z + 1.5) - groundY;
        b.vel.x -= gx * 8.2 * dt;
        b.vel.z -= gz * 8.2 * dt;

        if (Math.abs(b.vel.y) > 4.2) {
          b.vel.y *= -0.3;
          b.vel.x *= 0.72;
          b.vel.z *= 0.72;
          b.angVel.multiplyScalar(0.68);
        } else {
          b.vel.y = 0;
          b.vel.x *= 0.84;
          b.vel.z *= 0.84;
          b.angVel.multiplyScalar(0.78);
          if (b.vel.lengthSq() < 0.25 && Math.hypot(gx, gz) < 0.35) {
            b.settled = true;
          }
        }
      }
    }
  }

  function rebuild() {
    for (const b of blocks) {
      b.mesh.position.copy(b.homePos);
      b.mesh.rotation.set(0, b.homeRotY, 0);
      b.vel.set(0, 0, 0);
      b.angVel.set(0, 0, 0);
      b.dynamic = false;
      b.collapseDelay = -1;
      b.settled = false;
      b.splashed = false;
    }
    scorches.forEach((s) => {
      scene.remove(s);
      s.material.dispose();
    });
    scorches.length = 0;
  }

  function checkHit(px, py, pz, planeRadius) {
    if (px < -46 || px > 84 || pz < -44 || pz > 44 || py < 38 || py > 125) return null;
    for (const b of blocks) {
      if (b.dynamic) continue;
      const bp = b.mesh.position;
      if (
        Math.abs(px - bp.x) < b.size.x * 0.52 + planeRadius &&
        Math.abs(py - bp.y) < b.size.y * 0.52 + planeRadius * 0.7 &&
        Math.abs(pz - bp.z) < b.size.z * 0.52 + planeRadius
      ) {
        return b;
      }
    }
    return null;
  }

  function getIntegrity() {
    let intact = 0;
    for (const b of blocks) {
      if (!b.dynamic && b.collapseDelay < 0) intact++;
    }
    return Math.round((intact / blocks.length) * 100);
  }

  return {
    blocks,
    blast,
    updatePhysics,
    rebuild,
    checkHit,
    getIntegrity,
  };
}
