import * as BABYLON from '@babylonjs/core';
import {
  createGraniteCliffTexture,
  createMeadowTexture,
  createCloudSpriteTexture,
  createSunFlareTexture,
  canvasToBabylonTex,
} from './pbr.js?v=22';

// ============================================================================
// Deterministic Northern Bornholm Topography (1:1 parity with V5)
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
// Cinematic HDR Weather Presets (Golden Hour, Sunset, Storm)
// ============================================================================
export const WEATHER_PRESETS = {
  golden: {
    sunPos: new BABYLON.Vector3(-480, 148, -210),
    sunColor: BABYLON.Color3.FromHexString('#ffe0b5'),
    sunIntensity: 3.1,
    hemiSky: BABYLON.Color3.FromHexString('#b8dcff'),
    hemiGround: BABYLON.Color3.FromHexString('#5a6450'),
    hemiIntensity: 0.92,
    skyTop: BABYLON.Color3.FromHexString('#133e7a'),
    skyMid: BABYLON.Color3.FromHexString('#5c96cc'),
    skyHorizon: BABYLON.Color3.FromHexString('#f6d3ae'),
    fogColor: BABYLON.Color3.FromHexString('#dccbb8'),
    fogDensity: 0.00056,
    waterDeep: BABYLON.Color3.FromHexString('#07263d'),
    waterShallow: BABYLON.Color3.FromHexString('#18748a'),
    waterSpec: BABYLON.Color3.FromHexString('#ffe2b0'),
    cloudTint: BABYLON.Color3.FromHexString('#fff1de'),
    sunDiscAlpha: 0.92,
    exposure: 1.08,
    rain: false,
  },
  sunset: {
    sunPos: new BABYLON.Vector3(-560, 74, -175),
    sunColor: BABYLON.Color3.FromHexString('#ff9c5b'),
    sunIntensity: 3.3,
    hemiSky: BABYLON.Color3.FromHexString('#9ab2d9'),
    hemiGround: BABYLON.Color3.FromHexString('#4b4039'),
    hemiIntensity: 0.85,
    skyTop: BABYLON.Color3.FromHexString('#132247'),
    skyMid: BABYLON.Color3.FromHexString('#52658c'),
    skyHorizon: BABYLON.Color3.FromHexString('#f59d62'),
    fogColor: BABYLON.Color3.FromHexString('#c99375'),
    fogDensity: 0.00064,
    waterDeep: BABYLON.Color3.FromHexString('#091c33'),
    waterShallow: BABYLON.Color3.FromHexString('#28546e'),
    waterSpec: BABYLON.Color3.FromHexString('#ffb56b'),
    cloudTint: BABYLON.Color3.FromHexString('#ffbfa0'),
    sunDiscAlpha: 0.96,
    exposure: 1.06,
    rain: false,
  },
  storm: {
    sunPos: new BABYLON.Vector3(-260, 230, -180),
    sunColor: BABYLON.Color3.FromHexString('#c4d6eb'),
    sunIntensity: 1.55,
    hemiSky: BABYLON.Color3.FromHexString('#7389a1'),
    hemiGround: BABYLON.Color3.FromHexString('#2c3632'),
    hemiIntensity: 0.88,
    skyTop: BABYLON.Color3.FromHexString('#111c2b'),
    skyMid: BABYLON.Color3.FromHexString('#3a4a5e'),
    skyHorizon: BABYLON.Color3.FromHexString('#708396'),
    fogColor: BABYLON.Color3.FromHexString('#5f7285'),
    fogDensity: 0.0009,
    waterDeep: BABYLON.Color3.FromHexString('#061926'),
    waterShallow: BABYLON.Color3.FromHexString('#183f52'),
    waterSpec: BABYLON.Color3.FromHexString('#e2f0ff'),
    cloudTint: BABYLON.Color3.FromHexString('#63758a'),
    sunDiscAlpha: 0.08,
    exposure: 1.04,
    rain: true,
  },
};

// ============================================================================
// Register Custom Shaders in BABYLON.Effect.ShadersStore (WebGPU + WebGL2 Safe)
// ============================================================================
function registerWorldShaders() {
  if (!BABYLON.Effect.ShadersStore['bornholmSkyVertexShader']) {
    BABYLON.Effect.ShadersStore['bornholmSkyVertexShader'] = `
      precision highp float;
      attribute vec3 position;
      uniform mat4 worldViewProjection;
      varying vec3 vWorldDir;
      void main(void) {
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
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(mix(hashSky(i), hashSky(i + vec2(1.0, 0.0)), u.x),
                   mix(hashSky(i + vec2(0.0, 1.0)), hashSky(i + vec2(1.0, 1.0)), u.x), u.y);
      }

      void main(void) {
        vec3 dir = normalize(vWorldDir);
        float h = clamp(dir.y, 0.0, 1.0);
        vec3 col = mix(uHorizonColor, uMidColor, pow(smoothstep(0.0, 0.28, h), 0.85));
        col = mix(col, uTopColor, smoothstep(0.16, 0.84, h));

        // Rayleigh warm coastal haze along the horizon
        float horizonGlow = exp(-h * 11.0);
        col = mix(col, uHorizonColor * 1.12, horizonGlow * 0.42);

        // High-altitude sunlit cirrus wisps
        if (dir.y > 0.03) {
          vec2 cuv = dir.xz / (dir.y + 0.22) * 1.35;
          float c1 = noiseSky(cuv * 1.8);
          float c2 = noiseSky(cuv * 4.2 + vec2(3.7, -1.9));
          float cirrus = smoothstep(0.54, 0.88, c1 * 0.68 + c2 * 0.32)
                       * smoothstep(0.03, 0.22, dir.y)
                       * (1.0 - smoothstep(0.55, 0.95, dir.y));
          vec3 cirrusCol = mix(vec3(0.95, 0.96, 1.0), uSunColor * 1.22, 0.48);
          col = mix(col, cirrusCol, cirrus * 0.32);
        }

        // Physical Mie solar scattering halo + crisp sun disc
        float sunAmt = max(dot(dir, normalize(uSunDir)), 0.0);
        col += uSunColor * pow(sunAmt, 4.0) * 0.28 * (1.0 - h * 0.45);
        col += uSunColor * pow(sunAmt, 32.0) * 0.68;
        col += vec3(2.8, 2.5, 2.0) * smoothstep(0.9985, 0.9996, sunAmt);

        gl_FragColor = vec4(col, 1.0);
      }
    `;
  }

  if (!BABYLON.Effect.ShadersStore['gerstnerBalticVertexShader']) {
    BABYLON.Effect.ShadersStore['gerstnerBalticVertexShader'] = `
      precision highp float;
      attribute vec3 position;
      uniform mat4 world;
      uniform mat4 worldViewProjection;
      uniform float uTime;
      uniform float uWaveScale;
      varying vec3 vWorldPos;
      varying float vWaveH;

      // Multi-wave Gerstner displacement (horizontal pinch + vertical swell!)
      vec3 gerstnerDisp(vec2 p, float t) {
        vec3 disp = vec3(0.0);

        vec2 d0 = normalize(vec2(0.84, 0.54));
        float ph0 = dot(p, d0) * 0.036 + t * 1.48;
        float a0 = 0.52 * uWaveScale;
        disp.xz += d0 * (cos(ph0) * a0 * 0.55);
        disp.y += sin(ph0) * a0;

        vec2 d1 = normalize(vec2(-0.42, 0.91));
        float ph1 = dot(p, d1) * 0.048 - t * 1.24;
        float a1 = 0.42 * uWaveScale;
        disp.xz += d1 * (cos(ph1) * a1 * 0.5);
        disp.y += sin(ph1) * a1;

        vec2 d2 = normalize(vec2(0.76, -0.65));
        float ph2 = dot(p, d2) * 0.082 + t * 2.15;
        float a2 = 0.24 * uWaveScale;
        disp.xz += d2 * (cos(ph2) * a2 * 0.45);
        disp.y += sin(ph2) * a2;

        vec2 d3 = normalize(vec2(-0.92, -0.39));
        float ph3 = dot(p, d3) * 0.135 - t * 2.75;
        float a3 = 0.13 * uWaveScale;
        disp.xz += d3 * (cos(ph3) * a3 * 0.4);
        disp.y += sin(ph3) * a3;

        return disp;
      }

      void main(void) {
        vec4 wp = world * vec4(position, 1.0);
        vec3 g = gerstnerDisp(wp.xz, uTime);
        wp.xyz += g;
        vWorldPos = wp.xyz;
        vWaveH = g.y;
        gl_Position = worldViewProjection * vec4(position + g, 1.0);
      }
    `;

    BABYLON.Effect.ShadersStore['gerstnerBalticFragmentShader'] = `
      precision highp float;
      uniform float uTime;
      uniform float uWaveScale;
      uniform vec3 uCamPos;
      uniform vec3 uSunDir;
      uniform vec3 uSunColor;
      uniform vec3 uDeepColor;
      uniform vec3 uShallowColor;
      uniform vec3 uSkyColor;
      uniform vec3 uHorizonColor;
      uniform vec3 uFogColor;
      uniform float uFogDensity;
      uniform vec3 uFerryPos;    // (x, z, active 0..1) — Express Færgen!
      uniform vec2 uFerryDir;    // normalized forward (fx, fz)
      uniform vec3 uCruisePos;   // (x, z, active 0..1) — Ambient coastal ferry
      uniform vec2 uCruiseDir;
      uniform sampler2D uHeightMap;

      varying vec3 vWorldPos;
      varying float vWaveH;

      // 6-octave analytic wave normal for razor-sharp GGX Baltic sun glitter!
      vec3 waveNormal6(vec2 p, float t, float detailFade, out float microH) {
        vec2 grad = vec2(0.0);
        float hSum = 0.0;

        vec2 d0 = vec2( 0.86,  0.51); float f0 = 0.095; float a0 = 0.25; float s0 = 1.55;
        vec2 d1 = vec2(-0.62,  0.78); float f1 = 0.165; float a1 = 0.17; float s1 = 1.95;
        vec2 d2 = vec2( 0.34, -0.94); float f2 = 0.290; float a2 = 0.105; float s2 = 2.45;
        vec2 d3 = vec2(-0.95, -0.31); float f3 = 0.520; float a3 = 0.058; float s3 = 3.10;
        vec2 d4 = vec2( 0.71, -0.70); float f4 = 0.960; float a4 = 0.030 * detailFade; float s4 = 3.90;
        vec2 d5 = vec2(-0.26,  0.96); float f5 = 1.750; float a5 = 0.016 * detailFade; float s5 = 4.70;

        float ph;
        ph = dot(p, d0) * f0 + t * s0; hSum += sin(ph) * a0; grad += d0 * (cos(ph) * f0 * a0);
        ph = dot(p, d1) * f1 - t * s1; hSum += sin(ph) * a1; grad += d1 * (cos(ph) * f1 * a1);
        ph = dot(p, d2) * f2 + t * s2; hSum += sin(ph) * a2; grad += d2 * (cos(ph) * f2 * a2);
        ph = dot(p, d3) * f3 - t * s3; hSum += sin(ph) * a3; grad += d3 * (cos(ph) * f3 * a3);
        ph = dot(p, d4) * f4 + t * s4; hSum += sin(ph) * a4; grad += d4 * (cos(ph) * f4 * a4);
        ph = dot(p, d5) * f5 - t * s5; hSum += sin(ph) * a5; grad += d5 * (cos(ph) * f5 * a5);

        microH = hSum;
        float strength = 1.38 * uWaveScale * (0.4 + 0.6 * detailFade);
        return normalize(vec3(-grad.x * strength, 1.0, -grad.y * strength));
      }

      // Kelvin V-wake + churning twin-propeller foam trail behind Færgen!
      float computeFerryWake(vec2 p, vec3 fPos, vec2 fDir, float t, float microH) {
        if (fPos.z < 0.5) return 0.0;
        vec2 rel = p - fPos.xy;
        vec2 fwd = normalize(fDir);
        vec2 right = vec2(-fwd.y, fwd.x);
        float along = -dot(rel, fwd); // positive BEHIND stern
        float side = abs(dot(rel, right));

        if (along < -14.0 || along > 95.0 || side > 42.0) return 0.0;

        // Bow splash right at front
        float bow = smoothstep(10.0, 2.5, length(rel - fwd * 14.0)) * 0.72;

        // Trailing fade behind stern
        float trailFade = smoothstep(-2.0, 8.0, along) * (1.0 - smoothstep(26.0, 92.0, along));

        // Central turbulent prop wash
        float propWidth = 4.2 + along * 0.075;
        float propWash = smoothstep(propWidth, propWidth * 0.2, side) * trailFade;
        float churn = 0.62 + 0.38 * sin(along * 0.55 - t * 6.5 + microH * 6.0);

        // Dual Kelvin V-wake arms (19.5 degree half-angle!)
        float vArmPos = 3.8 + max(0.0, along) * 0.34;
        float vArm = exp(-pow((side - vArmPos) / (1.8 + along * 0.035), 2.0)) * trailFade;
        float vRipple = 0.65 + 0.35 * sin((side - vArmPos) * 2.2 - t * 5.2 + along * 0.25);

        return clamp(bow + propWash * churn * 0.85 + vArm * vRipple * 0.78, 0.0, 0.95);
      }

      void main(void) {
        vec2 p = vWorldPos.xz;
        float dist = length(uCamPos - vWorldPos);
        float detailFade = 1.0 / (1.0 + dist * 0.0020);
        float microH = 0.0;
        vec3 N = waveNormal6(p, uTime, detailFade, microH);
        vec3 V = normalize(uCamPos - vWorldPos);
        vec3 L = normalize(uSunDir);

        vec2 uv = (p - vec2(90.0, 10.0)) / 1200.0 + 0.5;
        float edgeFade = smoothstep(0.0, 0.08, uv.x) * smoothstep(1.0, 0.92, uv.x)
                       * smoothstep(0.0, 0.08, uv.y) * smoothstep(1.0, 0.92, uv.y);
        // Unconditional texture2D sample required by WGSL uniform control flow!
        float sampledH = texture2D(uHeightMap, clamp(uv, 0.0, 1.0)).r * 36.0 - 16.0;
        float terrainH = mix(-16.0, sampledH, edgeFade);
        // Deep Nordic slate-blue water + emerald-turquoise backlit subsurface scattering
        float shallowFactor = smoothstep(-3.2, 1.2, terrainH) * edgeFade;
        vec3 baseCol = mix(uDeepColor, uShallowColor, shallowFactor * 0.88);
        float sss = pow(max(dot(V, -L + N * 0.55), 0.0), 4.0) * max(0.0, vWaveH + microH + 0.35) * 0.55;
        baseCol += vec3(0.06, 0.48, 0.52) * sss;

        // Schlick Fresnel sky & horizon reflection
        vec3 R = reflect(-V, N);
        vec3 envRefl = mix(uHorizonColor * 1.06, uSkyColor, smoothstep(0.0, 0.48, max(R.y, 0.0)));
        float ndv = max(dot(N, V), 0.0);
        float fresnel = 0.02 + 0.98 * pow(1.0 - ndv, 5.0);
        vec3 col = mix(baseCol, envRefl, clamp(fresnel * 0.92, 0.04, 0.94));

        // 6-octave GGX microfacet sparkling sun glitter path
        vec3 H = normalize(L + V);
        float ndh = max(dot(N, H), 0.0);
        float alpha = mix(0.030, 0.092, 1.0 - detailFade);
        float a2 = alpha * alpha;
        float denom = ndh * ndh * (a2 - 1.0) + 1.0;
        float ggx = a2 / (3.14159 * denom * denom + 0.0001);
        col += uSunColor * min(ggx * 0.15, 4.2) * max(dot(N, L), 0.0);
        col += uSunColor * pow(ndh, 36.0) * 0.25;

        // Animated shoreline foam strictly where (waterY - terrainH) approaches 0
        float shoreWave = sin(terrainH * 3.2 - uTime * 3.1 + microH * 4.5);
        float foamEdge = smoothstep(-0.95, 0.42, terrainH) * (1.0 - smoothstep(0.5, 2.0, terrainH)) * edgeFade;
        float shoreFoam = smoothstep(0.14, 0.72, foamEdge + shoreWave * 0.26 * foamEdge);

        // Wave whitecaps + live Færgen Kelvin foam wakes!
        float crestFoam = smoothstep(0.76, 1.25, vWaveH + microH * 0.8) * 0.26 * detailFade;
        float ferryWake = max(
          computeFerryWake(p, uFerryPos, uFerryDir, uTime, microH),
          computeFerryWake(p, uCruisePos, uCruiseDir, uTime, microH)
        );
        float totalFoam = clamp(shoreFoam * 0.88 + crestFoam + ferryWake * 0.92, 0.0, 0.96);
        col = mix(col, vec3(0.94, 0.97, 1.0), totalFoam);

        // Exponential altitude-attenuated coastal sea mist
        float mistAtten = exp(-max(0.0, uCamPos.y) * 0.0022);
        float effFog = uFogDensity * (0.78 + 0.42 * mistAtten);
        float fogFactor = 1.0 - exp(-pow(dist * effFog, 2.0));
        col = mix(col, uFogColor, clamp(fogFactor, 0.0, 1.0));

        gl_FragColor = vec4(col, 1.0);
      }
    `;
  }
}

// ============================================================================
// Build Complete V6 ULTRA Bornholm World
// ============================================================================
export function createWorld(scene) {
  registerWorldShaders();

  const world = {
    sunLight: null,
    hemiLight: null,
    skyMesh: null,
    skyMat: null,
    sunDiscMesh: null,
    sunDiscMat: null,
    seaMesh: null,
    seaMat: null,
    landGroup: null,
    clouds: [],
    cloudMats: [],
    seagulls: [],
    boats: [],
    ferry: null,
    lighthouseBeam: null,
    flagMesh: null,
    flagBasePos: null,
    rainMesh: null,
    rainMat: null,
    weather: 'golden',
    lightningTimer: 0,
    lightningFlash: 0,
    extraFerryWake: { x: 0, z: 0, dirX: 0, dirZ: 1, active: 0 },
  };

  // Hemispheric Ambient Light
  const hemiLight = new BABYLON.HemisphericLight('bornholmHemi', new BABYLON.Vector3(0, 1, 0), scene);
  hemiLight.diffuse = WEATHER_PRESETS.golden.hemiSky.clone();
  hemiLight.groundColor = WEATHER_PRESETS.golden.hemiGround.clone();
  hemiLight.intensity = WEATHER_PRESETS.golden.hemiIntensity;
  world.hemiLight = hemiLight;

  // Primary Bornholm Directional Sun Light (drives 4-Cascade Shadow Maps!)
  const initSunDir = WEATHER_PRESETS.golden.sunPos.clone().normalize().scale(-1);
  const sunLight = new BABYLON.DirectionalLight('bornholmSun', initSunDir, scene);
  sunLight.position = WEATHER_PRESETS.golden.sunPos.clone();
  sunLight.diffuse = WEATHER_PRESETS.golden.sunColor.clone();
  sunLight.specular = WEATHER_PRESETS.golden.sunColor.clone();
  sunLight.intensity = WEATHER_PRESETS.golden.sunIntensity;
  sunLight.shadowMinZ = 1;
  sunLight.shadowMaxZ = 720;
  world.sunLight = sunLight;

  // Atmospheric Rayleigh/Mie Sky Dome
  const skyMesh = BABYLON.MeshBuilder.CreateSphere('skyDome', { diameter: 3800, segments: 28, sideOrientation: BABYLON.Mesh.BACKSIDE }, scene);
  const skyMat = new BABYLON.ShaderMaterial(
    'bornholmSkyMat',
    scene,
    { vertex: 'bornholmSky', fragment: 'bornholmSky' },
    {
      attributes: ['position'],
      uniforms: ['worldViewProjection', 'uTopColor', 'uMidColor', 'uHorizonColor', 'uSunDir', 'uSunColor'],
      needAlphaBlending: false,
    }
  );
  skyMat.backFaceCulling = false;
  skyMat.disableDepthWrite = true;
  skyMesh.material = skyMat;
  skyMesh.infiniteDistance = true;
  skyMesh.isPickable = false;
  world.skyMesh = skyMesh;
  world.skyMat = skyMat;

  // Dedicated Bornholm Sun Disc Mesh (for VolumetricLightScatteringPostProcess God Rays!)
  const sunDiscMesh = BABYLON.MeshBuilder.CreatePlane('bornholmSunDisc', { size: 320, sideOrientation: BABYLON.Mesh.DOUBLESIDE }, scene);
  const sunDiscMat = new BABYLON.StandardMaterial('sunDiscMat', scene);
  const sunFlareTex = createSunFlareTexture(scene);
  sunDiscMat.diffuseTexture = sunFlareTex;
  sunDiscMat.opacityTexture = sunFlareTex;
  sunDiscMat.emissiveTexture = sunFlareTex;
  sunDiscMat.emissiveColor = WEATHER_PRESETS.golden.sunColor.clone();
  sunDiscMat.disableLighting = true;
  sunDiscMat.backFaceCulling = false;
  sunDiscMat.fogEnabled = false;
  sunDiscMesh.material = sunDiscMat;
  sunDiscMesh.billboardMode = BABYLON.Mesh.BILLBOARDMODE_ALL;
  sunDiscMesh.isPickable = false;
  world.sunDiscMesh = sunDiscMesh;
  world.sunDiscMat = sunDiscMat;

  // Gerstner Wave Baltic Sea + Shoreline Foam + Live Færgen Foam Wake
  const sea = createBalticSea(scene);
  world.seaMesh = sea.mesh;
  world.seaMat = sea.mat;
  world.setSeaHeightMap = sea.setHeightMap;

  // Mainland & Hammershus Promontory Container (hidden on Level 2 & 3)
  const landGroup = new BABYLON.TransformNode('bornholmLandGroup', scene);
  world.landGroup = landGroup;

  buildBornholmTerrain(scene, landGroup);
  buildSeaStacksAndHammerhavn(scene, landGroup, world);
  buildForestAndFlora(scene, landGroup);
  buildVolumetricCloudsAndGulls(scene, world);
  buildStormRain(scene, world);

  world.setExtraFerryWake = (x, z, dirX, dirZ, active) => {
    world.extraFerryWake.x = x;
    world.extraFerryWake.z = z;
    world.extraFerryWake.dirX = dirX;
    world.extraFerryWake.dirZ = dirZ;
    world.extraFerryWake.active = active ? 1 : 0;
  };

  world.applyWeather = (presetKey) => {
    const p = WEATHER_PRESETS[presetKey] || WEATHER_PRESETS.golden;
    world.weather = presetKey;

    const sunDir = p.sunPos.clone().normalize();
    sunLight.position.copyFrom(p.sunPos);
    sunLight.direction.copyFrom(sunDir.scale(-1));
    sunLight.diffuse.copyFrom(p.sunColor);
    sunLight.specular.copyFrom(p.sunColor);
    sunLight.intensity = p.sunIntensity;

    hemiLight.diffuse.copyFrom(p.hemiSky);
    hemiLight.groundColor.copyFrom(p.hemiGround);
    hemiLight.intensity = p.hemiIntensity;

    skyMat.setColor3('uTopColor', p.skyTop);
    skyMat.setColor3('uMidColor', p.skyMid);
    skyMat.setColor3('uHorizonColor', p.skyHorizon);
    skyMat.setVector3('uSunDir', sunDir);
    skyMat.setColor3('uSunColor', p.sunColor);

    sunDiscMesh.position.copyFrom(sunDir.scale(1180));
    sunDiscMat.emissiveColor.copyFrom(p.sunColor);
    sunDiscMat.alpha = p.sunDiscAlpha;
    sunDiscMesh.setEnabled(true);

    scene.fogMode = BABYLON.Scene.FOGMODE_EXP2;
    scene.fogColor = p.fogColor.clone();
    scene.fogDensity = p.fogDensity;

    sea.mat.setVector3('uSunDir', sunDir);
    sea.mat.setColor3('uSunColor', p.waterSpec);
    sea.mat.setColor3('uDeepColor', p.waterDeep);
    sea.mat.setColor3('uShallowColor', p.waterShallow);
    sea.mat.setColor3('uSkyColor', p.skyMid);
    sea.mat.setColor3('uHorizonColor', p.skyHorizon);
    sea.mat.setColor3('uFogColor', p.fogColor);
    sea.mat.setFloat('uFogDensity', p.fogDensity);
    sea.mat.setFloat('uWaveScale', presetKey === 'storm' ? 1.8 : 1.0);

    for (const cm of world.cloudMats) {
      cm.emissiveColor.copyFrom(p.cloudTint);
    }
    if (world.rainMesh) {
      world.rainMesh.setEnabled(p.rain);
    }
  };

  world.update = (elapsed, rawDt, focusPos, camera) => {
    sea.mat.setFloat('uTime', elapsed);
    if (camera) {
      sea.mat.setVector3('uCamPos', camera.position);
      // Keep sky & sun disc centered around camera
      const sunDir = (WEATHER_PRESETS[world.weather] || WEATHER_PRESETS.golden).sunPos.clone().normalize();
      sunDiscMesh.position.set(
        camera.position.x + sunDir.x * 1150,
        camera.position.y + sunDir.y * 1150,
        camera.position.z + sunDir.z * 1150
      );
    }

    // Update Færgen live foam wake uniforms in Baltic Sea shader!
    sea.mat.setVector3(
      'uFerryPos',
      new BABYLON.Vector3(world.extraFerryWake.x, world.extraFerryWake.z, world.extraFerryWake.active)
    );
    sea.mat.setVector2('uFerryDir', new BABYLON.Vector2(world.extraFerryWake.dirX, world.extraFerryWake.dirZ));

    // Cruising ambient coastal ferry
    if (world.ferry && landGroup.isEnabled()) {
      const fAngle = elapsed * 0.045;
      const fx = -210 + Math.cos(fAngle) * 140;
      const fz = -90 + Math.sin(fAngle) * 230;
      const dx = -Math.sin(fAngle) * 140;
      const dz = Math.cos(fAngle) * 230;
      const len = Math.hypot(dx, dz) || 1;
      world.ferry.position.set(fx, Math.sin(elapsed * 1.4) * 0.28, fz);
      world.ferry.rotation.y = Math.atan2(dx, dz);
      sea.mat.setVector3('uCruisePos', new BABYLON.Vector3(fx, fz, 1.0));
      sea.mat.setVector2('uCruiseDir', new BABYLON.Vector2(dx / len, dz / len));
    } else {
      sea.mat.setVector3('uCruisePos', new BABYLON.Vector3(0, 0, 0));
    }

    for (const c of world.clouds) {
      c.node.position.x += c.speed * rawDt * (world.weather === 'storm' ? 2.5 : 1.0);
      if (c.node.position.x > 840) c.node.position.x = -840;
    }

    for (const g of world.seagulls) {
      g.angle += g.speed * rawDt;
      g.node.position.set(
        Math.cos(g.angle) * g.radius,
        g.height + Math.sin(elapsed * 1.4 + g.flapOffset) * 2.8,
        Math.sin(g.angle) * g.radius
      );
      g.node.rotation.y = -g.angle;
      const flap = Math.sin(elapsed * 7.2 + g.flapOffset) * 0.48;
      g.lw.rotation.z = flap;
      g.rw.rotation.z = -flap;
    }

    for (const b of world.boats) {
      b.node.position.y = Math.sin(elapsed * 1.7 + b.phase) * 0.25;
      b.node.rotation.z = Math.sin(elapsed * 1.3 + b.phase) * 0.06;
      b.node.rotation.x = Math.cos(elapsed * 1.1 + b.phase) * 0.04;
    }

    if (world.lighthouseBeam) {
      world.lighthouseBeam.rotation.y += rawDt * 1.3;
    }

    // Animate waving Dannebrog flag vertices
    if (world.flagMesh && world.flagBasePos && landGroup.isEnabled()) {
      const pos = world.flagMesh.getVerticesData(BABYLON.VertexBuffer.PositionKind);
      if (pos) {
        const base = world.flagBasePos;
        for (let i = 0; i < pos.length; i += 3) {
          const fx = base[i] + 2.25;
          pos[i + 2] = base[i + 2] + Math.sin(fx * 1.9 - elapsed * 8.5) * (fx * 0.14);
        }
        world.flagMesh.updateVerticesData(BABYLON.VertexBuffer.PositionKind, pos);
      }
    }

    // Storm Rain + Lightning
    if (world.rainMesh && world.rainMesh.isEnabled()) {
      world.rainMesh.position.set(focusPos.x, focusPos.y, focusPos.z);
      world.rainMesh.rotation.y = elapsed * 0.12;
      world.rainMat.vOffset = (elapsed * 3.8) % 1.0;

      world.lightningTimer -= rawDt;
      if (world.lightningTimer <= 0) {
        world.lightningTimer = 4.2 + Math.random() * 6.5;
        world.lightningFlash = 1.0;
      }
      if (world.lightningFlash > 0) {
        world.lightningFlash = Math.max(0, world.lightningFlash - rawDt * 5.2);
        sunLight.intensity = WEATHER_PRESETS.storm.sunIntensity + world.lightningFlash * 5.8;
      }
    }
  };

  world.applyWeather('golden');
  return world;
}

// ============================================================================
// Gerstner Baltic Sea Mesh + Heightmap RawTexture
// ============================================================================
function bakeSeaHeightTex(scene, heightFn) {
  const texSize = 256;
  const worldSpan = 1200;
  const data = new Uint8Array(texSize * texSize * 4);
  for (let py = 0; py < texSize; py++) {
    for (let px = 0; px < texSize; px++) {
      const wx = (px / (texSize - 1) - 0.5) * worldSpan + 90;
      const wz = (py / (texSize - 1) - 0.5) * worldSpan + 10;
      let h = heightFn(wx, wz);
      // Treat flat open-sea zero floors (Level 2 & Level 3 outer ocean) as deep Baltic water
      if (h <= 0.12) h = Math.min(h, -6.0);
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
  return heightTex;
}

function createBalticSea(scene) {
  const heightCache = new Map();
  const initialTex = bakeSeaHeightTex(scene, getTerrainHeight);
  heightCache.set(1, initialTex);

  const mesh = BABYLON.MeshBuilder.CreateGround('balticSea', { width: 3800, height: 3800, subdivisions: 148 }, scene);
  mesh.position.y = 0;
  mesh.isPickable = false;

  const mat = new BABYLON.ShaderMaterial(
    'balticSeaMat',
    scene,
    { vertex: 'gerstnerBaltic', fragment: 'gerstnerBaltic' },
    {
      attributes: ['position'],
      uniforms: [
        'world', 'worldViewProjection', 'uTime', 'uWaveScale',
        'uCamPos', 'uSunDir', 'uSunColor', 'uDeepColor', 'uShallowColor',
        'uSkyColor', 'uHorizonColor', 'uFogColor', 'uFogDensity',
        'uFerryPos', 'uFerryDir', 'uCruisePos', 'uCruiseDir',
      ],
      samplers: ['uHeightMap'],
      needAlphaBlending: false,
    }
  );
  mat.setTexture('uHeightMap', initialTex);
  mat.setFloat('uTime', 0);
  mat.setFloat('uWaveScale', 1.0);
  mat.setVector3('uCamPos', new BABYLON.Vector3(-235, 118, -220));
  mat.setVector3('uFerryPos', new BABYLON.Vector3(0, 0, 0));
  mat.setVector2('uFerryDir', new BABYLON.Vector2(0, 1));
  mat.setVector3('uCruisePos', new BABYLON.Vector3(0, 0, 0));
  mat.setVector2('uCruiseDir', new BABYLON.Vector2(0, 1));
  mesh.material = mat;

  function setHeightMap(levelKey, heightFn) {
    let tex = heightCache.get(levelKey);
    if (!tex) {
      tex = bakeSeaHeightTex(scene, heightFn);
      heightCache.set(levelKey, tex);
    }
    mat.setTexture('uHeightMap', tex);
  }

  return { mesh, mat, setHeightMap };
}

// ============================================================================
// High-Resolution Bornholm Granite Cliffs & Coastal Meadow Terrain (PBR + Shadows)
// ============================================================================
function buildBornholmTerrain(scene, parent) {
  const size = 1200;
  const segs = 210;
  const mesh = BABYLON.MeshBuilder.CreateGround('bornholmTerrain', { width: size, height: size, subdivisions: segs, updatable: true }, scene);
  mesh.position.set(90, 0, 10);
  mesh.parent = parent;

  const positions = mesh.getVerticesData(BABYLON.VertexBuffer.PositionKind);
  const indices = mesh.getIndices();
  const count = positions.length / 3;
  const colors = new Float32Array(count * 4);

  for (let i = 0; i < count; i++) {
    const lx = positions[i * 3];
    const lz = positions[i * 3 + 2];
    const wx = lx + 90;
    const wz = lz + 10;
    positions[i * 3 + 1] = getTerrainHeight(wx, wz);
  }
  mesh.updateVerticesData(BABYLON.VertexBuffer.PositionKind, positions);

  const normals = new Float32Array(positions.length);
  BABYLON.VertexData.ComputeNormals(positions, indices, normals);
  mesh.updateVerticesData(BABYLON.VertexBuffer.NormalKind, normals);

  // Sculpt rich per-vertex Bornholm granite strata, coastal meadow, gravel path & wet shoreline!
  for (let i = 0; i < count; i++) {
    const wx = positions[i * 3] + 90;
    const wy = positions[i * 3 + 1];
    const wz = positions[i * 3 + 2] + 10;
    const ny = normals[i * 3 + 1];

    const slopeRock = smoothstep(0.82, 0.56, ny);
    const strata = Math.sin(wy * 0.42 + fbm(wx * 0.04, wz * 0.04, 2) * 3.0) * 0.5 + 0.5;
    const nGrass = fbm(wx * 0.025, wz * 0.025, 3) * 0.5 + 0.5;

    // Warm Bornholm pink-grey granite vs lush Nordic coastal meadow
    const rockR = 0.46 + strata * 0.18;
    const rockG = 0.41 + strata * 0.14;
    const rockB = 0.39 + strata * 0.12;

    const grassR = 0.28 + nGrass * 0.16;
    const grassG = 0.42 + nGrass * 0.18;
    const grassB = 0.19 + nGrass * 0.08;

    let r = grassR * (1 - slopeRock) + rockR * slopeRock;
    let g = grassG * (1 - slopeRock) + rockG * slopeRock;
    let b = grassB * (1 - slopeRock) + rockB * slopeRock;

    // Gravel path east from Slotsbroen
    const pathDist = Math.abs(wz - 5.5 - Math.sin((wx - 64.0) * 0.05) * 6.0);
    if (wx > 64 && wx < 175 && wy > 38) {
      const onPath = (1 - smoothstep(2.2, 4.4, pathDist)) * 0.78;
      r = r * (1 - onPath) + 0.58 * onPath;
      g = g * (1 - onPath) + 0.52 * onPath;
      b = b * (1 - onPath) + 0.43 * onPath;
    }

    // Wet dark glossy granite band near Baltic Sea waterline
    const wetBand = 1 - smoothstep(0.6, 5.2, wy);
    r = r * (1 - wetBand) + rockR * 0.42 * wetBand;
    g = g * (1 - wetBand) + rockG * 0.42 * wetBand;
    b = b * (1 - wetBand) + rockB * 0.44 * wetBand;

    colors[i * 4] = r;
    colors[i * 4 + 1] = g;
    colors[i * 4 + 2] = b;
    colors[i * 4 + 3] = 1.0;
  }
  mesh.setVerticesData(BABYLON.VertexBuffer.ColorKind, colors);

  const cliffPBR = createGraniteCliffTexture(scene);
  const meadowPBR = createMeadowTexture(scene);
  meadowPBR.albedoTexture.uScale = 26;
  meadowPBR.albedoTexture.vScale = 26;
  cliffPBR.bumpTexture.uScale = 36;
  cliffPBR.bumpTexture.vScale = 36;

  const mat = new BABYLON.PBRMaterial('bornholmTerrainMat', scene);
  mat.albedoColor = new BABYLON.Color3(1, 1, 1);
  mat.albedoTexture = meadowPBR.albedoTexture;
  mat.bumpTexture = cliffPBR.bumpTexture;
  mat.bumpTexture.level = 0.85;
  mat.roughness = 0.86;
  mat.metallic = 0.04;
  mat.environmentIntensity = 0.65;
  mesh.material = mat;
  mesh.receiveShadows = true;
}

// ============================================================================
// Sea Stacks, Hammerhavn Harbor Village, Ferry, Sailboats, Lighthouse & Flag
// ============================================================================
function buildSeaStacksAndHammerhavn(scene, parent, world) {
  const cliffPBR = createGraniteCliffTexture(scene);
  cliffPBR.albedoTexture.uScale = 2;
  cliffPBR.albedoTexture.vScale = 2;
  cliffPBR.bumpTexture.uScale = 2;
  cliffPBR.bumpTexture.vScale = 2;

  const rockMat = new BABYLON.PBRMaterial('seaStackRockMat', scene);
  rockMat.albedoTexture = cliffPBR.albedoTexture;
  rockMat.bumpTexture = cliffPBR.bumpTexture;
  rockMat.bumpTexture.level = 1.3;
  rockMat.roughness = 0.52;
  rockMat.metallic = 0.08;

  // Jagged granite sea stack template
  const stackTemplate = BABYLON.MeshBuilder.CreateIcoSphere('seaStackMaster', { radius: 1, subdivisions: 2, updatable: true }, scene);
  const sp = stackTemplate.getVerticesData(BABYLON.VertexBuffer.PositionKind);
  for (let i = 0; i < sp.length; i += 3) {
    const x = sp[i], y = sp[i + 1], z = sp[i + 2];
    const jag = 1 + 0.28 * Math.sin(x * 3.4 + z * 2.9) * Math.cos(y * 2.8);
    sp[i] = x * jag; sp[i + 1] = y * jag; sp[i + 2] = z * jag;
  }
  stackTemplate.updateVerticesData(BABYLON.VertexBuffer.PositionKind, sp);
  const stackNormals = new Float32Array(sp.length);
  BABYLON.VertexData.ComputeNormals(sp, stackTemplate.getIndices(), stackNormals);
  stackTemplate.updateVerticesData(BABYLON.VertexBuffer.NormalKind, stackNormals);
  stackTemplate.material = rockMat;
  stackTemplate.parent = parent;
  stackTemplate.receiveShadows = true;

  // Combine 5 giant sea stacks + shoreline boulders into a single blazingly fast ThinInstance batch!
  const rockMatrices = [];
  const seaStacks = [
    [-78, 8, -42, 11, 21, 9],
    [-92, 4, -56, 7, 13, 8],
    [-68, 5, 38, 9, 15, 7],
    [-112, 6, 12, 13, 18, 10],
    [32, 4, -76, 10, 14, 9],
  ];
  seaStacks.forEach(([sx, sy, sz, rx, ry, rz], i) => {
    const q = BABYLON.Quaternion.RotationYawPitchRoll(i * 1.1, 0.1 * i, -0.08);
    rockMatrices.push(BABYLON.Matrix.Compose(new BABYLON.Vector3(rx, ry, rz), q, new BABYLON.Vector3(sx, sy, sz)));
  });
  for (let i = 0; i < 110; i++) {
    const ang = (i / 110) * Math.PI * 2 + hash2(i, 1.9) * 0.3;
    const rad = 52 + hash2(i, 4.7) * 20;
    const x = Math.cos(ang) * rad;
    const z = Math.sin(ang) * rad;
    const y = getTerrainHeight(x, z);
    if (y > -3.5 && y < 14) {
      const q = BABYLON.Quaternion.RotationYawPitchRoll(i * 1.3, i * 0.7, i * 0.4);
      rockMatrices.push(
        BABYLON.Matrix.Compose(
          new BABYLON.Vector3(2.4 + hash2(i, 8.1) * 4.8, 1.5 + hash2(i, 9.2) * 3.0, 2.2 + hash2(i, 2.3) * 4.4),
          q,
          new BABYLON.Vector3(x, Math.max(-0.5, y), z)
        )
      );
    }
  }
  const rockBuf = new Float32Array(rockMatrices.length * 16);
  rockMatrices.forEach((m, idx) => m.copyToArray(rockBuf, idx * 16));
  stackTemplate.thinInstanceSetBuffer('matrix', rockBuf, 16, true);

  // 2. Hammerhavn Harbor Village
  const pierMat = new BABYLON.PBRMaterial('pierMat', scene);
  pierMat.albedoColor = BABYLON.Color3.FromHexString('#6b6660');
  pierMat.roughness = 0.88; pierMat.metallic = 0.04;

  const redHouseMat = new BABYLON.PBRMaterial('redHouseMat', scene);
  redHouseMat.albedoColor = BABYLON.Color3.FromHexString('#a83226');
  redHouseMat.roughness = 0.75; redHouseMat.metallic = 0.04;

  const ochreHouseMat = new BABYLON.PBRMaterial('ochreHouseMat', scene);
  ochreHouseMat.albedoColor = BABYLON.Color3.FromHexString('#d49a3a');
  ochreHouseMat.roughness = 0.75; ochreHouseMat.metallic = 0.04;

  const roofMat = new BABYLON.PBRMaterial('roofMat', scene);
  roofMat.albedoColor = BABYLON.Color3.FromHexString('#262930');
  roofMat.roughness = 0.8; roofMat.metallic = 0.08;

  const glowWinMat = new BABYLON.PBRMaterial('glowWinMat', scene);
  glowWinMat.albedoColor = BABYLON.Color3.FromHexString('#ffe4a0');
  glowWinMat.emissiveColor = BABYLON.Color3.FromHexString('#ffa62b').scale(2.4);
  glowWinMat.roughness = 0.2;

  const pier1 = BABYLON.MeshBuilder.CreateBox('pier1', { width: 46, height: 4.2, depth: 6.5 }, scene);
  pier1.position.set(66, 1.4, -104); pier1.rotation.y = 0.25; pier1.material = pierMat; pier1.parent = parent; pier1.receiveShadows = true;
  const pier2 = BABYLON.MeshBuilder.CreateBox('pier2', { width: 36, height: 4.0, depth: 6.0 }, scene);
  pier2.position.set(82, 1.3, -124); pier2.rotation.y = -0.55; pier2.material = pierMat; pier2.parent = parent; pier2.receiveShadows = true;

  const huts = [
    [60, -96, 0.22, redHouseMat],
    [70, -93, 0.22, ochreHouseMat],
    [80, -91, 0.18, redHouseMat],
    [91, -93, -0.1, ochreHouseMat],
  ];
  huts.forEach(([hx, hz, rot, mat], i) => {
    const hg = new BABYLON.TransformNode(`hut_${i}`, scene);
    hg.parent = parent;
    hg.position.set(hx, 3.2, hz);
    hg.rotation.y = rot;
    const body = BABYLON.MeshBuilder.CreateBox(`hutB_${i}`, { width: 6.2, height: 3.8, depth: 4.6 }, scene);
    body.position.y = 1.9; body.material = mat; body.parent = hg;
    const roof = BABYLON.MeshBuilder.CreateCylinder(`hutR_${i}`, { diameterTop: 0, diameterBottom: 9.4, height: 2.8, tessellation: 4 }, scene);
    roof.rotation.y = Math.PI / 4; roof.position.y = 5.1; roof.material = roofMat; roof.parent = hg;
    const win = BABYLON.MeshBuilder.CreateBox(`hutW_${i}`, { width: 1.4, height: 1.1, depth: 4.72 }, scene);
    win.position.y = 2.0; win.material = glowWinMat; win.parent = hg;
  });

  // 3. Ambient Cruising Bornholm Coastal Ferry
  const ferry = new BABYLON.TransformNode('ambientFerry', scene);
  ferry.parent = parent;
  const fHullMat = new BABYLON.PBRMaterial('fHullMat', scene);
  fHullMat.albedoColor = BABYLON.Color3.FromHexString('#1e3a5f');
  fHullMat.roughness = 0.32; fHullMat.metallic = 0.18;
  fHullMat.clearCoat.isEnabled = true; fHullMat.clearCoat.intensity = 0.6;

  const fDeckMat = new BABYLON.PBRMaterial('fDeckMat', scene);
  fDeckMat.albedoColor = BABYLON.Color3.FromHexString('#f8fafc');
  fDeckMat.roughness = 0.42; fDeckMat.metallic = 0.08;

  const fFunnelMat = new BABYLON.PBRMaterial('fFunnelMat', scene);
  fFunnelMat.albedoColor = BABYLON.Color3.FromHexString('#dc2626');
  fFunnelMat.roughness = 0.48; fFunnelMat.metallic = 0.1;

  const fHull = BABYLON.MeshBuilder.CreateBox('fHull', { width: 6.8, height: 3.2, depth: 24 }, scene);
  fHull.position.y = 1.1; fHull.material = fHullMat; fHull.parent = ferry;
  const fDeck = BABYLON.MeshBuilder.CreateBox('fDeck', { width: 6.0, height: 2.8, depth: 15 }, scene);
  fDeck.position.set(0, 4.0, -1.5); fDeck.material = fDeckMat; fDeck.parent = ferry;
  const fBridge = BABYLON.MeshBuilder.CreateBox('fBridge', { width: 5.2, height: 2.1, depth: 6.5 }, scene);
  fBridge.position.set(0, 6.2, -3.5); fBridge.material = fDeckMat; fBridge.parent = ferry;
  const fWin = BABYLON.MeshBuilder.CreateBox('fWin', { width: 6.1, height: 0.8, depth: 12 }, scene);
  fWin.position.set(0, 4.2, -1.5); fWin.material = glowWinMat; fWin.parent = ferry;
  const fFunnel = BABYLON.MeshBuilder.CreateCylinder('fFunnel', { diameterTop: 1.8, diameterBottom: 2.2, height: 3.2, tessellation: 10 }, scene);
  fFunnel.position.set(0, 6.6, 2.8); fFunnel.material = fFunnelMat; fFunnel.parent = ferry;
  world.ferry = ferry;

  // 4. Sailboats in Hammerhavn bay
  const sailMat = new BABYLON.PBRMaterial('sailMat', scene);
  sailMat.albedoColor = BABYLON.Color3.FromHexString('#fffbeb');
  sailMat.roughness = 0.65; sailMat.metallic = 0.02; sailMat.backFaceCulling = false;
  const mastMat = new BABYLON.PBRMaterial('mastMat', scene);
  mastMat.albedoColor = BABYLON.Color3.FromHexString('#4e3628'); mastMat.roughness = 0.9;

  const boatCoords = [[-95, -85], [-125, 42], [68, -114], [80, -112], [92, -135], [-55, -145]];
  boatCoords.forEach(([bx, bz], i) => {
    const g = new BABYLON.TransformNode(`sailboat_${i}`, scene);
    g.parent = parent;
    g.position.set(bx, 0, bz);
    g.rotation.y = i * 1.4;
    const hull = BABYLON.MeshBuilder.CreateBox(`sbH_${i}`, { width: 2.0, height: 0.85, depth: 5.4 }, scene);
    hull.position.y = 0.25; hull.material = fDeckMat; hull.parent = g;
    const mast = BABYLON.MeshBuilder.CreateCylinder(`sbM_${i}`, { diameter: 0.16, height: 6.2, tessellation: 6 }, scene);
    mast.position.y = 3.2; mast.material = mastMat; mast.parent = g;
    const sail = BABYLON.MeshBuilder.CreateBox(`sbS_${i}`, { width: 0.12, height: 4.6, depth: 2.6 }, scene);
    sail.position.set(0, 3.6, 1.35); sail.material = sailMat; sail.parent = g;
    world.boats.push({ node: g, phase: i * 1.7 });
  });

  // 5. Hammerodde Lighthouse with HDR Beacon
  const lx = 190, lz = -260;
  const ly = getTerrainHeight(lx, lz);
  const lhNode = new BABYLON.TransformNode('hammeroddeLH', scene);
  lhNode.parent = parent;
  lhNode.position.set(lx, ly, lz);

  const lhTower = BABYLON.MeshBuilder.CreateCylinder('lhTower', { diameterTop: 5.2, diameterBottom: 7.2, height: 22, tessellation: 16 }, scene);
  lhTower.position.y = 11; lhTower.material = fDeckMat; lhTower.parent = lhNode;
  const lhBand = BABYLON.MeshBuilder.CreateCylinder('lhBand', { diameterTop: 5.7, diameterBottom: 6.1, height: 3.8, tessellation: 16 }, scene);
  lhBand.position.y = 17; lhBand.material = fFunnelMat; lhBand.parent = lhNode;
  const lhLantern = BABYLON.MeshBuilder.CreateCylinder('lhLantern', { diameter: 4.2, height: 2.8, tessellation: 14 }, scene);
  lhLantern.position.y = 22.8; lhLantern.material = glowWinMat; lhLantern.parent = lhNode;
  const lhCap = BABYLON.MeshBuilder.CreateCylinder('lhCap', { diameterTop: 0, diameterBottom: 6.0, height: 4.0, tessellation: 16 }, scene);
  lhCap.position.y = 25.8; lhCap.material = roofMat; lhCap.parent = lhNode;

  const beamNode = new BABYLON.TransformNode('lhBeams', scene);
  beamNode.position.y = 22.8; beamNode.parent = lhNode;
  const beamMat = new BABYLON.StandardMaterial('lhBeamMat', scene);
  beamMat.emissiveColor = BABYLON.Color3.FromHexString('#fff3b0');
  beamMat.disableLighting = true;
  beamMat.alpha = 0.22;
  beamMat.alphaMode = BABYLON.Engine.ALPHA_ADD;
  beamMat.backFaceCulling = false;
  beamMat.disableDepthWrite = true;

  for (const side of [-1, 1]) {
    const b = BABYLON.MeshBuilder.CreateCylinder(`lhBeam_${side}`, { diameterTop: 0.8, diameterBottom: 28, height: 130, tessellation: 12 }, scene);
    b.rotation.x = Math.PI / 2;
    b.position.z = side * 65;
    if (side < 0) b.rotation.x = -Math.PI / 2;
    b.material = beamMat;
    b.parent = beamNode;
  }
  world.lighthouseBeam = beamNode;

  // 6. Animated Dannebrog Flag at Slotsbroen entrance
  const fx = 71, fz = -2.2;
  const fy = getTerrainHeight(fx, fz);
  const pole = BABYLON.MeshBuilder.CreateCylinder('flagPole', { diameterTop: 0.28, diameterBottom: 0.4, height: 14, tessellation: 8 }, scene);
  pole.position.set(fx, fy + 7, fz); pole.material = fDeckMat; pole.parent = parent;

  const fc = document.createElement('canvas');
  fc.width = 128; fc.height = 96;
  const fctx = fc.getContext('2d');
  fctx.fillStyle = '#c8102e'; fctx.fillRect(0, 0, 128, 96);
  fctx.fillStyle = '#ffffff'; fctx.fillRect(36, 0, 16, 96); fctx.fillRect(0, 40, 128, 16);
  const flagTex = canvasToBabylonTex(fc, scene, 'dannebrogTex', { clamp: true });

  const flagMesh = BABYLON.MeshBuilder.CreateGround('dannebrogFlag', { width: 4.5, height: 3.2, subdivisionsX: 10, subdivisionsY: 2, updatable: true }, scene);
  flagMesh.rotation.x = -Math.PI / 2;
  flagMesh.bakeCurrentTransformIntoVertices();
  const fp = flagMesh.getVerticesData(BABYLON.VertexBuffer.PositionKind);
  for (let i = 0; i < fp.length; i += 3) fp[i] += 2.25;
  flagMesh.updateVerticesData(BABYLON.VertexBuffer.PositionKind, fp);
  world.flagBasePos = Float32Array.from(fp);

  const flagMat = new BABYLON.PBRMaterial('flagMat', scene);
  flagMat.albedoTexture = flagTex;
  flagMat.roughness = 0.62; flagMat.metallic = 0.02;
  flagMat.backFaceCulling = false;
  flagMesh.material = flagMat;
  flagMesh.position.set(fx, fy + 12.2, fz);
  flagMesh.rotation.y = 0.5;
  flagMesh.parent = parent;
  world.flagMesh = flagMesh;
}

// ============================================================================
// Wind-Sculpted Nordic Pines & Cliffside Shrubs (ThinInstance Batches!)
// ============================================================================
function buildForestAndFlora(scene, parent) {
  const trunkMat = new BABYLON.PBRMaterial('pineTrunkMat', scene);
  trunkMat.albedoColor = BABYLON.Color3.FromHexString('#4a3325'); trunkMat.roughness = 0.94; trunkMat.metallic = 0.02;
  const pineDark = new BABYLON.PBRMaterial('pineDarkMat', scene);
  pineDark.albedoColor = BABYLON.Color3.FromHexString('#1c3a1f'); pineDark.roughness = 0.88; pineDark.metallic = 0.02;
  const pineMid = new BABYLON.PBRMaterial('pineMidMat', scene);
  pineMid.albedoColor = BABYLON.Color3.FromHexString('#2a4f25'); pineMid.roughness = 0.86; pineMid.metallic = 0.02;
  const goldLeaf = new BABYLON.PBRMaterial('pineGoldMat', scene);
  goldLeaf.albedoColor = BABYLON.Color3.FromHexString('#4f682b'); goldLeaf.roughness = 0.86; goldLeaf.metallic = 0.02;

  const makeBough = (name, mat) => {
    const m = BABYLON.MeshBuilder.CreateIcoSphere(name, { radius: 2.5, subdivisions: 1, updatable: true }, scene);
    const p = m.getVerticesData(BABYLON.VertexBuffer.PositionKind);
    for (let i = 0; i < p.length; i += 3) {
      const x = p[i], y = p[i + 1], z = p[i + 2];
      const n = 1 + 0.25 * Math.sin(x * 1.9 + y * 2.3) * Math.cos(z * 2.1);
      p[i] = x * n * 1.22; p[i + 1] = y * n * 0.62; p[i + 2] = z * n * 1.22;
    }
    m.updateVerticesData(BABYLON.VertexBuffer.PositionKind, p);
    const nrm = new Float32Array(p.length);
    BABYLON.VertexData.ComputeNormals(p, m.getIndices(), nrm);
    m.updateVerticesData(BABYLON.VertexBuffer.NormalKind, nrm);
    m.material = mat;
    m.parent = parent;
    m.receiveShadows = true;
    return m;
  };

  const trunks = BABYLON.MeshBuilder.CreateCylinder('pineTrunks', { diameterTop: 0.56, diameterBottom: 1.12, height: 5.2, tessellation: 7 }, scene);
  trunks.material = trunkMat; trunks.parent = parent;
  const layer1 = makeBough('pineL1', pineDark);
  const layer2 = makeBough('pineL2', pineMid);
  const layer3 = makeBough('pineL3', goldLeaf);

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

  const nT = trees.length;
  const bT = new Float32Array(nT * 16);
  const b1 = new Float32Array(nT * 16);
  const b2 = new Float32Array(nT * 16);
  const b3 = new Float32Array(nT * 16);

  trees.forEach((p, idx) => {
    const tilt = (hash2(idx, 5.1) - 0.5) * 0.16;
    const q = BABYLON.Quaternion.RotationYawPitchRoll(idx * 2.1, tilt, -tilt);
    BABYLON.Matrix.Compose(new BABYLON.Vector3(p.s, p.s, p.s), q, new BABYLON.Vector3(p.x, p.y + 2.2 * p.s, p.z)).copyToArray(bT, idx * 16);
    BABYLON.Matrix.Compose(new BABYLON.Vector3(p.s * 1.25, p.s * 0.95, p.s * 1.25), q, new BABYLON.Vector3(p.x - 0.5 * p.s, p.y + 4.4 * p.s, p.z + 0.4 * p.s)).copyToArray(b1, idx * 16);
    BABYLON.Matrix.Compose(new BABYLON.Vector3(p.s * 0.98, p.s * 0.9, p.s * 0.98), q, new BABYLON.Vector3(p.x + 0.6 * p.s, p.y + 6.0 * p.s, p.z - 0.4 * p.s)).copyToArray(b2, idx * 16);
    BABYLON.Matrix.Compose(new BABYLON.Vector3(p.s * 0.66, p.s * 0.8, p.s * 0.66), q, new BABYLON.Vector3(p.x, p.y + 7.5 * p.s, p.z)).copyToArray(b3, idx * 16);
  });

  trunks.thinInstanceSetBuffer('matrix', bT, 16, true);
  layer1.thinInstanceSetBuffer('matrix', b1, 16, true);
  layer2.thinInstanceSetBuffer('matrix', b2, 16, true);
  layer3.thinInstanceSetBuffer('matrix', b3, 16, true);

  // Coastal cliffside shrubs around Hammershus rim
  const shrubList = [];
  for (let i = 0; i < 110; i++) {
    const ang = hash2(i, 91.2) * Math.PI * 2;
    const rad = 31 + hash2(i, 44.3) * 14;
    const x = Math.cos(ang) * rad;
    const z = Math.sin(ang) * rad;
    const y = getTerrainHeight(x, z);
    if (y > 54) shrubList.push({ x, y, z, s: 0.32 + hash2(i, 17.6) * 0.42 });
  }
  const shrubs = makeBough('cliffShrubs', goldLeaf);
  const bSh = new Float32Array(shrubList.length * 16);
  shrubList.forEach((sh, idx) => {
    const q = BABYLON.Quaternion.RotationYawPitchRoll(idx * 1.4, 0, 0);
    BABYLON.Matrix.Compose(new BABYLON.Vector3(sh.s * 1.1, sh.s * 0.6, sh.s * 1.1), q, new BABYLON.Vector3(sh.x, sh.y + 0.35 * sh.s, sh.z)).copyToArray(bSh, idx * 16);
  });
  shrubs.thinInstanceSetBuffer('matrix', bSh, 16, true);
}

// ============================================================================
// Volumetric Cloud Banks & Flapping Baltic Seagulls
// ============================================================================
function buildVolumetricCloudsAndGulls(scene, world) {
  const cloudTex = createCloudSpriteTexture(scene);
  const sharedCloudMat = new BABYLON.StandardMaterial('cloudBillboardMat', scene);
  sharedCloudMat.diffuseTexture = cloudTex;
  sharedCloudMat.opacityTexture = cloudTex;
  sharedCloudMat.emissiveColor = WEATHER_PRESETS.golden.cloudTint.clone();
  sharedCloudMat.disableLighting = true;
  sharedCloudMat.backFaceCulling = false;
  sharedCloudMat.disableDepthWrite = true;
  sharedCloudMat.alpha = 0.78;
  world.cloudMats.push(sharedCloudMat);

  for (let i = 0; i < 34; i++) {
    const node = new BABYLON.TransformNode(`cloudBank_${i}`, scene);
    const layers = 2 + (i % 3);
    for (let j = 0; j < layers; j++) {
      const sx = 95 + hash2(i, j * 3.1) * 110;
      const sy = 40 + hash2(i, j * 5.7) * 38;
      const plane = BABYLON.MeshBuilder.CreatePlane(`cl_${i}_${j}`, { width: sx, height: sy }, scene);
      plane.position.set((j - 1) * 42, (hash2(j, i) - 0.5) * 14, (hash2(i, j) - 0.5) * 36);
      plane.billboardMode = BABYLON.Mesh.BILLBOARDMODE_ALL;
      plane.material = sharedCloudMat;
      plane.isPickable = false;
      plane.parent = node;
    }
    node.position.set(
      (hash2(i, 1.1) - 0.45) * 1600,
      205 + hash2(i, 2.2) * 125,
      (hash2(i, 3.3) - 0.5) * 1600
    );
    world.clouds.push({ node, speed: 1.4 + hash2(i, 4.4) * 2.4 });
  }

  const gullMat = new BABYLON.StandardMaterial('gullMat', scene);
  gullMat.emissiveColor = BABYLON.Color3.FromHexString('#f8fafc');
  gullMat.disableLighting = true;
  gullMat.backFaceCulling = false;

  for (let i = 0; i < 14; i++) {
    const node = new BABYLON.TransformNode(`gull_${i}`, scene);
    const lw = BABYLON.MeshBuilder.CreatePlane(`gullLW_${i}`, { width: 1.5, height: 0.4, sideOrientation: BABYLON.Mesh.DOUBLESIDE }, scene);
    lw.rotation.x = Math.PI / 2; lw.position.x = -0.75; lw.material = gullMat; lw.parent = node;
    const rw = BABYLON.MeshBuilder.CreatePlane(`gullRW_${i}`, { width: 1.5, height: 0.4, sideOrientation: BABYLON.Mesh.DOUBLESIDE }, scene);
    rw.rotation.x = Math.PI / 2; rw.position.x = 0.75; rw.material = gullMat; rw.parent = node;
    world.seagulls.push({
      node, lw, rw,
      radius: 44 + i * 8,
      angle: i * 0.65,
      speed: 0.21 + (i % 3) * 0.08,
      height: 94 + (i % 4) * 12,
      flapOffset: i * 1.4,
    });
  }
}

// ============================================================================
// Storm Rain Cylinder Envelope (ultra-lightweight scrolling streak texture!)
// ============================================================================
function buildStormRain(scene, world) {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 256;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, 256, 256);
  ctx.strokeStyle = 'rgba(210, 232, 255, 0.48)';
  ctx.lineWidth = 1.5;
  for (let i = 0; i < 110; i++) {
    const rx = Math.random() * 256;
    const ry = Math.random() * 256;
    ctx.beginPath();
    ctx.moveTo(rx, ry);
    ctx.lineTo(rx - 2, ry + 18 + Math.random() * 14);
    ctx.stroke();
  }
  const rainTex = canvasToBabylonTex(c, scene, 'stormRainTex', { repeatU: 4, repeatV: 3, hasAlpha: true });
  const rainMat = new BABYLON.StandardMaterial('stormRainMat', scene);
  rainMat.diffuseTexture = rainTex;
  rainMat.opacityTexture = rainTex;
  rainMat.emissiveColor = new BABYLON.Color3(0.75, 0.88, 1.0);
  rainMat.disableLighting = true;
  rainMat.backFaceCulling = false;
  rainMat.disableDepthWrite = true;
  rainMat.alpha = 0.55;

  const cyl = BABYLON.MeshBuilder.CreateCylinder('stormRainEnv', { diameter: 65, height: 110, tessellation: 16, sideOrientation: BABYLON.Mesh.BACKSIDE }, scene);
  cyl.material = rainMat;
  cyl.isPickable = false;
  cyl.setEnabled(false);

  world.rainMesh = cyl;
  world.rainMat = rainMat;
}
