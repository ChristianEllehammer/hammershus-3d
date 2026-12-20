import * as BABYLON from '@babylonjs/core';

// ============================================================================
// V6 ULTRA Procedural PBR Texture & Sobel Normal-Map Engine (Babylon.js)
// Generates high-resolution Sobel normal maps, Bornholm granite cliff strata,
// coastal meadow textures, chiseled medieval ashlar/brick masonry, brushed
// aerospace panel-line bump maps, and volumetric cloud/fire/flare sprites.
// ============================================================================

function heightToNormalCanvas(heightData, size, strength = 2.8) {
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

export function canvasToBabylonTex(canvas, scene, name, opts = {}) {
  const {
    repeatU = 1,
    repeatV = 1,
    hasAlpha = false,
    clamp = false,
    anisotropy = 8,
  } = opts;
  const dt = new BABYLON.DynamicTexture(name, { width: canvas.width, height: canvas.height }, scene, true);
  const ctx = dt.getContext();
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(canvas, 0, 0);
  dt.update(true);
  dt.wrapU = clamp ? BABYLON.Texture.CLAMP_ADDRESSMODE : BABYLON.Texture.WRAP_ADDRESSMODE;
  dt.wrapV = clamp ? BABYLON.Texture.CLAMP_ADDRESSMODE : BABYLON.Texture.WRAP_ADDRESSMODE;
  dt.uScale = repeatU;
  dt.vScale = repeatV;
  dt.hasAlpha = hasAlpha;
  dt.anisotropicFilteringLevel = anisotropy;
  return dt;
}

function tileableNoise(u, v, period, seed = 0) {
  const x = u * period;
  const y = v * period;
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);
  const h = (px, py) => {
    const n = Math.sin((px + seed * 17) * 127.1 + (py + seed * 31) * 311.7) * 43758.5453;
    return n - Math.floor(n);
  };
  const x0 = ((ix % period) + period) % period;
  const x1 = (x0 + 1) % period;
  const y0 = ((iy % period) + period) % period;
  const y1 = (y0 + 1) % period;
  const a = h(x0, y0);
  const b = h(x1, y0);
  const c = h(x0, y1);
  const d = h(x1, y1);
  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
}

// 1. Chiseled Medieval Ashlar Granite & Brick Masonry PBR (512px Albedo + Normal + Roughness)
export function createMasonryPBR(scene, baseHex, accentHex, mortarHex, options = {}) {
  const size = 512;
  const rows = options.rows || 6;
  const mossy = !!options.mossy;
  const seed = options.seed || 1;
  const repeat = options.repeat || 1;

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

  ctx.fillStyle = mortarHex;
  ctx.fillRect(0, 0, size, size);
  // Babylon PBR metallicTexture: R=AO, G=Roughness, B=Metallic (low metallic = 12)
  rctx.fillStyle = 'rgb(215, 236, 12)';
  rctx.fillRect(0, 0, size, size);
  height.fill(0.14);

  const rowH = size / rows;
  for (let r = 0; r < rows; r++) {
    const cols = 4 + (r % 2);
    const offset = (r % 2) * (size / cols) * 0.5;
    const colW = size / cols;

    for (let col = -1; col <= cols; col++) {
      const bx = Math.round(col * colW + offset);
      const by = Math.round(r * rowH);
      const bw = Math.round(colW - 4);
      const bh = Math.round(rowH - 4);
      const tone = rand();

      ctx.fillStyle = tone < 0.38 ? accentHex : baseHex;
      ctx.fillRect(bx + 2, by + 2, bw, bh);

      const grad = ctx.createLinearGradient(bx, by, bx, by + bh);
      grad.addColorStop(0, `rgba(255,248,235,${(0.08 + rand() * 0.08).toFixed(3)})`);
      grad.addColorStop(1, `rgba(14,10,8,${(0.12 + rand() * 0.1).toFixed(3)})`);
      ctx.fillStyle = grad;
      ctx.fillRect(bx + 2, by + 2, bw, bh);

      const rv = Math.round(176 + rand() * 58);
      rctx.fillStyle = `rgb(245,${rv},14)`;
      rctx.fillRect(bx + 2, by + 2, bw, bh);

      const blockH = 0.74 + rand() * 0.24;
      for (let py = Math.max(0, by + 2); py < Math.min(size, by + 2 + bh); py++) {
        for (let px = Math.max(0, bx + 2); px < Math.min(size, bx + 2 + bw); px++) {
          const edgeDist = Math.min(px - (bx + 2), bx + 1 + bw - px, py - (by + 2), by + 1 + bh - py);
          const bevel = Math.min(1, edgeDist / 4.2);
          const micro = (Math.sin(px * 0.42 + py * 0.35 + r * 3.1) * 0.5 + 0.5) * 0.1;
          height[py * size + px] = 0.18 + (blockH - 0.18) * bevel + micro;
        }
      }

      for (let k = 0; k < 24; k++) {
        ctx.fillStyle = k % 2 === 0 ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.15)';
        ctx.fillRect(bx + 4 + rand() * Math.max(1, bw - 8), by + 4 + rand() * Math.max(1, bh - 8), 3, 2);
      }
    }
  }

  for (let w = 0; w < 18; w++) {
    const wx = rand() * size;
    const wg = ctx.createLinearGradient(wx, 0, wx, size);
    wg.addColorStop(0, 'rgba(20,18,14,0.18)');
    wg.addColorStop(0.5, 'rgba(20,18,14,0.04)');
    wg.addColorStop(1, 'rgba(20,18,14,0)');
    ctx.fillStyle = wg;
    ctx.fillRect(wx, 0, 4 + rand() * 8, size);
  }

  if (mossy) {
    for (let m = 0; m < 22; m++) {
      const mx = rand() * size;
      const my = rand() * size;
      const rad = 7 + rand() * 18;
      const mg = ctx.createRadialGradient(mx, my, 1, mx, my, rad);
      mg.addColorStop(0, 'rgba(56, 86, 40, 0.38)');
      mg.addColorStop(1, 'rgba(56, 86, 40, 0)');
      ctx.fillStyle = mg;
      ctx.beginPath();
      ctx.arc(mx, my, rad, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const normalC = heightToNormalCanvas(height, size, 3.2);
  return {
    albedoTexture: canvasToBabylonTex(albedoC, scene, `masonryAlb_${seed}`, { repeatU: repeat, repeatV: repeat }),
    bumpTexture: canvasToBabylonTex(normalC, scene, `masonryNrm_${seed}`, { repeatU: repeat, repeatV: repeat }),
    metallicTexture: canvasToBabylonTex(roughC, scene, `masonryRgh_${seed}`, { repeatU: repeat, repeatV: repeat }),
  };
}

// 2. Fractured Bornholm Granite Cliff Texture (used for true Triplanar cliff shader!)
export function createGraniteCliffTexture(scene) {
  const size = 512;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  const img = ctx.createImageData(size, size);
  const out = img.data;
  const height = new Float32Array(size * size);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const v = y / size;
      const warp = tileableNoise(u, v, 6, 2) * 0.14;
      const strata = Math.sin((v + warp) * Math.PI * 16) * 0.5 + 0.5;
      const cracks = Math.abs(tileableNoise(u, v, 12, 5) * 2 - 1);
      const fine = tileableNoise(u, v, 32, 9);
      const h = Math.min(1, Math.max(0, strata * 0.42 + cracks * 0.38 + fine * 0.2));
      height[y * size + x] = h;

      const crevice = Math.pow(cracks, 0.65);
      const r = (96 + h * 78 + strata * 18) * (0.64 + 0.36 * crevice);
      const g = (88 + h * 70 + strata * 10) * (0.64 + 0.36 * crevice);
      const b = (86 + h * 64) * (0.66 + 0.34 * crevice);

      const idx = (y * size + x) * 4;
      out[idx] = Math.min(255, Math.max(0, Math.round(r)));
      out[idx + 1] = Math.min(255, Math.max(0, Math.round(g)));
      out[idx + 2] = Math.min(255, Math.max(0, Math.round(b)));
      out[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  const normalC = heightToNormalCanvas(height, size, 4.2);
  return {
    albedoTexture: canvasToBabylonTex(c, scene, 'graniteCliffAlb'),
    bumpTexture: canvasToBabylonTex(normalC, scene, 'graniteCliffNrm'),
  };
}

// 3. Rich Nordic Coastal Meadow & Heathland Texture
export function createMeadowTexture(scene) {
  const size = 512;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  const img = ctx.createImageData(size, size);
  const out = img.data;
  const height = new Float32Array(size * size);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const v = y / size;
      const n1 = tileableNoise(u, v, 8, 11);
      const n2 = tileableNoise(u, v, 24, 17);
      const n3 = tileableNoise(u, v, 64, 23);
      const h = n1 * 0.45 + n2 * 0.35 + n3 * 0.2;
      height[y * size + x] = h;

      const golden = Math.max(0, n1 - 0.55) * 1.4;
      const r = 64 + h * 46 + golden * 55;
      const g = 92 + h * 58 + golden * 28;
      const b = 42 + h * 26;

      const idx = (y * size + x) * 4;
      out[idx] = Math.min(255, Math.round(r));
      out[idx + 1] = Math.min(255, Math.round(g));
      out[idx + 2] = Math.min(255, Math.round(b));
      out[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  const normalC = heightToNormalCanvas(height, size, 2.2);
  return {
    albedoTexture: canvasToBabylonTex(c, scene, 'meadowAlb'),
    bumpTexture: canvasToBabylonTex(normalC, scene, 'meadowNrm'),
  };
}

// 4. Painted Volumetric Cloud Bank Sprite (Lit Golden Rim + Cool Shadow Belly)
export function createCloudSpriteTexture(scene) {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');

  const lobes = [
    [128, 142, 88, 'rgba(220,230,245,0.52)', 'rgba(180,196,220,0.0)'],
    [76, 146, 62, 'rgba(232,238,248,0.56)', 'rgba(190,204,225,0.0)'],
    [180, 146, 64, 'rgba(232,238,248,0.56)', 'rgba(190,204,225,0.0)'],
    [114, 108, 70, 'rgba(255,252,246,0.88)', 'rgba(245,248,255,0.0)'],
    [154, 114, 62, 'rgba(255,250,242,0.85)', 'rgba(245,248,255,0.0)'],
    [134, 96, 52, 'rgba(255,255,252,0.92)', 'rgba(255,252,244,0.0)'],
  ];

  lobes.forEach(([x, y, r, c0, c1]) => {
    const g = ctx.createRadialGradient(x, y - r * 0.25, r * 0.08, x, y, r);
    g.addColorStop(0, c0);
    g.addColorStop(0.55, c0.replace(/[\d.]+\)$/, '0.32)'));
    g.addColorStop(1, c1);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  });

  return canvasToBabylonTex(c, scene, 'cloudSprite', { hasAlpha: true, clamp: true });
}

// 5. Soft Turbulent Fire / Plasma / Smoke Sprite
export function createSmokeFireTexture(scene) {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');

  const puffs = [
    [128, 128, 94, 0.88],
    [94, 118, 66, 0.58],
    [160, 122, 64, 0.58],
    [122, 92, 58, 0.54],
    [134, 162, 56, 0.48],
  ];

  puffs.forEach(([x, y, r, a]) => {
    const g = ctx.createRadialGradient(x, y, r * 0.06, x, y, r);
    g.addColorStop(0, `rgba(255,255,255,${a})`);
    g.addColorStop(0.45, `rgba(255,255,255,${(a * 0.52).toFixed(2)})`);
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  });

  return canvasToBabylonTex(c, scene, 'smokeFireTex', { hasAlpha: true, clamp: true });
}

// 6. Bornholm Sun Disc + Anamorphic Flare Texture (for VolumetricLightScattering)
export function createSunFlareTexture(scene) {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');

  const g = ctx.createRadialGradient(128, 128, 2, 128, 128, 124);
  g.addColorStop(0, 'rgba(255, 252, 236, 1.0)');
  g.addColorStop(0.18, 'rgba(255, 224, 158, 0.82)');
  g.addColorStop(0.48, 'rgba(255, 172, 88, 0.28)');
  g.addColorStop(1, 'rgba(255, 140, 60, 0.0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);

  const streak = ctx.createLinearGradient(0, 128, 256, 128);
  streak.addColorStop(0, 'rgba(255, 220, 160, 0)');
  streak.addColorStop(0.32, 'rgba(255, 236, 198, 0.30)');
  streak.addColorStop(0.5, 'rgba(255, 255, 240, 0.78)');
  streak.addColorStop(0.68, 'rgba(255, 236, 198, 0.30)');
  streak.addColorStop(1, 'rgba(255, 220, 160, 0)');
  ctx.fillStyle = streak;
  ctx.fillRect(0, 121, 256, 14);

  return canvasToBabylonTex(c, scene, 'sunFlareTex', { hasAlpha: true, clamp: true });
}

// 7. Procedural 512x512 Brushed Aerospace Panel-Line & Rivet Normal Map
export function createAerospacePanelBump(scene) {
  const size = 512;
  const height = new Float32Array(size * size);
  for (let y = 0; y < size; y++) {
    const brush = 0.48 + (Math.sin(y * 1.7) * 0.5 + 0.5) * 0.04;
    for (let x = 0; x < size; x++) {
      let h = brush;
      if (x % 64 < 2 || y % 64 < 2) h = 0.15;
      else if ((y % 64 === 5 || y % 64 === 60) && x % 16 < 2) h = 0.72;
      height[y * size + x] = h;
    }
  }
  const normalC = heightToNormalCanvas(height, size, 1.8);
  return canvasToBabylonTex(normalC, scene, 'aerospacePanelNrm', { repeatU: 2, repeatV: 2 });
}
