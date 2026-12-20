import * as THREE from 'three';
import { RGBELoader } from 'three/addons/loaders/RGBELoader.js';
import { Reflector } from 'three/addons/objects/Reflector.js';
import {
  loadPBRSet, preloadPBR, getPBRSet, PBR_ROOT, HDR_ROOT,
  createGraniteCliffTexture, createSunFlareTexture, createGodRayTexture, createCloudSpriteTexture,
} from './pbr.js?v=25';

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

  // Rugged faceted Bornholm cliff ribs & shelves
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

  // 3. Deep atmospheric ravine under Slotsbroen (wide enough to fly UNDER the arches!)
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

  // Approach ridge meeting the east end of Slotsbroen cleanly
  const approachMask = Math.exp(-Math.pow((x - 76) / 14, 2) - Math.pow((z - 6) / 14, 2));
  h = h * (1 - approachMask * 0.75) + 69.2 * (approachMask * 0.75);

  if (h < 1.6) {
    h = h - (1.6 - h) * 3.2;
  }

  return Math.max(-16, h);
}

// ============================================================================
// Cinematic HDR Weather & Lighting Presets (toneMappingExposure tuned per preset)
// ============================================================================
export const WEATHER_PRESETS = {
  golden: {
    sunPos: new THREE.Vector3(-480, 148, -210),
    sunColor: new THREE.Color(0xffe0b5),
    sunIntensity: 3.6,
    hemiSky: new THREE.Color(0xb8dcff),
    hemiGround: new THREE.Color(0x5a6450),
    hemiIntensity: 1.18,
    skyTop: new THREE.Color(0x133e7a),
    skyMid: new THREE.Color(0x5c96cc),
    skyHorizon: new THREE.Color(0xf6d3ae),
    fogColor: new THREE.Color(0xdccbb8),
    fogDensity: 0.00056,
    waterDeep: new THREE.Color(0x07263d),
    waterShallow: new THREE.Color(0x18748a),
    waterSpec: new THREE.Color(0xffe2b0),
    cloudTint: new THREE.Color(0xfff1de),
    flareOpacity: 0.9,
    godRayOpacity: 0.22,
    exposure: 1.12,
    rain: false,
  },
  sunset: {
    sunPos: new THREE.Vector3(-560, 74, -175),
    sunColor: new THREE.Color(0xff9c5b),
    sunIntensity: 3.7,
    hemiSky: new THREE.Color(0x9ab2d9),
    hemiGround: new THREE.Color(0x4b4039),
    hemiIntensity: 1.05,
    skyTop: new THREE.Color(0x132247),
    skyMid: new THREE.Color(0x52658c),
    skyHorizon: new THREE.Color(0xf59d62),
    fogColor: new THREE.Color(0xc99375),
    fogDensity: 0.00064,
    waterDeep: new THREE.Color(0x091c33),
    waterShallow: new THREE.Color(0x28546e),
    waterSpec: new THREE.Color(0xffb56b),
    cloudTint: new THREE.Color(0xffbfa0),
    flareOpacity: 0.95,
    godRayOpacity: 0.28,
    exposure: 1.10,
    rain: false,
  },
  storm: {
    sunPos: new THREE.Vector3(-260, 230, -180),
    sunColor: new THREE.Color(0xc4d6eb),
    sunIntensity: 1.75,
    hemiSky: new THREE.Color(0x7389a1),
    hemiGround: new THREE.Color(0x2c3632),
    hemiIntensity: 1.08,
    skyTop: new THREE.Color(0x111c2b),
    skyMid: new THREE.Color(0x3a4a5e),
    skyHorizon: new THREE.Color(0x708396),
    fogColor: new THREE.Color(0x5f7285),
    fogDensity: 0.00088,
    waterDeep: new THREE.Color(0x061926),
    waterShallow: new THREE.Color(0x183f52),
    waterSpec: new THREE.Color(0xe2f0ff),
    cloudTint: new THREE.Color(0x63758a),
    flareOpacity: 0.08,
    godRayOpacity: 0.0,
    exposure: 1.06,
    rain: true,
  },
};

// ============================================================================
// Atmospheric Rayleigh/Mie Sky Dome Shader (visual sky behind the HDRI bg)
// ============================================================================
function createSkyDomeMesh(radius = 2050, presetKey = 'golden') {
  const p = WEATHER_PRESETS[presetKey];
  const geo = new THREE.SphereGeometry(radius, 36, 24);
  const uniforms = {
    uTopColor: { value: p.skyTop.clone() },
    uMidColor: { value: p.skyMid.clone() },
    uHorizonColor: { value: p.skyHorizon.clone() },
    uSunDir: { value: p.sunPos.clone().normalize() },
    uSunColor: { value: p.sunColor.clone() },
  };
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms,
    vertexShader: `
      varying vec3 vWorldDir;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldDir = normalize(position);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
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
          float cirrus = smoothstep(0.54, 0.88, c1 * 0.68 + c2 * 0.32) * smoothstep(0.03, 0.22, dir.y) * (1.0 - smoothstep(0.55, 0.95, dir.y));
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
  return { mesh: new THREE.Mesh(geo, mat), uniforms };
}

// ============================================================================
// Real PBR Triplanar Terrain (terrain on flats, granite on steep cliffs)
// ============================================================================
function buildTriplanarTerrain(scene, textures) {
  const size = 1200;
  const segs = 230;
  const geo = new THREE.PlaneGeometry(size, size, segs, segs);
  geo.rotateX(-Math.PI / 2);
  geo.translate(90, 0, 10);

  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    pos.setY(i, getTerrainHeight(pos.getX(i), pos.getZ(i)));
  }
  geo.computeVertexNormals();

  const cliff = textures.cliff || getPBRSet('granite') || null;
  const ground = textures.ground || getPBRSet('terrain') || null;
  const hasPBR = !!cliff && !!ground;

  const baseMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.86,
    metalness: 0.05,
    envMapIntensity: 0.75,
  });

  // Inject world-space triplanar projection + real PBR maps via onBeforeCompile
  baseMat.onBeforeCompile = (shader) => {
    const uCliffMap = cliff ? cliff.map : null;
    const uGroundMap = ground ? ground.map : null;

    if (uCliffMap) shader.uniforms.uCliffMap = { value: uCliffMap };
    if (uGroundMap) shader.uniforms.uGroundMap = { value: uGroundMap };

    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
         varying vec3 vTriWorldPos;
         varying vec3 vTriWorldNormal;`
      )
      .replace(
        '#include <worldpos_vertex>',
        `#include <worldpos_vertex>
         vec4 triWp = modelMatrix * vec4(transformed, 1.0);
         vTriWorldPos = triWp.xyz;
         vTriWorldNormal = normalize(mat3(modelMatrix) * objectNormal);`
      );

    const texDecl = hasPBR
      ? `uniform sampler2D uCliffMap;\nuniform sampler2D uGroundMap;\n`
      : '';
    const texSample = hasPBR
      ? `
         vec3 cliffX = texture2D(uCliffMap, vTriWorldPos.zy * 0.034).rgb;
         vec3 cliffY = texture2D(uCliffMap, vTriWorldPos.xz * 0.034).rgb;
         vec3 cliffZ = texture2D(uCliffMap, vTriWorldPos.xy * 0.034).rgb;
         vec3 cliffCol = cliffX * triW.x + cliffY * triW.y + cliffZ * triW.z;
         vec3 gX = texture2D(uGroundMap, vTriWorldPos.zy * 0.022).rgb;
         vec3 gY = texture2D(uGroundMap, vTriWorldPos.xz * 0.022).rgb;
         vec3 gZ = texture2D(uGroundMap, vTriWorldPos.xy * 0.022).rgb;
         vec3 groundCol = gX * triW.x + gY * triW.y + gZ * triW.z;`
      : `
         vec3 cliffCol = vec3(0.62, 0.56, 0.48);
         vec3 groundCol = vec3(0.42, 0.5, 0.34);`;

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
         ${texDecl}
         varying vec3 vTriWorldPos;
         varying vec3 vTriWorldNormal;`
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
         vec3 wN = abs(normalize(vTriWorldNormal));
         vec3 triW = pow(wN, vec3(4.0));
         triW /= max(0.0001, triW.x + triW.y + triW.z);
         float rockScale = 0.034;
         float groundScale = 0.022;
         ${texSample}
         // Blend ground on flat slopes vs fractured granite on steep cliff slopes
         float slopeRock = smoothstep(0.80, 0.56, vTriWorldNormal.y);
         float pathDist = abs(vTriWorldPos.z - 5.5 - sin((vTriWorldPos.x - 64.0) * 0.05) * 6.0);
         float onPath = step(64.0, vTriWorldPos.x) * step(vTriWorldPos.x, 175.0) * (1.0 - smoothstep(2.2, 4.2, pathDist)) * smoothstep(38.0, 50.0, vTriWorldPos.y);
         vec3 landCol = mix(groundCol, cliffCol, slopeRock);
         landCol = mix(landCol, vec3(0.56, 0.51, 0.42), onPath * 0.78);
         float wetBand = 1.0 - smoothstep(0.6, 5.2, vTriWorldPos.y);
         landCol = mix(landCol, cliffCol * 0.45, wetBand);
         diffuseColor.rgb *= landCol;`
      )
      .replace(
        '#include <roughnessmap_fragment>',
        `#include <roughnessmap_fragment>
         float wetRough = 1.0 - smoothstep(0.4, 4.8, vTriWorldPos.y);
         roughnessFactor = mix(roughnessFactor, 0.24, wetRough);`
      );
  };

  const mesh = new THREE.Mesh(geo, baseMat);
  mesh.receiveShadow = true;
  mesh.castShadow = true;
  scene.add(mesh);
  return mesh;
}

// ============================================================================
// Next-Gen Baltic Sea: Gerstner swell + foam + GGX glitter + Fresnel HDRI +
// optional real-time planar Reflector (Desktop ULTRA)
// ============================================================================
function createBalticSea(scene, world) {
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
      data[idx] = norm; data[idx + 1] = norm; data[idx + 2] = norm; data[idx + 3] = 255;
    }
  }
  const heightTex = new THREE.DataTexture(data, texSize, texSize, THREE.RGBAFormat);
  heightTex.magFilter = THREE.LinearFilter;
  heightTex.minFilter = THREE.LinearFilter;
  heightTex.needsUpdate = true;

  const geo = new THREE.PlaneGeometry(4000, 4000, 120, 120);
  geo.rotateX(-Math.PI / 2);

  const uniforms = {
    uTime: { value: 0 },
    uWaveScale: { value: 1.0 },
    uSunDir: { value: WEATHER_PRESETS.golden.sunPos.clone().normalize() },
    uSunColor: { value: WEATHER_PRESETS.golden.waterSpec.clone() },
    uDeepColor: { value: WEATHER_PRESETS.golden.waterDeep.clone() },
    uShallowColor: { value: WEATHER_PRESETS.golden.waterShallow.clone() },
    uSkyColor: { value: WEATHER_PRESETS.golden.skyMid.clone() },
    uHorizonColor: { value: WEATHER_PRESETS.golden.skyHorizon.clone() },
    uFogColor: { value: WEATHER_PRESETS.golden.fogColor.clone() },
    uFogDensity: { value: WEATHER_PRESETS.golden.fogDensity },
    uHeightMap: { value: heightTex },
    uEnvMap: { value: null },
    uReflectionMap: { value: null },
    uUseReflector: { value: 0.0 },
    uFoamColor: { value: new THREE.Color(0x95faff) },
  };

  const mat = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: `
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
        vec4 wp = modelMatrix * vec4(position, 1.0);
        float h = wave(wp.xz, uTime);
        wp.y += h;
        vWorldPos = wp.xyz;
        vWaveH = h;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform float uWaveScale;
      uniform vec3 uSunDir;
      uniform vec3 uSunColor;
      uniform vec3 uDeepColor;
      uniform vec3 uShallowColor;
      uniform vec3 uSkyColor;
      uniform vec3 uHorizonColor;
      uniform vec3 uFogColor;
      uniform float uFogDensity;
      uniform sampler2D uHeightMap;
      uniform sampler2D uEnvMap;
      uniform sampler2D uReflectionMap;
      uniform float uUseReflector;
      uniform vec3 uFoamColor;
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
        float dist = length(cameraPosition - vWorldPos);
        float detailFade = 1.0 / (1.0 + dist * 0.0022);
        float microH = 0.0;
        vec3 N = waveNormalAndFoam(p, uTime, detailFade, microH);
        vec3 V = normalize(cameraPosition - vWorldPos);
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

        // Fresnel HDRI sky reflection
        vec3 R = reflect(-V, N);
        vec3 envRefl = mix(uHorizonColor * 1.05, uSkyColor, smoothstep(0.0, 0.48, max(R.y, 0.0)));
        #ifdef USE_ENVMAP
          if (uEnvMap != null) {
            vec3 envSample = texture2D(uEnvMap, R.xz).rgb;
            envRefl = mix(envRefl, envSample, 0.5);
          }
        #endif
        float ndv = max(dot(N, V), 0.0);
        float fresnel = 0.02 + 0.98 * pow(1.0 - ndv, 5.0);
        vec3 col = mix(baseCol, envRefl, clamp(fresnel * 0.92, 0.04, 0.94));

        // Real-time planar reflector (cliffs, jets) layered on top
        if (uUseReflector > 0.5 && uReflectionMap != null) {
          vec3 reflUV = vec3(R.x * 0.5 + 0.5, R.z * 0.5 + 0.5, 1.0);
          vec3 planarRefl = texture2D(uReflectionMap, reflUV.xy).rgb;
          col = mix(col, planarRefl, fresnel * uUseReflector * 0.5);
        }

        // GGX microfacet sparkling sun glitter
        vec3 H = normalize(L + V);
        float ndh = max(dot(N, H), 0.0);
        float alpha = mix(0.032, 0.095, 1.0 - detailFade);
        float a2 = alpha * alpha;
        float denom = ndh * ndh * (a2 - 1.0) + 1.0;
        float ggx = a2 / (3.14159 * denom * denom + 0.0001);
        col += uSunColor * min(ggx * 0.14, 4.2) * max(dot(N, L), 0.0);
        col += uSunColor * pow(ndh, 36.0) * 0.24;

        // Depth-based shoreline whitewater foam
        float shoreWave = sin(terrainH * 3.0 - uTime * 3.0 + microH * 4.5);
        float foamEdge = smoothstep(-0.95, 0.42, terrainH) * (1.0 - smoothstep(0.5, 2.0, terrainH)) * edgeFade;
        float foam = smoothstep(0.14, 0.72, foamEdge + shoreWave * 0.26 * foamEdge);
        float crestFoam = smoothstep(0.75, 1.25, vWaveH + microH * 0.8) * 0.26 * detailFade;
        col = mix(col, uFoamColor, clamp(foam * 0.86 + crestFoam, 0.0, 0.92));

        float fogFactor = 1.0 - exp(-pow(dist * uFogDensity, 2.0));
        col = mix(col, uFogColor, clamp(fogFactor, 0.0, 1.0));

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });

  const mesh = new THREE.Mesh(geo, mat);
  scene.add(mesh);

  // Real-time planar Reflector for Desktop ULTRA (reflects cliffs & low jets)
  let reflector = null;
  world.useReflector = false;
  try {
    const { Reflector } = require('three/addons/objects/Reflector.js');
    reflector = new Reflector(geo, {
      clipBias: 0.003,
      textureWidth: 1024,
      textureHeight: 1024,
      color: 0x7490b8,
    });
    reflector.rotation.x = -Math.PI / 2;
    reflector.position.y = 0.05;
    scene.add(reflector);
    world.useReflector = true;
    world.reflector = reflector;
    uniforms.uUseReflector.value = 1.0;
    uniforms.uReflectionMap.value = reflector.getRenderTarget().texture;
  } catch (e) {
    console.warn('[v6] Reflector unavailable, falling back to HDRI reflections:', e.message);
  }

  return { mesh, uniforms, reflector };
}

// ============================================================================
// Volumetric 3D Cloud Deck (altitude-banded 260m–440m)
// ============================================================================
function buildVolumetricCloudsAndGulls(scene, world) {
  const cloudTex = createCloudSpriteTexture();
  const p = WEATHER_PRESETS[world.weather];
  const layerCount = 5;
  const layers = [];
  const yBands = [260, 300, 340, 380, 440];
  for (let li = 0; li < layerCount; li++) {
    const g = new THREE.Group();
    const count = 8;
    for (let i = 0; i < count; i++) {
      const idx = li * count + i;
      const mat = new THREE.SpriteMaterial({
        map: cloudTex,
        color: p.cloudTint.clone(),
        transparent: true,
        opacity: 0.55 + (idx % 3) * 0.12,
        depthWrite: false,
      });
      const sp = new THREE.Sprite(mat);
      const sx = 140 + (idx % 7) * 60;
      const sy = 70 + (idx % 5) * 50;
      sp.scale.set(sx, sy, 1);
      sp.position.set(
        ((idx * 37) % 1800) - 900,
        yBands[li] + ((idx * 13) % 60) - 30,
        ((idx * 91) % 1800) - 900
      );
      g.add(sp);
      world.cloudSprites.push(sp);
    }
    g.position.set(0, yBands[li], 0);
    scene.add(g);
    layers.push({ group: g, speed: 1.0 + li * 0.4, y: yBands[li] });
    world.clouds.push({ group: g, speed: 1.0 + li * 0.4 });
  }
  world.cloudLayers = layers;

  const gullMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc, side: THREE.DoubleSide });
  const wingGeo = new THREE.PlaneGeometry(1.5, 0.4);
  for (let i = 0; i < 14; i++) {
    const g = new THREE.Group();
    const lw = new THREE.Mesh(wingGeo, gullMat);
    lw.position.x = -0.75;
    const rw = new THREE.Mesh(wingGeo, gullMat);
    rw.position.x = 0.75;
    g.add(lw, rw);
    scene.add(g);
    world.seagulls.push({
      group: g, lw, rw,
      radius: 44 + i * 8, angle: i * 0.65,
      speed: 0.21 + (i % 3) * 0.08, height: 94 + (i % 4) * 12, flapOffset: i * 1.4,
    });
  }
}

// ============================================================================
// Build Complete V6 World (async: loads HDR -> PMREM env)
// textures: optional {cliff: PBRSet, ground: PBRSet} for triplanar terrain
// ============================================================================
export async function createWorld(scene, renderer, textures = null) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();
  const envScene = new THREE.Scene();
  const envSky = createSkyDomeMesh(100, 'golden');
  envScene.add(envSky.mesh);
  const envSea = new THREE.Mesh(
    new THREE.SphereGeometry(95, 16, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: 0x06253c, side: THREE.BackSide })
  );
  envScene.add(envSea);
  let currentEnvRT = null;

  const world = {
    sunLight: null,
    hemiLight: null,
    sky: null,
    sea: null,
    sunFlare: null,
    godRays: [],
    clouds: [],
    cloudSprites: [],
    cloudLayers: null,
    seagulls: [],
    boats: [],
    ferry: null,
    lighthouseBeam: null,
    flagMesh: null,
    flagGeo: null,
    rainSystem: null,
    weather: 'golden',
    useReflector: false,
    reflector: null,
    landGroup: null,
    applyWeather: null,
    update: null,
  };

  const hemiLight = new THREE.HemisphereLight(0xbce2ff, 0x454f3c, 0.82);
  scene.add(hemiLight);
  world.hemiLight = hemiLight;

  const sunLight = new THREE.DirectionalLight(0xffd299, 3.4);
  sunLight.position.copy(WEATHER_PRESETS.golden.sunPos);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(2048, 2048);
  sunLight.shadow.camera.near = 120;
  sunLight.shadow.camera.far = 1040;
  const dShadow = 135;
  sunLight.shadow.camera.left = -dShadow;
  sunLight.shadow.camera.right = dShadow;
  sunLight.shadow.camera.top = dShadow;
  sunLight.shadow.camera.bottom = -dShadow;
  sunLight.shadow.bias = -0.00038;
  sunLight.shadow.normalBias = 0.04;
  scene.add(sunLight);
  world.sunLight = sunLight;

  world.sky = createSkyDomeMesh(2050, 'golden');
  scene.add(world.sky.mesh);

  const flareMat = new THREE.SpriteMaterial({
    map: createSunFlareTexture(),
    color: 0xffe4b5,
    transparent: true,
    opacity: 0.95,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
  });
  const sunFlare = new THREE.Sprite(flareMat);
  sunFlare.scale.set(460, 280, 1);
  scene.add(sunFlare);
  world.sunFlare = sunFlare;

  const godRayTex = createGodRayTexture();
  const raySpots = [
    [-65, 130, -35, 140, 240],
    [12, 138, 18, 155, 250],
    [-125, 118, 45, 130, 220],
  ];
  raySpots.forEach(([rx, ry, rz, rw, rh]) => {
    const rMat = new THREE.MeshBasicMaterial({
      map: godRayTex, color: 0xffd9a0, transparent: true, opacity: 0.24,
      blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide,
    });
    const rMesh = new THREE.Mesh(new THREE.PlaneGeometry(rw, rh), rMat);
    rMesh.position.set(rx, ry, rz);
    rMesh.rotation.set(0.18, 0.65, -0.58);
    scene.add(rMesh);
    world.godRays.push(rMesh);
  });

  const seaRes = createBalticSea(scene, world);
  scene.add(seaRes.mesh);
  world.sea = { mesh: seaRes.mesh, uniforms: seaRes.uniforms, reflector: seaRes.reflector };
  world.reflector = seaRes.reflector;
  world.useReflector = seaRes.useReflector;

  const landGroup = new THREE.Group();
  scene.add(landGroup);
  world.landGroup = landGroup;

  function rebuildEnvMap(presetKey) {
    const p = WEATHER_PRESETS[presetKey];
    envSky.uniforms.uTopColor.value.copy(p.skyTop);
    envSky.uniforms.uMidColor.value.copy(p.skyMid);
    envSky.uniforms.uHorizonColor.value.copy(p.skyHorizon);
    envSky.uniforms.uSunDir.value.copy(p.sunPos).normalize();
    envSky.uniforms.uSunColor.value.copy(p.sunColor);
    envSea.material.color.copy(p.waterDeep);
    if (currentEnvRT) {
      currentEnvRT.dispose();
      pmrem.disposeRenderTarget(currentEnvRT);
    }
    currentEnvRT = pmrem.fromScene(envScene, 0.035);
    scene.environment = currentEnvRT.texture;
    scene.background = currentEnvRT.texture;
    world.sea.uniforms.uEnvMap.value = currentEnvRT.texture;
    if (world.sea.uniforms.uSkyColor) world.sea.uniforms.uSkyColor.value.copy(p.skyMid);
    if (world.sea.uniforms.uHorizonColor) world.sea.uniforms.uHorizonColor.value.copy(p.skyHorizon);
    if (world.sea.uniforms.uFogColor) world.sea.uniforms.uFogColor.value.copy(p.fogColor);
    if (world.sea.uniforms.uFogDensity) world.sea.uniforms.uFogDensity.value = p.fogDensity;
    if (world.sea.uniforms.uDeepColor) world.sea.uniforms.uDeepColor.value.copy(p.waterDeep);
    if (world.sea.uniforms.uShallowColor) world.sea.uniforms.uShallowColor.value.copy(p.waterShallow);
    if (world.sea.uniforms.uSunColor) world.sea.uniforms.uSunColor.value.copy(p.waterSpec);
    if (world.sea.uniforms.uSunDir) world.sea.uniforms.uSunDir.value.copy(p.sunPos.clone().normalize());
    world.cloudSprites.forEach((sp) => sp.material.color.copy(p.cloudTint));
    renderer.toneMappingExposure = p.exposure;
  }

  world.applyWeather = async (presetKey) => {
    const p = WEATHER_PRESETS[presetKey] || WEATHER_PRESETS.golden;
    world.weather = presetKey;
    envSky.uniforms.uTopColor.value.copy(p.skyTop);
    envSky.uniforms.uMidColor.value.copy(p.skyMid);
    envSky.uniforms.uHorizonColor.value.copy(p.skyHorizon);
    envSky.uniforms.uSunDir.value.copy(p.sunPos).normalize();
    envSky.uniforms.uSunColor.value.copy(p.sunColor);

    sunLight.position.copy(p.sunPos);
    sunLight.color.copy(p.sunColor);
    sunLight.intensity = p.sunIntensity;

    hemiLight.color.copy(p.hemiSky);
    hemiLight.groundColor.copy(p.hemiGround);
    hemiLight.intensity = p.hemiIntensity;

    const sunDir = p.sunPos.clone().normalize();
    sunFlare.position.copy(sunDir).multiplyScalar(1450);
    sunFlare.material.opacity = p.flareOpacity;
    sunFlare.material.color.copy(p.sunColor);

    world.godRays.forEach((gr) => {
      gr.material.opacity = p.godRayOpacity;
      gr.material.color.copy(p.sunColor);
    });

    scene.fog = new THREE.FogExp2(p.fogColor.getHex(), p.fogDensity);

    world.sea.uniforms.uSunDir.value.copy(sunDir);
    world.sea.uniforms.uWaveScale.value = presetKey === 'storm' ? 1.85 : 1.0;

    if (world.rainSystem) world.rainSystem.visible = p.rain;

    renderer.toneMappingExposure = p.exposure;

    // Load real HDRI -> PMREM environment
    try {
      const hdrUrl = HDR_ROOT + presetKey + '.hdr';
      const hdr = await new Promise((resolve, reject) => {
        new RGBELoader().load(hdr, resolve, undefined, reject);
      });
      hdr.mapping = THREE.EquirectangularReflectionMapping;
      envScene.background = hdr;
      envScene.environment = hdr;
      if (currentEnvRT) {
        currentEnvRT.dispose();
        pmrem.disposeRenderTarget(currentEnvRT);
      }
      currentEnvRT = pmrem.fromScene(envScene, 0.035);
      scene.environment = currentEnvRT.texture;
      scene.background = currentEnvRT.texture;
      world.sea.uniforms.uEnvMap.value = currentEnvRT.texture;
    } catch (e) {
      console.warn('[v6] HDRI load failed for ' + presetKey + ', using procedural env:', e.message);
      rebuildEnvMap(presetKey);
    }
  };

  world.update = (elapsed, rawDt, focusPos) => {
    world.sea.uniforms.uTime.value = elapsed;
    for (const c of world.clouds) {
      c.group.position.x += c.speed * rawDt * (world.weather === 'storm' ? 2.5 : 1.0);
      if (c.group.position.x > 840) c.group.position.x = -840;
    }
    for (const layer of (world.cloudLayers || [])) {
      layer.group.position.x += layer.speed * rawDt * 0.6 * (world.weather === 'storm' ? 2.0 : 1.0);
      if (layer.group.position.x > 900) layer.group.position.x = -900;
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
    if (world.ferry) {
      const fAngle = elapsed * 0.045;
      const fx = -210 + Math.cos(fAngle) * 140;
      const fz = -90 + Math.sin(fAngle) * 230;
      const dx = -Math.sin(fAngle) * 140;
      const dz = Math.cos(fAngle) * 230;
      world.ferry.position.set(fx, Math.sin(elapsed * 1.4) * 0.28, fz);
      world.ferry.rotation.y = Math.atan2(dx, dz);
    }
    if (world.lighthouseBeam) {
      world.lighthouseBeam.rotation.y += rawDt * 1.3;
    }
    if (world.flagGeo) {
      const pos = world.flagGeo.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const fx = pos.getX(i);
        pos.setZ(i, Math.sin(fx * 1.9 - elapsed * 8.5) * (fx * 0.15));
      }
      pos.needsUpdate = true;
    }
    if (world.rainSystem && world.rainSystem.visible) {
      world.rainSystem.position.set(focusPos.x, focusPos.y, focusPos.z);
      const rPos = world.rainSystem.geometry.attributes.position;
      for (let i = 0; i < rPos.count; i++) {
        let ry = rPos.getY(i) - 140 * rawDt;
        if (ry < -55) ry += 120;
        rPos.setY(i, ry);
      }
      rPos.needsUpdate = true;
      world.lightningTimer -= rawDt;
      if (world.lightningTimer <= 0) {
        world.lightningTimer = 4.2 + Math.random() * 6.5;
        world.lightningFlash = 1.0;
      }
      if (world.lightningFlash > 0) {
        world.lightningFlash = Math.max(0, world.lightningFlash - rawDt * 5.2);
        sunLight.intensity = WEATHER_PRESETS.storm.sunIntensity + world.lightningFlash * 6.5;
      }
    }
  };

  await world.applyWeather('golden');

  // Build land (triplanar terrain uses real PBR textures when preloaded)
  buildTriplanarTerrain(landGroup, textures);
  buildSeaStacksAndHammerhavn(landGroup, world);
  buildForestAndFlora(landGroup);
  buildVolumetricCloudsAndGulls(scene, world);
  buildRainSystem(scene, world);

  return world;
}

// ============================================================================
// Sea Stacks, Hammerhavn Village, Ferry & Lighthouse (unchanged from v5)
// ============================================================================
function buildSeaStacksAndHammerhavn(scene, world) {
  const granite = getPBRSet('granite') || null;
  const rockMat = granite
    ? new THREE.MeshStandardMaterial({
        map: granite.map,
        normalMap: granite.normalMap,
        normalScale: new THREE.Vector2(1.8, 1.8),
        roughness: 0.48,
        metalness: 0.08,
        envMapIntensity: 0.95,
      })
    : (() => {
        const tex = createGraniteCliffTexture();
        return new THREE.MeshStandardMaterial({
          map: tex.map, normalMap: tex.normalMap,
          normalScale: new THREE.Vector2(1.8, 1.8),
          roughness: 0.48, metalness: 0.08, envMapIntensity: 0.95,
        });
      })();

  const stackGeo = new THREE.IcosahedronGeometry(1, 2);
  const sp = stackGeo.attributes.position;
  for (let i = 0; i < sp.count; i++) {
    const x = sp.getX(i), y = sp.getY(i), z = sp.getZ(i);
    const jag = 1 + 0.28 * Math.sin(x * 3.4 + z * 2.9) * Math.cos(y * 2.8);
    sp.setXYZ(i, x * jag, y * jag, z * jag);
  }
  stackGeo.computeVertexNormals();

  const seaStacks = [
    [-78, 8, -42, 11, 21, 9], [-92, 4, -56, 7, 13, 8], [-68, 5, 38, 9, 15, 7],
    [-112, 6, 12, 13, 18, 10], [32, 4, -76, 10, 14, 9],
  ];
  seaStacks.forEach(([sx, sy, sz, rx, ry, rz], i) => {
    const m = new THREE.Mesh(stackGeo, rockMat);
    m.position.set(sx, sy, sz);
    m.scale.set(rx, ry, rz);
    m.rotation.set(0.1 * i, i * 1.1, -0.08);
    m.castShadow = true;
    m.receiveShadow = true;
    scene.add(m);
  });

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
        sx: 2.4 + hash2(i, 8.1) * 4.8, sy: 1.5 + hash2(i, 9.2) * 3.0, sz: 2.2 + hash2(i, 2.3) * 4.4,
      });
    }
  }
  const boulders = new THREE.InstancedMesh(stackGeo, rockMat, rockList.length);
  const dummy = new THREE.Object3D();
  rockList.forEach((r, idx) => {
    dummy.position.set(r.x, r.y, r.z);
    dummy.scale.set(r.sx, r.sy, r.sz);
    dummy.rotation.set(idx * 0.7, idx * 1.3, idx * 0.4);
    dummy.updateMatrix();
    boulders.setMatrixAt(idx, dummy.matrix);
  });
  boulders.castShadow = true;
  boulders.receiveShadow = true;
  scene.add(boulders);

  const harborGroup = new THREE.Group();
  const pierMat = new THREE.MeshStandardMaterial({ color: 0x6b6660, roughness: 0.88 });
  const redHouseMat = new THREE.MeshStandardMaterial({ color: 0xa83226, roughness: 0.75 });
  const ochreHouseMat = new THREE.MeshStandardMaterial({ color: 0xd49a3a, roughness: 0.75 });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x262930, roughness: 0.8 });
  const glowWinMat = new THREE.MeshStandardMaterial({
    color: 0xffe4a0, emissive: 0xffa62b, emissiveIntensity: 3.4,
  });

  const pier1 = new THREE.Mesh(new THREE.BoxGeometry(46, 4.2, 6.5), pierMat);
  pier1.position.set(66, 1.4, -104);
  pier1.rotation.y = 0.25;
  pier1.castShadow = true;
  pier1.receiveShadow = true;
  const pier2 = new THREE.Mesh(new THREE.BoxGeometry(36, 4.0, 6.0), pierMat);
  pier2.position.set(82, 1.3, -124);
  pier2.rotation.y = -0.55;
  pier2.castShadow = true;
  pier2.receiveShadow = true;
  harborGroup.add(pier1, pier2);

  const huts = [
    [60, -96, 0.22, redHouseMat], [70, -93, 0.22, ochreHouseMat],
    [80, -91, 0.18, redHouseMat], [91, -93, -0.1, ochreHouseMat],
  ];
  huts.forEach(([hx, hz, rot, mat]) => {
    const hg = new THREE.Group();
    hg.position.set(hx, 3.2, hz);
    hg.rotation.y = rot;
    const body = new THREE.Mesh(new THREE.BoxGeometry(6.2, 3.8, 4.6), mat);
    body.position.y = 1.9;
    body.castShadow = true;
    const roof = new THREE.Mesh(new THREE.ConeGeometry(4.8, 2.8, 4), roofMat);
    roof.rotation.y = Math.PI / 4;
    roof.position.y = 5.1;
    const win = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.1, 4.72), glowWinMat);
    win.position.set(0, 2.0, 0);
    hg.add(body, roof, win);
    harborGroup.add(hg);
  });
  scene.add(harborGroup);

  const ferry = new THREE.Group();
  const fHull = new THREE.Mesh(
    new THREE.BoxGeometry(6.8, 3.2, 24),
    new THREE.MeshPhysicalMaterial({ color: 0x1e3a5f, roughness: 0.35, clearcoat: 0.6 })
  );
  fHull.position.y = 1.1;
  const fDeck = new THREE.Mesh(
    new THREE.BoxGeometry(6.0, 2.8, 15),
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.45 })
  );
  fDeck.position.set(0, 4.0, -1.5);
  const fBridge = new THREE.Mesh(
    new THREE.BoxGeometry(5.2, 2.1, 6.5),
    new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.4 })
  );
  fBridge.position.set(0, 6.2, -3.5);
  const fWindows = new THREE.Mesh(new THREE.BoxGeometry(6.1, 0.8, 12), glowWinMat);
  fWindows.position.set(0, 4.2, -1.5);
  const fFunnel = new THREE.Mesh(
    new THREE.CylinderGeometry(0.9, 1.1, 3.2, 10),
    new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.5 })
  );
  fFunnel.position.set(0, 6.6, 2.8);
  const wakeMat = new THREE.MeshBasicMaterial({
    color: 0xe0f2fe, transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false,
  });
  const wake = new THREE.Mesh(new THREE.PlaneGeometry(11, 42), wakeMat);
  wake.rotation.x = -Math.PI / 2;
  wake.position.set(0, 0.25, -28);
  ferry.add(fHull, fDeck, fBridge, fWindows, fFunnel, wake);
  scene.add(ferry);
  world.ferry = ferry;

  const hullMat = new THREE.MeshPhysicalMaterial({ color: 0xf8fafc, roughness: 0.25, clearcoat: 0.9 });
  const sailMat = new THREE.MeshStandardMaterial({ color: 0xfffbeb, roughness: 0.65, side: THREE.DoubleSide });
  const mastMat = new THREE.MeshStandardMaterial({ color: 0x4e3628, roughness: 0.9 });
  const boatCoords = [
    [-95, -85], [-125, 42], [68, -114], [80, -112], [92, -135], [-55, -145],
  ];
  boatCoords.forEach(([bx, bz], i) => {
    const g = new THREE.Group();
    g.position.set(bx, 0, bz);
    g.rotation.y = i * 1.4;
    const hull = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.85, 5.4), hullMat);
    hull.position.y = 0.25;
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 6.2, 6), mastMat);
    mast.position.y = 3.2;
    const sailShape = new THREE.BufferGeometry();
    sailShape.setAttribute('position', new THREE.BufferAttribute(new Float32Array([0, 1.1, 0, 0, 6.0, 0, 0, 1.3, 3.0]), 3));
    sailShape.computeVertexNormals();
    const sail = new THREE.Mesh(sailShape, sailMat);
    g.add(hull, mast, sail);
    scene.add(g);
    world.boats.push({ group: g, phase: i * 1.7 });
  });

  const lx = 190;
  const lz = -260;
  const ly = getTerrainHeight(lx, lz);
  const lhGroup = new THREE.Group();
  lhGroup.position.set(lx, ly, lz);

  const lhTower = new THREE.Mesh(
    new THREE.CylinderGeometry(2.6, 3.6, 22, 16),
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.5 })
  );
  lhTower.position.y = 11;
  lhGroup.add(lhTower);

  const lhBand = new THREE.Mesh(
    new THREE.CylinderGeometry(2.85, 3.05, 3.8, 16),
    new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.45 })
  );
  lhBand.position.y = 17;
  lhGroup.add(lhBand);

  const lhLantern = new THREE.Mesh(
    new THREE.CylinderGeometry(2.1, 2.1, 2.8, 14),
    new THREE.MeshStandardMaterial({ color: 0xfff3c4, emissive: 0xffd166, emissiveIntensity: 4.0 })
  );
  lhLantern.position.y = 22.8;
  lhGroup.add(lhLantern);

  const lhCap = new THREE.Mesh(
    new THREE.ConeGeometry(3.0, 4.0, 16),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.35, metalness: 0.5 })
  );
  lhCap.position.y = 25.8;
  lhGroup.add(lhCap);

  const beamGroup = new THREE.Group();
  beamGroup.position.y = 22.8;
  const beamMat = new THREE.MeshBasicMaterial({
    color: 0xfff3b0, transparent: true, opacity: 0.26, blending: THREE.AdditiveBlending,
    depthWrite: false, side: THREE.DoubleSide,
  });
  const beamGeo = new THREE.ConeGeometry(16, 130, 16, 1, true);
  beamGeo.translate(0, -65, 0);
  beamGeo.rotateX(Math.PI / 2);
  const beam1 = new THREE.Mesh(beamGeo, beamMat);
  const beam2 = new THREE.Mesh(beamGeo, beamMat);
  beam2.rotation.y = Math.PI;
  beamGroup.add(beam1, beam2);
  lhGroup.add(beamGroup);
  world.lighthouseBeam = beamGroup;
  scene.add(lhGroup);

  const fx = 71;
  const fz = -2.2;
  const fy = getTerrainHeight(fx, fz);
  const pole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.14, 0.2, 14, 8),
    new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.3, metalness: 0.5 })
  );
  pole.position.set(fx, fy + 7, fz);
  scene.add(pole);

  const fc = document.createElement('canvas');
  fc.width = 128;
  fc.height = 96;
  const fctx = fc.getContext('2d');
  fctx.fillStyle = '#c8102e';
  fctx.fillRect(0, 0, 128, 96);
  fctx.fillStyle = '#ffffff';
  fctx.fillRect(36, 0, 16, 96);
  fctx.fillRect(0, 40, 128, 16);
  const flagTex = new THREE.CanvasTexture(fc);
  flagTex.colorSpace = THREE.SRGBColorSpace;

  const flagGeo = new THREE.PlaneGeometry(4.5, 3.2, 10, 2);
  flagGeo.translate(2.25, 0, 0);
  const flagMat = new THREE.MeshStandardMaterial({ map: flagTex, roughness: 0.6, side: THREE.DoubleSide });
  const flagMesh = new THREE.Mesh(flagGeo, flagMat);
  flagMesh.position.set(fx, fy + 12.2, fz);
  flagMesh.rotation.y = 0.5;
  scene.add(flagMesh);
  world.flagMesh = flagMesh;
  world.flagGeo = flagGeo;
}

// ============================================================================
// Wind-Sculpted Nordic Pines & Heather (InstancedMesh)
// ============================================================================
function createFoliageBoughGeo() {
  const geo = new THREE.IcosahedronGeometry(2.5, 2);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    const n = 1 + 0.26 * Math.sin(x * 1.9 + y * 2.3) * Math.cos(z * 2.1);
    pos.setXYZ(i, x * n * 1.25, y * n * 0.62, z * n * 1.25);
  }
  geo.computeVertexNormals();
  return geo;
}

function buildForestAndFlora(scene) {
  const trunkGeo = new THREE.CylinderGeometry(0.28, 0.56, 5.2, 7);
  const boughGeo = createFoliageBoughGeo();
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x4a3325, roughness: 0.94 });
  const pineDark = new THREE.MeshStandardMaterial({ color: 0x1c3a1f, roughness: 0.88, envMapIntensity: 0.35 });
  const pineMid = new THREE.MeshStandardMaterial({ color: 0x2a4f25, roughness: 0.86, envMapIntensity: 0.4 });
  const goldLeaf = new THREE.MeshStandardMaterial({ color: 0x4f682b, roughness: 0.86, envMapIntensity: 0.45 });

  const trees = [];
  for (let i = 0; i < 270; i++) {
    const x = 68 + hash2(i, 13.3) * 305;
    const z = -112 + hash2(i, 31.7) * 375;
    const y = getTerrainHeight(x, z);
    const onPath = x > 64 && x < 175 && Math.abs(z - 5.5 - Math.sin((x - 64) * 0.05) * 6) < 6;
    if (y > 16 && y < 78 && !onPath && Math.hypot(x - 70, z - 5) > 15) {
      trees.push({ x, y, z, s: 0.72 + hash2(i, 73.1) * 0.92 });
    }
  }

  const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, trees.length);
  const layer1 = new THREE.InstancedMesh(boughGeo, pineDark, trees.length);
  const layer2 = new THREE.InstancedMesh(boughGeo, pineMid, trees.length);
  const layer3 = new THREE.InstancedMesh(boughGeo, goldLeaf, trees.length);
  const dummy = new THREE.Object3D();
  trees.forEach((p, idx) => {
    const tilt = (hash2(idx, 5.1) - 0.5) * 0.16;
    dummy.rotation.set(tilt, idx * 2.1, -tilt);
    dummy.scale.setScalar(p.s);
    dummy.position.set(p.x, p.y + 2.2 * p.s, p.z);
    dummy.updateMatrix();
    trunks.setMatrixAt(idx, dummy.matrix);
    dummy.scale.set(p.s * 1.25, p.s * 0.95, p.s * 1.25);
    dummy.position.set(p.x - 0.5 * p.s, p.y + 4.4 * p.s, p.z + 0.4 * p.s);
    dummy.updateMatrix();
    layer1.setMatrixAt(idx, dummy.matrix);
    dummy.scale.set(p.s * 0.98, p.s * 0.9, p.s * 0.98);
    dummy.position.set(p.x + 0.6 * p.s, p.y + 6.0 * p.s, p.z - 0.4 * p.s);
    dummy.updateMatrix();
    layer2.setMatrixAt(idx, dummy.matrix);
    dummy.scale.set(p.s * 0.66, p.s * 0.8, p.s * 0.66);
    dummy.position.set(p.x, p.y + 7.5 * p.s, p.z);
    dummy.updateMatrix();
    layer3.setMatrixAt(idx, dummy.matrix);
  });
  trunks.castShadow = true;
  layer1.castShadow = true;
  layer2.castShadow = true;
  layer3.castShadow = true;
  layer1.receiveShadow = true;
  layer2.receiveShadow = true;
  scene.add(trunks, layer1, layer2, layer3);

  const shrubList = [];
  for (let i = 0; i < 110; i++) {
    const ang = hash2(i, 91.2) * Math.PI * 2;
    const rad = 31 + hash2(i, 44.3) * 14;
    const x = Math.cos(ang) * rad;
    const z = Math.sin(ang) * rad;
    const y = getTerrainHeight(x, z);
    if (y > 54) shrubList.push({ x, y, z, s: 0.32 + hash2(i, 17.6) * 0.42 });
  }
  const shrubs = new THREE.InstancedMesh(boughGeo, goldLeaf, shrubList.length);
  shrubList.forEach((sh, idx) => {
    dummy.position.set(sh.x, sh.y + 0.35 * sh.s, sh.z);
    dummy.scale.set(sh.s * 1.1, sh.s * 0.6, sh.s * 1.1);
    dummy.rotation.set(0, idx * 1.4, 0);
    dummy.updateMatrix();
    shrubs.setMatrixAt(idx, dummy.matrix);
  });
  shrubs.castShadow = true;
  scene.add(shrubs);
}

function buildRainSystem(scene, world) {
  const count = 1100;
  const positions = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    positions[i * 3] = (Math.random() - 0.5) * 170;
    positions[i * 3 + 1] = (Math.random() - 0.5) * 120;
    positions[i * 3 + 2] = (Math.random() - 0.5) * 170;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const mat = new THREE.PointsMaterial({ color: 0xdbeafe, size: 0.7, transparent: true, opacity: 0.55 });
  const pts = new THREE.Points(geo, mat);
  pts.visible = false;
  scene.add(pts);
  world.rainSystem = pts;
}


