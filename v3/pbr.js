import * as THREE from 'three';

// Procedural PBR Texture + Sobel Normal Map + Volumetric Sprite Generator
// Gives real 3D micro-relief, mortar grooves, rock strata, soft volumetric clouds & fire

function heightToNormalCanvas(heightData, size, strength = 2.6) {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  const img = ctx.createImageData(size, size);
  const out = img.data;

  const sample = (x, y) => {
    const wx = ((x % size) + size) % size;
    const wy = ((y % size) + size) % size;
    return heightData[wy * size + wx];
  };

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const tl = sample(x - 1, y - 1);
      const t = sample(x, y - 1);
      const tr = sample(x + 1, y - 1);
      const l = sample(x - 1, y);
      const r = sample(x + 1, y);
      const bl = sample(x - 1, y + 1);
      const b = sample(x, y + 1);
      const br = sample(x + 1, y + 1);

      const dx = (tr + 2 * r + br - (tl + 2 * l + bl)) * strength;
      const dy = (bl + 2 * b + br - (tl + 2 * t + tr)) * strength;
      const dz = 1.0;
      const invLen = 1 / Math.hypot(dx, dy, dz);

      const idx = (y * size + x) * 4;
      out[idx] = Math.round((-dx * invLen * 0.5 + 0.5) * 255);
      out[idx + 1] = Math.round((-dy * invLen * 0.5 + 0.5) * 255);
      out[idx + 2] = Math.round((dz * invLen * 0.5 + 0.5) * 255);
      out[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  return c;
}

function makeTex(canvas, isColor = true, repeatX = 1, repeatY = 1) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = 16;
  if (isColor) tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// 1. Chiseled Medieval Masonry PBR Set (Albedo + Normal + Roughness)
export function createMasonryPBR(baseHex, accentHex, mortarHex, options = {}) {
  const size = 512;
  const rows = options.rows || 6;
  const mossy = !!options.mossy;
  const seed = options.seed || 1;

  const albedoC = document.createElement('canvas');
  albedoC.width = size;
  albedoC.height = size;
  const ctx = albedoC.getContext('2d');

  const roughC = document.createElement('canvas');
  roughC.width = size;
  roughC.height = size;
  const rctx = roughC.getContext('2d');

  const height = new Float32Array(size * size);

  let s = seed * 9973;
  const rand = () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };

  // Fill mortar background
  ctx.fillStyle = mortarHex;
  ctx.fillRect(0, 0, size, size);
  rctx.fillStyle = '#e5e5e5';
  rctx.fillRect(0, 0, size, size);
  height.fill(0.18);

  const rowH = size / rows;
  for (let r = 0; r < rows; r++) {
    const cols = 4 + (r % 2);
    const offset = (r % 2) * (size / cols) * 0.5;
    const colW = size / cols;

    for (let col = -1; col <= cols; col++) {
      const bx = Math.round(col * colW + offset);
      const by = Math.round(r * rowH);
      const bw = Math.round(colW - 5);
      const bh = Math.round(rowH - 5);
      const tone = rand();

      ctx.fillStyle = tone < 0.35 ? accentHex : baseHex;
      ctx.fillRect(bx + 2, by + 2, bw, bh);

      // Subtle per-stone shade & weathering gradient
      const grad = ctx.createLinearGradient(bx, by, bx, by + bh);
      grad.addColorStop(0, `rgba(255,248,235,${(0.06 + rand() * 0.08).toFixed(3)})`);
      grad.addColorStop(1, `rgba(18,14,10,${(0.08 + rand() * 0.1).toFixed(3)})`);
      ctx.fillStyle = grad;
      ctx.fillRect(bx + 2, by + 2, bw, bh);

      // Roughness per stone (slightly smoother worn granite highlights)
      const rv = Math.round(175 + rand() * 55);
      rctx.fillStyle = `rgb(${rv},${rv},${rv})`;
      rctx.fillRect(bx + 2, by + 2, bw, bh);

      // Stone surface grain & micro-chisel relief into heightmap
      const blockH = 0.72 + rand() * 0.22;
      for (let py = Math.max(0, by + 2); py < Math.min(size, by + 2 + bh); py++) {
        for (let px = Math.max(0, bx + 2); px < Math.min(size, bx + 2 + bw); px++) {
          const edgeDist = Math.min(px - (bx + 2), bx + 1 + bw - px, py - (by + 2), by + 1 + bh - py);
          const bevel = Math.min(1, edgeDist / 4.0);
          const micro = (Math.sin(px * 0.45 + py * 0.37 + r * 3) * 0.5 + 0.5) * 0.09;
          height[py * size + px] = 0.22 + (blockH - 0.22) * bevel + micro;
        }
      }

      // Mineral flecks
      for (let k = 0; k < 24; k++) {
        ctx.fillStyle = k % 2 === 0 ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.13)';
        ctx.fillRect(bx + 4 + rand() * Math.max(1, bw - 8), by + 4 + rand() * Math.max(1, bh - 8), 3, 2);
      }
    }
  }

  if (mossy) {
    for (let m = 0; m < 18; m++) {
      const mx = rand() * size;
      const my = rand() * size;
      const rad = 8 + rand() * 18;
      const mg = ctx.createRadialGradient(mx, my, 1, mx, my, rad);
      mg.addColorStop(0, 'rgba(66, 98, 46, 0.36)');
      mg.addColorStop(1, 'rgba(66, 98, 46, 0)');
      ctx.fillStyle = mg;
      ctx.beginPath();
      ctx.arc(mx, my, rad, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const normalC = heightToNormalCanvas(height, size, 3.0);

  return {
    map: makeTex(albedoC, true, 1, 1),
    normalMap: makeTex(normalC, false, 1, 1),
    roughnessMap: makeTex(roughC, false, 1, 1),
  };
}

// 2. High-Resolution Terrain Micro-Detail Normal & Grain Map
// Eliminates flat low-poly look by giving Bornholm granite & grass crisp rocky relief!
export function createTerrainDetailPBR() {
  const size = 512;
  const albedoC = document.createElement('canvas');
  albedoC.width = size;
  albedoC.height = size;
  const ctx = albedoC.getContext('2d');
  const img = ctx.createImageData(size, size);
  const out = img.data;
  const height = new Float32Array(size * size);

  const hash = (x, y) => {
    const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
    return n - Math.floor(n);
  };
  const noise = (x, y, period) => {
    const ix = Math.floor(x);
    const iy = Math.floor(y);
    const fx = x - ix;
    const fy = y - iy;
    const ux = fx * fx * (3 - 2 * fx);
    const uy = fy * fy * (3 - 2 * fy);
    const x0 = ((ix % period) + period) % period;
    const x1 = (x0 + 1) % period;
    const y0 = ((iy % period) + period) % period;
    const y1 = (y0 + 1) % period;
    const a = hash(x0, y0);
    const b = hash(x1, y0);
    const c = hash(x0, y1);
    const d = hash(x1, y1);
    return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
  };

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const v = y / size;
      let h =
        noise(u * 8, v * 8, 8) * 0.5 +
        noise(u * 16, v * 16, 16) * 0.28 +
        noise(u * 32, v * 32, 32) * 0.14 +
        noise(u * 64, v * 64, 64) * 0.08;
      // Add subtle granite strata ridges
      h = h * 0.82 + (Math.sin(v * Math.PI * 12 + h * 4.5) * 0.5 + 0.5) * 0.18;
      height[y * size + x] = h;

      // Neutral-centered detail albedo multiplier (multiplies cleanly with vertex colors!)
      const shade = Math.round(205 + (h - 0.5) * 95);
      const idx = (y * size + x) * 4;
      out[idx] = shade;
      out[idx + 1] = shade;
      out[idx + 2] = shade;
      out[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  const normalC = heightToNormalCanvas(height, size, 3.8);

  return {
    map: makeTex(albedoC, true, 32, 32),
    normalMap: makeTex(normalC, false, 32, 32),
  };
}

// 3. Soft Painted Volumetric Cloud Puff Sprite
export function createCloudSpriteTexture() {
  const size = 512;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');

  // Layered soft cloud lobes with sunlit top & cool shadowed base
  const lobes = [
    [128, 134, 86, 'rgba(255,255,255,0.75)'],
    [82, 144, 62, 'rgba(242,248,255,0.68)'],
    [176, 142, 66, 'rgba(246,250,255,0.7)'],
    [118, 108, 68, 'rgba(255,255,255,0.85)'],
    [154, 114, 58, 'rgba(255,254,250,0.8)'],
  ];

  lobes.forEach(([x, y, r, col]) => {
    const g = ctx.createRadialGradient(x, y - r * 0.22, r * 0.1, x, y, r);
    g.addColorStop(0, col);
    g.addColorStop(0.55, 'rgba(226, 236, 248, 0.35)');
    g.addColorStop(1, 'rgba(210, 224, 240, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  });

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// 4. Soft Volumetric Fireball / Billowing Smoke Sprite Texture
export function createSmokeFireTexture() {
  const size = 512;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');

  // Organic turbulent puff silhouette
  const puffs = [
    [128, 128, 92, 0.85],
    [98, 118, 64, 0.55],
    [156, 124, 62, 0.55],
    [124, 96, 58, 0.5],
    [132, 158, 56, 0.45],
  ];

  puffs.forEach(([x, y, r, a]) => {
    const g = ctx.createRadialGradient(x, y, r * 0.08, x, y, r);
    g.addColorStop(0, `rgba(255,255,255,${a})`);
    g.addColorStop(0.45, `rgba(255,255,255,${(a * 0.55).toFixed(2)})`);
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  });

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// 5. Anamorphic Sun Glow / Lens Flare Texture
export function createSunFlareTexture() {
  const size = 512;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');

  // Core radial glow
  const g = ctx.createRadialGradient(128, 128, 2, 128, 128, 124);
  g.addColorStop(0, 'rgba(255, 252, 235, 1.0)');
  g.addColorStop(0.18, 'rgba(255, 232, 178, 0.72)');
  g.addColorStop(0.5, 'rgba(255, 188, 110, 0.22)');
  g.addColorStop(1, 'rgba(255, 160, 80, 0.0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);

  // Subtle horizontal anamorphic cinema streak
  const streak = ctx.createLinearGradient(0, 128, 256, 128);
  streak.addColorStop(0, 'rgba(255, 230, 180, 0)');
  streak.addColorStop(0.35, 'rgba(255, 240, 210, 0.25)');
  streak.addColorStop(0.5, 'rgba(255, 255, 240, 0.6)');
  streak.addColorStop(0.65, 'rgba(255, 240, 210, 0.25)');
  streak.addColorStop(1, 'rgba(255, 230, 180, 0)');
  ctx.fillStyle = streak;
  ctx.fillRect(0, 122, 256, 12);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
