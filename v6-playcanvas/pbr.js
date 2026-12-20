import * as pc from 'playcanvas';

// ============================================================================
// V6 PlayCanvas Procedural PBR Texture, Normal/Gloss Map & Geometry Helpers
// Zero external asset dependencies — 100% deterministic procedural textures
// wrapped as pc.Texture + shared PlayCanvas mesh/material/instancing builders.
// ============================================================================

export const RAD2DEG = 180 / Math.PI;
export const DEG2RAD = Math.PI / 180;

export function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

export function hexColor(hex, alpha = 1) {
  const r = ((hex >> 16) & 255) / 255;
  const g = ((hex >> 8) & 255) / 255;
  const b = (hex & 255) / 255;
  return new pc.Color(r, g, b, alpha);
}

const _qY = new pc.Quat();
const _qX = new pc.Quat();
const _qZ = new pc.Quat();
const _qOut = new pc.Quat();

// Exact Three.js YXZ Euler equivalence: q = Ry(yaw) * Rx(pitch) * Rz(roll)
export function setYXZRotation(entity, pitchRad, yawRad, rollRad) {
  _qY.setFromAxisAngle(pc.Vec3.UP, yawRad * RAD2DEG);
  _qX.setFromAxisAngle(pc.Vec3.RIGHT, pitchRad * RAD2DEG);
  _qZ.setFromAxisAngle(pc.Vec3.BACK, rollRad * RAD2DEG);
  _qOut.mul2(_qY, _qX);
  _qOut.mul(_qZ);
  entity.setLocalRotation(_qOut);
}

export function computeYXZQuat(pitchRad, yawRad, rollRad, out = new pc.Quat()) {
  _qY.setFromAxisAngle(pc.Vec3.UP, yawRad * RAD2DEG);
  _qX.setFromAxisAngle(pc.Vec3.RIGHT, pitchRad * RAD2DEG);
  _qZ.setFromAxisAngle(pc.Vec3.BACK, rollRad * RAD2DEG);
  out.mul2(_qY, _qX);
  out.mul(_qZ);
  return out;
}

// ============================================================================
// Canvas -> pc.Texture Wrapper
// ============================================================================
export function canvasToTexture(device, canvas, opts = {}) {
  const isColor = opts.isColor !== false;
  const repeat = opts.repeat !== false;
  const tex = new pc.Texture(device, {
    width: canvas.width,
    height: canvas.height,
    format: isColor ? pc.PIXELFORMAT_SRGBA8 : pc.PIXELFORMAT_RGBA8,
    mipmaps: opts.mipmaps !== false,
    minFilter: opts.mipmaps === false ? pc.FILTER_LINEAR : pc.FILTER_LINEAR_MIPMAP_LINEAR,
    magFilter: pc.FILTER_LINEAR,
    addressU: repeat ? pc.ADDRESS_REPEAT : pc.ADDRESS_CLAMP_TO_EDGE,
    addressV: repeat ? pc.ADDRESS_REPEAT : pc.ADDRESS_CLAMP_TO_EDGE,
    anisotropy: opts.anisotropy || 8,
    flipY: opts.flipY !== undefined ? opts.flipY : true,
  });
  tex.setSource(canvas);
  return tex;
}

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

// ============================================================================
// 1. 512x512 Brushed Aerospace Panel-Line & Rivet Normal + Gloss Maps
// ============================================================================
export function createAerospacePanelMaps(device) {
  const size = 512;
  const height = new Float32Array(size * size);
  const glossC = document.createElement('canvas');
  glossC.width = size;
  glossC.height = size;
  const gctx = glossC.getContext('2d');

  // Subtle brushed titanium base
  gctx.fillStyle = '#c8c8c8';
  gctx.fillRect(0, 0, size, size);

  let s = 4219;
  const rand = () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };

  for (let y = 0; y < size; y++) {
    const brush = (rand() - 0.5) * 0.06;
    const gv = Math.round(192 + brush * 180);
    gctx.fillStyle = `rgb(${gv},${gv},${gv})`;
    gctx.fillRect(0, y, size, 1);
    for (let x = 0; x < size; x++) {
      height[y * size + x] = 0.55 + brush;
    }
  }

  // Recessed aerospace panel seams (64px grid)
  gctx.strokeStyle = '#555555';
  gctx.lineWidth = 2;
  for (let i = 64; i < size; i += 64) {
    gctx.beginPath(); gctx.moveTo(0, i); gctx.lineTo(size, i); gctx.stroke();
    gctx.beginPath(); gctx.moveTo(i, 0); gctx.lineTo(i, size); gctx.stroke();
    for (let k = 0; k < size; k++) {
      for (let w = -1; w <= 1; w++) {
        const yIdx = clamp(i + w, 0, size - 1);
        height[yIdx * size + k] = 0.12;
        const xIdx = clamp(i + w, 0, size - 1);
        height[k * size + xIdx] = 0.12;
      }
    }
  }

  // Micro rivets along seams
  for (let y = 64; y < size; y += 64) {
    for (let x = 8; x < size; x += 16) {
      for (const dy of [-5, 4]) {
        for (let ry = 0; ry < 2; ry++) {
          for (let rx = 0; rx < 2; rx++) {
            const py = clamp(y + dy + ry, 0, size - 1);
            const px = clamp(x + rx, 0, size - 1);
            height[py * size + px] = 0.88;
          }
        }
      }
    }
  }

  const normalC = heightToNormalCanvas(height, size, 2.4);
  return {
    normalMap: canvasToTexture(device, normalC, { isColor: false, repeat: true }),
    glossMap: canvasToTexture(device, glossC, { isColor: false, repeat: true }),
  };
}

// ============================================================================
// 2. Chiseled Medieval Ashlar Granite & Brick Masonry PBR (512px)
// ============================================================================
export function createMasonryPBR(device, baseHex, accentHex, mortarHex, options = {}) {
  const size = 512;
  const rows = options.rows || 6;
  const mossy = !!options.mossy;
  const seed = options.seed || 1;
  const repeat = options.repeat || 1;

  const albedoC = document.createElement('canvas');
  albedoC.width = size;
  albedoC.height = size;
  const ctx = albedoC.getContext('2d');

  const glossC = document.createElement('canvas');
  glossC.width = size;
  glossC.height = size;
  const gctx = glossC.getContext('2d');

  const height = new Float32Array(size * size);

  let s = seed * 9973;
  const rand = () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };

  ctx.fillStyle = mortarHex;
  ctx.fillRect(0, 0, size, size);
  gctx.fillStyle = '#181818'; // matte mortar
  gctx.fillRect(0, 0, size, size);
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

      const gv = Math.round(28 + rand() * 48); // subtle stone gloss
      gctx.fillStyle = `rgb(${gv},${gv},${gv})`;
      gctx.fillRect(bx + 2, by + 2, bw, bh);

      const blockH = 0.74 + rand() * 0.24;
      for (let py = Math.max(0, by + 2); py < Math.min(size, by + 2 + bh); py++) {
        for (let px = Math.max(0, bx + 2); px < Math.min(size, bx + 2 + bw); px++) {
          const edgeDist = Math.min(px - (bx + 2), bx + 1 + bw - px, py - (by + 2), by + 1 + bh - py);
          const bevel = Math.min(1, edgeDist / 4.2);
          const micro = (Math.sin(px * 0.42 + py * 0.35 + r * 3.1) * 0.5 + 0.5) * 0.1;
          height[py * size + px] = 0.18 + (blockH - 0.18) * bevel + micro;
        }
      }

      for (let k = 0; k < 28; k++) {
        ctx.fillStyle = k % 2 === 0 ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.15)';
        ctx.fillRect(bx + 4 + rand() * Math.max(1, bw - 8), by + 4 + rand() * Math.max(1, bh - 8), 3, 2);
      }
    }
  }

  // Subtle vertical rain weathering streaks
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

  const normalC = heightToNormalCanvas(height, size, 3.4);
  return {
    diffuseMap: canvasToTexture(device, albedoC, { isColor: true, repeat: true }),
    normalMap: canvasToTexture(device, normalC, { isColor: false, repeat: true }),
    glossMap: canvasToTexture(device, glossC, { isColor: false, repeat: true }),
    repeat,
  };
}

// ============================================================================
// 3. Fractured Bornholm Granite Cliff Texture (512px)
// ============================================================================
export function createGraniteCliffTexture(device) {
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
      const r = (92 + h * 78 + strata * 18) * (0.62 + 0.38 * crevice);
      const g = (84 + h * 70 + strata * 10) * (0.62 + 0.38 * crevice);
      const b = (82 + h * 64) * (0.64 + 0.36 * crevice);

      const idx = (y * size + x) * 4;
      out[idx] = Math.min(255, Math.max(0, Math.round(r)));
      out[idx + 1] = Math.min(255, Math.max(0, Math.round(g)));
      out[idx + 2] = Math.min(255, Math.max(0, Math.round(b)));
      out[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  const normalC = heightToNormalCanvas(height, size, 4.4);
  return {
    diffuseMap: canvasToTexture(device, c, { isColor: true, repeat: true }),
    normalMap: canvasToTexture(device, normalC, { isColor: false, repeat: true }),
  };
}

// ============================================================================
// 4. Rich Nordic Coastal Meadow & Heathland Texture (512px)
// ============================================================================
export function createMeadowTexture(device) {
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
    diffuseMap: canvasToTexture(device, c, { isColor: true, repeat: true }),
    normalMap: canvasToTexture(device, normalC, { isColor: false, repeat: true }),
  };
}

// ============================================================================
// 5. Painted Volumetric Cloud Bank Sprite & Smoke/Fire/Flare/GodRay Sprites
// ============================================================================
export function createCloudSpriteTexture(device) {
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

  return canvasToTexture(device, c, { isColor: true, repeat: false });
}

export function createSmokeFireTexture(device) {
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

  return canvasToTexture(device, c, { isColor: true, repeat: false });
}

export function createSunFlareTexture(device) {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');

  const g = ctx.createRadialGradient(128, 128, 2, 128, 128, 124);
  g.addColorStop(0, 'rgba(255, 252, 236, 1.0)');
  g.addColorStop(0.16, 'rgba(255, 224, 158, 0.78)');
  g.addColorStop(0.46, 'rgba(255, 172, 88, 0.25)');
  g.addColorStop(1, 'rgba(255, 140, 60, 0.0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);

  const streak = ctx.createLinearGradient(0, 128, 256, 128);
  streak.addColorStop(0, 'rgba(255, 220, 160, 0)');
  streak.addColorStop(0.32, 'rgba(255, 236, 198, 0.28)');
  streak.addColorStop(0.5, 'rgba(255, 255, 240, 0.72)');
  streak.addColorStop(0.68, 'rgba(255, 236, 198, 0.28)');
  streak.addColorStop(1, 'rgba(255, 220, 160, 0)');
  ctx.fillStyle = streak;
  ctx.fillRect(0, 121, 256, 14);

  return canvasToTexture(device, c, { isColor: true, repeat: false });
}

export function createGodRayTexture(device) {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 256;
  const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0, 'rgba(255, 236, 190, 0.0)');
  g.addColorStop(0.25, 'rgba(255, 230, 175, 0.34)');
  g.addColorStop(0.75, 'rgba(255, 215, 145, 0.16)');
  g.addColorStop(1, 'rgba(255, 200, 120, 0.0)');

  const h = ctx.createLinearGradient(0, 0, 128, 0);
  h.addColorStop(0, 'rgba(0,0,0,0)');
  h.addColorStop(0.5, 'rgba(255,255,255,1)');
  h.addColorStop(1, 'rgba(0,0,0,0)');

  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 256);
  ctx.globalCompositeOperation = 'destination-in';
  ctx.fillStyle = h;
  ctx.fillRect(0, 0, 128, 256);

  return canvasToTexture(device, c, { isColor: true, repeat: false });
}

// ============================================================================
// Shared PlayCanvas Material & Entity Builders
// ============================================================================
export function makeStandardMat(opts = {}) {
  const mat = new pc.StandardMaterial();
  mat.useMetalness = true;

  if (opts.color !== undefined) {
    mat.diffuse = opts.color instanceof pc.Color ? opts.color.clone() : hexColor(opts.color);
  } else {
    mat.diffuse = new pc.Color(1, 1, 1);
  }

  if (opts.diffuseMap) mat.diffuseMap = opts.diffuseMap;
  if (opts.normalMap) {
    mat.normalMap = opts.normalMap;
    mat.bumpiness = opts.bumpiness !== undefined ? opts.bumpiness : 1.1;
  }
  if (opts.glossMap) {
    mat.glossMap = opts.glossMap;
  }
  if (opts.tiling) {
    const tv = Array.isArray(opts.tiling) ? new pc.Vec2(opts.tiling[0], opts.tiling[1]) : new pc.Vec2(opts.tiling, opts.tiling);
    mat.diffuseMapTiling = tv;
    mat.normalMapTiling = tv;
    mat.glossMapTiling = tv;
  }

  mat.metalness = opts.metalness !== undefined ? opts.metalness : 0.06;
  const roughness = opts.roughness !== undefined ? opts.roughness : 0.72;
  mat.gloss = opts.gloss !== undefined ? opts.gloss : clamp(1 - roughness, 0.02, 0.98);

  if (opts.clearCoat !== undefined) {
    mat.clearCoat = opts.clearCoat;
    mat.clearCoatGloss = opts.clearCoatGloss !== undefined ? opts.clearCoatGloss : 0.92;
  }

  if (opts.emissive !== undefined) {
    mat.emissive = opts.emissive instanceof pc.Color ? opts.emissive.clone() : hexColor(opts.emissive);
    mat.emissiveIntensity = opts.emissiveIntensity !== undefined ? opts.emissiveIntensity : 1.0;
  }

  if (opts.diffuseVertexColor) mat.diffuseVertexColor = true;

  if (opts.opacity !== undefined || opts.opacityMap || opts.blendType !== undefined) {
    mat.opacity = opts.opacity !== undefined ? opts.opacity : 1.0;
    if (opts.opacityMap) {
      mat.opacityMap = opts.opacityMap;
      mat.opacityMapChannel = 'a';
    }
    mat.blendType = opts.blendType !== undefined ? opts.blendType : pc.BLEND_NORMAL;
  }

  if (opts.depthWrite !== undefined) mat.depthWrite = opts.depthWrite;
  if (opts.cull !== undefined) mat.cull = opts.cull;
  if (opts.useLighting !== undefined) mat.useLighting = opts.useLighting;
  if (opts.useFog !== undefined) mat.useFog = opts.useFog;
  if (opts.useSkybox !== undefined) mat.useSkybox = opts.useSkybox;

  mat.update();
  return mat;
}

export function makeMeshEntity(name, mesh, material, opts = {}) {
  const ent = new pc.Entity(name);
  const mi = new pc.MeshInstance(mesh, material);
  ent.addComponent('render', {
    meshInstances: [mi],
    castShadows: opts.castShadows !== undefined ? opts.castShadows : false,
    receiveShadows: opts.receiveShadows !== undefined ? opts.receiveShadows : true,
  });
  if (opts.pos) ent.setLocalPosition(opts.pos[0], opts.pos[1], opts.pos[2]);
  if (opts.scale) {
    if (typeof opts.scale === 'number') ent.setLocalScale(opts.scale, opts.scale, opts.scale);
    else ent.setLocalScale(opts.scale[0], opts.scale[1], opts.scale[2]);
  }
  if (opts.rot) ent.setLocalEulerAngles(opts.rot[0], opts.rot[1], opts.rot[2]);
  if (opts.parent) opts.parent.addChild(ent);
  return ent;
}

// ============================================================================
// Procedural Mesh Builders (retained via incRefCount so pooled/shared reuse is safe!)
// ============================================================================
function retainMesh(mesh) {
  mesh.incRefCount();
  return mesh;
}

export function createBoxMesh(device, sx = 1, sy = 1, sz = 1) {
  return retainMesh(pc.Mesh.fromGeometry(
    device,
    new pc.BoxGeometry({ halfExtents: new pc.Vec3(sx * 0.5, sy * 0.5, sz * 0.5) })
  ));
}

export function createSphereMesh(device, radius = 0.5, lat = 14, lon = 14) {
  return retainMesh(pc.Mesh.fromGeometry(
    device,
    new pc.SphereGeometry({ radius, latitudeBands: lat, longitudeBands: lon })
  ));
}

export function createCylinderMesh(device, rTop = 0.5, rBot = 0.5, height = 1, capSegments = 12) {
  if (Math.abs(rTop - rBot) < 0.001) {
    return retainMesh(pc.Mesh.fromGeometry(
      device,
      new pc.CylinderGeometry({ radius: rBot, height, heightSegments: 1, capSegments })
    ));
  }
  return retainMesh(pc.Mesh.fromGeometry(
    device,
    new pc.ConeGeometry({ baseRadius: rBot, peakRadius: rTop, height, heightSegments: 1, capSegments })
  ));
}

export function createConeMesh(device, radius = 0.5, height = 1, capSegments = 12) {
  return retainMesh(pc.Mesh.fromGeometry(
    device,
    new pc.ConeGeometry({ baseRadius: radius, peakRadius: 0.001, height, heightSegments: 1, capSegments })
  ));
}

export function createPlaneMesh(device, w = 1, h = 1, wSeg = 1, hSeg = 1) {
  // PlayCanvas PlaneGeometry lies in XZ plane (+Y normal)
  return retainMesh(pc.Mesh.fromGeometry(
    device,
    new pc.PlaneGeometry({ halfExtents: new pc.Vec2(w * 0.5, h * 0.5), widthSegments: wSeg, lengthSegments: hSeg })
  ));
}

export function createQuadMesh(device, w = 1, h = 1) {
  // Vertical quad in XY plane facing +Z (ideal for billboards, flags, HUD glass)
  const hw = w * 0.5, hh = h * 0.5;
  const positions = [-hw, -hh, 0, hw, -hh, 0, hw, hh, 0, -hw, hh, 0];
  const normals = [0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1];
  const uvs = [0, 0, 1, 0, 1, 1, 0, 1];
  const indices = [0, 1, 2, 0, 2, 3];
  const mesh = new pc.Mesh(device);
  mesh.setPositions(positions);
  mesh.setNormals(normals);
  mesh.setUvs(0, uvs);
  mesh.setIndices(indices);
  mesh.update();
  return retainMesh(mesh);
}

export function createRingMesh(device, innerR = 0.72, outerR = 1.0, segs = 28) {
  // Flat ring in XZ plane (+Y normal)
  const positions = [];
  const normals = [];
  const uvs = [];
  const indices = [];
  for (let i = 0; i <= segs; i++) {
    const a = (i / segs) * Math.PI * 2;
    const c = Math.cos(a), s = Math.sin(a);
    positions.push(c * innerR, 0, s * innerR);
    normals.push(0, 1, 0);
    uvs.push(i / segs, 0);
    positions.push(c * outerR, 0, s * outerR);
    normals.push(0, 1, 0);
    uvs.push(i / segs, 1);
  }
  for (let i = 0; i < segs; i++) {
    const a = i * 2, b = a + 1, c = a + 2, d = a + 3;
    indices.push(a, c, b, b, c, d);
  }
  const mesh = new pc.Mesh(device);
  mesh.setPositions(positions);
  mesh.setNormals(normals);
  mesh.setUvs(0, uvs);
  mesh.setIndices(indices);
  mesh.update();
  return retainMesh(mesh);
}

export function createTorusMesh(device, ringRadius = 0.5, tubeRadius = 0.15, segments = 20, sides = 10, sectorAngle = 360) {
  return retainMesh(pc.Mesh.fromGeometry(
    device,
    new pc.TorusGeometry({
      ringRadius,
      tubeRadius,
      segments,
      sides,
      sectorAngle: sectorAngle * DEG2RAD,
    })
  ));
}

export function createCapsuleMesh(device, radius = 0.35, height = 1.2, sides = 12) {
  return retainMesh(pc.Mesh.fromGeometry(
    device,
    new pc.CapsuleGeometry({ radius, height, heightSegments: 1, sides })
  ));
}

// Smooth tapered aircraft lathe fuselage pointing nose along -Z!
export function createLatheFuselageMesh(device, profilePoints, segments = 18, scaleX = 1, scaleY = 1) {
  const positions = [];
  const uvs = [];
  const indices = [];
  const ringCount = profilePoints.length;

  for (let r = 0; r < ringCount; r++) {
    const [rad, zForward] = profilePoints[r];
    const z = -zForward; // positive profile y -> -Z nose!
    const v = r / (ringCount - 1);
    for (let s = 0; s <= segments; s++) {
      const a = (s / segments) * Math.PI * 2;
      const x = Math.cos(a) * rad * scaleX;
      const y = Math.sin(a) * rad * scaleY;
      positions.push(x, y, z);
      uvs.push(s / segments, v);
    }
  }

  const stride = segments + 1;
  for (let r = 0; r < ringCount - 1; r++) {
    for (let s = 0; s < segments; s++) {
      const a = r * stride + s;
      const b = a + 1;
      const c = a + stride;
      const d = c + 1;
      indices.push(a, c, b, b, c, d);
    }
  }

  const normals = pc.calculateNormals(positions, indices);
  const mesh = new pc.Mesh(device);
  mesh.setPositions(positions);
  mesh.setNormals(normals);
  mesh.setUvs(0, uvs);
  mesh.setIndices(indices);
  mesh.update();
  return retainMesh(mesh);
}

// Extruded 2D convex/concave polygon along Y (for stealth delta wings & tail fins!)
export function createExtrudedPolyMesh(device, ptsXZ, thickness = 0.14) {
  // ptsXZ is ordered CCW around center (0,0) in XZ plane (fan triangulated around centroid)
  const n = ptsXZ.length;
  let cx = 0, cz = 0;
  for (const [x, z] of ptsXZ) { cx += x; cz += z; }
  cx /= n; cz /= n;
  const hy = thickness * 0.5;

  const positions = [];
  const uvs = [];
  const indices = [];

  // Top face (+Y)
  const topCenter = 0;
  positions.push(cx, hy, cz);
  uvs.push(0.5, 0.5);
  for (let i = 0; i < n; i++) {
    positions.push(ptsXZ[i][0], hy, ptsXZ[i][1]);
    uvs.push(ptsXZ[i][0] * 0.12 + 0.5, ptsXZ[i][1] * 0.12 + 0.5);
  }
  for (let i = 0; i < n; i++) {
    const next = (i + 1) % n;
    indices.push(topCenter, 1 + next, 1 + i);
  }

  // Bottom face (-Y)
  const botCenter = positions.length / 3;
  positions.push(cx, -hy, cz);
  uvs.push(0.5, 0.5);
  for (let i = 0; i < n; i++) {
    positions.push(ptsXZ[i][0], -hy, ptsXZ[i][1]);
    uvs.push(ptsXZ[i][0] * 0.12 + 0.5, ptsXZ[i][1] * 0.12 + 0.5);
  }
  for (let i = 0; i < n; i++) {
    const next = (i + 1) % n;
    indices.push(botCenter, botCenter + 1 + i, botCenter + 1 + next);
  }

  // Side walls
  for (let i = 0; i < n; i++) {
    const next = (i + 1) % n;
    const base = positions.length / 3;
    const [x0, z0] = ptsXZ[i];
    const [x1, z1] = ptsXZ[next];
    positions.push(x0, hy, z0, x1, hy, z1, x1, -hy, z1, x0, -hy, z0);
    uvs.push(0, 1, 1, 1, 1, 0, 0, 0);
    indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }

  const normals = pc.calculateNormals(positions, indices);
  const mesh = new pc.Mesh(device);
  mesh.setPositions(positions);
  mesh.setNormals(normals);
  mesh.setUvs(0, uvs);
  mesh.setIndices(indices);
  mesh.update();
  return retainMesh(mesh);
}

// Architectural stone arch with real semicircular vault cut-out!
export function createStoneArchMesh(device, width, height, depth, archRadius, segs = 12) {
  const hw = width * 0.5;
  const hh = height * 0.5;
  const hd = depth * 0.5;
  const r = Math.min(archRadius, hw - 0.15, height - 0.3);

  const positions = [];
  const uvs = [];
  const indices = [];

  function pushTri(ax, ay, az, bx, by, bz, cx, cy, cz) {
    const i = positions.length / 3;
    positions.push(ax, ay, az, bx, by, bz, cx, cy, cz);
    uvs.push(ax * 0.15, ay * 0.15, bx * 0.15, by * 0.15, cx * 0.15, cy * 0.15);
    indices.push(i, i + 1, i + 2);
  }

  function pushQuad(ax, ay, az, bx, by, bz, cx, cy, cz, dx, dy, dz) {
    pushTri(ax, ay, az, bx, by, bz, cx, cy, cz);
    pushTri(ax, ay, az, cx, cy, cz, dx, dy, dz);
  }

  // Front (+hd) and Back (-hd) arch spandrels sampled radially from arch curve to outer rectangle
  const archPts = [];
  const outerPts = [];
  for (let i = 0; i <= segs; i++) {
    const a = (i / segs) * Math.PI; // 0 (right) -> PI (left)
    const ix = Math.cos(a) * r;
    const iy = -hh + Math.sin(a) * r;
    archPts.push([ix, iy]);

    // Map radially onto outer top/side box boundary
    const t = i / segs;
    let ox, oy;
    if (t < 0.25) {
      ox = hw;
      oy = -hh + (t / 0.25) * height;
    } else if (t <= 0.75) {
      ox = hw - ((t - 0.25) / 0.5) * width;
      oy = hh;
    } else {
      ox = -hw;
      oy = hh - ((t - 0.75) / 0.25) * height;
    }
    outerPts.push([ox, oy]);
  }

  // Add bottom-right & bottom-left pier corner closure
  for (let i = 0; i < segs; i++) {
    const [ix0, iy0] = archPts[i];
    const [ix1, iy1] = archPts[i + 1];
    const [ox0, oy0] = outerPts[i];
    const [ox1, oy1] = outerPts[i + 1];

    // Front (+Z)
    pushQuad(ix0, iy0, hd, ox0, oy0, hd, ox1, oy1, hd, ix1, iy1, hd);
    // Back (-Z)
    pushQuad(ix1, iy1, -hd, ox1, oy1, -hd, ox0, oy0, -hd, ix0, iy0, -hd);
    // Inner vault soffit
    pushQuad(ix0, iy0, -hd, ix0, iy0, hd, ix1, iy1, hd, ix1, iy1, -hd);
    // Outer boundary wall
    pushQuad(ox0, oy0, hd, ox0, oy0, -hd, ox1, oy1, -hd, ox1, oy1, hd);
  }
  // Bottom feet of left & right piers
  pushQuad(r, -hh, -hd, hw, -hh, -hd, hw, -hh, hd, r, -hh, hd);
  pushQuad(-hw, -hh, -hd, -r, -hh, -hd, -r, -hh, hd, -hw, -hh, hd);

  const normals = pc.calculateNormals(positions, indices);
  const mesh = new pc.Mesh(device);
  mesh.setPositions(positions);
  mesh.setNormals(normals);
  mesh.setUvs(0, uvs);
  mesh.setIndices(indices);
  mesh.update();
  return retainMesh(mesh);
}

// Faceted jagged rock / foliage / debris mesh
export function createRockMesh(device, radius = 1, jagAmp = 0.24, flatY = 1.0, bands = 7) {
  const geom = new pc.SphereGeometry({ radius, latitudeBands: bands, longitudeBands: bands + 2 });
  const p = geom.positions;
  for (let i = 0; i < p.length; i += 3) {
    const x = p[i], y = p[i + 1], z = p[i + 2];
    const jag = 1 + jagAmp * Math.sin(x * 3.4 + z * 2.9) * Math.cos(y * 2.8);
    p[i] = x * jag;
    p[i + 1] = y * jag * flatY;
    p[i + 2] = z * jag;
  }
  geom.normals = pc.calculateNormals(geom.positions, geom.indices);
  return retainMesh(pc.Mesh.fromGeometry(device, geom));
}

// ============================================================================
// Hardware-Instanced Mesh Pool (for trees, shoreline boulders & 600 debris shards)
// ============================================================================
export function createInstancedMeshPool(device, mesh, material, maxCount, parent, opts = {}) {
  const matrices = new Float32Array(maxCount * 16);
  const m4 = new pc.Mat4();
  const pos = new pc.Vec3(0, -900, 0);
  const rot = new pc.Quat();
  const scl = new pc.Vec3(0.001, 0.001, 0.001);
  m4.setTRS(pos, rot, scl);
  for (let i = 0; i < maxCount; i++) {
    matrices.set(m4.data, i * 16);
  }

  const format = pc.VertexFormat.getDefaultInstancingFormat(device);
  const vb = new pc.VertexBuffer(device, format, maxCount, {
    usage: opts.dynamic ? pc.BUFFER_DYNAMIC : pc.BUFFER_STATIC,
    data: matrices.buffer,
  });

  const mi = new pc.MeshInstance(mesh, material);
  mi.setInstancing(vb, false); // disable frustum cull on dynamic spread instances
  mi.cull = false;

  const entity = new pc.Entity(opts.name || 'InstancedPool');
  entity.addComponent('render', {
    meshInstances: [mi],
    castShadows: !!opts.castShadows,
    receiveShadows: opts.receiveShadows !== false,
  });
  if (parent) parent.addChild(entity);

  const tmpMat = new pc.Mat4();
  const tmpQuat = new pc.Quat();
  const tmpPos = new pc.Vec3();
  const tmpScale = new pc.Vec3();

  return {
    entity,
    mi,
    vb,
    matrices,
    setInstanceTRS(idx, px, py, pz, rxDeg, ryDeg, rzDeg, sx, sy, sz) {
      tmpPos.set(px, py, pz);
      tmpQuat.setFromEulerAngles(rxDeg, ryDeg, rzDeg);
      tmpScale.set(sx, sy, sz);
      tmpMat.setTRS(tmpPos, tmpQuat, tmpScale);
      matrices.set(tmpMat.data, idx * 16);
    },
    upload() {
      const dst = new Float32Array(vb.lock());
      dst.set(matrices);
      vb.unlock();
    },
  };
}
