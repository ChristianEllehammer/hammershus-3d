import * as BABYLON from '@babylonjs/core';
import {
  createGraniteCliffTexture,
  createMeadowTexture,
  createCloudSpriteTexture,
  createSunDiscTexture,
} from './pbr.js?v=22';

// ============================================================================
// Deterministic Northern Bornholm Topography (1:1 parity with v5)
// ============================================================================
export function hash2(x, z) {
  const n = Math.sin(x * 127.1 + z * 311.7) * 43758.5453123;
  return n - Math.floor(n);
}

function valueNoise(x, z) {
  const ix = Math.floor(x);
  const iz = Math.floor(z);
  const fx = x - ix;
  const fz = z - iz;
  const ux = fx * fx * (3 - 2 * fx);
  const uz = fz * fz * (3 - 2 * fz);
  const a = hash2(ix, iz);
  const b = hash2(ix + 1, iz);
  const c = hash2(ix, iz + 1);
  const d = hash2(ix + 1, iz + 1);
  return a + (b - a) * ux + (c - a) * uz + (a - b - c + d) * ux * uz;
}

export function fbm(x, z, octaves = 4) {
  let v = 0;
  let amp = 0.5;
  let freq = 1;
  for (let i = 0; i < octaves; i++) {
    v += amp * (valueNoise(x * freq, z * freq) * 2 - 1);
    freq *= 2.04;
    amp *= 0.48;
  }
  return v;
}

function smoothstep(edge0, edge1, x) {
  const k = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return k * k * (3 - 2 * k);
}

export function getTerrainHeight(x, z) {
  const dx = x * 0.94;
  const dz = z * 0.9;
  const rCastle = Math.hypot(dx, dz);
  const castleMesa = (1 - smoothstep(35, 59, rCastle)) * 71.5;

  const cragNoise =
    fbm(x * 0.038, z * 0.038, 4) * 8.5 +
    fbm(x * 0.11, z * 0.11, 2) * 2.8;
  const crags = cragNoise * smoothstep(22, 48, rCastle) * (1 - smoothstep(50, 86, rCastle));

  const eastMask =
    smoothstep(54, 86, x) *
    smoothstep(-135, -35, z) *
    (1 - smoothstep(285, 530, z)) *
    (1 - smoothstep(370, 630, x));
  const southCoast =
    smoothstep(-18, 68, z) *
    smoothstep(-38, 36, x) *
    (1 - smoothstep(360, 580, z)) *
    (1 - smoothstep(340, 560, x));
  const mainlandFactor = Math.max(eastMask, southCoast * 0.94);
  const rollingHills =
    (56 + fbm(x * 0.008 + 3.1, z * 0.008 - 1.7, 4) * 25 + fbm(x * 0.028, z * 0.028, 3) * 5.2) *
    mainlandFactor;

  const ravineDx = (x - 51.5) / 14.5;
  const ravineDz = (z - 4.8) / 42;
  const ravineCarve = Math.exp(-(ravineDx * ravineDx + ravineDz * ravineDz)) * 34;

  const bayDx = (x - 96) / 46;
  const bayDz = (z + 115) / 52;
  const bayCarve = Math.exp(-(bayDx * bayDx + bayDz * bayDz)) * 44;

  const rCape = Math.hypot((x - 190) * 0.76, (z + 260) * 0.84);
  const capeHeight = (1 - smoothstep(42, 138, rCape)) * (58 + fbm(x * 0.022, z * 0.022, 3) * 11);

  const isthmusDx = (x - 168) / 46;
  const isthmusDz = (z + 135) / 118;
  const isthmus = Math.exp(-(isthmusDx * isthmusDx + isthmusDz * isthmusDz)) * 27;

  let h = Math.max(castleMesa + crags, rollingHills, capeHeight, isthmus) - ravineCarve - bayCarve;

  const flatTop = 1 - smoothstep(23, 37, rCastle);
  h = h * (1 - flatTop) + (70.5 + fbm(x * 0.045, z * 0.045, 2) * 0.8) * flatTop;

  const approachMask = Math.exp(-Math.pow((x - 76) / 14, 2) - Math.pow((z - 6) / 14, 2));
  h = h * (1 - approachMask * 0.75) + 69.2 * (approachMask * 0.75);

  if (h < 1.6) {
    h = h - (1.6 - h) * 3.2;
  }

  return Math.max(-16, h);
}

// ============================================================================
// 3 Cinematic Weather Presets (Golden Hour Default, Sunset, Storm)
// ============================================================================
function c3(hex) {
  return BABYLON.Color3.FromHexString(hex);
}

export const WEATHER_PRESETS = {
  golden: {
    sunPos: new BABYLON.Vector3(-480, 148, -210),
    sunColor: c3('#ffe0b5'),
    sunIntensity: 3.1,
    hemiSky: c3('#b8dcff'),
    hemiGround: c3('#5a6450'),
    hemiIntensity: 0.95,
    skyTop: c3('#133e7a'),
    skyMid: c3('#5c96cc'),
    skyHorizon: c3('#f6d3ae'),
    fogColor: c3('#dccbb8'),
    fogDensity: 0.00056,
    waterDeep: c3('#07263d'),
    waterShallow: c3('#18748a'),
    waterSpec: c3('#ffe2b0'),
    cloudTint: c3('#fff1de'),
    godRayExposure: 0.16,
    exposure: 1.06,
    rain: false,
  },
  sunset: {
    sunPos: new BABYLON.Vector3(-560, 74, -175),
    sunColor: c3('#ff9c5b'),
    sunIntensity: 3.2,
    hemiSky: c3('#9ab2d9'),
    hemiGround: c3('#4b4039'),
    hemiIntensity: 0.85,
    skyTop: c3('#132247'),
    skyMid: c3('#52658c'),
    skyHorizon: c3('#f59d62'),
    fogColor: c3('#c99375'),
    fogDensity: 0.00064,
    waterDeep: c3('#091c33'),
    waterShallow: c3('#28546e'),
    waterSpec: c3('#ffb56b'),
    cloudTint: c3('#ffbfa0'),
    godRayExposure: 0.22,
    exposure: 1.04,
    rain: false,
  },
  storm: {
    sunPos: new BABYLON.Vector3(-260, 230, -180),
    sunColor: c3('#c4d6eb'),
    sunIntensity: 1.45,
    hemiSky: c3('#7389a1'),
    hemiGround: c3('#2c3632'),
    hemiIntensity: 0.88,
    skyTop: c3('#111c2b'),
    skyMid: c3('#3a4a5e'),
    skyHorizon: c3('#708396'),
    fogColor: c3('#5f7285'),
    fogDensity: 0.00088,
    waterDeep: c3('#061926'),
    waterShallow: c3('#183f52'),
    waterSpec: c3('#e2f0ff'),
    cloudTint: c3('#63758a'),
    godRayExposure: 0.0,
    exposure: 1.02,
    rain: true,
  },
};

// ============================================================================
// Procedural Cubemap Environment Reflections (Works in WebGL2 & WebGPU!)
// ============================================================================
function createProceduralEnvCubeTexture(scene, preset) {
  const size = 32;
  const sunDir = preset.sunPos.clone().normalize();
  const faceDirs = [
    // +X, -X, +Y, -Y, +Z, -Z
    (u, v) => [1, -v, -u],
    (u, v) => [-1, -v, u],
    (u, v) => [u, 1, v],
    (u, v) => [u, -1, -v],
    (u, v) => [u, -v, 1],
    (u, v) => [-u, -v, -1],
  ];

  const faces = faceDirs.map((dirFn) => {
    const data = new Uint8Array(size * size * 4);
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const u = ((x + 0.5) / size) * 2 - 1;
        const v = ((y + 0.5) / size) * 2 - 1;
        const [dx, dy, dz] = dirFn(u, v);
        const len = Math.hypot(dx, dy, dz) || 1;
        const nx = dx / len, ny = dy / len, nz = dz / len;

        let r, g, b;
        if (ny >= 0) {
          const t1 = Math.pow(Math.min(1, ny / 0.35), 0.85);
          const t2 = Math.min(1, Math.max(0, (ny - 0.15) / 0.72));
          r = preset.skyHorizon.r * (1 - t1) + preset.skyMid.r * t1;
          g = preset.skyHorizon.g * (1 - t1) + preset.skyMid.g * t1;
          b = preset.skyHorizon.b * (1 - t1) + preset.skyMid.b * t1;
          r = r * (1 - t2) + preset.skyTop.r * t2;
          g = g * (1 - t2) + preset.skyTop.g * t2;
          b = b * (1 - t2) + preset.skyTop.b * t2;
        } else {
          const td = Math.min(1, -ny * 2.5);
          r = preset.skyHorizon.r * (1 - td) + preset.waterDeep.r * td;
          g = preset.skyHorizon.g * (1 - td) + preset.waterDeep.g * td;
          b = preset.skyHorizon.b * (1 - td) + preset.waterDeep.b * td;
        }

        const sunDot = Math.max(0, nx * sunDir.x + ny * sunDir.y + nz * sunDir.z);
        const sunGlow = Math.pow(sunDot, 12) * 0.7 + Math.pow(sunDot, 64) * 1.4;
        r = Math.min(1, r + preset.sunColor.r * sunGlow);
        g = Math.min(1, g + preset.sunColor.g * sunGlow);
        b = Math.min(1, b + preset.sunColor.b * sunGlow);

        const idx = (y * size + x) * 4;
        data[idx] = Math.round(r * 255);
        data[idx + 1] = Math.round(g * 255);
        data[idx + 2] = Math.round(b * 255);
        data[idx + 3] = 255;
      }
    }
    return data;
  });

  const cube = new BABYLON.RawCubeTexture(
    scene,
    faces,
    size,
    BABYLON.Engine.TEXTUREFORMAT_RGBA,
    BABYLON.Engine.TEXTURETYPE_UNSIGNED_BYTE,
    true,
    false,
    BABYLON.Texture.TRILINEAR_SAMPLINGMODE
  );
  cube.coordinatesMode = BABYLON.Texture.CUBIC_MODE;
  return cube;
}

// ============================================================================
// Custom GLSL Atmospheric Rayleigh/Mie Sky Dome + Cirrus Clouds
// ============================================================================
function createSkyDome(scene) {
  BABYLON.Effect.ShadersStore['bornholmSkyVertexShader'] = `
    precision highp float;
    attribute vec3 position;
    uniform mat4 world;
    uniform mat4 worldViewProjection;
    varying vec3 vWorldDir;
    void main() {
      vWorldDir = normalize(position);
      gl_Position = worldViewProjection * vec4(position, 1.0);
    }
  `;

  BABYLON.Effect.ShadersStore['bornholmSkyFragmentShader'] = `
    precision highp float;
    uniform vec3 uTopColor;
    uniform vec3 uMidColor;
    uniform vec3 uHorizonColor;
    uniform vec3 uSunDir;
    uniform vec3 uSunColor;
    varying vec3 vWorldDir;

    float hashSky(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    float noiseSky(vec2 p) {
      vec2 i = floor(p), f = fract(p);
      vec2 u = f * f * (3.0 - 2.0 * f);
      return mix(mix(hashSky(i), hashSky(i + vec2(1.0, 0.0)), u.x),
                 mix(hashSky(i + vec2(0.0, 1.0)), hashSky(i + vec2(1.0, 1.0)), u.x), u.y);
    }

    void main() {
      vec3 dir = normalize(vWorldDir);
      float h = clamp(dir.y, 0.0, 1.0);
      vec3 col = mix(uHorizonColor, uMidColor, pow(smoothstep(0.0, 0.28, h), 0.85));
      col = mix(col, uTopColor, smoothstep(0.16, 0.84, h));

      float horizonGlow = exp(-h * 11.0);
      col = mix(col, uHorizonColor * 1.12, horizonGlow * 0.42);

      if (dir.y > 0.03) {
        vec2 cuv = dir.xz / (dir.y + 0.22) * 1.35;
        float c1 = noiseSky(cuv * 1.8);
        float c2 = noiseSky(cuv * 4.2 + vec2(3.7, -1.9));
        float cirrus = smoothstep(0.54, 0.88, c1 * 0.68 + c2 * 0.32)
                     * smoothstep(0.03, 0.22, dir.y)
                     * (1.0 - smoothstep(0.55, 0.95, dir.y));
        vec3 cirrusCol = mix(vec3(0.95, 0.96, 1.0), uSunColor * 1.25, 0.48);
        col = mix(col, cirrusCol, cirrus * 0.34);
      }

      float sunAmt = max(dot(dir, normalize(uSunDir)), 0.0);
      col += uSunColor * pow(sunAmt, 4.0) * 0.28 * (1.0 - h * 0.45);
      col += uSunColor * pow(sunAmt, 32.0) * 0.68;
      col += vec3(2.8, 2.4, 1.9) * smoothstep(0.9985, 0.9996, sunAmt);

      gl_FragColor = vec4(col, 1.0);
    }
  `;

  const mat = new BABYLON.ShaderMaterial(
    'skyDomeMat',
    scene,
    { vertex: 'bornholmSky', fragment: 'bornholmSky' },
    {
      attributes: ['position'],
      uniforms: ['world', 'worldViewProjection', 'uTopColor', 'uMidColor', 'uHorizonColor', 'uSunDir', 'uSunColor'],
      needAlphaBlending: false,
    }
  );
  mat.backFaceCulling = false;
  mat.disableDepthWrite = true;

  const mesh = BABYLON.MeshBuilder.CreateSphere('skyDome', { diameter: 4100, segments: 24, sideOrientation: BABYLON.Mesh.BACKSIDE }, scene);
  mesh.material = mat;
  mesh.infiniteDistance = true;
  mesh.isPickable = false;
  mesh.renderingGroupId = 0;

  return { mesh, mat };
}

// ============================================================================
// Multi-Octave GGX Baltic Sea ShaderMaterial (Fresnel + Animated Waves + Glitter)
// ============================================================================
function createBalticSea(scene) {
  const texSize = 256;
  const worldSpan = 1200;
  const data = new Uint8Array(texSize * texSize * 4);
  for (let py = 0; py < texSize; py++) {
    for (let px = 0; px < texSize; px++) {
      const wx = (px / (texSize - 1) - 0.5) * worldSpan + 90;
      const wz = (py / (texSize - 1) - 0.5) * worldSpan + 10;
      const h = getTerrainHeight(wx, wz);
      const norm = Math.max(0, Math.min(255, Math.round(((h + 16) / 36) * 255)));
      const idx = (py * texSize + px) * 4;
      data[idx] = norm;
      data[idx + 1] = norm;
      data[idx + 2] = norm;
      data[idx + 3] = 255;
    }
  }
  const heightTex = BABYLON.RawTexture.CreateRGBATexture(
    data,
    texSize,
    texSize,
    scene,
    false,
    false,
    BABYLON.Texture.BILINEAR_SAMPLINGMODE
  );
  heightTex.wrapU = BABYLON.Texture.CLAMP_ADDRESSMODE;
  heightTex.wrapV = BABYLON.Texture.CLAMP_ADDRESSMODE;

  BABYLON.Effect.ShadersStore['balticSeaVertexShader'] = `
    precision highp float;
    attribute vec3 position;
    uniform mat4 world;
    uniform mat4 worldViewProjection;
    uniform float uTime;
    uniform float uWaveScale;
    varying vec3 vWorldPos;
    varying float vWaveH;

    float wave(vec2 p, float t) {
      float w = 0.0;
      w += sin(p.x * 0.031 + p.y * 0.014 + t * 1.45) * 0.54;
      w += cos(p.y * 0.042 - p.x * 0.017 - t * 1.2) * 0.45;
      w += sin((p.x * 0.064 + p.y * 0.054) + t * 2.18) * 0.25;
      return w * uWaveScale;
    }

    void main() {
      vec4 wp = world * vec4(position, 1.0);
      float h = wave(wp.xz, uTime);
      wp.y += h;
      vWorldPos = wp.xyz;
      vWaveH = h;
      vec3 displaced = position + vec3(0.0, h, 0.0);
      gl_Position = worldViewProjection * vec4(displaced, 1.0);
    }
  `;

  BABYLON.Effect.ShadersStore['balticSeaFragmentShader'] = `
    precision highp float;
    uniform float uTime;
    uniform float uWaveScale;
    uniform vec3 uCameraPos;
    uniform vec3 uSunDir;
    uniform vec3 uSunColor;
    uniform vec3 uDeepColor;
    uniform vec3 uShallowColor;
    uniform vec3 uSkyColor;
    uniform vec3 uHorizonColor;
    uniform vec3 uFogColor;
    uniform float uFogDensity;
    uniform float uFoamMask;
    uniform sampler2D uHeightMap;

    varying vec3 vWorldPos;
    varying float vWaveH;

    vec3 waveNormalAndFoam(vec2 p, float t, float detailFade, out float microH) {
      vec2 grad = vec2(0.0);
      float hSum = 0.0;
      vec2 d0 = vec2( 0.86,  0.51); float f0 = 0.095; float a0 = 0.24; float s0 = 1.55;
      vec2 d1 = vec2(-0.62,  0.78); float f1 = 0.165; float a1 = 0.16; float s1 = 1.95;
      vec2 d2 = vec2( 0.34, -0.94); float f2 = 0.290; float a2 = 0.10; float s2 = 2.45;
      vec2 d3 = vec2(-0.95, -0.31); float f3 = 0.520; float a3 = 0.055; float s3 = 3.10;
      vec2 d4 = vec2( 0.71, -0.70); float f4 = 0.960; float a4 = 0.028 * detailFade; float s4 = 3.90;
      vec2 d5 = vec2(-0.26,  0.96); float f5 = 1.750; float a5 = 0.015 * detailFade; float s5 = 4.70;

      float ph;
      ph = dot(p, d0) * f0 + t * s0; hSum += sin(ph) * a0; grad += d0 * (cos(ph) * f0 * a0);
      ph = dot(p, d1) * f1 - t * s1; hSum += sin(ph) * a1; grad += d1 * (cos(ph) * f1 * a1);
      ph = dot(p, d2) * f2 + t * s2; hSum += sin(ph) * a2; grad += d2 * (cos(ph) * f2 * a2);
      ph = dot(p, d3) * f3 - t * s3; hSum += sin(ph) * a3; grad += d3 * (cos(ph) * f3 * a3);
      ph = dot(p, d4) * f4 + t * s4; hSum += sin(ph) * a4; grad += d4 * (cos(ph) * f4 * a4);
      ph = dot(p, d5) * f5 - t * s5; hSum += sin(ph) * a5; grad += d5 * (cos(ph) * f5 * a5);

      microH = hSum;
      float strength = 1.35 * uWaveScale * (0.4 + 0.6 * detailFade);
      return normalize(vec3(-grad.x * strength, 1.0, -grad.y * strength));
    }

    void main() {
      vec2 p = vWorldPos.xz;
      float dist = length(uCameraPos - vWorldPos);
      float detailFade = 1.0 / (1.0 + dist * 0.0022);
      float microH = 0.0;
      vec3 N = waveNormalAndFoam(p, uTime, detailFade, microH);
      vec3 V = normalize(uCameraPos - vWorldPos);
      vec3 L = normalize(uSunDir);

      vec2 uv = (p - vec2(90.0, 10.0)) / 1200.0 + 0.5;
      float edgeFade = smoothstep(0.0, 0.08, uv.x) * smoothstep(1.0, 0.92, uv.x)
                     * smoothstep(0.0, 0.08, uv.y) * smoothstep(1.0, 0.92, uv.y) * uFoamMask;
      float sampledH = texture2D(uHeightMap, clamp(uv, 0.0, 1.0)).r * 36.0 - 16.0;
      float terrainH = mix(-16.0, sampledH, edgeFade);
      float shallowFactor = smoothstep(-3.2, 1.2, terrainH) * edgeFade;

      vec3 baseCol = mix(uDeepColor, uShallowColor, shallowFactor * 0.88);
      float sss = pow(max(dot(V, -L + N * 0.55), 0.0), 4.0) * max(0.0, vWaveH + microH + 0.35) * 0.52;
      baseCol += vec3(0.05, 0.45, 0.48) * sss;

      vec3 R = reflect(-V, N);
      vec3 envRefl = mix(uHorizonColor * 1.05, uSkyColor, smoothstep(0.0, 0.48, max(R.y, 0.0)));
      float ndv = max(dot(N, V), 0.0);
      float fresnel = 0.02 + 0.98 * pow(1.0 - ndv, 5.0);
      vec3 col = mix(baseCol, envRefl, clamp(fresnel * 0.92, 0.04, 0.94));

      vec3 H = normalize(L + V);
      float ndh = max(dot(N, H), 0.0);
      float alpha = mix(0.032, 0.095, 1.0 - detailFade);
      float a2 = alpha * alpha;
      float denom = ndh * ndh * (a2 - 1.0) + 1.0;
      float ggx = a2 / (3.14159 * denom * denom + 0.0001);
      col += uSunColor * min(ggx * 0.14, 3.8) * max(dot(N, L), 0.0);
      col += uSunColor * pow(ndh, 36.0) * 0.24;

      float shoreWave = sin(terrainH * 3.0 - uTime * 3.0 + microH * 4.5);
      float foamEdge = smoothstep(-0.95, 0.42, terrainH) * (1.0 - smoothstep(0.5, 2.0, terrainH)) * edgeFade;
      float foam = smoothstep(0.14, 0.72, foamEdge + shoreWave * 0.26 * foamEdge);
      float crestFoam = smoothstep(0.75, 1.25, vWaveH + microH * 0.8) * 0.26 * detailFade;
      col = mix(col, vec3(0.95, 0.97, 1.0), clamp(foam * 0.86 + crestFoam, 0.0, 0.92));

      float fogFactor = 1.0 - exp(-pow(dist * uFogDensity, 2.0));
      col = mix(col, uFogColor, clamp(fogFactor, 0.0, 1.0));

      gl_FragColor = vec4(col, 1.0);
    }
  `;

  const mat = new BABYLON.ShaderMaterial(
    'balticSeaMat',
    scene,
    { vertex: 'balticSea', fragment: 'balticSea' },
    {
      attributes: ['position'],
      uniforms: [
        'world',
        'worldViewProjection',
        'uTime',
        'uWaveScale',
        'uCameraPos',
        'uSunDir',
        'uSunColor',
        'uDeepColor',
        'uShallowColor',
        'uSkyColor',
        'uHorizonColor',
        'uFogColor',
        'uFogDensity',
        'uFoamMask',
      ],
      samplers: ['uHeightMap'],
      needAlphaBlending: false,
    }
  );
  mat.setTexture('uHeightMap', heightTex);
  mat.setFloat('uFoamMask', 1.0);
  mat.backFaceCulling = false;

  const mesh = BABYLON.MeshBuilder.CreateGround('balticSea', { width: 4000, height: 4000, subdivisions: 128 }, scene);
  mesh.material = mat;
  mesh.isPickable = false;

  return { mesh, mat };
}

// ============================================================================
// Bornholm Granite & Coastal Meadow PBR Terrain (receives Cascaded Shadows!)
// ============================================================================
function buildBornholmTerrain(scene, parentNode, shadowGen) {
  const ground = BABYLON.MeshBuilder.CreateGround(
    'bornholmTerrain',
    { width: 1200, height: 1200, subdivisions: 180, updatable: true },
    scene
  );
  ground.parent = parentNode;

  const positions = ground.getVerticesData(BABYLON.VertexBuffer.PositionKind);
  const count = positions.length / 3;
  const normals = new Float32Array(positions.length);
  const colors = new Float32Array(count * 4);
  const eps = 2.0;

  for (let i = 0; i < count; i++) {
    const x = positions[i * 3] + 90;
    const z = positions[i * 3 + 2] + 10;
    const y = getTerrainHeight(x, z);
    positions[i * 3] = x;
    positions[i * 3 + 1] = y;
    positions[i * 3 + 2] = z;

    const hL = getTerrainHeight(x - eps, z);
    const hR = getTerrainHeight(x + eps, z);
    const hD = getTerrainHeight(x, z - eps);
    const hU = getTerrainHeight(x, z + eps);
    let nx = hL - hR;
    let ny = 2 * eps;
    let nz = hD - hU;
    const len = Math.hypot(nx, ny, nz) || 1;
    nx /= len; ny /= len; nz /= len;
    normals[i * 3] = nx;
    normals[i * 3 + 1] = ny;
    normals[i * 3 + 2] = nz;

    // Rich meadow vs sheer Bornholm pink-grey granite + gravel approach path + wet shoreline
    const slopeRock = smoothstep(0.84, 0.56, ny);
    const nVar = (hash2(Math.floor(x * 0.25), Math.floor(z * 0.25)) - 0.5) * 0.08;

    // Meadow base
    let mr = 0.34 + nVar;
    let mg = 0.46 + nVar;
    let mb = 0.22 + nVar * 0.5;
    // Granite cliff base
    const gr = 0.48 + nVar;
    const gg = 0.43 + nVar;
    const gb = 0.40 + nVar;

    let r = mr * (1 - slopeRock) + gr * slopeRock;
    let g = mg * (1 - slopeRock) + gg * slopeRock;
    let b = mb * (1 - slopeRock) + gb * slopeRock;

    // Gravel path east of Slotsbroen
    const pathDist = Math.abs(z - 5.5 - Math.sin((x - 64) * 0.05) * 6.0);
    if (x > 64 && x < 175 && y > 40) {
      const onPath = 1 - smoothstep(2.2, 4.5, pathDist);
      r = r * (1 - onPath * 0.7) + 0.58 * (onPath * 0.7);
      g = g * (1 - onPath * 0.7) + 0.53 * (onPath * 0.7);
      b = b * (1 - onPath * 0.7) + 0.44 * (onPath * 0.7);
    }

    // Wet glossy dark granite along Baltic waterline
    const wetBand = 1 - smoothstep(0.6, 5.2, y);
    r *= 1 - wetBand * 0.52;
    g *= 1 - wetBand * 0.52;
    b *= 1 - wetBand * 0.48;

    colors[i * 4] = Math.min(1, Math.max(0, r));
    colors[i * 4 + 1] = Math.min(1, Math.max(0, g));
    colors[i * 4 + 2] = Math.min(1, Math.max(0, b));
    colors[i * 4 + 3] = 1.0;
  }

  const uvs = ground.getVerticesData(BABYLON.VertexBuffer.UVKind);
  if (uvs) {
    for (let i = 0; i < uvs.length; i++) uvs[i] *= 24;
    ground.updateVerticesData(BABYLON.VertexBuffer.UVKind, uvs);
  }
  ground.updateVerticesData(BABYLON.VertexBuffer.PositionKind, positions);
  ground.updateVerticesData(BABYLON.VertexBuffer.NormalKind, normals);
  ground.setVerticesData(BABYLON.VertexBuffer.ColorKind, colors);
  ground.refreshBoundingInfo();

  const meadowPBR = createMeadowTexture(scene, 1);
  const mat = new BABYLON.PBRMaterial('bornholmTerrainMat', scene);
  mat.albedoColor = new BABYLON.Color3(1, 1, 1);
  mat.albedoTexture = meadowPBR.albedoTexture;
  mat.bumpTexture = meadowPBR.bumpTexture;
  mat.bumpTexture.level = 0.85;
  mat.roughness = 0.86;
  mat.metallic = 0.05;
  mat.environmentIntensity = 0.6;
  mat.maxSimultaneousLights = 3;
  ground.material = mat;
  ground.receiveShadows = true;
  ground.isPickable = false;
  if (shadowGen) shadowGen.addShadowCaster(ground, false);

  return ground;
}

// ============================================================================
// Sea Stacks, Hammerhavn Village, Ferry, Sailboats, Lighthouse & Dannebrog
// ============================================================================
function buildSeaStacksAndHammerhavn(scene, parentNode, world, shadowGen) {
  const cliffPBR = createGraniteCliffTexture(scene, 1);
  const rockMat = new BABYLON.PBRMaterial('seaStackRockMat', scene);
  rockMat.albedoTexture = cliffPBR.albedoTexture;
  rockMat.bumpTexture = cliffPBR.bumpTexture;
  rockMat.bumpTexture.level = 1.6;
  rockMat.roughness = 0.55;
  rockMat.metallic = 0.08;
  rockMat.environmentIntensity = 0.85;
  rockMat.maxSimultaneousLights = 3;

  // Jagged granite rock prototype
  const stackProto = BABYLON.MeshBuilder.CreateIcoSphere('seaStackProto', { radius: 1, subdivisions: 2, updatable: true }, scene);
  const sp = stackProto.getVerticesData(BABYLON.VertexBuffer.PositionKind);
  for (let i = 0; i < sp.length; i += 3) {
    const x = sp[i], y = sp[i + 1], z = sp[i + 2];
    const jag = 1 + 0.28 * Math.sin(x * 3.4 + z * 2.9) * Math.cos(y * 2.8);
    sp[i] = x * jag;
    sp[i + 1] = y * jag;
    sp[i + 2] = z * jag;
  }
  stackProto.updateVerticesData(BABYLON.VertexBuffer.PositionKind, sp);
  stackProto.createNormals(true);
  stackProto.material = rockMat;
  stackProto.parent = parentNode;
  stackProto.receiveShadows = true;
  stackProto.isPickable = false;

  const seaStacks = [
    [-78, 8, -42, 11, 21, 9],
    [-92, 4, -56, 7, 13, 8],
    [-68, 5, 38, 9, 15, 7],
    [-112, 6, 12, 13, 18, 10],
    [32, 4, -76, 10, 14, 9],
  ];
  const rockList = seaStacks.map(([sx, sy, sz, rx, ry, rz], i) => ({
    x: sx, y: sy, z: sz, sx: rx, sy: ry, sz: rz, rx: 0.1 * i, ry: i * 1.1, rz: -0.08,
  }));

  for (let i = 0; i < 110; i++) {
    const ang = (i / 110) * Math.PI * 2 + hash2(i, 1.9) * 0.3;
    const rad = 52 + hash2(i, 4.7) * 20;
    const x = Math.cos(ang) * rad;
    const z = Math.sin(ang) * rad;
    const y = getTerrainHeight(x, z);
    if (y > -3.5 && y < 14) {
      rockList.push({
        x, y: Math.max(-0.5, y), z,
        sx: 2.4 + hash2(i, 8.1) * 4.8,
        sy: 1.5 + hash2(i, 9.2) * 3.0,
        sz: 2.2 + hash2(i, 2.3) * 4.4,
        rx: i * 0.7, ry: i * 1.3, rz: i * 0.4,
      });
    }
  }

  const rockBuf = new Float32Array(rockList.length * 16);
  const tmpM = new BABYLON.Matrix();
  rockList.forEach((r, idx) => {
    const q = BABYLON.Quaternion.RotationYawPitchRoll(r.ry, r.rx, r.rz);
    BABYLON.Matrix.ComposeToRef(new BABYLON.Vector3(r.sx, r.sy, r.sz), q, new BABYLON.Vector3(r.x, r.y, r.z), tmpM);
    tmpM.copyToArray(rockBuf, idx * 16);
  });
  stackProto.thinInstanceSetBuffer('matrix', rockBuf, 16, true);
  if (shadowGen) shadowGen.addShadowCaster(stackProto, false);

  // 2. Hammerhavn Harbor Village
  const pierMat = new BABYLON.PBRMaterial('pierMat', scene);
  pierMat.albedoColor = c3('#6b6660'); pierMat.roughness = 0.88; pierMat.metallic = 0.04;
  const redHouseMat = new BABYLON.PBRMaterial('redHouseMat', scene);
  redHouseMat.albedoColor = c3('#a83226'); redHouseMat.roughness = 0.75; redHouseMat.metallic = 0.04;
  const ochreHouseMat = new BABYLON.PBRMaterial('ochreHouseMat', scene);
  ochreHouseMat.albedoColor = c3('#d49a3a'); ochreHouseMat.roughness = 0.75; ochreHouseMat.metallic = 0.04;
  const roofMat = new BABYLON.PBRMaterial('harborRoofMat', scene);
  roofMat.albedoColor = c3('#262930'); roofMat.roughness = 0.8; roofMat.metallic = 0.06;
  const glowWinMat = new BABYLON.PBRMaterial('glowWinMat', scene);
  glowWinMat.albedoColor = c3('#ffe4a0');
  glowWinMat.emissiveColor = c3('#ffa62b');
  glowWinMat.emissiveIntensity = 2.6;
  glowWinMat.roughness = 0.3;

  const pier1 = BABYLON.MeshBuilder.CreateBox('pier1', { width: 46, height: 4.2, depth: 6.5 }, scene);
  pier1.position.set(66, 1.4, -104); pier1.rotation.y = 0.25; pier1.material = pierMat; pier1.parent = parentNode; pier1.receiveShadows = true;
  const pier2 = BABYLON.MeshBuilder.CreateBox('pier2', { width: 36, height: 4.0, depth: 6.0 }, scene);
  pier2.position.set(82, 1.3, -124); pier2.rotation.y = -0.55; pier2.material = pierMat; pier2.parent = parentNode; pier2.receiveShadows = true;

  const huts = [
    [60, -96, 0.22, redHouseMat],
    [70, -93, 0.22, ochreHouseMat],
    [80, -91, 0.18, redHouseMat],
    [91, -93, -0.1, ochreHouseMat],
  ];
  huts.forEach(([hx, hz, rot, mat], i) => {
    const hg = new BABYLON.TransformNode(`hut_${i}`, scene);
    hg.parent = parentNode;
    hg.position.set(hx, 3.2, hz);
    hg.rotation.y = rot;
    const body = BABYLON.MeshBuilder.CreateBox(`hutBody_${i}`, { width: 6.2, height: 3.8, depth: 4.6 }, scene);
    body.position.y = 1.9; body.material = mat; body.parent = hg;
    const roof = BABYLON.MeshBuilder.CreateCylinder(`hutRoof_${i}`, { diameterTop: 0, diameterBottom: 8.6, height: 2.8, tessellation: 4 }, scene);
    roof.rotation.y = Math.PI / 4; roof.position.y = 5.1; roof.material = roofMat; roof.parent = hg;
    const win = BABYLON.MeshBuilder.CreateBox(`hutWin_${i}`, { width: 1.4, height: 1.1, depth: 4.72 }, scene);
    win.position.set(0, 2.0, 0); win.material = glowWinMat; win.parent = hg;
  });

  // 3. Cruising Bornholm Coastal Ferry
  const ferry = new BABYLON.TransformNode('worldFerry', scene);
  ferry.parent = parentNode;
  const fHullMat = new BABYLON.PBRMaterial('wfHull', scene);
  fHullMat.albedoColor = c3('#1e3a5f'); fHullMat.roughness = 0.35; fHullMat.metallic = 0.15;
  const fWhiteMat = new BABYLON.PBRMaterial('wfWhite', scene);
  fWhiteMat.albedoColor = c3('#f8fafc'); fWhiteMat.roughness = 0.45; fWhiteMat.metallic = 0.08;
  const fRedMat = new BABYLON.PBRMaterial('wfRed', scene);
  fRedMat.albedoColor = c3('#dc2626'); fRedMat.roughness = 0.5; fRedMat.metallic = 0.08;

  const fHull = BABYLON.MeshBuilder.CreateBox('wfHullM', { width: 6.8, height: 3.2, depth: 24 }, scene);
  fHull.position.y = 1.1; fHull.material = fHullMat; fHull.parent = ferry;
  const fDeck = BABYLON.MeshBuilder.CreateBox('wfDeckM', { width: 6.0, height: 2.8, depth: 15 }, scene);
  fDeck.position.set(0, 4.0, -1.5); fDeck.material = fWhiteMat; fDeck.parent = ferry;
  const fBridge = BABYLON.MeshBuilder.CreateBox('wfBridgeM', { width: 5.2, height: 2.1, depth: 6.5 }, scene);
  fBridge.position.set(0, 6.2, -3.5); fBridge.material = fWhiteMat; fBridge.parent = ferry;
  const fWin = BABYLON.MeshBuilder.CreateBox('wfWinM', { width: 6.1, height: 0.8, depth: 12 }, scene);
  fWin.position.set(0, 4.2, -1.5); fWin.material = glowWinMat; fWin.parent = ferry;
  const fFunnel = BABYLON.MeshBuilder.CreateCylinder('wfFunnelM', { diameterTop: 1.8, diameterBottom: 2.2, height: 3.2, tessellation: 10 }, scene);
  fFunnel.position.set(0, 6.6, 2.8); fFunnel.material = fRedMat; fFunnel.parent = ferry;
  world.ferry = ferry;

  // 4. Sailboats in Hammerhavn bay
  const mastMat = new BABYLON.PBRMaterial('sailMast', scene);
  mastMat.albedoColor = c3('#4e3628'); mastMat.roughness = 0.9; mastMat.metallic = 0.04;
  const sailMat = new BABYLON.PBRMaterial('sailCloth', scene);
  sailMat.albedoColor = c3('#fffbeb'); sailMat.roughness = 0.65; sailMat.metallic = 0.02; sailMat.backFaceCulling = false;

  const boatCoords = [[-95, -85], [-125, 42], [68, -114], [80, -112], [92, -135], [-55, -145]];
  boatCoords.forEach(([bx, bz], i) => {
    const g = new BABYLON.TransformNode(`boat_${i}`, scene);
    g.parent = parentNode;
    g.position.set(bx, 0, bz);
    g.rotation.y = i * 1.4;
    const hull = BABYLON.MeshBuilder.CreateBox(`bHull_${i}`, { width: 2.0, height: 0.85, depth: 5.4 }, scene);
    hull.position.y = 0.25; hull.material = fWhiteMat; hull.parent = g;
    const mast = BABYLON.MeshBuilder.CreateCylinder(`bMast_${i}`, { diameter: 0.16, height: 6.2, tessellation: 6 }, scene);
    mast.position.y = 3.2; mast.material = mastMat; mast.parent = g;
    const sail = BABYLON.MeshBuilder.CreateBox(`bSail_${i}`, { width: 0.12, height: 4.6, depth: 2.8 }, scene);
    sail.position.set(0, 3.5, 1.35); sail.material = sailMat; sail.parent = g;
    world.boats.push({ group: g, phase: i * 1.7 });
  });

  // 5. Hammerodde Lighthouse with rotating HDR Beacon
  const lx = 190, lz = -260;
  const ly = getTerrainHeight(lx, lz);
  const lhGroup = new BABYLON.TransformNode('lighthouse', scene);
  lhGroup.parent = parentNode;
  lhGroup.position.set(lx, ly, lz);

  const lhTower = BABYLON.MeshBuilder.CreateCylinder('lhTower', { diameterTop: 5.2, diameterBottom: 7.2, height: 22, tessellation: 14 }, scene);
  lhTower.position.y = 11; lhTower.material = fWhiteMat; lhTower.parent = lhGroup;
  const lhBand = BABYLON.MeshBuilder.CreateCylinder('lhBand', { diameterTop: 5.7, diameterBottom: 6.1, height: 3.8, tessellation: 14 }, scene);
  lhBand.position.y = 17; lhBand.material = fRedMat; lhBand.parent = lhGroup;
  const lhLanternMat = new BABYLON.PBRMaterial('lhLanternMat', scene);
  lhLanternMat.albedoColor = c3('#fff3c4'); lhLanternMat.emissiveColor = c3('#ffd166'); lhLanternMat.emissiveIntensity = 3.5; lhLanternMat.roughness = 0.2;
  const lhLantern = BABYLON.MeshBuilder.CreateCylinder('lhLantern', { diameter: 4.2, height: 2.8, tessellation: 12 }, scene);
  lhLantern.position.y = 22.8; lhLantern.material = lhLanternMat; lhLantern.parent = lhGroup;
  const lhCap = BABYLON.MeshBuilder.CreateCylinder('lhCap', { diameterTop: 0, diameterBottom: 6.0, height: 4.0, tessellation: 14 }, scene);
  lhCap.position.y = 25.8; lhCap.material = roofMat; lhCap.parent = lhGroup;

  const beamGroup = new BABYLON.TransformNode('lhBeamGroup', scene);
  beamGroup.parent = lhGroup;
  beamGroup.position.y = 22.8;
  const beamMat = new BABYLON.StandardMaterial('lhBeamMat', scene);
  beamMat.disableLighting = true;
  beamMat.emissiveColor = c3('#fff3b0');
  beamMat.alpha = 0.22;
  beamMat.alphaMode = BABYLON.Constants.ALPHA_ADD;
  beamMat.backFaceCulling = false;
  const beam1 = BABYLON.MeshBuilder.CreateCylinder('lhBeam1', { diameterTop: 0.4, diameterBottom: 28, height: 120, tessellation: 12, hasRings: false }, scene);
  beam1.rotation.x = Math.PI / 2; beam1.position.z = 60; beam1.material = beamMat; beam1.parent = beamGroup; beam1.isPickable = false;
  const beam2 = beam1.clone('lhBeam2');
  beam2.rotation.x = -Math.PI / 2; beam2.position.z = -60; beam2.parent = beamGroup;
  world.lighthouseBeam = beamGroup;

  // 6. Animated Dannebrog Flag at Slotsbroen entrance
  const fx = 71, fz = -2.2;
  const fy = getTerrainHeight(fx, fz);
  const pole = BABYLON.MeshBuilder.CreateCylinder('flagPole', { diameterTop: 0.28, diameterBottom: 0.4, height: 14, tessellation: 8 }, scene);
  pole.position.set(fx, fy + 7, fz); pole.material = fWhiteMat; pole.parent = parentNode;

  const flagTex = new BABYLON.DynamicTexture('dannebrogTex', { width: 128, height: 96 }, scene, true);
  const fctx = flagTex.getContext();
  fctx.fillStyle = '#c8102e'; fctx.fillRect(0, 0, 128, 96);
  fctx.fillStyle = '#ffffff'; fctx.fillRect(36, 0, 16, 96); fctx.fillRect(0, 40, 128, 16);
  flagTex.update(true);

  const flagMat = new BABYLON.PBRMaterial('dannebrogMat', scene);
  flagMat.albedoTexture = flagTex; flagMat.roughness = 0.6; flagMat.metallic = 0.02; flagMat.backFaceCulling = false;
  const flagMesh = BABYLON.MeshBuilder.CreateGround('dannebrogFlag', { width: 4.5, height: 3.2, subdivisionsX: 10, subdivisionsY: 2, updatable: true }, scene);
  flagMesh.rotation.x = Math.PI / 2;
  flagMesh.rotation.y = 0.5;
  flagMesh.position.set(fx + 2.0, fy + 12.2, fz - 1.0);
  flagMesh.material = flagMat;
  flagMesh.parent = parentNode;
  world.flagMesh = flagMesh;
  world.flagBasePos = Float32Array.from(flagMesh.getVerticesData(BABYLON.VertexBuffer.PositionKind));
}

// ============================================================================
// Wind-Sculpted Nordic Pines & Cliffside Shrubs (Thin Instances — 4 draw calls!)
// ============================================================================
function buildForestAndFlora(scene, parentNode, shadowGen) {
  const trunkMat = new BABYLON.PBRMaterial('pineTrunkMat', scene);
  trunkMat.albedoColor = c3('#4a3325'); trunkMat.roughness = 0.94; trunkMat.metallic = 0.02;
  const pineDark = new BABYLON.PBRMaterial('pineDarkMat', scene);
  pineDark.albedoColor = c3('#1c3a1f'); pineDark.roughness = 0.88; pineDark.metallic = 0.02; pineDark.environmentIntensity = 0.35;
  const pineMid = new BABYLON.PBRMaterial('pineMidMat', scene);
  pineMid.albedoColor = c3('#2a4f25'); pineMid.roughness = 0.86; pineMid.metallic = 0.02; pineMid.environmentIntensity = 0.4;
  const goldLeaf = new BABYLON.PBRMaterial('goldLeafMat', scene);
  goldLeaf.albedoColor = c3('#4f682b'); goldLeaf.roughness = 0.86; goldLeaf.metallic = 0.02; goldLeaf.environmentIntensity = 0.45;

  function makeBough(name, mat) {
    const m = BABYLON.MeshBuilder.CreateIcoSphere(name, { radius: 2.5, subdivisions: 1, updatable: true }, scene);
    const p = m.getVerticesData(BABYLON.VertexBuffer.PositionKind);
    for (let i = 0; i < p.length; i += 3) {
      const x = p[i], y = p[i + 1], z = p[i + 2];
      const n = 1 + 0.24 * Math.sin(x * 1.9 + y * 2.3) * Math.cos(z * 2.1);
      p[i] = x * n * 1.25;
      p[i + 1] = y * n * 0.62;
      p[i + 2] = z * n * 1.25;
    }
    m.updateVerticesData(BABYLON.VertexBuffer.PositionKind, p);
    m.createNormals(true);
    m.material = mat;
    m.parent = parentNode;
    m.isPickable = false;
    return m;
  }

  const trees = [];
  for (let i = 0; i < 250; i++) {
    const x = 68 + hash2(i, 13.3) * 305;
    const z = -112 + hash2(i, 31.7) * 375;
    const y = getTerrainHeight(x, z);
    const onPath = x > 64 && x < 175 && Math.abs(z - 5.5 - Math.sin((x - 64) * 0.05) * 6) < 6;
    if (y > 16 && y < 78 && !onPath && Math.hypot(x - 70, z - 5) > 15) {
      trees.push({ x, y, z, s: 0.72 + hash2(i, 73.1) * 0.92 });
    }
  }

  const trunks = BABYLON.MeshBuilder.CreateCylinder('pineTrunks', { diameterTop: 0.56, diameterBottom: 1.12, height: 5.2, tessellation: 6 }, scene);
  trunks.material = trunkMat; trunks.parent = parentNode; trunks.isPickable = false;
  const layer1 = makeBough('pineL1', pineDark);
  const layer2 = makeBough('pineL2', pineMid);
  const layer3 = makeBough('pineL3', goldLeaf);

  const bT = new Float32Array(trees.length * 16);
  const b1 = new Float32Array(trees.length * 16);
  const b2 = new Float32Array(trees.length * 16);
  const b3 = new Float32Array(trees.length * 16);
  const tmpM = new BABYLON.Matrix();

  trees.forEach((p, idx) => {
    const tilt = (hash2(idx, 5.1) - 0.5) * 0.16;
    const q = BABYLON.Quaternion.RotationYawPitchRoll(idx * 2.1, tilt, -tilt);

    BABYLON.Matrix.ComposeToRef(new BABYLON.Vector3(p.s, p.s, p.s), q, new BABYLON.Vector3(p.x, p.y + 2.2 * p.s, p.z), tmpM);
    tmpM.copyToArray(bT, idx * 16);

    BABYLON.Matrix.ComposeToRef(new BABYLON.Vector3(p.s * 1.25, p.s * 0.95, p.s * 1.25), q, new BABYLON.Vector3(p.x - 0.5 * p.s, p.y + 4.4 * p.s, p.z + 0.4 * p.s), tmpM);
    tmpM.copyToArray(b1, idx * 16);

    BABYLON.Matrix.ComposeToRef(new BABYLON.Vector3(p.s * 0.98, p.s * 0.9, p.s * 0.98), q, new BABYLON.Vector3(p.x + 0.6 * p.s, p.y + 6.0 * p.s, p.z - 0.4 * p.s), tmpM);
    tmpM.copyToArray(b2, idx * 16);

    BABYLON.Matrix.ComposeToRef(new BABYLON.Vector3(p.s * 0.66, p.s * 0.8, p.s * 0.66), q, new BABYLON.Vector3(p.x, p.y + 7.5 * p.s, p.z), tmpM);
    tmpM.copyToArray(b3, idx * 16);
  });

  trunks.thinInstanceSetBuffer('matrix', bT, 16, true);
  layer1.thinInstanceSetBuffer('matrix', b1, 16, true);
  layer2.thinInstanceSetBuffer('matrix', b2, 16, true);
  layer3.thinInstanceSetBuffer('matrix', b3, 16, true);
  if (shadowGen) {
    shadowGen.addShadowCaster(layer1, false);
    shadowGen.addShadowCaster(layer2, false);
  }

  // Coastal heather shrubs around Hammershus rim
  const shrubList = [];
  for (let i = 0; i < 100; i++) {
    const ang = hash2(i, 91.2) * Math.PI * 2;
    const rad = 31 + hash2(i, 44.3) * 14;
    const x = Math.cos(ang) * rad;
    const z = Math.sin(ang) * rad;
    const y = getTerrainHeight(x, z);
    if (y > 54) shrubList.push({ x, y, z, s: 0.32 + hash2(i, 17.6) * 0.42 });
  }
  if (shrubList.length > 0) {
    const shrubs = makeBough('cliffShrubs', goldLeaf);
    const bS = new Float32Array(shrubList.length * 16);
    shrubList.forEach((sh, idx) => {
      const q = BABYLON.Quaternion.RotationYawPitchRoll(idx * 1.4, 0, 0);
      BABYLON.Matrix.ComposeToRef(new BABYLON.Vector3(sh.s * 1.1, sh.s * 0.6, sh.s * 1.1), q, new BABYLON.Vector3(sh.x, sh.y + 0.35 * sh.s, sh.z), tmpM);
      tmpM.copyToArray(bS, idx * 16);
    });
    shrubs.thinInstanceSetBuffer('matrix', bS, 16, true);
  }
}

// ============================================================================
// Volumetric Cloud Banks & Flapping Seagulls
// ============================================================================
function buildCloudsAndGulls(scene, world) {
  const cloudTex = createCloudSpriteTexture(scene);
  const cloudMat = new BABYLON.StandardMaterial('cloudMat', scene);
  cloudMat.disableLighting = true;
  cloudMat.diffuseTexture = cloudTex;
  cloudMat.useAlphaFromDiffuseTexture = true;
  cloudMat.emissiveColor = c3('#ffe9cf');
  cloudMat.alpha = 0.72;
  cloudMat.backFaceCulling = false;
  cloudMat.disableDepthWrite = true;
  world.cloudMat = cloudMat;

  for (let i = 0; i < 28; i++) {
    const g = new BABYLON.TransformNode(`cloud_${i}`, scene);
    const layers = 2 + (i % 2);
    for (let j = 0; j < layers; j++) {
      const sx = 95 + hash2(i, j * 3.1) * 110;
      const sy = 40 + hash2(i, j * 5.7) * 38;
      const sp = BABYLON.MeshBuilder.CreatePlane(`clP_${i}_${j}`, { width: sx, height: sy }, scene);
      sp.material = cloudMat;
      sp.billboardMode = BABYLON.Mesh.BILLBOARDMODE_ALL;
      sp.position.set((j - 0.5) * 44, (hash2(j, i) - 0.5) * 14, (hash2(i, j) - 0.5) * 36);
      sp.parent = g;
      sp.isPickable = false;
    }
    g.position.set(
      (hash2(i, 1.1) - 0.45) * 1600,
      205 + hash2(i, 2.2) * 125,
      (hash2(i, 3.3) - 0.5) * 1600
    );
    world.clouds.push({ group: g, speed: 1.4 + hash2(i, 4.4) * 2.4 });
  }

  const gullMat = new BABYLON.StandardMaterial('gullMat', scene);
  gullMat.disableLighting = true;
  gullMat.emissiveColor = c3('#f8fafc');
  gullMat.backFaceCulling = false;

  for (let i = 0; i < 14; i++) {
    const g = new BABYLON.TransformNode(`gull_${i}`, scene);
    const lw = BABYLON.MeshBuilder.CreatePlane(`gullLW_${i}`, { width: 1.5, height: 0.4 }, scene);
    lw.rotation.x = Math.PI / 2; lw.position.x = -0.75; lw.material = gullMat; lw.parent = g; lw.isPickable = false;
    const rw = BABYLON.MeshBuilder.CreatePlane(`gullRW_${i}`, { width: 1.5, height: 0.4 }, scene);
    rw.rotation.x = Math.PI / 2; rw.position.x = 0.75; rw.material = gullMat; rw.parent = g; rw.isPickable = false;
    world.seagulls.push({
      group: g,
      lw,
      rw,
      radius: 44 + i * 8,
      angle: i * 0.65,
      speed: 0.21 + (i % 3) * 0.08,
      height: 94 + (i % 4) * 12,
      flapOffset: i * 1.4,
    });
  }
}

// ============================================================================
// Storm Rain Streak System (Thin Instances around player/camera!)
// ============================================================================
function buildRainSystem(scene, world) {
  const count = 420;
  const drop = BABYLON.MeshBuilder.CreateBox('rainDrop', { width: 0.07, height: 2.2, depth: 0.07 }, scene);
  const rMat = new BABYLON.StandardMaterial('rainMat', scene);
  rMat.disableLighting = true;
  rMat.emissiveColor = c3('#dbeafe');
  rMat.alpha = 0.45;
  drop.material = rMat;
  drop.isPickable = false;
  drop.alwaysSelectAsActiveMesh = true;
  drop.isVisible = false;

  const offsets = [];
  const buf = new Float32Array(count * 16);
  const tmpM = new BABYLON.Matrix();
  const identQ = BABYLON.Quaternion.Identity();
  const unitS = new BABYLON.Vector3(1, 1, 1);

  for (let i = 0; i < count; i++) {
    const ox = (Math.random() - 0.5) * 150;
    const oy = (Math.random() - 0.5) * 100;
    const oz = (Math.random() - 0.5) * 150;
    offsets.push({ x: ox, y: oy, z: oz });
    BABYLON.Matrix.ComposeToRef(unitS, identQ, new BABYLON.Vector3(ox, oy, oz), tmpM);
    tmpM.copyToArray(buf, i * 16);
  }
  drop.thinInstanceSetBuffer('matrix', buf, 16, false);
  world.rainSystem = { mesh: drop, offsets, buf, tmpM, identQ, unitS };
}

// ============================================================================
// Build Complete V6 Babylon.js World
// ============================================================================
export function createWorld(scene, engine, camera) {
  const world = {
    sunLight: null,
    hemiLight: null,
    shadowGenerator: null,
    godrays: null,
    sunDisc: null,
    sky: null,
    sea: null,
    landGroup: null,
    clouds: [],
    cloudMat: null,
    seagulls: [],
    boats: [],
    ferry: null,
    lighthouseBeam: null,
    flagMesh: null,
    flagBasePos: null,
    rainSystem: null,
    envTexture: null,
    weather: 'golden',
    lightningTimer: 0,
    lightningFlash: 0,
  };

  // Hemispheric & Directional Sun Lights
  const hemiLight = new BABYLON.HemisphericLight('hemiLight', new BABYLON.Vector3(0, 1, 0), scene);
  hemiLight.diffuse = WEATHER_PRESETS.golden.hemiSky.clone();
  hemiLight.groundColor = WEATHER_PRESETS.golden.hemiGround.clone();
  hemiLight.intensity = WEATHER_PRESETS.golden.hemiIntensity;
  world.hemiLight = hemiLight;

  const sunDirInit = WEATHER_PRESETS.golden.sunPos.scale(-1).normalize();
  const sunLight = new BABYLON.DirectionalLight('sunLight', sunDirInit, scene);
  sunLight.position.copyFrom(WEATHER_PRESETS.golden.sunPos);
  sunLight.diffuse = WEATHER_PRESETS.golden.sunColor.clone();
  sunLight.specular = WEATHER_PRESETS.golden.sunColor.clone();
  sunLight.intensity = WEATHER_PRESETS.golden.sunIntensity;
  sunLight.shadowMinZ = 20;
  sunLight.shadowMaxZ = 750;
  world.sunLight = sunLight;

  // Cascaded Shadow Generator (2048px PCF Soft Shadows!)
  let shadowGen = null;
  try {
    const csm = new BABYLON.CascadedShadowGenerator(2048, sunLight);
    csm.numCascades = 2;
    csm.lambda = 0.7;
    csm.shadowMaxZ = 650;
    csm.usePercentageCloserFiltering = true;
    csm.filteringQuality = BABYLON.ShadowGenerator.QUALITY_MEDIUM;
    csm.stabilizeCascades = true;
    csm.bias = 0.0012;
    csm.normalBias = 0.025;
    csm.autoCalcDepthBounds = false;
    shadowGen = csm;
  } catch {
    const sg = new BABYLON.ShadowGenerator(2048, sunLight);
    sg.usePercentageCloserFiltering = true;
    shadowGen = sg;
  }
  world.shadowGenerator = shadowGen;

  // Sky Dome
  world.sky = createSkyDome(scene);

  // VolumetricLightScatteringPostProcess Sun God Rays!
  const sunDiscTex = createSunDiscTexture(scene);
  const sunDisc = BABYLON.MeshBuilder.CreatePlane('sunDisc', { size: 220 }, scene);
  sunDisc.billboardMode = BABYLON.Mesh.BILLBOARDMODE_ALL;
  const sunDiscMat = new BABYLON.StandardMaterial('sunDiscMat', scene);
  sunDiscMat.disableLighting = true;
  sunDiscMat.diffuseTexture = sunDiscTex;
  sunDiscMat.emissiveTexture = sunDiscTex;
  sunDiscMat.useAlphaFromDiffuseTexture = true;
  sunDiscMat.emissiveColor = WEATHER_PRESETS.golden.sunColor.clone();
  sunDiscMat.backFaceCulling = false;
  sunDiscMat.disableDepthWrite = true;
  sunDisc.material = sunDiscMat;
  sunDisc.isPickable = false;
  world.sunDisc = sunDisc;

  try {
    const godrays = new BABYLON.VolumetricLightScatteringPostProcess(
      'godrays',
      1.0,
      camera,
      sunDisc,
      44,
      BABYLON.Texture.BILINEAR_SAMPLINGMODE,
      engine,
      false
    );
    godrays.exposure = WEATHER_PRESETS.golden.godRayExposure;
    godrays.decay = 0.965;
    godrays.weight = 0.42;
    godrays.density = 0.86;
    world.godrays = godrays;
  } catch {
    world.godrays = null;
  }

  // Multi-Octave GGX Baltic Sea
  world.sea = createBalticSea(scene);

  // Level 1 Bornholm Land Group (toggled off on Level 2 & Level 3)
  const landGroup = new BABYLON.TransformNode('bornholmLandGroup', scene);
  world.landGroup = landGroup;

  buildBornholmTerrain(scene, landGroup, shadowGen);
  buildSeaStacksAndHammerhavn(scene, landGroup, world, shadowGen);
  buildForestAndFlora(scene, landGroup, shadowGen);
  buildCloudsAndGulls(scene, world);
  buildRainSystem(scene, world);

  world.applyWeather = (presetKey) => {
    const p = WEATHER_PRESETS[presetKey] || WEATHER_PRESETS.golden;
    world.weather = presetKey;

    const sunDirToSun = p.sunPos.clone().normalize();
    sunLight.position.copyFrom(p.sunPos);
    sunLight.direction.copyFrom(sunDirToSun.scale(-1));
    sunLight.diffuse.copyFrom(p.sunColor);
    sunLight.specular.copyFrom(p.sunColor);
    sunLight.intensity = p.sunIntensity;

    hemiLight.diffuse.copyFrom(p.hemiSky);
    hemiLight.groundColor.copyFrom(p.hemiGround);
    hemiLight.intensity = p.hemiIntensity;

    world.sky.mat.setColor3('uTopColor', p.skyTop);
    world.sky.mat.setColor3('uMidColor', p.skyMid);
    world.sky.mat.setColor3('uHorizonColor', p.skyHorizon);
    world.sky.mat.setVector3('uSunDir', sunDirToSun);
    world.sky.mat.setColor3('uSunColor', p.sunColor);

    sunDisc.position.copyFrom(sunDirToSun.scale(1450));
    sunDiscMat.emissiveColor.copyFrom(p.sunColor);
    sunDisc.isVisible = p.godRayExposure > 0.01;
    if (world.godrays) {
      world.godrays.exposure = p.godRayExposure;
    }

    scene.fogMode = BABYLON.Scene.FOGMODE_EXP2;
    scene.fogColor.copyFrom(p.fogColor);
    scene.fogDensity = p.fogDensity;
    scene.clearColor = new BABYLON.Color4(p.fogColor.r, p.fogColor.g, p.fogColor.b, 1);

    world.sea.mat.setVector3('uSunDir', sunDirToSun);
    world.sea.mat.setColor3('uSunColor', p.waterSpec);
    world.sea.mat.setColor3('uDeepColor', p.waterDeep);
    world.sea.mat.setColor3('uShallowColor', p.waterShallow);
    world.sea.mat.setColor3('uSkyColor', p.skyMid);
    world.sea.mat.setColor3('uHorizonColor', p.skyHorizon);
    world.sea.mat.setColor3('uFogColor', p.fogColor);
    world.sea.mat.setFloat('uFogDensity', p.fogDensity);
    world.sea.mat.setFloat('uWaveScale', presetKey === 'storm' ? 1.85 : 1.0);

    if (world.cloudMat) world.cloudMat.emissiveColor.copyFrom(p.cloudTint);
    if (world.rainSystem) world.rainSystem.mesh.isVisible = p.rain;

    scene.imageProcessingConfiguration.exposure = p.exposure;

    if (world.envTexture) world.envTexture.dispose();
    world.envTexture = createProceduralEnvCubeTexture(scene, p);
    scene.environmentTexture = world.envTexture;
    scene.environmentIntensity = 0.85;
  };

  world.update = (elapsed, rawDt, focusPos, camPos) => {
    world.sea.mat.setFloat('uTime', elapsed);
    if (camPos) world.sea.mat.setVector3('uCameraPos', camPos);

    for (const c of world.clouds) {
      c.group.position.x += c.speed * rawDt * (world.weather === 'storm' ? 2.5 : 1.0);
      if (c.group.position.x > 840) c.group.position.x = -840;
    }

    for (const g of world.seagulls) {
      g.angle += g.speed * rawDt;
      g.group.position.set(
        Math.cos(g.angle) * g.radius,
        g.height + Math.sin(elapsed * 1.4 + g.flapOffset) * 2.8,
        Math.sin(g.angle) * g.radius
      );
      g.group.rotation.y = -g.angle;
      const flap = Math.sin(elapsed * 7.2 + g.flapOffset) * 0.48;
      g.lw.rotation.z = flap;
      g.rw.rotation.z = -flap;
    }

    for (const b of world.boats) {
      b.group.position.y = Math.sin(elapsed * 1.7 + b.phase) * 0.25;
      b.group.rotation.z = Math.sin(elapsed * 1.3 + b.phase) * 0.06;
      b.group.rotation.x = Math.cos(elapsed * 1.1 + b.phase) * 0.04;
    }

    if (world.ferry && world.landGroup.isEnabled()) {
      const fAngle = elapsed * 0.045;
      const fx = -210 + Math.cos(fAngle) * 140;
      const fz = -90 + Math.sin(fAngle) * 230;
      const dx = -Math.sin(fAngle) * 140;
      const dz = Math.cos(fAngle) * 230;
      world.ferry.position.set(fx, Math.sin(elapsed * 1.4) * 0.28, fz);
      world.ferry.rotation.y = Math.atan2(dx, dz);
    }

    if (world.lighthouseBeam && world.landGroup.isEnabled()) {
      world.lighthouseBeam.rotation.y += rawDt * 1.3;
    }

    if (world.flagMesh && world.flagBasePos && world.landGroup.isEnabled()) {
      const pos = world.flagMesh.getVerticesData(BABYLON.VertexBuffer.PositionKind);
      const base = world.flagBasePos;
      for (let i = 0; i < pos.length; i += 3) {
        const fx = base[i] + 2.25;
        pos[i + 1] = base[i + 1] + Math.sin(fx * 1.9 - elapsed * 8.5) * (fx * 0.14);
      }
      world.flagMesh.updateVerticesData(BABYLON.VertexBuffer.PositionKind, pos);
    }

    if (world.rainSystem && world.rainSystem.mesh.isVisible) {
      const rs = world.rainSystem;
      rs.mesh.position.copyFrom(focusPos);
      for (let i = 0; i < rs.offsets.length; i++) {
        const o = rs.offsets[i];
        o.y -= 130 * rawDt;
        if (o.y < -50) o.y += 100;
        BABYLON.Matrix.ComposeToRef(rs.unitS, rs.identQ, new BABYLON.Vector3(o.x, o.y, o.z), rs.tmpM);
        rs.tmpM.copyToArray(rs.buf, i * 16);
      }
      rs.mesh.thinInstanceBufferUpdated('matrix');

      world.lightningTimer -= rawDt;
      if (world.lightningTimer <= 0) {
        world.lightningTimer = 4.2 + Math.random() * 6.5;
        world.lightningFlash = 1.0;
      }
      if (world.lightningFlash > 0) {
        world.lightningFlash = Math.max(0, world.lightningFlash - rawDt * 5.2);
        sunLight.intensity = WEATHER_PRESETS.storm.sunIntensity + world.lightningFlash * 5.5;
      }
    }
  };

  world.applyWeather('golden');
  return world;
}
