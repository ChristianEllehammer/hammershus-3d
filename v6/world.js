import * as THREE from 'three';
import { RGBELoader } from 'three/addons/loaders/RGBELoader.js';
import { Reflector } from 'three/addons/objects/Reflector.js';
import {
  loadPBRSet, preloadPBR, getPBRSet, PBR_ROOT, HDR_ROOT, applyWorldTriplanar,
  createGraniteCliffTexture, createSunFlareTexture, createGodRayTexture, createCloudSpriteTexture,
} from './pbr.js?v=40';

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
  // Radial granite ribs + fractured ledges along the sea cliff band
  const cliffBand = smoothstep(24, 39, rCastle) * (1 - smoothstep(48, 78, rCastle));
  const cliffRibs =
    Math.sin(Math.atan2(z, x) * 15.0 + fbm(x * 0.02, z * 0.02, 2) * 3.4) * 1.5 +
    fbm(x * 0.17 + 4.3, z * 0.17 - 2.1, 2) * 2.2;
  const cragsTotal = crags + cliffRibs * cliffBand;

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

  let h = Math.max(castleMesa + cragsTotal, rollingHills, capeHeight, isthmus) - ravineCarve - bayCarve;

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
    sunPos: new THREE.Vector3(-430, 235, -300),
    sunColor: new THREE.Color(0xffe2bd),
    sunIntensity: 3.25,
    hemiSky: new THREE.Color(0xbcd7f5),
    hemiGround: new THREE.Color(0x5d6650),
    hemiIntensity: 0.38,
    skyTop: new THREE.Color(0x1e5fa8),
    skyMid: new THREE.Color(0x6ea6d8),
    skyHorizon: new THREE.Color(0xf1dfc6),
    fogColor: new THREE.Color(0xcfd3d0),
    fogDensity: 0.00024,
    waterDeep: new THREE.Color(0x0a3a58),
    waterShallow: new THREE.Color(0x2a98a8),
    waterSpec: new THREE.Color(0xffe9c4),
    cloudTint: new THREE.Color(0xfff1de),
    flareOpacity: 0.32,
    godRayOpacity: 0.0,
    exposure: 0.95,
    rain: false,
  },
  sunset: {
    sunPos: new THREE.Vector3(-540, 80, -170),
    sunColor: new THREE.Color(0xffa366),
    sunIntensity: 3.05,
    hemiSky: new THREE.Color(0x9daed9),
    hemiGround: new THREE.Color(0x53443c),
    hemiIntensity: 0.45,
    skyTop: new THREE.Color(0x1c2c55),
    skyMid: new THREE.Color(0x62708f),
    skyHorizon: new THREE.Color(0xf4a06e),
    fogColor: new THREE.Color(0xc59a86),
    fogDensity: 0.00030,
    waterDeep: new THREE.Color(0x102c48),
    waterShallow: new THREE.Color(0x3c768e),
    waterSpec: new THREE.Color(0xffc17d),
    cloudTint: new THREE.Color(0xffbfa0),
    flareOpacity: 0.45,
    godRayOpacity: 0.0,
    exposure: 0.95,
    rain: false,
  },
  storm: {
    sunPos: new THREE.Vector3(-260, 240, -180),
    sunColor: new THREE.Color(0xc9d9ec),
    sunIntensity: 1.9,
    hemiSky: new THREE.Color(0x7f95ab),
    hemiGround: new THREE.Color(0x323c38),
    hemiIntensity: 0.95,
    skyTop: new THREE.Color(0x111c2b),
    skyMid: new THREE.Color(0x3a4a5e),
    skyHorizon: new THREE.Color(0x708396),
    fogColor: new THREE.Color(0x687a8c),
    fogDensity: 0.00058,
    waterDeep: new THREE.Color(0x0a2534),
    waterShallow: new THREE.Color(0x21536a),
    waterSpec: new THREE.Color(0xe2f0ff),
    cloudTint: new THREE.Color(0x63758a),
    flareOpacity: 0.0,
    godRayOpacity: 0.0,
    exposure: 0.95,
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
function buildTriplanarTerrain(scene, textures = {}) {
  const size = 1200;
  const segs = 300;
  const geo = new THREE.PlaneGeometry(size, size, segs, segs);
  geo.rotateX(-Math.PI / 2);
  geo.translate(90, 0, 10);

  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    pos.setY(i, getTerrainHeight(pos.getX(i), pos.getZ(i)));
  }
  geo.computeVertexNormals();

  const cliff = textures.cliff || getPBRSet('rock') || getPBRSet('granite') || null;
  const ground = textures.ground || getPBRSet('grass') || getPBRSet('terrain') || null;
  const path = textures.path || getPBRSet('gravel') || null;
  const hasPBR = !!cliff && !!ground;

  const baseMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 1.0,
    metalness: 0.0,
    envMapIntensity: 0.85,
  });

  // Inject world-space triplanar splat mapping: grass heath, granite cliffs,
  // gravel path + shoreline wet rock, with real PBR normals & roughness.
  baseMat.onBeforeCompile = (shader) => {
    if (hasPBR) {
      shader.uniforms.uCliffMap = { value: cliff.map };
      shader.uniforms.uCliffNorm = { value: cliff.normalMap };
      shader.uniforms.uCliffRough = { value: cliff.roughnessMap };
      shader.uniforms.uGroundMap = { value: ground.map };
      shader.uniforms.uGroundNorm = { value: ground.normalMap };
      shader.uniforms.uGroundRough = { value: ground.roughnessMap };
      shader.uniforms.uPathMap = { value: path ? path.map : ground.map };
      shader.uniforms.uPathNorm = { value: path ? path.normalMap : ground.normalMap };
    }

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
         vec4 terrWp = modelMatrix * vec4(transformed, 1.0);
         vTriWorldPos = terrWp.xyz;
         vTriWorldNormal = normalize(mat3(modelMatrix) * objectNormal);`
      );

    const texDecl = hasPBR
      ? `uniform sampler2D uCliffMap;
         uniform sampler2D uCliffNorm;
         uniform sampler2D uCliffRough;
         uniform sampler2D uGroundMap;
         uniform sampler2D uGroundNorm;
         uniform sampler2D uGroundRough;
         uniform sampler2D uPathMap;
         uniform sampler2D uPathNorm;
         float terHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123); }
         float terNoise(vec2 p) {
           vec2 i = floor(p), f = fract(p);
           vec2 u = f * f * (3.0 - 2.0 * f);
           return mix(mix(terHash(i), terHash(i + vec2(1.0, 0.0)), u.x),
                      mix(terHash(i + vec2(0.0, 1.0)), terHash(i + vec2(1.0, 1.0)), u.x), u.y);
         }
         float terFbm(vec2 p) {
           float s = 0.0, a = 0.5;
           for (int i = 0; i < 4; i++) { s += a * terNoise(p); p = p * 2.03 + vec2(11.7, 5.3); a *= 0.5; }
           return s;
         }`
      : '';
    const texSample = hasPBR
      ? `
         vec3 cliffX = texture2D(uCliffMap, vTriWorldPos.zy * 0.030).rgb;
         vec3 cliffY = texture2D(uCliffMap, vTriWorldPos.xz * 0.030).rgb;
         vec3 cliffZ = texture2D(uCliffMap, vTriWorldPos.xy * 0.030).rgb;
         vec3 cliffCol = cliffX * triW.x + cliffY * triW.y + cliffZ * triW.z;
         vec3 cliffDetail = texture2D(uCliffMap, vTriWorldPos.zy * 0.105).rgb * triW.x
                          + texture2D(uCliffMap, vTriWorldPos.xz * 0.105).rgb * triW.y
                          + texture2D(uCliffMap, vTriWorldPos.xy * 0.105).rgb * triW.z;
         cliffCol = mix(cliffCol, cliffDetail, 0.30);
         vec3 gBase = texture2D(uGroundMap, vTriWorldPos.xz * 0.018).rgb;
         vec3 gMid = texture2D(uGroundMap, vTriWorldPos.xz * 0.067).rgb;
         vec3 groundCol = mix(gBase, gMid, 0.34);
         vec3 pathCol = texture2D(uPathMap, vTriWorldPos.xz * 0.055).rgb;
         vec3 pathDetail = texture2D(uPathMap, vTriWorldPos.xz * 0.16).rgb;
         pathCol = mix(pathCol, pathDetail, 0.35);`
      : `
         vec3 cliffCol = vec3(0.62, 0.56, 0.48);
         vec3 groundCol = vec3(0.30, 0.42, 0.20);
         vec3 pathCol = vec3(0.55, 0.50, 0.40);`;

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
         vec3 absN = abs(normalize(vTriWorldNormal));
         vec3 triW = pow(absN, vec3(4.0));
         triW /= max(0.0001, triW.x + triW.y + triW.z);
         ${texSample}
         float macro = terFbm(vTriWorldPos.xz * 0.011 + vec2(4.2, 1.7));
         float midNoise = terFbm(vTriWorldPos.xz * 0.042 + vec2(9.1, 3.3));
         // Lush green vs sun-dried golden coastal heath
         vec3 dryTint = vec3(1.28, 1.10, 0.78);
         vec3 lushTint = vec3(0.86, 1.08, 0.78);
         float lush = smoothstep(0.32, 0.70, macro + (midNoise - 0.5) * 0.22);
         groundCol *= mix(dryTint, lushTint, lush) * (0.88 + 0.34 * macro);
         cliffCol *= mix(vec3(0.94, 0.96, 1.02), vec3(1.06, 1.01, 0.93), macro);
         // Grass vs fractured granite by slope + natural rock outcrops on the heath
         float slopeRock = smoothstep(0.86, 0.58, vTriWorldNormal.y);
         float rockPatch = smoothstep(0.58, 0.78, midNoise) * smoothstep(0.50, 0.86, terNoise(vTriWorldPos.xz * 0.12)) * 0.72;
         float rockMask = clamp(slopeRock + rockPatch * (1.0 - slopeRock), 0.0, 1.0);
         vec3 landCol = mix(groundCol, cliffCol, rockMask);
         // Winding gravel path from the runway to Slotsbroen
         float pathDist = abs(vTriWorldPos.z - 5.5 - sin((vTriWorldPos.x - 64.0) * 0.05) * 6.0);
         float onPath = step(64.0, vTriWorldPos.x) * step(vTriWorldPos.x, 175.0) * (1.0 - smoothstep(2.2, 4.4, pathDist)) * smoothstep(38.0, 50.0, vTriWorldPos.y);
         landCol = mix(landCol, pathCol * vec3(1.05, 1.0, 0.92), onPath * 0.86);
         // Weathered wet rock & sand band at the waterline
         float wetBand = 1.0 - smoothstep(0.6, 5.8, vTriWorldPos.y);
         float sandBand = (1.0 - smoothstep(0.4, 2.8, vTriWorldPos.y)) * smoothstep(-0.4, 1.0, vTriWorldPos.y);
         landCol = mix(landCol, cliffCol * vec3(0.48, 0.47, 0.45), wetBand * 0.85);
         landCol = mix(landCol, vec3(0.58, 0.53, 0.44) * (0.8 + 0.3 * macro), sandBand * 0.55);
         diffuseColor.rgb = landCol;`
      )
      .replace(
        '#include <roughnessmap_fragment>',
        `#include <roughnessmap_fragment>
         ${hasPBR ? `
         float wetRough = 1.0 - smoothstep(0.4, 5.2, vTriWorldPos.y);
         float rockR = texture2D(uCliffRough, vTriWorldPos.zy * 0.030).r * triW.x
                     + texture2D(uCliffRough, vTriWorldPos.xz * 0.030).r * triW.y
                     + texture2D(uCliffRough, vTriWorldPos.xy * 0.030).r * triW.z;
         float groundR = texture2D(uGroundRough, vTriWorldPos.xz * 0.018).r;
         float roughMix = mix(groundR, rockR, rockMask);
         roughMix = mix(roughMix, 0.82, onPath * 0.6);
         roughnessFactor = clamp(roughMix * 0.92 + 0.06, 0.12, 1.0);
         roughnessFactor = mix(roughnessFactor, 0.2, wetRough);` : ''}`
      )
      .replace(
        '#include <normal_fragment_maps>',
        `#include <normal_fragment_maps>
         ${hasPBR ? `
         vec3 gn = texture2D(uGroundNorm, vTriWorldPos.xz * 0.022).xyz * 2.0 - 1.0;
         vec3 gn2 = texture2D(uGroundNorm, vTriWorldPos.xz * 0.105).xyz * 2.0 - 1.0;
         gn = vec3(gn.x + gn2.x * 0.45, gn.z, gn.y + gn2.y * 0.45);
         vec3 triSignT = sign(vTriWorldNormal);
         vec3 bx = texture2D(uCliffNorm, vTriWorldPos.zy * 0.030).xyz * 2.0 - 1.0;
         vec3 by = texture2D(uCliffNorm, vTriWorldPos.xz * 0.030).xyz * 2.0 - 1.0;
         vec3 bz = texture2D(uCliffNorm, vTriWorldPos.xy * 0.030).xyz * 2.0 - 1.0;
         vec3 pwX = vec3(triSignT.x * bx.z, bx.y, bx.x);
         vec3 pwY = vec3(by.x, triSignT.y * by.z, by.y);
         vec3 pwZ = vec3(bz.x, bz.y, triSignT.z * bz.z);
         vec3 rockWorldN = normalize(pwX * triW.x + pwY * triW.y + pwZ * triW.z);
         vec3 grassWorldN = normalize(vec3(gn.x * 0.95, 1.0, gn.y * 0.95));
         vec3 baseN = normalize(vTriWorldNormal);
         vec3 worldN = normalize(mix(grassWorldN, rockWorldN, rockMask) + baseN * 0.65);
         normal = normalize(mat3(viewMatrix) * worldN);` : ''}`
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
  const texSize = 384;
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

  const geo = new THREE.PlaneGeometry(4000, 4000, 160, 160);

  const makeValues = () => ({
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
    uHasEnv: { value: 0.0 },
    uUseReflector: { value: 0.0 },
    uFoamColor: { value: new THREE.Color(0xe6f4f2) },
  });

  const waterVertex = `
    uniform mat4 textureMatrix;
    uniform float uTime;
    uniform float uWaveScale;
    varying vec4 vReflCoord;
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
      vec4 localPos = vec4(position, 1.0);
      localPos.z += h;
      vReflCoord = textureMatrix * localPos;
      vWorldPos = wp.xyz;
      vWaveH = h;
      gl_Position = projectionMatrix * viewMatrix * wp;
    }
  `;

  const waterFragment = `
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
    uniform float uHasEnv;
    uniform sampler2D tDiffuse;
    uniform float uUseReflector;
    uniform vec3 uFoamColor;
    varying vec4 vReflCoord;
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
      float strength = 1.55 * uWaveScale * (0.4 + 0.6 * detailFade);
      return normalize(vec3(-grad.x * strength, 1.0, -grad.y * strength));
    }

    vec3 equirectUV(vec3 d) {
      return vec3(atan(d.z, d.x) * 0.15915494 + 0.5, asin(clamp(d.y, -1.0, 1.0)) * 0.31830989 + 0.5, 0.0);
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
      float shallowFactor = smoothstep(-4.5, 1.4, terrainH) * edgeFade;

      vec3 baseCol = mix(uDeepColor, uShallowColor, pow(shallowFactor, 0.72));
      float sss = pow(max(dot(V, -L + N * 0.55), 0.0), 4.0) * max(0.0, vWaveH + microH + 0.35) * 0.55;
      baseCol += vec3(0.06, 0.48, 0.46) * sss * (0.4 + 0.6 * shallowFactor);

      // Fresnel reflection: HDRI sky + real-time planar reflector
      vec3 R = reflect(-V, N);
      vec3 envRefl = mix(uHorizonColor * 1.04, uSkyColor, smoothstep(0.0, 0.42, max(R.y, 0.0)));
      if (uHasEnv > 0.5) {
        vec3 envSample = texture2D(uEnvMap, equirectUV(normalize(R)).xy).rgb;
        envRefl = mix(envRefl, min(envSample, vec3(3.4)), 0.82);
      }
      float ndv = max(dot(N, V), 0.0);
      float fresnel = 0.025 + 0.975 * pow(1.0 - ndv, 5.0);
      vec3 col = mix(baseCol, envRefl, clamp(fresnel * 1.05, 0.04, 0.97));

      if (uUseReflector > 0.5) {
        vec2 ruv = vReflCoord.xy / max(vReflCoord.w, 0.0001);
        ruv += N.xz * (0.045 / (1.0 + dist * 0.003));
        vec3 planarRefl = texture2D(tDiffuse, clamp(ruv, 0.002, 0.998)).rgb;
        col = mix(col, planarRefl, clamp(fresnel * 1.15, 0.0, 0.92));
      }

      // GGX microfacet sparkling sun glitter
      vec3 H = normalize(L + V);
      float ndh = max(dot(N, H), 0.0);
      float alpha = mix(0.028, 0.085, 1.0 - detailFade);
      float a2 = alpha * alpha;
      float denom = ndh * ndh * (a2 - 1.0) + 1.0;
      float ggx = a2 / (3.14159 * denom * denom + 0.0001);
      col += uSunColor * min(ggx * 0.13, 2.8) * max(dot(N, L), 0.0);
      col += uSunColor * pow(ndh, 40.0) * 0.22;

      // Depth-based shoreline whitewater foam
      float shoreWave = sin(terrainH * 3.2 - uTime * 3.0 + microH * 4.5);
      float foamEdge = smoothstep(-1.15, 0.42, terrainH) * (1.0 - smoothstep(0.4, 2.2, terrainH)) * edgeFade;
      float foam = smoothstep(0.16, 0.74, foamEdge + shoreWave * 0.28 * foamEdge);
      float crestFoam = smoothstep(0.78, 1.3, vWaveH + microH * 0.8) * 0.22 * detailFade;
      col = mix(col, uFoamColor, clamp(foam * 0.88 + crestFoam, 0.0, 0.92));

      float fogFactor = 1.0 - exp(-pow(dist * uFogDensity, 2.0));
      col = mix(col, uFogColor, clamp(fogFactor, 0.0, 1.0));

      gl_FragColor = vec4(col, 1.0);
    }
  `;

  const shaderDef = {
    name: 'BalticWaterShader',
    uniforms: {
      color: { value: null },
      tDiffuse: { value: null },
      textureMatrix: { value: null },
      ...makeValues(),
    },
    vertexShader: waterVertex,
    fragmentShader: waterFragment,
  };

  // Planar Reflector IS the water surface (full custom water shader sampling
  // the reflector's render target). Falls back to an HDRI-only ShaderMaterial.
  let mesh;
  let reflector = null;
  let reflectionEnabled = true;
  let activeUniforms;
  try {
    reflector = new Reflector(geo, {
      shader: shaderDef,
      clipBias: 0.003,
      textureWidth: 1024,
      textureHeight: 1024,
      color: 0xffffff,
      multisample: 4,
    });
    reflector.rotation.x = -Math.PI / 2;
    reflector.position.y = 0.02;
    mesh = reflector;
    activeUniforms = reflector.material.uniforms;
    activeUniforms.uUseReflector.value = 1.0;
    activeUniforms.uHeightMap.value = heightTex;
    activeUniforms.uEnvMap.value = null;
    activeUniforms.uHasEnv.value = 0.0;
    const origOBR = reflector.onBeforeRender.bind(reflector);
    reflector.onBeforeRender = function (r, s, c) {
      if (!reflectionEnabled) return;
      origOBR(r, s, c);
    };
  } catch (e) {
    console.warn('[v6] Reflector unavailable, falling back to HDRI reflections:', e.message);
    const mat = new THREE.ShaderMaterial({
      uniforms: shaderDef.uniforms,
      vertexShader: waterVertex,
      fragmentShader: waterFragment,
    });
    mesh = new THREE.Mesh(geo, mat);
    mesh.rotation.x = -Math.PI / 2;
    activeUniforms = mat.uniforms;
    activeUniforms.uUseReflector.value = 0.0;
  }
  scene.add(mesh);

  const setReflectionEnabled = (on) => {
    reflectionEnabled = !!on && !!reflector;
    activeUniforms.uUseReflector.value = reflectionEnabled ? 1.0 : 0.0;
  };

  return {
    mesh,
    uniforms: activeUniforms,
    reflector,
    setReflectionEnabled,
    useReflector: !!reflector,
  };
}

// ============================================================================
// Volumetric 3D Cloud Deck (altitude-banded 260m–440m)
// ============================================================================
function buildVolumetricCloudsAndGulls(scene, world) {
  // Real HDRI pure skies now carry the clouds; only animate gulls here.
  world.cloudLayers = [];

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
    hdrTex: null,
    envRT: null,
    hdriReady: false,
    applyWeather: null,
    update: null,
  };

  const hemiLight = new THREE.HemisphereLight(0xbce2ff, 0x454f3c, 0.82);
  scene.add(hemiLight);
  world.hemiLight = hemiLight;

  const sunLight = new THREE.DirectionalLight(0xffd299, 3.4);
  sunLight.position.copy(WEATHER_PRESETS.golden.sunPos);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(3072, 3072);
  sunLight.shadow.camera.near = 20;
  sunLight.shadow.camera.far = 1100;
  const dShadow = 145;
  sunLight.shadow.camera.left = -dShadow;
  sunLight.shadow.camera.right = dShadow;
  sunLight.shadow.camera.top = dShadow;
  sunLight.shadow.camera.bottom = -dShadow;
  sunLight.shadow.bias = -0.00028;
  sunLight.shadow.normalBias = 0.035;
  scene.add(sunLight);
  scene.add(sunLight.target);
  world.sunLight = sunLight;

  // Cool sky fill from the anti-solar side (classic warm-key / cool-fill lighting)
  const fillLight = new THREE.DirectionalLight(0x9ec5ff, 0.3);
  fillLight.position.set(420, 160, 320);
  scene.add(fillLight);
  world.fillLight = fillLight;

  // Procedural sky dome kept only as a fallback if HDRI loading fails.
  world.sky = createSkyDomeMesh(2050, 'golden');
  world.sky.mesh.visible = false;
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

  // God-ray billboards disabled: real HDRI skies supply clean atmospheric light.
  const seaRes = createBalticSea(scene, world);
  scene.add(seaRes.mesh);
  world.sea = {
    mesh: seaRes.mesh,
    uniforms: seaRes.uniforms,
    reflector: seaRes.reflector,
    setReflectionEnabled: seaRes.setReflectionEnabled,
  };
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
    }
    currentEnvRT = pmrem.fromScene(envScene, 0.035);
    scene.environment = currentEnvRT.texture;
    scene.background = currentEnvRT.texture;
    world.sky.mesh.visible = true;
    world.hdriReady = false;
    if (world.sea.uniforms.uEnvMap) world.sea.uniforms.uEnvMap.value = null;
    if (world.sea.uniforms.uHasEnv) world.sea.uniforms.uHasEnv.value = 0.0;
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

    world.sunDir = p.sunPos.clone().normalize();
    sunLight.position.copy(p.sunPos);
    sunLight.color.copy(p.sunColor);
    sunLight.intensity = p.sunIntensity;

    hemiLight.color.copy(p.hemiSky);
    hemiLight.groundColor.copy(p.hemiGround);
    hemiLight.intensity = p.hemiIntensity;

    const sunDir = world.sunDir;
    if (world.fillLight) {
      world.fillLight.position.set(-sunDir.x * 420, 170, -sunDir.z * 420);
      world.fillLight.intensity = presetKey === 'storm' ? 0.26 : 0.32;
      world.fillLight.color.setHex(presetKey === 'sunset' ? 0x8fb0ff : 0xa7ccff);
    }
    sunFlare.position.copy(sunDir).multiplyScalar(1450);
    sunFlare.material.opacity = p.flareOpacity;
    sunFlare.material.color.copy(p.sunColor);
    sunFlare.scale.set(300, 190, 1);

    scene.fog = new THREE.FogExp2(p.fogColor.getHex(), p.fogDensity);

    world.sea.uniforms.uSunDir.value.copy(sunDir);
    world.sea.uniforms.uWaveScale.value = presetKey === 'storm' ? 1.85 : 1.0;

    if (world.rainSystem) world.rainSystem.visible = p.rain;

    renderer.toneMappingExposure = p.exposure;

    // Load real HDRI -> crisp equirect background + PMREM environment + water IBL
    try {
      const hdrUrl = HDR_ROOT + presetKey + '.hdr';
      const hdr = await new Promise((resolve, reject) => {
        new RGBELoader().load(hdrUrl, resolve, undefined, reject);
      });
      hdr.mapping = THREE.EquirectangularReflectionMapping;
      if (currentEnvRT) currentEnvRT.dispose();
      currentEnvRT = pmrem.fromEquirectangular(hdr);
      scene.environment = currentEnvRT.texture;
      scene.background = hdr;
      scene.backgroundIntensity = 0.5;
      scene.environmentIntensity = 0.58;
      world.hdrTex = hdr;
      world.hdriReady = true;
      world.sky.mesh.visible = false;
      world.sea.uniforms.uEnvMap.value = hdr;
      world.sea.uniforms.uHasEnv.value = 1.0;
    } catch (e) {
      console.warn('[v6] HDRI load failed for ' + presetKey + ', using procedural env:', e.message);
      rebuildEnvMap(presetKey);
    }
  };

  world.update = (elapsed, rawDt, focusPos) => {
    world.sea.uniforms.uTime.value = elapsed;
    if (world.timeUniform) world.timeUniform.value = elapsed;
    // Keep the sun shadow frustum centered on the action (castle in menu, jet in flight)
    if (world.sunDir && focusPos) {
      sunLight.target.position.set(focusPos.x, Math.max(8, focusPos.y - 18), focusPos.z);
      sunLight.position.copy(world.sunDir).multiplyScalar(520).add(sunLight.target.position);
      sunLight.target.updateMatrixWorld();
    }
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
  const timeUniform = { value: 0 };
  world.timeUniform = timeUniform;
  buildTriplanarTerrain(landGroup, textures);
  buildSeaStacksAndHammerhavn(landGroup, world);
  buildForestAndFlora(landGroup, timeUniform);
  buildVolumetricCloudsAndGulls(scene, world);
  buildRainSystem(scene, world);

  return world;
}

// ============================================================================
// Sea Stacks, Hammerhavn Village, Ferry & Lighthouse (unchanged from v5)
// ============================================================================
function buildSeaStacksAndHammerhavn(scene, world) {
  const granite = getPBRSet('rock') || getPBRSet('granite') || null;
  const rockMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.82,
    metalness: 0.02,
    envMapIntensity: 0.85,
  });
  if (granite) {
    applyWorldTriplanar(rockMat, granite, {
      scale: 0.055, bump: 1.45, roughMul: 0.95, mottle: 0.26, wetY: 0.5, moss: 0.12,
    });
  } else {
    const tex = createGraniteCliffTexture();
    rockMat.map = tex.map;
    rockMat.normalMap = tex.normalMap;
    rockMat.normalScale.set(1.8, 1.8);
    rockMat.roughness = 0.6;
  }

  const stackGeo = new THREE.IcosahedronGeometry(1, 3);
  const sp = stackGeo.attributes.position;
  for (let i = 0; i < sp.count; i++) {
    const x = sp.getX(i), y = sp.getY(i), z = sp.getZ(i);
    const jag = 1 + 0.26 * Math.sin(x * 3.4 + z * 2.9) * Math.cos(y * 2.8)
                  + 0.12 * Math.sin(y * 5.1 + x * 1.7) * Math.cos(z * 4.3);
    sp.setXYZ(i, x * jag, y * jag * 0.92, z * jag);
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
  // Extra protruding granite outcrops & ledges along the Hammershus sea cliffs
  for (let i = 0; i < 170; i++) {
    const ang = hash2(i, 301.1) * Math.PI * 2;
    const rad = 33 + hash2(i, 309.7) * 33;
    const x = Math.cos(ang) * rad;
    const z = Math.sin(ang) * rad;
    const y = getTerrainHeight(x, z);
    if (y > 5 && y < 68) {
      rockList.push({
        x, y: y - 0.6, z,
        sx: 1.7 + hash2(i, 311.3) * 3.5,
        sy: 1.2 + hash2(i, 313.9) * 2.6,
        sz: 1.6 + hash2(i, 317.1) * 3.2,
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
  const wakeC = document.createElement('canvas');
  wakeC.width = 64; wakeC.height = 256;
  const wctx = wakeC.getContext('2d');
  const wg = wctx.createLinearGradient(0, 0, 0, 256);
  wg.addColorStop(0, 'rgba(230,245,255,0.72)');
  wg.addColorStop(0.35, 'rgba(230,245,255,0.34)');
  wg.addColorStop(1, 'rgba(230,245,255,0.0)');
  wctx.fillStyle = wg;
  wctx.beginPath();
  wctx.moveTo(22, 0); wctx.lineTo(42, 0); wctx.lineTo(64, 256); wctx.lineTo(0, 256);
  wctx.closePath(); wctx.fill();
  const wakeTex = new THREE.CanvasTexture(wakeC);
  wakeTex.colorSpace = THREE.SRGBColorSpace;
  const wakeMat = new THREE.MeshBasicMaterial({
    map: wakeTex, transparent: true, opacity: 0.85, side: THREE.DoubleSide, depthWrite: false,
  });
  const wake = new THREE.Mesh(new THREE.PlaneGeometry(13, 46), wakeMat);
  wake.rotation.x = -Math.PI / 2;
  wake.position.set(0, 0.25, -30);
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
  const geo = new THREE.IcosahedronGeometry(2.5, 3);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    const n = 1
      + 0.24 * Math.sin(x * 1.9 + y * 2.3) * Math.cos(z * 2.1)
      + 0.10 * Math.sin(x * 4.7 - z * 3.9 + y * 2.2);
    pos.setXYZ(i, x * n * 1.25, y * n * 0.62, z * n * 1.25);
  }
  geo.computeVertexNormals();
  return geo;
}

function makeFoliageMaterialMottled(baseColor, envInt = 0.35, timeUniform = null) {
  const mat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.9,
    metalness: 0.0,
    envMapIntensity: envInt,
  });
  mat.onBeforeCompile = (shader) => {
    if (timeUniform) shader.uniforms.uWindTime = timeUniform;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>
        uniform float uWindTime;
        varying vec3 vFolWP;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        float folSway = max(0.0, position.y + 1.6) * 0.028;
        transformed.x += sin(uWindTime * 1.35 + float(gl_InstanceID) * 1.37) * folSway;
        transformed.z += cos(uWindTime * 1.12 + float(gl_InstanceID) * 0.79) * folSway * 0.75;`)
      .replace('#include <worldpos_vertex>', `#include <worldpos_vertex>
        vFolWP = (modelMatrix * vec4(transformed, 1.0)).xyz;`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
        varying vec3 vFolWP;
        float folHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float folNoise(vec2 p) {
          vec2 i = floor(p), f = fract(p);
          vec2 u = f * f * (3.0 - 2.0 * f);
          return mix(mix(folHash(i), folHash(i + vec2(1.0, 0.0)), u.x),
                     mix(folHash(i + vec2(0.0, 1.0)), folHash(i + vec2(1.0, 1.0)), u.x), u.y);
        }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        float folM = folNoise(vFolWP.xz * 0.6 + vFolWP.y * 0.45) * 0.6
                   + folNoise(vFolWP.xz * 1.9 - vFolWP.y * 1.1) * 0.4;
        diffuseColor.rgb *= 0.65 + 0.7 * folM;`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        float folRough = folNoise(vFolWP.xz * 1.15 + vFolWP.y * 0.9);
        roughnessFactor = clamp(0.82 + folRough * 0.18, 0.0, 1.0);`);
  };
  mat.customProgramCacheKey = () => 'foliage-mottle-wind';
  return mat;
}

function createSpruceTierGeo() {
  const geo = new THREE.ConeGeometry(1, 1, 11, 3);
  geo.translate(0, 0.5, 0);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    const r = Math.hypot(x, z);
    if (r > 0.02) {
      const ang = Math.atan2(z, x);
      const jag = 1 + 0.17 * Math.sin(ang * 5 + y * 7.5) + 0.09 * Math.sin(ang * 9 + y * 13);
      pos.setX(i, Math.cos(ang) * r * jag);
      pos.setZ(i, Math.sin(ang) * r * jag);
    }
    pos.setY(i, y + 0.035 * Math.sin(x * 9 + z * 7));
  }
  geo.computeVertexNormals();
  return geo;
}

function buildGrassTufts(scene, timeUniform) {
  // Alpha-tested crossed grass tufts for lush close-up heath detail around Hammershus
  const c = document.createElement('canvas');
  c.width = 64; c.height = 64;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, 64, 64);
  const blades = 11;
  for (let i = 0; i < blades; i++) {
    const bx = 6 + (i / (blades - 1)) * 52 + Math.sin(i * 7.3) * 3;
    const h = 34 + ((i * 17) % 24);
    const lean = ((i % 5) - 2) * 4.5;
    const w = 2.2 + (i % 3) * 0.7;
    const grad = ctx.createLinearGradient(bx, 64, bx + lean, 64 - h);
    grad.addColorStop(0, 'rgba(52, 74, 32, 1)');
    grad.addColorStop(0.65, 'rgba(104, 130, 58, 1)');
    grad.addColorStop(1, 'rgba(160, 164, 88, 1)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(bx - w, 64);
    ctx.quadraticCurveTo(bx - w * 0.5 + lean * 0.4, 64 - h * 0.55, bx + lean, 64 - h);
    ctx.quadraticCurveTo(bx + w * 0.5 + lean * 0.4, 64 - h * 0.5, bx + w, 64);
    ctx.closePath();
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;

  const positions = new Float32Array([
    -0.75, 0, 0,  0.75, 0, 0,  0.75, 1, 0,  -0.75, 1, 0,
    0, 0, -0.75,  0, 0, 0.75,  0, 1, 0.75,  0, 1, -0.75,
  ]);
  const uvs = new Float32Array([0,0, 1,0, 1,1, 0,1,  0,0, 1,0, 1,1, 0,1]);
  const indices = [0,1,2, 0,2,3, 4,5,6, 4,6,7];
  const gGeo = new THREE.BufferGeometry();
  gGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  gGeo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  gGeo.setIndex(indices);
  gGeo.computeVertexNormals();

  const gMat = new THREE.MeshStandardMaterial({
    map: tex,
    alphaTest: 0.42,
    side: THREE.DoubleSide,
    roughness: 1.0,
    metalness: 0.0,
    envMapIntensity: 0.45,
  });
  gMat.onBeforeCompile = (shader) => {
    if (timeUniform) shader.uniforms.uWindTime = timeUniform;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>
        uniform float uWindTime;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        float gSway = position.y * 0.075;
        transformed.x += sin(uWindTime * 1.85 + float(gl_InstanceID) * 0.83) * gSway;
        transformed.z += cos(uWindTime * 1.5 + float(gl_InstanceID) * 0.57) * gSway * 0.7;`);
  };
  gMat.customProgramCacheKey = () => 'grass-wind';

  const spots = [];
  for (let i = 0; i < 4800; i++) {
    const x = -45 + hash2(i, 201.7) * 200;
    const z = -85 + hash2(i, 207.1) * 190;
    const y = getTerrainHeight(x, z);
    if (y < 26 || y > 73) continue;
    if (Math.hypot(x, z) < 35) continue;
    const pathDist = Math.abs(z - 5.5 - Math.sin((x - 64) * 0.05) * 6);
    if (x > 58 && x < 180 && pathDist < 5.5) continue;
    const hx = getTerrainHeight(x + 2, z) - y;
    const hz = getTerrainHeight(x, z + 2) - y;
    if (Math.hypot(hx, hz) > 1.6) continue;
    spots.push({ x, y, z, s: 0.8 + hash2(i, 211.3) * 1.2, rot: hash2(i, 219.9) * Math.PI });
  }
  const tufts = new THREE.InstancedMesh(gGeo, gMat, spots.length);
  const dummy = new THREE.Object3D();
  const col = new THREE.Color();
  const palette = [0x748f44, 0x849a50, 0x95a05a, 0x67813a, 0xa89855, 0x7d9343, 0x8a7a9a];
  spots.forEach((sp, i) => {
    dummy.position.set(sp.x, sp.y - 0.06, sp.z);
    dummy.rotation.set(0, sp.rot, 0);
    dummy.scale.set(sp.s, sp.s * (0.85 + hash2(i, 223.1) * 0.5), sp.s);
    dummy.updateMatrix();
    tufts.setMatrixAt(i, dummy.matrix);
    col.setHex(palette[i % palette.length]);
    col.offsetHSL(0, 0, (hash2(i, 229.7) - 0.5) * 0.08);
    tufts.setColorAt(i, col);
  });
  tufts.instanceMatrix.needsUpdate = true;
  if (tufts.instanceColor) tufts.instanceColor.needsUpdate = true;
  tufts.receiveShadow = true;
  tufts.castShadow = false;
  scene.add(tufts);
}

function buildForestAndFlora(scene, timeUniform) {
  const trunkGeo = new THREE.CylinderGeometry(0.28, 0.56, 5.2, 7);
  const boughGeo = createFoliageBoughGeo();
  const spruceGeo = createSpruceTierGeo();
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x4a3325, roughness: 0.94 });
  const foliageMat = makeFoliageMaterialMottled(0xffffff, 0.32, timeUniform);

  const broadleaf = [];
  const conifers = [];
  for (let i = 0; i < 640; i++) {
    const x = 60 + hash2(i, 13.3) * 325;
    const z = -130 + hash2(i, 31.7) * 410;
    const y = getTerrainHeight(x, z);
    const onPath = x > 64 && x < 175 && Math.abs(z - 5.5 - Math.sin((x - 64) * 0.05) * 6) < 7;
    if (y > 15 && y < 80 && !onPath && Math.hypot(x - 70, z - 5) > 15 && Math.hypot(x, z) > 41) {
      const entry = { x, y, z, s: 0.65 + hash2(i, 73.1) * 1.05, seed: i };
      if (hash2(i, 407.3) < 0.56) conifers.push(entry);
      else broadleaf.push(entry);
    }
  }

  const dummy = new THREE.Object3D();
  const col = new THREE.Color();

  // --- Conifers / Bornholm spruce & pine: 3 jagged stacked tiers ---
  const cTrunks = new THREE.InstancedMesh(trunkGeo, trunkMat, conifers.length);
  const cTiers = [0, 1, 2].map(() => new THREE.InstancedMesh(spruceGeo, foliageMat, conifers.length));
  const pinePalette = [0x1f3921, 0x244125, 0x294828, 0x1c331e, 0x2d4a29, 0x223c20];
  conifers.forEach((p, idx) => {
    const tilt = (hash2(idx, 5.1) - 0.5) * 0.10;
    dummy.rotation.set(tilt, idx * 2.1, -tilt);
    dummy.scale.set(p.s * 0.9, p.s * 1.05, p.s * 0.9);
    dummy.position.set(p.x, p.y + 2.2 * p.s, p.z);
    dummy.updateMatrix();
    cTrunks.setMatrixAt(idx, dummy.matrix);

    const tiers = [
      [2.85, 4.6, 2.0],
      [2.15, 4.1, 4.35],
      [1.45, 3.6, 6.55],
    ];
    const baseCol = pinePalette[idx % pinePalette.length];
    for (let t = 0; t < 3; t++) {
      const [rad, hgt, oy] = tiers[t];
      dummy.rotation.set(tilt * (1 + t * 0.4), idx * 2.1 + t * 0.8, -tilt);
      dummy.scale.set(p.s * rad, p.s * hgt, p.s * rad);
      dummy.position.set(p.x, p.y + oy * p.s, p.z);
      dummy.updateMatrix();
      cTiers[t].setMatrixAt(idx, dummy.matrix);
      col.setHex(baseCol);
      col.offsetHSL((hash2(idx, 17.1 + t) - 0.5) * 0.02, 0, (hash2(idx, 19.3 + t) - 0.5) * 0.055 + (t - 1) * 0.012);
      cTiers[t].setColorAt(idx, col);
    }
  });
  cTrunks.castShadow = true;
  cTrunks.receiveShadow = true;
  scene.add(cTrunks);
  cTiers.forEach((ly) => {
    ly.castShadow = true;
    ly.receiveShadow = true;
    if (ly.instanceColor) ly.instanceColor.needsUpdate = true;
    scene.add(ly);
  });

  // --- Broadleaf coastal trees: 4 irregular canopy clusters ---
  const bTrunks = new THREE.InstancedMesh(trunkGeo, trunkMat, broadleaf.length);
  const layers = Array.from({ length: 4 }, () => new THREE.InstancedMesh(boughGeo, foliageMat, broadleaf.length));
  const leafPalette = [0x2b4322, 0x334c25, 0x3c5427, 0x465a2a, 0x56592c, 0x263d20, 0x3f4f24];
  broadleaf.forEach((p, idx) => {
    const tilt = (hash2(idx, 5.1) - 0.5) * 0.14;
    dummy.rotation.set(tilt, idx * 2.1, -tilt);
    dummy.scale.setScalar(p.s);
    dummy.position.set(p.x, p.y + 2.2 * p.s, p.z);
    dummy.updateMatrix();
    bTrunks.setMatrixAt(idx, dummy.matrix);

    const offs = [
      [-0.55, 4.5, 0.35, 1.24, 0.92, 1.24],
      [0.55, 5.9, -0.35, 0.98, 0.86, 0.98],
      [-0.25, 7.25, -0.15, 0.70, 0.78, 0.70],
      [0.18, 8.15, 0.12, 0.46, 0.66, 0.46],
    ];
    const baseCol = leafPalette[idx % leafPalette.length];
    for (let l = 0; l < 4; l++) {
      const [ox, oy, oz, sx, sy, sz] = offs[l];
      dummy.rotation.set(tilt + (l % 2 ? 0.08 : -0.04), idx * 2.1 + l * 1.3, -tilt);
      dummy.scale.set(p.s * sx, p.s * sy, p.s * sz);
      dummy.position.set(p.x + ox * p.s, p.y + oy * p.s, p.z + oz * p.s);
      dummy.updateMatrix();
      layers[l].setMatrixAt(idx, dummy.matrix);
      col.setHex(baseCol);
      col.offsetHSL((hash2(idx, 7.7 + l) - 0.5) * 0.025, 0, (hash2(idx, 9.1 + l) - 0.5) * 0.08 + l * 0.015);
      layers[l].setColorAt(idx, col);
    }
  });
  bTrunks.castShadow = true;
  bTrunks.receiveShadow = true;
  scene.add(bTrunks);
  layers.forEach((ly) => {
    ly.castShadow = true;
    ly.receiveShadow = true;
    if (ly.instanceColor) ly.instanceColor.needsUpdate = true;
    scene.add(ly);
  });

  // --- Heather / low shrubs around the plateau rim ---
  const shrubList = [];
  for (let i = 0; i < 170; i++) {
    const ang = hash2(i, 91.2) * Math.PI * 2;
    const rad = 36 + hash2(i, 44.3) * 20;
    const x = Math.cos(ang) * rad;
    const z = Math.sin(ang) * rad;
    const y = getTerrainHeight(x, z);
    if (y > 52) shrubList.push({ x, y, z, s: 0.28 + hash2(i, 17.6) * 0.44 });
  }
  const shrubs = new THREE.InstancedMesh(boughGeo, foliageMat, shrubList.length);
  shrubList.forEach((sh, idx) => {
    dummy.position.set(sh.x, sh.y + 0.32 * sh.s, sh.z);
    dummy.scale.set(sh.s * 1.15, sh.s * 0.58, sh.s * 1.15);
    dummy.rotation.set(0, idx * 1.4, 0);
    dummy.updateMatrix();
    shrubs.setMatrixAt(idx, dummy.matrix);
    col.setHex(idx % 4 === 0 ? 0x5c5a34 : (idx % 5 === 0 ? 0x4b3f5c : 0x314423));
    col.offsetHSL(0, 0, (hash2(idx, 51.3) - 0.5) * 0.06);
    shrubs.setColorAt(idx, col);
  });
  if (shrubs.instanceColor) shrubs.instanceColor.needsUpdate = true;
  shrubs.castShadow = true;
  shrubs.receiveShadow = true;
  scene.add(shrubs);

  buildGrassTufts(scene, timeUniform);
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


