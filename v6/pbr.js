import * as THREE from 'three';

// ============================================================================
// v6 PBR / HDRI ASSET LOADER — Real CC0 Poly Haven textures + procedural fallbacks
// ============================================================================
// v6/ lives at repo root; assets/ sits one level up.
//   textures: assets/pbr/<set>/{diff,nor_gl,rough}.webp  (1–2k, SRGB/NoColorSpace)
//   hdris:    assets/hdr/{golden,sunset,storm}.hdr        (1k RGBE)
// All jpg maps: SRGB on diffuse, NoColorSpace on normal/roughness,
// RepeatWrapping, anisotropy = min(16, renderer max).

export const PBR_ROOT = '../assets/pbr/';
export const HDR_ROOT = '../assets/hdr/';

let maxAnisotropy = 16;
export function setAnisotropyCap(cap) {
  maxAnisotropy = Math.min(16, Math.max(1, Number(cap) || 16));
}

const cache = new Map();

export function loadTexture(url, colorSpace = THREE.SRGBColorSpace) {
  if (cache.has(url)) return Promise.resolve(cache.get(url));
  return new Promise((resolve, reject) => {
    new THREE.TextureLoader().load(
      url,
      (tex) => {
        tex.colorSpace = colorSpace;
        tex.wrapS = THREE.RepeatWrapping;
        tex.wrapT = THREE.RepeatWrapping;
        tex.anisotropy = maxAnisotropy;
        cache.set(url, tex);
        resolve(tex);
      },
      undefined,
      reject
    );
  });
}

// Load one complete PBR set: {map, normalMap, roughnessMap}
export async function loadPBRSet(setName) {
  const base = PBR_ROOT + setName + '/';
  const [map, normalMap, roughnessMap] = await Promise.all([
    loadTexture(base + 'diff.webp', THREE.SRGBColorSpace),
    loadTexture(base + 'nor_gl.webp', THREE.NoColorSpace),
    loadTexture(base + 'rough.webp', THREE.NoColorSpace),
  ]);
  return { map, normalMap, roughnessMap };
}

// Preload every PBR set used by v6. Returns once all are cached.
export async function preloadPBR() {
  const sets = ['granite', 'stone', 'asphalt', 'metal', 'terrain', 'grass', 'rock', 'masonry', 'gravel'];
  await Promise.all(sets.map((s) => loadPBRSet(s)));
}

// ---------------------------------------------------------------------------
// World-space triplanar PBR material injector (used for castle masonry &
// sea-stack boulders so box/icosahedron meshes never stretch their UVs).
// Samples the full PBR set (diffuse + normal + roughness) in world space and
// adds large-scale weather/moss mottling so repeated blocks never look flat.
// ---------------------------------------------------------------------------
export function applyWorldTriplanar(material, pbrSet, opts = {}) {
  if (!pbrSet) return material;
  const scale = opts.scale ?? 0.06;
  const bump = opts.bump ?? 1.25;
  const roughMul = opts.roughMul ?? 1.0;
  const mottle = opts.mottle ?? 0.24;
  const wetY = opts.wetY ?? null;
  const mossAmount = opts.moss ?? 0.0;
  const tint = opts.tint ?? new THREE.Color(0xffffff);

  material.map = null;
  material.normalMap = null;
  material.roughnessMap = null;
  material.color = new THREE.Color(0xffffff);

  material.onBeforeCompile = (shader) => {
    shader.uniforms.uTriMap = { value: pbrSet.map };
    shader.uniforms.uTriNorm = { value: pbrSet.normalMap };
    shader.uniforms.uTriRough = { value: pbrSet.roughnessMap };
    shader.uniforms.uTriScale = { value: scale };
    shader.uniforms.uTriBump = { value: bump };
    shader.uniforms.uTriRoughMul = { value: roughMul };
    shader.uniforms.uTriMottle = { value: mottle };
    shader.uniforms.uTriTint = { value: tint };
    shader.uniforms.uTriMoss = { value: mossAmount };
    shader.uniforms.uTriWetY = { value: wetY === null ? -999.0 : wetY };

    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>
        varying vec3 vTriWP;
        varying vec3 vTriWN;`)
      .replace('#include <worldpos_vertex>', `#include <worldpos_vertex>
        vec4 triWp = modelMatrix * vec4(transformed, 1.0);
        vTriWP = triWp.xyz;
        vTriWN = normalize(mat3(modelMatrix) * objectNormal);`);

    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
        uniform sampler2D uTriMap;
        uniform sampler2D uTriNorm;
        uniform sampler2D uTriRough;
        uniform float uTriScale;
        uniform float uTriBump;
        uniform float uTriRoughMul;
        uniform float uTriMottle;
        uniform vec3 uTriTint;
        uniform float uTriMoss;
        uniform float uTriWetY;
        varying vec3 vTriWP;
        varying vec3 vTriWN;
        float triHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123); }
        float triNoise(vec2 p) {
          vec2 i = floor(p), f = fract(p);
          vec2 u = f * f * (3.0 - 2.0 * f);
          return mix(mix(triHash(i), triHash(i + vec2(1.0, 0.0)), u.x),
                     mix(triHash(i + vec2(0.0, 1.0)), triHash(i + vec2(1.0, 1.0)), u.x), u.y);
        }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec3 triSign = sign(vTriWN);
        vec3 triAbs = abs(vTriWN);
        vec3 triW = pow(triAbs, vec3(4.0));
        triW /= max(0.0001, triW.x + triW.y + triW.z);
        float triS = uTriScale;
        vec3 triCol = texture2D(uTriMap, vTriWP.zy * triS).rgb * triW.x
                    + texture2D(uTriMap, vTriWP.xz * triS).rgb * triW.y
                    + texture2D(uTriMap, vTriWP.xy * triS).rgb * triW.z;
        float triMacro = triNoise(vTriWP.xz * 0.055 + vTriWP.y * 0.07);
        float triFine = triNoise(vTriWP.zy * 0.31 + vTriWP.x * 0.19);
        float triWeather = triMacro * 0.65 + triFine * 0.35;
        triCol *= uTriTint * (1.0 - uTriMottle + uTriMottle * 2.0 * triWeather);
        float triWet = 1.0 - smoothstep(uTriWetY, uTriWetY + 4.5, vTriWP.y);
        triCol *= mix(1.0, 0.55, triWet);
        if (uTriMoss > 0.0) {
          float mossMask = smoothstep(0.55, 0.88, triWeather) * smoothstep(0.15, 0.85, vTriWN.y + 0.25) * uTriMoss;
          triCol = mix(triCol, vec3(0.18, 0.25, 0.11), mossMask);
        }
        diffuseColor.rgb *= triCol;`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        float triR = texture2D(uTriRough, vTriWP.zy * triS).r * triW.x
                   + texture2D(uTriRough, vTriWP.xz * triS).r * triW.y
                   + texture2D(uTriRough, vTriWP.xy * triS).r * triW.z;
        roughnessFactor = clamp(triR * uTriRoughMul, 0.04, 1.0);
        float triWetR = 1.0 - smoothstep(uTriWetY, uTriWetY + 4.5, vTriWP.y);
        roughnessFactor = mix(roughnessFactor, 0.22, triWetR);`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        vec3 tnX = texture2D(uTriNorm, vTriWP.zy * triS).xyz * 2.0 - 1.0;
        vec3 tnY = texture2D(uTriNorm, vTriWP.xz * triS).xyz * 2.0 - 1.0;
        vec3 tnZ = texture2D(uTriNorm, vTriWP.xy * triS).xyz * 2.0 - 1.0;
        vec3 pwX = vec3(triSign.x * tnX.z, tnX.y, tnX.x);
        vec3 pwY = vec3(tnY.x, triSign.y * tnY.z, tnY.y);
        vec3 pwZ = vec3(tnZ.x, tnZ.y, triSign.z * tnZ.z);
        vec3 triWorldN = normalize(pwX * triW.x + pwY * triW.y + pwZ * triW.z);
        normal = normalize(mat3(viewMatrix) * triWorldN);`);
  };
  material.customProgramCacheKey = () =>
    `triplanar-${scale}-${bump}-${roughMul}-${mottle}-${wetY}-${mossAmount}-${tint.getHexString()}`;
  material.needsUpdate = true;
  return material;
}

// Synchronous accessor for already-cached sets (null until preloaded).
export function getPBRSet(setName) {
  const base = PBR_ROOT + setName + '/';
  const map = cache.get(base + 'diff.webp');
  const normalMap = cache.get(base + 'nor_gl.webp');
  const roughnessMap = cache.get(base + 'rough.webp');
  if (!map || !normalMap || !roughnessMap) return null;
  return { map, normalMap, roughnessMap };
}

// ---------------------------------------------------------------------------
// Procedural PBR texture engine (V5 fallback — used while assets load or if
// a download fails, so gameplay is never blocked by the network).
// ---------------------------------------------------------------------------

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

function makeTex(canvas, isColor = true, repeatX = 1, repeatY = 1, anisotropy = 8) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = anisotropy;
  if (isColor) tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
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

export function createMasonryPBR(baseHex, accentHex, mortarHex, options = {}) {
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
  rctx.fillStyle = '#ececec';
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
      const rv = Math.round(168 + rand() * 62);
      rctx.fillStyle = `rgb(${rv},${rv},${rv})`;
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
      for (let k = 0; k < 28; k++) {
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

  const normalC = heightToNormalCanvas(height, size, 3.4);
  return {
    map: makeTex(albedoC, true, repeat, repeat),
    normalMap: makeTex(normalC, false, repeat, repeat),
    roughnessMap: makeTex(roughC, false, repeat, repeat),
  };
}

export function createGraniteCliffTexture() {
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
    map: makeTex(c, true, 1, 1),
    normalMap: makeTex(normalC, false, 1, 1),
  };
}

export function createMeadowTexture() {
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
    map: makeTex(c, true, 1, 1),
    normalMap: makeTex(normalC, false, 1, 1),
  };
}

export function createCloudSpriteTexture() {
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
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createSmokeFireTexture() {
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
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createSunFlareTexture() {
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
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createGodRayTexture() {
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
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
