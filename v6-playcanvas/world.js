import * as pc from 'playcanvas';
import {
  hexColor,
  canvasToTexture,
  createGraniteCliffTexture,
  createMeadowTexture,
  createCloudSpriteTexture,
  createSunFlareTexture,
  createGodRayTexture,
  makeStandardMat,
  makeMeshEntity,
  createBoxMesh,
  createCylinderMesh,
  createConeMesh,
  createPlaneMesh,
  createQuadMesh,
  createSphereMesh,
  createRockMesh,
  createInstancedMeshPool,
} from './pbr.js?v=22';

// ============================================================================
// Deterministic Northern Bornholm Topography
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
  // 1. Dramatic 74m Hammershus granite cliff promontory
  const dx = x * 0.94;
  const dz = z * 0.9;
  const rCastle = Math.hypot(dx, dz);
  const castleMesa = (1 - smoothstep(35, 59, rCastle)) * 71.5;

  const cragNoise =
    fbm(x * 0.038, z * 0.038, 4) * 8.5 +
    fbm(x * 0.11, z * 0.11, 2) * 2.8;
  const crags = cragNoise * smoothstep(22, 48, rCastle) * (1 - smoothstep(50, 86, rCastle));

  // 2. Mainland Bornholm rolling heathland & Slotslyngen ridge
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

  // 3. Deep ravine under Slotsbroen (wide enough to fly UNDER the arches!)
  const ravineDx = (x - 51.5) / 14.5;
  const ravineDz = (z - 4.8) / 42;
  const ravineCarve = Math.exp(-(ravineDx * ravineDx + ravineDz * ravineDz)) * 34;

  // 4. Sheltered Hammerhavn cove north-east of Hammershus
  const bayDx = (x - 96) / 46;
  const bayDz = (z + 115) / 52;
  const bayCarve = Math.exp(-(bayDx * bayDx + bayDz * bayDz)) * 44;

  // 5. Hammerknuden / Hammerodde northern granite cape
  const rCape = Math.hypot((x - 190) * 0.76, (z + 260) * 0.84);
  const capeHeight = (1 - smoothstep(42, 138, rCape)) * (58 + fbm(x * 0.022, z * 0.022, 3) * 11);

  const isthmusDx = (x - 168) / 46;
  const isthmusDz = (z + 135) / 118;
  const isthmus = Math.exp(-(isthmusDx * isthmusDx + isthmusDz * isthmusDz)) * 27;

  let h = Math.max(castleMesa + crags, rollingHills, capeHeight, isthmus) - ravineCarve - bayCarve;

  // Flat-ish fortified plateau on top of Hammershus
  const flatTop = 1 - smoothstep(23, 37, rCastle);
  h = h * (1 - flatTop) + (70.5 + fbm(x * 0.045, z * 0.045, 2) * 0.8) * flatTop;

  // Approach ridge meeting east end of Slotsbroen cleanly
  const approachMask = Math.exp(-Math.pow((x - 76) / 14, 2) - Math.pow((z - 6) / 14, 2));
  h = h * (1 - approachMask * 0.75) + 69.2 * (approachMask * 0.75);

  if (h < 1.6) {
    h = h - (1.6 - h) * 3.2;
  }

  return Math.max(-16, h);
}

// ============================================================================
// Cinematic HDR Weather & Lighting Presets (Nordic Golden Hour Default)
// ============================================================================
export const WEATHER_PRESETS = {
  golden: {
    sunPos: new pc.Vec3(-480, 148, -210),
    sunColor: hexColor(0xffe0b5),
    sunIntensity: 1.85,
    ambientColor: hexColor(0x3a4e63),
    skyTop: hexColor(0x133e7a),
    skyMid: hexColor(0x5c96cc),
    skyHorizon: hexColor(0xf6d3ae),
    fogColor: hexColor(0xdccbb8),
    fogDensity: 0.00056,
    waterDeep: hexColor(0x07263d),
    waterShallow: hexColor(0x18748a),
    waterSpec: hexColor(0xffe2b0),
    cloudTint: hexColor(0xfff1de),
    flareOpacity: 0.88,
    godRayOpacity: 0.22,
    exposure: 0.96,
    skyboxIntensity: 0.78,
    rain: false,
  },
  sunset: {
    sunPos: new pc.Vec3(-560, 74, -175),
    sunColor: hexColor(0xff9c5b),
    sunIntensity: 2.0,
    ambientColor: hexColor(0x383447),
    skyTop: hexColor(0x132247),
    skyMid: hexColor(0x52658c),
    skyHorizon: hexColor(0xf59d62),
    fogColor: hexColor(0xc99375),
    fogDensity: 0.00064,
    waterDeep: hexColor(0x091c33),
    waterShallow: hexColor(0x28546e),
    waterSpec: hexColor(0xffb56b),
    cloudTint: hexColor(0xffbfa0),
    flareOpacity: 0.92,
    godRayOpacity: 0.26,
    exposure: 0.95,
    skyboxIntensity: 0.72,
    rain: false,
  },
  storm: {
    sunPos: new pc.Vec3(-260, 230, -180),
    sunColor: hexColor(0xc4d6eb),
    sunIntensity: 1.45,
    ambientColor: hexColor(0x3a4857),
    skyTop: hexColor(0x111c2b),
    skyMid: hexColor(0x3a4a5e),
    skyHorizon: hexColor(0x708396),
    fogColor: hexColor(0x5f7285),
    fogDensity: 0.00088,
    waterDeep: hexColor(0x061926),
    waterShallow: hexColor(0x183f52),
    waterSpec: hexColor(0xe2f0ff),
    cloudTint: hexColor(0x63758a),
    flareOpacity: 0.08,
    godRayOpacity: 0.0,
    exposure: 1.02,
    skyboxIntensity: 0.72,
    rain: true,
  },
};

function colorToArr(c) {
  return [c.r, c.g, c.b];
}

// ============================================================================
// Procedural Equirectangular Sky -> PMREM EnvAtlas (pc.EnvLighting.generateAtlas)
// ============================================================================
function buildProceduralEnvAtlas(device, p) {
  const w = 256;
  const h = 128;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');

  const topHex = `rgb(${Math.round(p.skyTop.r * 255)},${Math.round(p.skyTop.g * 255)},${Math.round(p.skyTop.b * 255)})`;
  const midHex = `rgb(${Math.round(p.skyMid.r * 255)},${Math.round(p.skyMid.g * 255)},${Math.round(p.skyMid.b * 255)})`;
  const horHex = `rgb(${Math.round(p.skyHorizon.r * 255)},${Math.round(p.skyHorizon.g * 255)},${Math.round(p.skyHorizon.b * 255)})`;
  const seaHex = `rgb(${Math.round(p.waterDeep.r * 255)},${Math.round(p.waterDeep.g * 255)},${Math.round(p.waterDeep.b * 255)})`;

  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0.0, topHex);
  grad.addColorStop(0.32, midHex);
  grad.addColorStop(0.5, horHex);
  grad.addColorStop(0.54, seaHex);
  grad.addColorStop(1.0, seaHex);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Paint glowing solar highlight in equirectangular sky for crisp metallic speculars
  const sunDir = p.sunPos.clone().normalize();
  const sunU = (Math.atan2(sunDir.z, sunDir.x) / (Math.PI * 2) + 1) % 1;
  const sunV = 0.5 - Math.asin(Math.max(-1, Math.min(1, sunDir.y))) / Math.PI;
  const sx = sunU * w;
  const sy = sunV * h;
  const sg = ctx.createRadialGradient(sx, sy, 1, sx, sy, 26);
  sg.addColorStop(0, 'rgba(255, 250, 235, 1)');
  sg.addColorStop(0.35, `rgba(${Math.round(p.sunColor.r * 255)},${Math.round(p.sunColor.g * 255)},${Math.round(p.sunColor.b * 255)},0.65)`);
  sg.addColorStop(1, 'rgba(255, 220, 170, 0)');
  ctx.fillStyle = sg;
  ctx.beginPath();
  ctx.arc(sx, sy, 26, 0, Math.PI * 2);
  ctx.fill();

  const eqTex = new pc.Texture(device, {
    width: w,
    height: h,
    format: pc.PIXELFORMAT_SRGBA8,
    projection: pc.TEXTUREPROJECTION_EQUIRECT,
    mipmaps: false,
    minFilter: pc.FILTER_LINEAR,
    magFilter: pc.FILTER_LINEAR,
    addressU: pc.ADDRESS_REPEAT,
    addressV: pc.ADDRESS_CLAMP_TO_EDGE,
  });
  eqTex.setSource(c);

  const src = pc.EnvLighting.generateLightingSource(eqTex, { size: 64 });
  const atlas = pc.EnvLighting.generateAtlas(src, {
    size: 256,
    numReflectionSamples: 128,
    numAmbientSamples: 256,
  });
  src.destroy();
  eqTex.destroy();
  return atlas;
}

// ============================================================================
// Atmospheric Rayleigh/Mie Sky Dome Shader (pc.ShaderMaterial)
// ============================================================================
function createSkyDome(device, parent) {
  const mesh = createSphereMesh(device, 2050, 24, 32);

  const mat = new pc.ShaderMaterial({
    uniqueName: 'BornholmSkyDomeShader',
    attributes: {
      aPosition: pc.SEMANTIC_POSITION,
    },
    vertexCode: `
      attribute vec3 aPosition;
      uniform mat4 matrix_model;
      uniform mat4 matrix_viewProjection;
      varying vec3 vWorldDir;
      void main(void) {
        vec4 wp = matrix_model * vec4(aPosition, 1.0);
        vWorldDir = normalize(aPosition);
        gl_Position = matrix_viewProjection * wp;
      }
    `,
    fragmentCode: `
      uniform vec3 uTopColor;
      uniform vec3 uMidColor;
      uniform vec3 uHorizonColor;
      uniform vec3 uSunDir;
      uniform vec3 uSunColor;
      varying vec3 vWorldDir;

      float hashSky(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
      }
      float noiseSky(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hashSky(i), hashSky(i + vec2(1.0, 0.0)), u.x),
          mix(hashSky(i + vec2(0.0, 1.0)), hashSky(i + vec2(1.0, 1.0)), u.x),
          u.y
        );
      }

      void main(void) {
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
          col = mix(col, cirrusCol, cirrus * 0.32);
        }

        float sunAmt = max(dot(dir, normalize(uSunDir)), 0.0);
        col += uSunColor * pow(sunAmt, 4.0) * 0.28 * (1.0 - h * 0.45);
        col += uSunColor * pow(sunAmt, 32.0) * 0.68;
        col += vec3(3.2, 2.8, 2.2) * smoothstep(0.9985, 0.9996, sunAmt);

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  mat.cull = pc.CULLFACE_FRONT;
  mat.depthWrite = false;
  mat.update();

  const entity = makeMeshEntity('SkyDome', mesh, mat, {
    parent,
    castShadows: false,
    receiveShadows: false,
  });
  entity.render.meshInstances[0].cull = false;
  return { entity, mat };
}

// ============================================================================
// Multi-Octave GGX Baltic Sea Water Shader (pc.ShaderMaterial)
// ============================================================================
function createBalticSea(device, parent) {
  const texSize = 256;
  const worldSpan = 1200;
  const heightTex = new pc.Texture(device, {
    width: texSize,
    height: texSize,
    format: pc.PIXELFORMAT_RGBA8,
    mipmaps: false,
    minFilter: pc.FILTER_LINEAR,
    magFilter: pc.FILTER_LINEAR,
    addressU: pc.ADDRESS_CLAMP_TO_EDGE,
    addressV: pc.ADDRESS_CLAMP_TO_EDGE,
  });
  const pixels = heightTex.lock();
  for (let py = 0; py < texSize; py++) {
    for (let px = 0; px < texSize; px++) {
      const wx = (px / (texSize - 1) - 0.5) * worldSpan + 90;
      const wz = (py / (texSize - 1) - 0.5) * worldSpan + 10;
      const h = getTerrainHeight(wx, wz);
      const norm = Math.max(0, Math.min(255, Math.round(((h + 16) / 36) * 255)));
      const idx = (py * texSize + px) * 4;
      pixels[idx] = norm;
      pixels[idx + 1] = norm;
      pixels[idx + 2] = norm;
      pixels[idx + 3] = 255;
    }
  }
  heightTex.unlock();

  const mesh = createPlaneMesh(device, 4000, 4000, 140, 140);

  const mat = new pc.ShaderMaterial({
    uniqueName: 'BalticSeaGGXShader',
    attributes: {
      aPosition: pc.SEMANTIC_POSITION,
    },
    vertexCode: `
      attribute vec3 aPosition;
      uniform mat4 matrix_model;
      uniform mat4 matrix_viewProjection;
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

      void main(void) {
        vec4 wp = matrix_model * vec4(aPosition, 1.0);
        float h = wave(wp.xz, uTime);
        wp.y += h;
        vWorldPos = wp.xyz;
        vWaveH = h;
        gl_Position = matrix_viewProjection * wp;
      }
    `,
    fragmentCode: `
      uniform float uTime;
      uniform float uWaveScale;
      uniform vec3 view_position;
      uniform vec3 uSunDir;
      uniform vec3 uSunColor;
      uniform vec3 uDeepColor;
      uniform vec3 uShallowColor;
      uniform vec3 uSkyColor;
      uniform vec3 uHorizonColor;
      uniform vec3 uFogColor;
      uniform float uFogDensity;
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

      void main(void) {
        vec2 p = vWorldPos.xz;
        float dist = length(view_position - vWorldPos);
        float detailFade = 1.0 / (1.0 + dist * 0.0022);
        float microH = 0.0;
        vec3 N = waveNormalAndFoam(p, uTime, detailFade, microH);
        vec3 V = normalize(view_position - vWorldPos);
        vec3 L = normalize(uSunDir);

        vec2 uv = (p - vec2(90.0, 10.0)) / 1200.0 + 0.5;
        float terrainH = -16.0;
        float edgeFade = smoothstep(0.0, 0.08, uv.x) * smoothstep(1.0, 0.92, uv.x)
                       * smoothstep(0.0, 0.08, uv.y) * smoothstep(1.0, 0.92, uv.y);
        if (edgeFade > 0.001) {
          float sampledH = texture2D(uHeightMap, clamp(uv, 0.0, 1.0)).r * 36.0 - 16.0;
          terrainH = mix(-16.0, sampledH, edgeFade);
        }
        float shallowFactor = smoothstep(-3.2, 1.2, terrainH) * edgeFade;

        vec3 baseCol = mix(uDeepColor, uShallowColor, shallowFactor * 0.88);
        float sss = pow(max(dot(V, -L + N * 0.55), 0.0), 4.0) * max(0.0, vWaveH + microH + 0.35) * 0.52;
        baseCol += vec3(0.05, 0.45, 0.48) * sss;

        vec3 R = reflect(-V, N);
        vec3 envRefl = mix(uHorizonColor * 1.05, uSkyColor, smoothstep(0.0, 0.48, max(R.y, 0.0)));
        float ndv = max(dot(N, V), 0.0);
        float fresnel = 0.02 + 0.98 * pow(1.0 - ndv, 5.0);
        vec3 col = mix(baseCol, envRefl, clamp(fresnel * 0.92, 0.04, 0.94));

        // GGX microfacet sparkling sun glitter path
        vec3 H = normalize(L + V);
        float ndh = max(dot(N, H), 0.0);
        float alpha = mix(0.032, 0.095, 1.0 - detailFade);
        float a2 = alpha * alpha;
        float denom = ndh * ndh * (a2 - 1.0) + 1.0;
        float ggx = a2 / (3.14159 * denom * denom + 0.0001);
        col += uSunColor * min(ggx * 0.14, 4.2) * max(dot(N, L), 0.0);
        col += uSunColor * pow(ndh, 36.0) * 0.24;

        // Crisp organic shoreline surf & whitecap foam
        float shoreWave = sin(terrainH * 3.0 - uTime * 3.0 + microH * 4.5);
        float foamEdge = smoothstep(-0.95, 0.42, terrainH) * (1.0 - smoothstep(0.5, 2.0, terrainH)) * edgeFade;
        float foam = smoothstep(0.14, 0.72, foamEdge + shoreWave * 0.26 * foamEdge);
        float crestFoam = smoothstep(0.75, 1.25, vWaveH + microH * 0.8) * 0.26 * detailFade;
        col = mix(col, vec3(0.95, 0.97, 1.0), clamp(foam * 0.86 + crestFoam, 0.0, 0.92));

        float fogFactor = 1.0 - exp(-pow(dist * uFogDensity, 2.0));
        col = mix(col, uFogColor, clamp(fogFactor, 0.0, 1.0));

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  mat.setParameter('uHeightMap', heightTex);
  mat.setParameter('uTime', 0);
  mat.setParameter('uWaveScale', 1.0);
  mat.update();

  const entity = makeMeshEntity('BalticSea', mesh, mat, {
    parent,
    castShadows: false,
    receiveShadows: false,
  });
  entity.render.meshInstances[0].cull = false;
  return { entity, mat };
}

// ============================================================================
// Bornholm Heightfield Terrain (Granite Cliffs, Coastal Meadow & Wet Shoreline)
// ============================================================================
function buildBornholmTerrain(device, parent) {
  const size = 1200;
  const segs = 190;
  const geom = new pc.PlaneGeometry({
    halfExtents: new pc.Vec2(size * 0.5, size * 0.5),
    widthSegments: segs,
    lengthSegments: segs,
  });

  const pos = geom.positions;
  const uvs = geom.uvs;
  const vCount = pos.length / 3;
  for (let i = 0; i < vCount; i++) {
    const wx = pos[i * 3] + 90;
    const wz = pos[i * 3 + 2] + 10;
    pos[i * 3] = wx;
    pos[i * 3 + 1] = getTerrainHeight(wx, wz);
    pos[i * 3 + 2] = wz;
    uvs[i * 2] = wx * 0.03;
    uvs[i * 2 + 1] = wz * 0.03;
  }
  const normals = pc.calculateNormals(pos, geom.indices);

  // Rich slope + altitude + coastal path vertex coloring blended with granite/meadow normal maps
  const colors = new Float32Array(vCount * 4);
  for (let i = 0; i < vCount; i++) {
    const wx = pos[i * 3];
    const wy = pos[i * 3 + 1];
    const wz = pos[i * 3 + 2];
    const ny = normals[i * 3 + 1];

    const slopeRock = smoothstep(0.82, 0.54, ny);
    const nPatch = fbm(wx * 0.035, wz * 0.035, 3) * 0.5 + 0.5;

    // Warm Bornholm pink-grey granite vs Nordic meadow grass
    const rockR = 0.44 + nPatch * 0.14;
    const rockG = 0.40 + nPatch * 0.12;
    const rockB = 0.37 + nPatch * 0.10;

    const grassR = 0.25 + nPatch * 0.14;
    const grassG = 0.39 + nPatch * 0.16;
    const grassB = 0.18 + nPatch * 0.06;

    let r = grassR * (1 - slopeRock) + rockR * slopeRock;
    let g = grassG * (1 - slopeRock) + rockG * slopeRock;
    let b = grassB * (1 - slopeRock) + rockB * slopeRock;

    // Gravel approach path east of Slotsbroen
    const pathDist = Math.abs(wz - 5.5 - Math.sin((wx - 64) * 0.05) * 6.0);
    if (wx > 64 && wx < 175 && wy > 40 && pathDist < 4.2) {
      const pf = (1 - smoothstep(2.2, 4.2, pathDist)) * 0.78;
      r = r * (1 - pf) + 0.56 * pf;
      g = g * (1 - pf) + 0.51 * pf;
      b = b * (1 - pf) + 0.42 * pf;
    }

    // Wet dark glossy granite near Baltic waterline
    const wet = 1 - smoothstep(0.6, 5.2, wy);
    r *= 1 - wet * 0.52;
    g *= 1 - wet * 0.52;
    b *= 1 - wet * 0.48;

    // Convert sRGB vertex colors to linear space for PlayCanvas GAMMA_SRGB lighting
    colors[i * 4] = Math.pow(Math.max(0, r), 2.2);
    colors[i * 4 + 1] = Math.pow(Math.max(0, g), 2.2);
    colors[i * 4 + 2] = Math.pow(Math.max(0, b), 2.2);
    colors[i * 4 + 3] = 1;
  }

  const mesh = new pc.Mesh(device);
  mesh.setPositions(pos);
  mesh.setNormals(normals);
  mesh.setUvs(0, uvs);
  mesh.setColors(colors);
  mesh.setIndices(geom.indices);
  mesh.update();

  const cliffPBR = createGraniteCliffTexture(device);
  const meadowPBR = createMeadowTexture(device);

  const mat = makeStandardMat({
    color: 0xffffff,
    diffuseVertexColor: true,
    normalMap: cliffPBR.normalMap,
    bumpiness: 0.9,
    roughness: 0.86,
    metalness: 0.05,
    tiling: [1, 1],
  });
  // Keep meadow texture referenced so GC doesn't collect it
  mat._meadowRef = meadowPBR;

  const ent = makeMeshEntity('BornholmTerrain', mesh, mat, {
    parent,
    castShadows: true,
    receiveShadows: true,
  });
  return { ent, cliffPBR };
}

// ============================================================================
// Sea Stacks, Hammerhavn Harbor, Coastal Ferry, Sailboats, Lighthouse & Flag
// ============================================================================
function buildSeaStacksAndHammerhavn(device, parent, world, cliffPBR) {
  const rockMat = makeStandardMat({
    color: 0xdad4cc,
    diffuseMap: cliffPBR.diffuseMap,
    normalMap: cliffPBR.normalMap,
    bumpiness: 1.4,
    roughness: 0.52,
    metalness: 0.08,
    tiling: [2, 2],
  });

  const stackMesh = createRockMesh(device, 1.0, 0.28, 1.0, 8);
  const seaStacks = [
    [-78, 8, -42, 11, 21, 9],
    [-92, 4, -56, 7, 13, 8],
    [-68, 5, 38, 9, 15, 7],
    [-112, 6, 12, 13, 18, 10],
    [32, 4, -76, 10, 14, 9],
  ];
  seaStacks.forEach(([sx, sy, sz, rx, ry, rz], i) => {
    makeMeshEntity(`SeaStack_${i}`, stackMesh, rockMat, {
      parent,
      pos: [sx, sy, sz],
      scale: [rx, ry, rz],
      rot: [i * 6, i * 63, -5],
      castShadows: true,
      receiveShadows: true,
    });
  });

  // Instanced shoreline granite boulders
  const rockList = [];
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
      });
    }
  }
  if (rockList.length > 0) {
    const pool = createInstancedMeshPool(device, stackMesh, rockMat, rockList.length, parent, {
      name: 'ShoreBoulders',
      castShadows: true,
      receiveShadows: true,
    });
    rockList.forEach((r, idx) => {
      pool.setInstanceTRS(idx, r.x, r.y, r.z, idx * 40, idx * 75, idx * 23, r.sx, r.sy, r.sz);
    });
    pool.upload();
  }

  // Hammerhavn Harbor Village (Breakwaters + Red/Ochre Boathouses)
  const harborGroup = new pc.Entity('Hammerhavn');
  parent.addChild(harborGroup);

  const unitBox = createBoxMesh(device, 1, 1, 1);
  const cone4 = createConeMesh(device, 0.72, 1, 4);
  const pierMat = makeStandardMat({ color: 0x6b6660, roughness: 0.88 });
  const redHouseMat = makeStandardMat({ color: 0xa83226, roughness: 0.75 });
  const ochreHouseMat = makeStandardMat({ color: 0xd49a3a, roughness: 0.75 });
  const roofMat = makeStandardMat({ color: 0x262930, roughness: 0.8 });
  const glowWinMat = makeStandardMat({
    color: 0xffe4a0,
    emissive: 0xffa62b,
    emissiveIntensity: 3.0,
    roughness: 0.3,
  });

  makeMeshEntity('Pier1', unitBox, pierMat, {
    parent: harborGroup, pos: [66, 1.4, -104], scale: [46, 4.2, 6.5], rot: [0, 14.3, 0], castShadows: true,
  });
  makeMeshEntity('Pier2', unitBox, pierMat, {
    parent: harborGroup, pos: [82, 1.3, -124], scale: [36, 4.0, 6.0], rot: [0, -31.5, 0], castShadows: true,
  });

  const huts = [
    [60, -96, 12.6, redHouseMat],
    [70, -93, 12.6, ochreHouseMat],
    [80, -91, 10.3, redHouseMat],
    [91, -93, -5.7, ochreHouseMat],
  ];
  huts.forEach(([hx, hz, rotDeg, mat], idx) => {
    const hg = new pc.Entity(`Boathouse_${idx}`);
    hg.setLocalPosition(hx, 3.2, hz);
    hg.setLocalEulerAngles(0, rotDeg, 0);
    harborGroup.addChild(hg);
    makeMeshEntity('Body', unitBox, mat, { parent: hg, pos: [0, 1.9, 0], scale: [6.2, 3.8, 4.6], castShadows: true });
    makeMeshEntity('Roof', cone4, roofMat, { parent: hg, pos: [0, 5.1, 0], scale: [6.6, 2.8, 6.6], rot: [0, 45, 0] });
    makeMeshEntity('Win', unitBox, glowWinMat, { parent: hg, pos: [0, 2.0, 0], scale: [1.4, 1.1, 4.72] });
  });

  // Cruising Coastal Background Ferry
  const ferry = new pc.Entity('CoastalFerry');
  parent.addChild(ferry);
  const fHullMat = makeStandardMat({ color: 0x1e3a5f, roughness: 0.35, clearCoat: 0.6 });
  const fWhiteMat = makeStandardMat({ color: 0xf8fafc, roughness: 0.45 });
  const fFunnelMat = makeStandardMat({ color: 0xdc2626, roughness: 0.5 });
  const wakeMat = makeStandardMat({
    color: 0xe0f2fe,
    opacity: 0.5,
    blendType: pc.BLEND_NORMAL,
    depthWrite: false,
    useLighting: false,
    cull: pc.CULLFACE_NONE,
  });
  makeMeshEntity('FHull', unitBox, fHullMat, { parent: ferry, pos: [0, 1.1, 0], scale: [6.8, 3.2, 24] });
  makeMeshEntity('FDeck', unitBox, fWhiteMat, { parent: ferry, pos: [0, 4.0, -1.5], scale: [6.0, 2.8, 15] });
  makeMeshEntity('FBridge', unitBox, fWhiteMat, { parent: ferry, pos: [0, 6.2, -3.5], scale: [5.2, 2.1, 6.5] });
  makeMeshEntity('FWin', unitBox, glowWinMat, { parent: ferry, pos: [0, 4.2, -1.5], scale: [6.1, 0.8, 12] });
  makeMeshEntity('FFunnel', createCylinderMesh(device, 0.9, 1.1, 3.2, 10), fFunnelMat, { parent: ferry, pos: [0, 6.6, 2.8] });
  makeMeshEntity('FWake', createPlaneMesh(device, 11, 42, 1, 1), wakeMat, { parent: ferry, pos: [0, 0.25, -28] });
  world.ferry = ferry;

  // Sailboats in Hammerhavn bay
  const hullMat = makeStandardMat({ color: 0xf8fafc, roughness: 0.25, clearCoat: 0.9 });
  const sailMat = makeStandardMat({ color: 0xfffbeb, roughness: 0.65, cull: pc.CULLFACE_NONE });
  const mastMat = makeStandardMat({ color: 0x4e3628, roughness: 0.9 });
  const mastMesh = createCylinderMesh(device, 0.08, 0.08, 6.2, 6);
  const sailMesh = new pc.Mesh(device);
  sailMesh.setPositions([0, 1.1, 0, 0, 6.0, 0, 0, 1.3, 3.0]);
  sailMesh.setNormals([1, 0, 0, 1, 0, 0, 1, 0, 0]);
  sailMesh.setIndices([0, 1, 2]);
  sailMesh.update();

  const boatCoords = [[-95, -85], [-125, 42], [68, -114], [80, -112], [92, -135], [-55, -145]];
  boatCoords.forEach(([bx, bz], i) => {
    const g = new pc.Entity(`Sailboat_${i}`);
    g.setLocalPosition(bx, 0, bz);
    g.setLocalEulerAngles(0, i * 80, 0);
    parent.addChild(g);
    makeMeshEntity('Hull', unitBox, hullMat, { parent: g, pos: [0, 0.25, 0], scale: [2.0, 0.85, 5.4] });
    makeMeshEntity('Mast', mastMesh, mastMat, { parent: g, pos: [0, 3.2, 0] });
    makeMeshEntity('Sail', sailMesh, sailMat, { parent: g });
    world.boats.push({ entity: g, baseX: bx, baseZ: bz, baseYaw: i * 80, phase: i * 1.7 });
  });

  // Hammerodde Lighthouse with rotating HDR Beacon
  const lx = 190, lz = -260;
  const ly = getTerrainHeight(lx, lz);
  const lh = new pc.Entity('HammeroddeLighthouse');
  lh.setLocalPosition(lx, ly, lz);
  parent.addChild(lh);
  makeMeshEntity('LHTower', createCylinderMesh(device, 2.6, 3.6, 22, 14), fWhiteMat, { parent: lh, pos: [0, 11, 0] });
  makeMeshEntity('LHBand', createCylinderMesh(device, 2.85, 3.05, 3.8, 14), fFunnelMat, { parent: lh, pos: [0, 17, 0] });
  const lhLanternMat = makeStandardMat({ color: 0xfff3c4, emissive: 0xffd166, emissiveIntensity: 3.8 });
  makeMeshEntity('LHLantern', createCylinderMesh(device, 2.1, 2.1, 2.8, 12), lhLanternMat, { parent: lh, pos: [0, 22.8, 0] });
  makeMeshEntity('LHCap', createConeMesh(device, 3.0, 4.0, 14), makeStandardMat({ color: 0x1e293b, roughness: 0.35, metalness: 0.5 }), { parent: lh, pos: [0, 25.8, 0] });

  const beamGroup = new pc.Entity('LighthouseBeam');
  beamGroup.setLocalPosition(0, 22.8, 0);
  lh.addChild(beamGroup);
  const beamMat = makeStandardMat({
    color: 0xfff3b0,
    emissive: 0xfff3b0,
    emissiveIntensity: 1.4,
    opacity: 0.22,
    blendType: pc.BLEND_ADDITIVEALPHA,
    depthWrite: false,
    useLighting: false,
    cull: pc.CULLFACE_NONE,
  });
  const beamMesh = createConeMesh(device, 14, 120, 12);
  makeMeshEntity('Beam1', beamMesh, beamMat, { parent: beamGroup, pos: [0, 0, 60], rot: [90, 0, 0] });
  makeMeshEntity('Beam2', beamMesh, beamMat, { parent: beamGroup, pos: [0, 0, -60], rot: [-90, 0, 0] });
  world.lighthouseBeam = beamGroup;

  // Dannebrog Flag at Slotsbroen entrance
  const fx = 71, fz = -2.2;
  const fy = getTerrainHeight(fx, fz);
  makeMeshEntity('FlagPole', createCylinderMesh(device, 0.14, 0.2, 14, 8), makeStandardMat({ color: 0xf1f5f9, roughness: 0.3, metalness: 0.5 }), {
    parent, pos: [fx, fy + 7, fz],
  });
  const fc = document.createElement('canvas');
  fc.width = 128; fc.height = 96;
  const fctx = fc.getContext('2d');
  fctx.fillStyle = '#c8102e'; fctx.fillRect(0, 0, 128, 96);
  fctx.fillStyle = '#ffffff'; fctx.fillRect(36, 0, 16, 96); fctx.fillRect(0, 40, 128, 16);
  const flagTex = canvasToTexture(device, fc, { isColor: true, repeat: false });
  const flagMat = makeStandardMat({ color: 0xffffff, diffuseMap: flagTex, roughness: 0.6, cull: pc.CULLFACE_NONE });
  const flagEnt = makeMeshEntity('DannebrogFlag', createQuadMesh(device, 4.5, 3.2), flagMat, {
    parent, pos: [fx + 2.1, fy + 12.2, fz], rot: [0, 28, 0],
  });
  world.flagEnt = flagEnt;
}

// ============================================================================
// Wind-Sculpted Nordic Pines & Cliffside Scrub (Hardware GPU Instanced!)
// ============================================================================
function buildForestAndFlora(device, parent) {
  const trunkMesh = createCylinderMesh(device, 0.28, 0.56, 5.2, 6);
  const boughMesh = createRockMesh(device, 2.5, 0.24, 0.52, 6);

  const trunkMat = makeStandardMat({ color: 0x4a3325, roughness: 0.94 });
  const pineDark = makeStandardMat({ color: 0x1c3a1f, roughness: 0.88 });
  const pineMid = makeStandardMat({ color: 0x2a4f25, roughness: 0.86 });
  const goldLeaf = makeStandardMat({ color: 0x4f682b, roughness: 0.86 });

  const trees = [];
  for (let i = 0; i < 260; i++) {
    const x = 68 + hash2(i, 13.3) * 305;
    const z = -112 + hash2(i, 31.7) * 375;
    const y = getTerrainHeight(x, z);
    const onPath = x > 64 && x < 175 && Math.abs(z - 5.5 - Math.sin((x - 64) * 0.05) * 6) < 6;
    if (y > 16 && y < 78 && !onPath && Math.hypot(x - 70, z - 5) > 15) {
      trees.push({ x, y, z, s: 0.72 + hash2(i, 73.1) * 0.92 });
    }
  }

  if (trees.length > 0) {
    const trunks = createInstancedMeshPool(device, trunkMesh, trunkMat, trees.length, parent, { name: 'PineTrunks', castShadows: true });
    const l1 = createInstancedMeshPool(device, boughMesh, pineDark, trees.length, parent, { name: 'PineL1', castShadows: true });
    const l2 = createInstancedMeshPool(device, boughMesh, pineMid, trees.length, parent, { name: 'PineL2', castShadows: true });
    const l3 = createInstancedMeshPool(device, boughMesh, goldLeaf, trees.length, parent, { name: 'PineL3', castShadows: true });

    trees.forEach((p, idx) => {
      const tilt = (hash2(idx, 5.1) - 0.5) * 9;
      const ry = idx * 120;
      trunks.setInstanceTRS(idx, p.x, p.y + 2.2 * p.s, p.z, tilt, ry, -tilt, p.s, p.s, p.s);
      l1.setInstanceTRS(idx, p.x - 0.5 * p.s, p.y + 4.4 * p.s, p.z + 0.4 * p.s, tilt, ry, -tilt, p.s * 1.25, p.s * 0.95, p.s * 1.25);
      l2.setInstanceTRS(idx, p.x + 0.6 * p.s, p.y + 6.0 * p.s, p.z - 0.4 * p.s, tilt, ry, -tilt, p.s * 0.98, p.s * 0.9, p.s * 0.98);
      l3.setInstanceTRS(idx, p.x, p.y + 7.5 * p.s, p.z, tilt, ry, -tilt, p.s * 0.66, p.s * 0.8, p.s * 0.66);
    });
    trunks.upload(); l1.upload(); l2.upload(); l3.upload();
  }

  // Coastal heather shrubs around Hammershus plateau rim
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
    const shrubs = createInstancedMeshPool(device, boughMesh, goldLeaf, shrubList.length, parent, { name: 'CliffShrubs', castShadows: false });
    shrubList.forEach((sh, idx) => {
      shrubs.setInstanceTRS(idx, sh.x, sh.y + 0.35 * sh.s, sh.z, 0, idx * 80, 0, sh.s * 1.1, sh.s * 0.6, sh.s * 1.1);
    });
    shrubs.upload();
  }
}

// ============================================================================
// Volumetric Cloud Banks & Circling Baltic Seagulls
// ============================================================================
function buildVolumetricCloudsAndGulls(device, parent, world) {
  const cloudTex = createCloudSpriteTexture(device);
  const quadMesh = createQuadMesh(device, 1, 1);

  const cloudMat = makeStandardMat({
    color: 0xffe9cf,
    diffuseMap: cloudTex,
    opacityMap: cloudTex,
    opacity: 0.78,
    blendType: pc.BLEND_NORMAL,
    depthWrite: false,
    useLighting: false,
    cull: pc.CULLFACE_NONE,
  });
  world.cloudMat = cloudMat;

  for (let i = 0; i < 32; i++) {
    const g = new pc.Entity(`CloudBank_${i}`);
    const cx = (hash2(i, 1.1) - 0.45) * 1600;
    const cy = 205 + hash2(i, 2.2) * 125;
    const cz = (hash2(i, 3.3) - 0.5) * 1600;
    g.setLocalPosition(cx, cy, cz);
    parent.addChild(g);

    const puffs = [];
    const layers = 2 + (i % 2);
    for (let j = 0; j < layers; j++) {
      const sx = 95 + hash2(i, j * 3.1) * 100;
      const sy = 40 + hash2(i, j * 5.7) * 34;
      const sp = makeMeshEntity(`CloudPuff_${j}`, quadMesh, cloudMat, {
        parent: g,
        pos: [(j - 0.5) * 44, (hash2(j, i) - 0.5) * 12, (hash2(i, j) - 0.5) * 30],
        scale: [sx, sy, 1],
      });
      puffs.push(sp);
    }
    world.clouds.push({ entity: g, puffs, x: cx, y: cy, z: cz, speed: 1.4 + hash2(i, 4.4) * 2.4 });
  }

  // Circling Seagulls
  const gullMat = makeStandardMat({ color: 0xf8fafc, useLighting: false, cull: pc.CULLFACE_NONE });
  const wingMesh = createPlaneMesh(device, 1.5, 0.4, 1, 1);
  for (let i = 0; i < 14; i++) {
    const g = new pc.Entity(`Seagull_${i}`);
    parent.addChild(g);
    const lw = makeMeshEntity('LW', wingMesh, gullMat, { parent: g, pos: [-0.75, 0, 0] });
    const rw = makeMeshEntity('RW', wingMesh, gullMat, { parent: g, pos: [0.75, 0, 0] });
    world.seagulls.push({
      entity: g,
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
// Storm Rain Streaks (Instanced thin raindrops following focusPos!)
// ============================================================================
function buildRainSystem(device, parent, world) {
  const count = 320;
  const dropMesh = createBoxMesh(device, 0.08, 3.2, 0.08);
  const dropMat = makeStandardMat({
    color: 0xdbeafe,
    emissive: 0x93c5fd,
    emissiveIntensity: 0.4,
    opacity: 0.42,
    blendType: pc.BLEND_NORMAL,
    depthWrite: false,
    useLighting: false,
  });
  const pool = createInstancedMeshPool(device, dropMesh, dropMat, count, parent, {
    name: 'StormRain',
    dynamic: true,
    castShadows: false,
    receiveShadows: false,
  });
  const drops = [];
  for (let i = 0; i < count; i++) {
    drops.push({
      x: (Math.random() - 0.5) * 140,
      y: (Math.random() - 0.5) * 100,
      z: (Math.random() - 0.5) * 140,
    });
  }
  pool.entity.enabled = false;
  world.rainPool = pool;
  world.rainDrops = drops;
}

// ============================================================================
// Create Complete V6 PlayCanvas World
// ============================================================================
export function createWorld(app, cameraEntity) {
  const device = app.graphicsDevice;
  const root = new pc.Entity('WorldRoot');
  app.root.addChild(root);

  const world = {
    root,
    landGroup: null,
    sunEntity: null,
    sky: null,
    sea: null,
    sunFlare: null,
    sunFlareMat: null,
    godRays: [],
    clouds: [],
    cloudMat: null,
    seagulls: [],
    boats: [],
    ferry: null,
    lighthouseBeam: null,
    flagEnt: null,
    rainPool: null,
    rainDrops: [],
    weather: 'golden',
    envAtlasCache: {},
    lightningTimer: 0,
    lightningFlash: 0,
  };

  // Directional Sun Light with 2048px PCF3 shadows
  const sunEntity = new pc.Entity('SunLight');
  sunEntity.addComponent('light', {
    type: 'directional',
    color: WEATHER_PRESETS.golden.sunColor,
    intensity: WEATHER_PRESETS.golden.sunIntensity,
    castShadows: true,
    shadowResolution: 2048,
    shadowType: pc.SHADOW_PCF3,
    shadowDistance: 460,
    numCascades: 2,
    cascadeDistribution: 0.45,
    shadowBias: 0.22,
    normalOffsetBias: 0.05,
  });
  root.addChild(sunEntity);
  world.sunEntity = sunEntity;

  // Sky Dome & Baltic Sea
  world.sky = createSkyDome(device, root);
  world.sea = createBalticSea(device, root);

  // Anamorphic Sun Flare Billboard
  const flareTex = createSunFlareTexture(device);
  const flareMat = makeStandardMat({
    color: 0xffe4b5,
    emissive: 0xffe4b5,
    emissiveIntensity: 1.2,
    diffuseMap: flareTex,
    opacityMap: flareTex,
    opacity: 0.88,
    blendType: pc.BLEND_ADDITIVEALPHA,
    depthWrite: false,
    useLighting: false,
    useFog: false,
    cull: pc.CULLFACE_NONE,
  });
  const sunFlare = makeMeshEntity('SunFlare', createQuadMesh(device, 420, 260), flareMat, { parent: root });
  world.sunFlare = sunFlare;
  world.sunFlareMat = flareMat;

  // Landmass Group (hidden on Level 2 Folkemødet & Level 3 Boss)
  const landGroup = new pc.Entity('BornholmLand');
  root.addChild(landGroup);
  world.landGroup = landGroup;

  // Volumetric Sun God-Ray Shafts slanting over Hammershus (parented under landGroup!)
  const godRayTex = createGodRayTexture(device);
  const raySpots = [
    [-65, 130, -35, 140, 240],
    [12, 138, 18, 155, 250],
    [-125, 118, 45, 130, 220],
  ];
  raySpots.forEach(([rx, ry, rz, rw, rh], idx) => {
    const rMat = makeStandardMat({
      color: 0xffd9a0,
      emissive: 0xffd9a0,
      emissiveIntensity: 0.45,
      diffuseMap: godRayTex,
      opacityMap: godRayTex,
      opacity: 0.16,
      blendType: pc.BLEND_ADDITIVEALPHA,
      depthWrite: false,
      useLighting: false,
      cull: pc.CULLFACE_NONE,
    });
    const rEnt = makeMeshEntity(`GodRay_${idx}`, createQuadMesh(device, rw, rh), rMat, {
      parent: landGroup,
      pos: [rx, ry, rz],
      rot: [10, 37, -33],
    });
    world.godRays.push({ entity: rEnt, mat: rMat });
  });

  const { cliffPBR } = buildBornholmTerrain(device, landGroup);
  buildSeaStacksAndHammerhavn(device, landGroup, world, cliffPBR);
  buildForestAndFlora(device, landGroup);
  buildVolumetricCloudsAndGulls(device, root, world);
  buildRainSystem(device, root, world);

  const _sunDir = new pc.Vec3();

  world.applyWeather = (presetKey) => {
    const p = WEATHER_PRESETS[presetKey] || WEATHER_PRESETS.golden;
    world.weather = presetKey;

    // Position & aim directional sun light (local -Y shines toward origin!)
    sunEntity.setLocalPosition(p.sunPos.x, p.sunPos.y, p.sunPos.z);
    sunEntity.lookAt(0, 0, 0);
    sunEntity.rotateLocal(90, 0, 0);
    sunEntity.light.color = p.sunColor;
    sunEntity.light.intensity = p.sunIntensity;

    // Scene ambient, fog, exposure & cached procedural PMREM envAtlas
    app.scene.ambientLight = p.ambientColor;
    app.scene.fog.type = pc.FOG_EXP2;
    app.scene.fog.color = p.fogColor;
    app.scene.fog.density = p.fogDensity;
    app.scene.exposure = p.exposure;
    app.scene.skyboxIntensity = p.skyboxIntensity;

    if (!world.envAtlasCache[presetKey]) {
      world.envAtlasCache[presetKey] = buildProceduralEnvAtlas(device, p);
    }
    app.scene.envAtlas = world.envAtlasCache[presetKey];

    _sunDir.copy(p.sunPos).normalize();

    // Update Sky Dome shader uniforms
    world.sky.mat.setParameter('uTopColor', colorToArr(p.skyTop));
    world.sky.mat.setParameter('uMidColor', colorToArr(p.skyMid));
    world.sky.mat.setParameter('uHorizonColor', colorToArr(p.skyHorizon));
    world.sky.mat.setParameter('uSunDir', [_sunDir.x, _sunDir.y, _sunDir.z]);
    world.sky.mat.setParameter('uSunColor', colorToArr(p.sunColor));

    // Update Sun Flare & God-Rays
    sunFlare.setLocalPosition(_sunDir.x * 1450, _sunDir.y * 1450, _sunDir.z * 1450);
    flareMat.opacity = p.flareOpacity;
    flareMat.diffuse = p.sunColor;
    flareMat.emissive = p.sunColor;
    flareMat.update();

    world.godRays.forEach((gr) => {
      gr.mat.opacity = p.godRayOpacity * 0.72;
      gr.mat.diffuse = p.sunColor;
      gr.mat.emissive = p.sunColor;
      gr.mat.update();
      gr.entity.enabled = p.godRayOpacity > 0.01;
    });

    // Update Baltic Sea water shader uniforms
    world.sea.mat.setParameter('uSunDir', [_sunDir.x, _sunDir.y, _sunDir.z]);
    world.sea.mat.setParameter('uSunColor', colorToArr(p.waterSpec));
    world.sea.mat.setParameter('uDeepColor', colorToArr(p.waterDeep));
    world.sea.mat.setParameter('uShallowColor', colorToArr(p.waterShallow));
    world.sea.mat.setParameter('uSkyColor', colorToArr(p.skyMid));
    world.sea.mat.setParameter('uHorizonColor', colorToArr(p.skyHorizon));
    world.sea.mat.setParameter('uFogColor', colorToArr(p.fogColor));
    world.sea.mat.setParameter('uFogDensity', p.fogDensity);
    world.sea.mat.setParameter('uWaveScale', presetKey === 'storm' ? 1.85 : 1.0);

    // Cloud tint & Storm Rain toggle
    world.cloudMat.diffuse = p.cloudTint;
    world.cloudMat.update();
    if (world.rainPool) world.rainPool.entity.enabled = p.rain;
  };

  world.update = (elapsed, rawDt, focusPos) => {
    world.sea.mat.setParameter('uTime', elapsed);

    const camPos = cameraEntity.getPosition();

    // Keep sun flare facing camera
    if (sunFlare.enabled) {
      sunFlare.lookAt(camPos);
      sunFlare.rotateLocal(0, 180, 0);
    }

    // Drift volumetric clouds & face billboards toward camera
    const cloudSpeedMult = world.weather === 'storm' ? 2.5 : 1.0;
    for (const c of world.clouds) {
      c.x += c.speed * rawDt * cloudSpeedMult;
      if (c.x > 840) c.x = -840;
      c.entity.setLocalPosition(c.x, c.y, c.z);
      for (const sp of c.puffs) {
        sp.lookAt(camPos);
        sp.rotateLocal(0, 180, 0);
      }
    }

    // Circling seagulls
    for (const g of world.seagulls) {
      g.angle += g.speed * rawDt;
      g.entity.setLocalPosition(
        Math.cos(g.angle) * g.radius,
        g.height + Math.sin(elapsed * 1.4 + g.flapOffset) * 2.8,
        Math.sin(g.angle) * g.radius
      );
      g.entity.setLocalEulerAngles(0, -g.angle * (180 / Math.PI), 0);
      const flap = Math.sin(elapsed * 7.2 + g.flapOffset) * 27;
      g.lw.setLocalEulerAngles(0, 0, flap);
      g.rw.setLocalEulerAngles(0, 0, -flap);
    }

    // Bobbing sailboats
    if (world.landGroup.enabled) {
      for (const b of world.boats) {
        b.entity.setLocalPosition(b.baseX, Math.sin(elapsed * 1.7 + b.phase) * 0.25, b.baseZ);
        b.entity.setLocalEulerAngles(
          Math.cos(elapsed * 1.1 + b.phase) * 2.4,
          b.baseYaw,
          Math.sin(elapsed * 1.3 + b.phase) * 3.5
        );
      }

      if (world.ferry) {
        const fAngle = elapsed * 0.045;
        const fx = -210 + Math.cos(fAngle) * 140;
        const fz = -90 + Math.sin(fAngle) * 230;
        const dx = -Math.sin(fAngle) * 140;
        const dz = Math.cos(fAngle) * 230;
        world.ferry.setLocalPosition(fx, Math.sin(elapsed * 1.4) * 0.28, fz);
        world.ferry.setLocalEulerAngles(0, Math.atan2(dx, dz) * (180 / Math.PI), 0);
      }

      if (world.lighthouseBeam) {
        world.lighthouseBeam.rotateLocal(0, rawDt * 75, 0);
      }

      if (world.flagEnt) {
        world.flagEnt.setLocalEulerAngles(0, 28 + Math.sin(elapsed * 6.5) * 12, 0);
      }
    }

    // Storm rain & lightning flashes
    if (world.rainPool && world.rainPool.entity.enabled) {
      const fx = focusPos.x, fy = focusPos.y, fz = focusPos.z;
      for (let i = 0; i < world.rainDrops.length; i++) {
        const d = world.rainDrops[i];
        d.y -= 130 * rawDt;
        if (d.y < -50) d.y += 100;
        world.rainPool.setInstanceTRS(i, fx + d.x, fy + d.y, fz + d.z, 0, 0, 8, 1, 1, 1);
      }
      world.rainPool.upload();

      world.lightningTimer -= rawDt;
      if (world.lightningTimer <= 0) {
        world.lightningTimer = 4.2 + Math.random() * 6.5;
        world.lightningFlash = 1.0;
      }
      if (world.lightningFlash > 0) {
        world.lightningFlash = Math.max(0, world.lightningFlash - rawDt * 5.2);
        sunEntity.light.intensity = WEATHER_PRESETS.storm.sunIntensity + world.lightningFlash * 5.2;
      }
    }
  };

  world.applyWeather('golden');
  return world;
}
