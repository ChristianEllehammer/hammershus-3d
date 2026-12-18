import * as THREE from 'three';
import { createTerrainDetailPBR, createCloudSpriteTexture, createSunFlareTexture } from './pbr.js';

// ============================================================================
// Deterministic Noise & Northern Bornholm Coastal Terrain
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
  // 1. Main Hammershus 74m granite promontory centered around (0, 0)
  const dx = x * 0.94;
  const dz = z * 0.9;
  const rCastle = Math.hypot(dx, dz);
  const castleMesa = (1 - smoothstep(34, 58, rCastle)) * 71;
  const crags =
    (fbm(x * 0.036, z * 0.036, 4) * 7.5 + fbm(x * 0.095, z * 0.095, 2) * 2.4) *
    smoothstep(20, 48, rCastle) *
    (1 - smoothstep(50, 84, rCastle));

  // 2. Mainland Bornholm rolling heathland & Slotslyngen ridge (East & South)
  const eastMask =
    smoothstep(54, 86, x) *
    smoothstep(-135, -35, z) *
    (1 - smoothstep(280, 520, z)) *
    (1 - smoothstep(360, 620, x));
  const southCoast =
    smoothstep(-18, 68, z) *
    smoothstep(-38, 36, x) *
    (1 - smoothstep(360, 580, z)) *
    (1 - smoothstep(340, 560, x));
  const mainlandFactor = Math.max(eastMask, southCoast * 0.94);
  const rollingHills =
    (56 + fbm(x * 0.008 + 3.1, z * 0.008 - 1.7, 4) * 25 + fbm(x * 0.028, z * 0.028, 3) * 5.2) *
    mainlandFactor;

  // 3. Dramatic ravine under Slotsbroen (x ~ 44..60)
  const ravineDx = (x - 50.5) / 13.5;
  const ravineDz = (z - 4.5) / 38;
  const ravineCarve = Math.exp(-(ravineDx * ravineDx + ravineDz * ravineDz)) * 25;

  // 4. Hammerhavn small bay indentation north-east of Hammershus
  const bayDx = (x - 95) / 42;
  const bayDz = (z + 115) / 48;
  const bayCarve = Math.exp(-(bayDx * bayDx + bayDz * bayDz)) * 34;

  // 5. Hammerknuden / Hammerodde northern granite cape
  const rCape = Math.hypot((x - 185) * 0.76, (z + 255) * 0.84);
  const capeHeight = (1 - smoothstep(42, 136, rCape)) * (56 + fbm(x * 0.022, z * 0.022, 3) * 11);

  const isthmusDx = (x - 165) / 46;
  const isthmusDz = (z + 135) / 118;
  const isthmus = Math.exp(-(isthmusDx * isthmusDx + isthmusDz * isthmusDz)) * 27;

  let h = Math.max(castleMesa + crags, rollingHills, capeHeight, isthmus) - ravineCarve - bayCarve;

  // Gently sculpted fortress plateau around 70.5m
  const flatTop = 1 - smoothstep(22, 36, rCastle);
  h = h * (1 - flatTop) + (70.5 + fbm(x * 0.045, z * 0.045, 2) * 0.85) * flatTop;

  // Approach hill landing smoothly at bridge east end (x=66..84, z=5)
  const approachMask = Math.exp(-Math.pow((x - 74) / 14, 2) - Math.pow((z - 6) / 14, 2));
  h = h * (1 - approachMask * 0.7) + 68.8 * (approachMask * 0.7);

  if (h < 1.6) {
    h = h - (1.6 - h) * 3.2;
  }

  return Math.max(-16, h);
}

// ============================================================================
// Weather & Time-of-Day Presets (Cinematic HDR Palette)
// ============================================================================
export const WEATHER_PRESETS = {
  golden: {
    sunPos: new THREE.Vector3(-420, 175, -240),
    sunColor: new THREE.Color(0xffebd0),
    sunIntensity: 3.1,
    hemiSky: new THREE.Color(0xd2eeff),
    hemiGround: new THREE.Color(0x4b5c43),
    hemiIntensity: 0.92,
    skyTop: new THREE.Color(0x164e8c),
    skyMid: new THREE.Color(0x5299d4),
    skyHorizon: new THREE.Color(0xfce3c2),
    fogColor: new THREE.Color(0xc9dfee),
    fogDensity: 0.00052,
    waterDeep: new THREE.Color(0x072d47),
    waterShallow: new THREE.Color(0x18748a),
    waterSpec: new THREE.Color(0xfff1cf),
    cloudTint: new THREE.Color(0xfff7ed),
    flareOpacity: 0.85,
    exposure: 1.08,
    rain: false,
  },
  sunset: {
    sunPos: new THREE.Vector3(-520, 74, -170),
    sunColor: new THREE.Color(0xff853d),
    sunIntensity: 3.4,
    hemiSky: new THREE.Color(0xffaa7a),
    hemiGround: new THREE.Color(0x362436),
    hemiIntensity: 0.78,
    skyTop: new THREE.Color(0x141b42),
    skyMid: new THREE.Color(0x7c395f),
    skyHorizon: new THREE.Color(0xff8c42),
    fogColor: new THREE.Color(0xd87e5f),
    fogDensity: 0.00064,
    waterDeep: new THREE.Color(0x081a33),
    waterShallow: new THREE.Color(0x284763),
    waterSpec: new THREE.Color(0xffa952),
    cloudTint: new THREE.Color(0xffb48a),
    flareOpacity: 1.0,
    exposure: 1.04,
    rain: false,
  },
  storm: {
    sunPos: new THREE.Vector3(-260, 240, -180),
    sunColor: new THREE.Color(0xc2d1e0),
    sunIntensity: 1.45,
    hemiSky: new THREE.Color(0x70849b),
    hemiGround: new THREE.Color(0x222d29),
    hemiIntensity: 0.88,
    skyTop: new THREE.Color(0x141d2b),
    skyMid: new THREE.Color(0x3b4a5e),
    skyHorizon: new THREE.Color(0x728497),
    fogColor: new THREE.Color(0x5b6e80),
    fogDensity: 0.00095,
    waterDeep: new THREE.Color(0x071b29),
    waterShallow: new THREE.Color(0x173e4f),
    waterSpec: new THREE.Color(0xdbeafe),
    cloudTint: new THREE.Color(0x64748b),
    flareOpacity: 0.08,
    exposure: 0.98,
    rain: true,
  },
};

// ============================================================================
// Atmospheric Rayleigh/Mie Sky Dome Shader
// ============================================================================
function createSkyDomeMesh(radius = 1950) {
  const geo = new THREE.SphereGeometry(radius, 36, 24);
  const uniforms = {
    uTopColor: { value: WEATHER_PRESETS.golden.skyTop.clone() },
    uMidColor: { value: WEATHER_PRESETS.golden.skyMid.clone() },
    uHorizonColor: { value: WEATHER_PRESETS.golden.skyHorizon.clone() },
    uSunDir: { value: WEATHER_PRESETS.golden.sunPos.clone().normalize() },
    uSunColor: { value: WEATHER_PRESETS.golden.sunColor.clone() },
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
      void main() {
        vec3 dir = normalize(vWorldDir);
        float h = clamp(dir.y, 0.0, 1.0);
        // Rich atmospheric horizon band + deep zenith
        vec3 col = mix(uHorizonColor, uMidColor, smoothstep(0.0, 0.22, h));
        col = mix(col, uTopColor, smoothstep(0.20, 0.82, h));

        // Mie forward scattering haze around the sun
        float sunAmt = max(dot(dir, normalize(uSunDir)), 0.0);
        col += uSunColor * pow(sunAmt, 6.0) * 0.26 * (1.0 - h * 0.55);
        col += uSunColor * pow(sunAmt, 42.0) * 0.65;
        // HDR solar disc (triggers subtle UnrealBloom!)
        col += vec3(2.4, 2.25, 1.95) * smoothstep(0.9986, 0.9996, sunAmt);

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });

  const mesh = new THREE.Mesh(geo, mat);
  return { mesh, uniforms };
}

// ============================================================================
// Next-Gen GLSL Baltic Sea Water Shader
// 5-Octave Ripples, Subsurface Scattering, HDR Solar Glitter & Organic Foam
// ============================================================================
function createBalticSea() {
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
  const heightTex = new THREE.DataTexture(data, texSize, texSize, THREE.RGBAFormat);
  heightTex.magFilter = THREE.LinearFilter;
  heightTex.minFilter = THREE.LinearFilter;
  heightTex.needsUpdate = true;

  const geo = new THREE.PlaneGeometry(3800, 3800, 160, 160);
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
        w += sin(p.x * 0.032 + p.y * 0.012 + t * 1.45) * 0.52;
        w += cos(p.y * 0.043 - p.x * 0.015 - t * 1.18) * 0.44;
        w += sin((p.x * 0.062 + p.y * 0.052) + t * 2.15) * 0.24;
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

      varying vec3 vWorldPos;
      varying float vWaveH;

      float ripple(vec2 p, float t) {
        float r = sin(p.x * 0.13 + p.y * 0.07 + t * 1.85) * cos(p.y * 0.16 - p.x * 0.06 - t * 1.45);
        r += sin(p.x * 0.29 - p.y * 0.25 + t * 2.6) * 0.52;
        r += cos(p.x * 0.58 + p.y * 0.49 - t * 3.3) * 0.26;
        r += sin(p.x * 1.15 - p.y * 0.92 + t * 4.2) * 0.12;
        return r;
      }

      void main() {
        vec2 p = vWorldPos.xz;
        float dist = length(cameraPosition - vWorldPos);
        // Distance-damped micro normal detail prevents horizon aliasing shimmer
        float detailFade = 1.0 / (1.0 + dist * 0.0014);
        float eps = 0.4;
        float hL = ripple(p - vec2(eps, 0.0), uTime);
        float hR = ripple(p + vec2(eps, 0.0), uTime);
        float hD = ripple(p - vec2(0.0, eps), uTime);
        float hU = ripple(p + vec2(0.0, eps), uTime);

        vec3 N = normalize(vec3(
          (hL - hR) * 0.16 * uWaveScale * detailFade,
          1.0,
          (hD - hU) * 0.16 * uWaveScale * detailFade
        ));
        vec3 V = normalize(cameraPosition - vWorldPos);
        vec3 L = normalize(uSunDir);

        // Seamless coastline depth & surf foam lookup
        vec2 uv = (p - vec2(90.0, 10.0)) / 1200.0 + 0.5;
        float terrainH = -16.0;
        float edgeFade = smoothstep(0.0, 0.08, uv.x) * smoothstep(1.0, 0.92, uv.x)
                       * smoothstep(0.0, 0.08, uv.y) * smoothstep(1.0, 0.92, uv.y);
        if (edgeFade > 0.001) {
          float sampledH = texture2D(uHeightMap, clamp(uv, 0.0, 1.0)).r * 36.0 - 16.0;
          terrainH = mix(-16.0, sampledH, edgeFade);
        }
        float shallowFactor = smoothstep(-2.4, 1.3, terrainH) * edgeFade;

        vec3 baseCol = mix(uDeepColor, uShallowColor, shallowFactor * 0.9);

        // Subsurface turquoise glow when sunlight back-lights wave crests
        float sss = pow(max(dot(V, -L + N * 0.4), 0.0), 4.0) * max(0.0, vWaveH + 0.4) * 0.35;
        baseCol += vec3(0.06, 0.36, 0.42) * sss;

        // Physically inspired Fresnel sky/horizon reflection
        vec3 R = reflect(-V, N);
        vec3 envRefl = mix(uHorizonColor, uSkyColor, smoothstep(0.0, 0.45, max(R.y, 0.0)));
        float fresnel = 0.03 + 0.97 * pow(1.0 - max(dot(N, V), 0.0), 4.8);
        vec3 col = mix(baseCol, envRefl, clamp(fresnel * 0.88, 0.0, 0.9));

        // HDR Solar glitter path (bright glints bloom gently through UnrealBloom!)
        vec3 H = normalize(L + V);
        float ndh = max(dot(N, H), 0.0);
        float specTight = pow(ndh, 320.0) * 3.4;
        float specMid = pow(ndh, 48.0) * 0.36;
        col += uSunColor * (specTight + specMid);

        // Organic fractal coastal surf foam lapping Bornholm granite cliffs
        float noiseFoam = ripple(p * 0.32, uTime * 0.7);
        float shoreWave = sin(terrainH * 2.8 - uTime * 3.2 + noiseFoam * 1.6);
        float foamEdge = smoothstep(-0.9, 0.45, terrainH) * (1.0 - smoothstep(0.55, 2.0, terrainH)) * edgeFade;
        float foam = smoothstep(0.12, 0.74, foamEdge + shoreWave * 0.28 * foamEdge);
        float crestFoam = smoothstep(0.88, 1.32, vWaveH) * 0.24 * detailFade;
        col = mix(col, vec3(0.95, 0.98, 1.0), clamp(foam * 0.85 + crestFoam, 0.0, 0.92));

        // Atmospheric aerial perspective fog
        float fogFactor = 1.0 - exp(-pow(dist * uFogDensity, 2.0));
        col = mix(col, uFogColor, clamp(fogFactor, 0.0, 1.0));

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });

  const mesh = new THREE.Mesh(geo, mat);
  return { mesh, uniforms };
}

// ============================================================================
// Build Complete Photorealistic Northern Bornholm World
// ============================================================================
export function createWorld(scene, renderer) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();
  const envScene = new THREE.Scene();
  const envSky = createSkyDomeMesh(100);
  envScene.add(envSky.mesh);
  // Add soft dark sea hemisphere below horizon in envScene so underside reflections look authentic!
  const envSea = new THREE.Mesh(
    new THREE.SphereGeometry(95, 16, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: 0x0b3552, side: THREE.BackSide })
  );
  envScene.add(envSea);

  let currentEnvRT = null;

  const world = {
    sunLight: null,
    hemiLight: null,
    sky: null,
    sea: null,
    sunFlare: null,
    clouds: [],
    cloudSprites: [],
    seagulls: [],
    boats: [],
    lighthouseBeam: null,
    flagMesh: null,
    flagGeo: null,
    rainSystem: null,
    weather: 'golden',
    lightningTimer: 0,
    lightningFlash: 0,
  };

  // Lights
  const hemiLight = new THREE.HemisphereLight(0xd2eeff, 0x4b5c43, 0.92);
  scene.add(hemiLight);
  world.hemiLight = hemiLight;

  const sunLight = new THREE.DirectionalLight(0xffebd0, 3.1);
  sunLight.position.copy(WEATHER_PRESETS.golden.sunPos);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(4096, 4096);
  sunLight.shadow.camera.near = 110;
  sunLight.shadow.camera.far = 980;
  const dShadow = 150;
  sunLight.shadow.camera.left = -dShadow;
  sunLight.shadow.camera.right = dShadow;
  sunLight.shadow.camera.top = dShadow;
  sunLight.shadow.camera.bottom = -dShadow;
  sunLight.shadow.bias = -0.0004;
  sunLight.shadow.normalBias = 0.04;
  scene.add(sunLight);
  world.sunLight = sunLight;

  // Sky Dome & Anamorphic Sun Flare
  world.sky = createSkyDomeMesh(1950);
  scene.add(world.sky.mesh);

  const flareMat = new THREE.SpriteMaterial({
    map: createSunFlareTexture(),
    color: 0xfff0d4,
    transparent: true,
    opacity: 0.85,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
  });
  const sunFlare = new THREE.Sprite(flareMat);
  sunFlare.scale.set(420, 260, 1);
  scene.add(sunFlare);
  world.sunFlare = sunFlare;

  // Next-Gen Baltic Sea
  world.sea = createBalticSea();
  scene.add(world.sea.mesh);

  // Smooth PBR Bornholm Terrain
  buildTerrainMesh(scene);

  // Organic Coastal Trees, Granite Boulders, Grass Tufts, Harbor Boats, Lighthouse & Dannebrog
  buildCoastalDetails(scene, world);

  // Soft Painted Volumetric Clouds & Circling Seagulls
  buildVolumetricCloudsAndGulls(scene, world);

  // Storm Rain
  buildRainSystem(scene, world);

  function rebuildEnvMap(p) {
    envSky.uniforms.uTopColor.value.copy(p.skyTop);
    envSky.uniforms.uMidColor.value.copy(p.skyMid);
    envSky.uniforms.uHorizonColor.value.copy(p.skyHorizon);
    envSky.uniforms.uSunDir.value.copy(p.sunPos).normalize();
    envSky.uniforms.uSunColor.value.copy(p.sunColor);
    envSea.material.color.copy(p.waterDeep);

    if (currentEnvRT) currentEnvRT.dispose();
    currentEnvRT = pmrem.fromScene(envScene, 0.035);
    scene.environment = currentEnvRT.texture;
  }

  world.applyWeather = (presetKey) => {
    const p = WEATHER_PRESETS[presetKey] || WEATHER_PRESETS.golden;
    world.weather = presetKey;

    sunLight.position.copy(p.sunPos);
    sunLight.color.copy(p.sunColor);
    sunLight.intensity = p.sunIntensity;

    hemiLight.color.copy(p.hemiSky);
    hemiLight.groundColor.copy(p.hemiGround);
    hemiLight.intensity = p.hemiIntensity;

    world.sky.uniforms.uTopColor.value.copy(p.skyTop);
    world.sky.uniforms.uMidColor.value.copy(p.skyMid);
    world.sky.uniforms.uHorizonColor.value.copy(p.skyHorizon);
    world.sky.uniforms.uSunDir.value.copy(p.sunPos).normalize();
    world.sky.uniforms.uSunColor.value.copy(p.sunColor);

    const sunDir = p.sunPos.clone().normalize();
    sunFlare.position.copy(sunDir).multiplyScalar(1400);
    sunFlare.material.opacity = p.flareOpacity;
    sunFlare.material.color.copy(p.sunColor);

    scene.fog = new THREE.FogExp2(p.fogColor.getHex(), p.fogDensity);

    world.sea.uniforms.uSunDir.value.copy(sunDir);
    world.sea.uniforms.uSunColor.value.copy(p.waterSpec);
    world.sea.uniforms.uDeepColor.value.copy(p.waterDeep);
    world.sea.uniforms.uShallowColor.value.copy(p.waterShallow);
    world.sea.uniforms.uSkyColor.value.copy(p.skyMid);
    world.sea.uniforms.uHorizonColor.value.copy(p.skyHorizon);
    world.sea.uniforms.uFogColor.value.copy(p.fogColor);
    world.sea.uniforms.uFogDensity.value = p.fogDensity;
    world.sea.uniforms.uWaveScale.value = presetKey === 'storm' ? 1.85 : 1.0;

    world.cloudSprites.forEach((sp) => sp.material.color.copy(p.cloudTint));

    if (world.rainSystem) world.rainSystem.visible = p.rain;

    renderer.toneMappingExposure = p.exposure;
    rebuildEnvMap(p);
  };

  world.update = (elapsed, rawDt, focusPos) => {
    world.sea.uniforms.uTime.value = elapsed;

    // Keep sky & flare centered on world
    for (const c of world.clouds) {
      c.group.position.x += c.speed * rawDt * (world.weather === 'storm' ? 2.5 : 1.0);
      if (c.group.position.x > 820) c.group.position.x = -820;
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

    if (world.lighthouseBeam) {
      world.lighthouseBeam.rotation.y += rawDt * 1.3;
    }

    if (world.flagGeo) {
      const pos = world.flagGeo.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const fx = pos.getX(i);
        pos.setZ(i, Math.sin(fx * 1.9 - elapsed * 8.5) * (fx * 0.14));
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
        sunLight.intensity = WEATHER_PRESETS.storm.sunIntensity + world.lightningFlash * 6.0;
      }
    }
  };

  world.applyWeather('golden');
  return world;
}

// ============================================================================
// Smooth Normal-Mapped PBR Terrain (Zero Low-Poly Facets!)
// ============================================================================
function buildTerrainMesh(scene) {
  const size = 1200;
  const segs = 225;
  const geo = new THREE.PlaneGeometry(size, size, segs, segs);
  geo.rotateX(-Math.PI / 2);
  geo.translate(90, 0, 10);

  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    pos.setY(i, getTerrainHeight(x, z));
  }
  geo.computeVertexNormals();

  const norm = geo.attributes.normal;
  const colors = new Float32Array(pos.count * 3);
  const cTmp = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const ny = norm.getY(i);
    const n = fbm(x * 0.06, z * 0.06, 3) * 0.1;
    const strata = Math.sin(y * 0.48 + fbm(x * 0.05, z * 0.05, 2) * 2.5) * 0.045;

    const pathDist = Math.abs(z - 5.5 - Math.sin((x - 64) * 0.05) * 6);
    const onPath = x > 64 && x < 175 && pathDist < 3.4 && y > 40;

    if (y < 2.6) {
      // Wet dark Bornholm shoreline granite
      cTmp.setRGB(0.24 + n * 0.6, 0.24 + n * 0.6, 0.23 + n * 0.6);
    } else if (ny < 0.78) {
      // Stratified warm-grey & pink Bornholm granite cliffs
      const rockMix = smoothstep(0.78, 0.52, ny);
      const rR = 0.42 + n + strata;
      const rG = 0.37 + n + strata * 0.7;
      const rB = 0.35 + n * 0.9;
      const gR = 0.29 + n;
      const gG = 0.42 + n;
      const gB = 0.21 + n;
      cTmp.setRGB(
        gR + (rR - gR) * rockMix,
        gG + (rG - gG) * rockMix,
        gB + (rB - gB) * rockMix
      );
    } else if (onPath) {
      // Sunlit gravel coastal trail
      cTmp.setRGB(0.6 + n, 0.55 + n, 0.44 + n);
    } else if (y > 63 && Math.hypot(x, z) < 42) {
      // Lush sunlit castle plateau grass with warm golden dry-grass undertones
      const dry = Math.max(0, fbm(x * 0.09, z * 0.09, 2));
      cTmp.setRGB(0.32 + n + dry * 0.12, 0.46 + n + dry * 0.04, 0.21 + n);
    } else {
      // Nordic coastal heathland with purple-brown heather & lush moss
      const heather = Math.max(0, fbm(x * 0.032 + 12, z * 0.032 - 7, 2));
      cTmp.setRGB(0.25 + n + heather * 0.16, 0.39 + n - heather * 0.05, 0.19 + n + heather * 0.07);
    }

    colors[i * 3] = Math.max(0, Math.min(1, cTmp.r));
    colors[i * 3 + 1] = Math.max(0, Math.min(1, cTmp.g));
    colors[i * 3 + 2] = Math.max(0, Math.min(1, cTmp.b));
  }

  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  const detailPBR = createTerrainDetailPBR();

  const mat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    map: detailPBR.map,
    normalMap: detailPBR.normalMap,
    normalScale: new THREE.Vector2(1.45, 1.45),
    roughness: 0.86,
    metalness: 0.04,
    envMapIntensity: 0.55,
  });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.receiveShadow = true;
  mesh.castShadow = true;
  scene.add(mesh);
}

// ============================================================================
// Organic Foliage Trees, Boulders, Grass Tufts, Lighthouse, Boats & Flag
// ============================================================================
function createOrganicCanopyGeometry() {
  const geo = new THREE.IcosahedronGeometry(2.6, 2);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const n = 1 + 0.22 * Math.sin(x * 1.7 + y * 2.1) * Math.cos(z * 1.9);
    pos.setXYZ(i, x * n * 1.15, y * n * 0.85, z * n * 1.15);
  }
  geo.computeVertexNormals();
  return geo;
}

function buildCoastalDetails(scene, world) {
  const rockDetail = createTerrainDetailPBR();
  rockDetail.map.repeat.set(2, 2);
  rockDetail.normalMap.repeat.set(2, 2);

  // 1. Craggy coastal granite boulders with wet dark sheen at waterline
  const rockGeo = new THREE.IcosahedronGeometry(1, 2);
  const rPos = rockGeo.attributes.position;
  for (let i = 0; i < rPos.count; i++) {
    const x = rPos.getX(i);
    const y = rPos.getY(i);
    const z = rPos.getZ(i);
    const d = 1 + 0.24 * Math.sin(x * 3.1 + z * 2.7) * Math.cos(y * 3.5);
    rPos.setXYZ(i, x * d, y * d * 0.78, z * d);
  }
  rockGeo.computeVertexNormals();

  const rockMat = new THREE.MeshStandardMaterial({
    color: 0x56524d,
    map: rockDetail.map,
    normalMap: rockDetail.normalMap,
    normalScale: new THREE.Vector2(1.4, 1.4),
    roughness: 0.52, // glossy sea-sprayed wet granite!
    metalness: 0.08,
    envMapIntensity: 0.9,
  });

  const rockList = [];
  for (let i = 0; i < 110; i++) {
    const ang = (i / 110) * Math.PI * 2 + hash2(i, 1.9) * 0.3;
    const rad = 51 + hash2(i, 4.7) * 20;
    const x = Math.cos(ang) * rad;
    const z = Math.sin(ang) * rad;
    const y = getTerrainHeight(x, z);
    if (y > -3.5 && y < 14) {
      rockList.push({
        x,
        y: Math.max(-0.6, y),
        z,
        sx: 2.4 + hash2(i, 8.1) * 4.8,
        sy: 1.6 + hash2(i, 9.2) * 3.2,
        sz: 2.2 + hash2(i, 2.3) * 4.4,
      });
    }
  }
  const rocks = new THREE.InstancedMesh(rockGeo, rockMat, rockList.length);
  const dummy = new THREE.Object3D();
  rockList.forEach((r, idx) => {
    dummy.position.set(r.x, r.y, r.z);
    dummy.scale.set(r.sx, r.sy, r.sz);
    dummy.rotation.set(idx * 0.7, idx * 1.3, idx * 0.4);
    dummy.updateMatrix();
    rocks.setMatrixAt(idx, dummy.matrix);
  });
  rocks.castShadow = true;
  rocks.receiveShadow = true;
  scene.add(rocks);

  // 2. Organic Multi-Cluster Coastal Pine & Birch Trees (NO geometric cones!)
  const trunkGeo = new THREE.CylinderGeometry(0.32, 0.58, 4.4, 7);
  const canopyGeo = createOrganicCanopyGeometry();
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x4e3628, roughness: 0.94 });
  const folMatDark = new THREE.MeshStandardMaterial({ color: 0x224523, roughness: 0.85, envMapIntensity: 0.45 });
  const folMatMid = new THREE.MeshStandardMaterial({ color: 0x335c2c, roughness: 0.84, envMapIntensity: 0.45 });
  const folMatWarm = new THREE.MeshStandardMaterial({ color: 0x4b6e30, roughness: 0.86, envMapIntensity: 0.45 });

  const trees = [];
  for (let i = 0; i < 250; i++) {
    const x = 66 + hash2(i, 13.3) * 305;
    const z = -112 + hash2(i, 31.7) * 375;
    const y = getTerrainHeight(x, z);
    const onPath = x > 64 && x < 175 && Math.abs(z - 5.5 - Math.sin((x - 64) * 0.05) * 6) < 6;
    if (y > 16 && y < 78 && !onPath && Math.hypot(x - 68, z - 5) > 15) {
      trees.push({ x, y, z, s: 0.65 + hash2(i, 73.1) * 0.9 });
    }
  }

  const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, trees.length);
  const crowns1 = new THREE.InstancedMesh(canopyGeo, folMatDark, trees.length);
  const crowns2 = new THREE.InstancedMesh(canopyGeo, folMatMid, trees.length);
  const crowns3 = new THREE.InstancedMesh(canopyGeo, folMatWarm, trees.length);

  trees.forEach((p, idx) => {
    const tilt = (hash2(idx, 5.1) - 0.5) * 0.14;
    dummy.rotation.set(tilt, idx * 2.1, -tilt);
    dummy.scale.setScalar(p.s);
    dummy.position.set(p.x, p.y + 1.8 * p.s, p.z);
    dummy.updateMatrix();
    trunks.setMatrixAt(idx, dummy.matrix);

    dummy.scale.set(p.s * 1.15, p.s * 0.92, p.s * 1.15);
    dummy.position.set(p.x - 0.6 * p.s, p.y + 4.8 * p.s, p.z + 0.5 * p.s);
    dummy.updateMatrix();
    crowns1.setMatrixAt(idx, dummy.matrix);

    dummy.scale.set(p.s * 0.95, p.s * 0.85, p.s * 0.95);
    dummy.position.set(p.x + 0.8 * p.s, p.y + 5.7 * p.s, p.z - 0.5 * p.s);
    dummy.updateMatrix();
    crowns2.setMatrixAt(idx, dummy.matrix);

    dummy.scale.set(p.s * 0.72, p.s * 0.68, p.s * 0.72);
    dummy.position.set(p.x, p.y + 7.1 * p.s, p.z);
    dummy.updateMatrix();
    crowns3.setMatrixAt(idx, dummy.matrix);
  });
  trunks.castShadow = true;
  crowns1.castShadow = true;
  crowns2.castShadow = true;
  crowns3.castShadow = true;
  crowns1.receiveShadow = true;
  crowns2.receiveShadow = true;
  scene.add(trunks, crowns1, crowns2, crowns3);

  // 3. Coastal scrub shrubs scattered around the Hammershus plateau & cliffs
  const shrubList = [];
  for (let i = 0; i < 95; i++) {
    const ang = hash2(i, 91.2) * Math.PI * 2;
    const rad = 28 + hash2(i, 44.3) * 16;
    const x = Math.cos(ang) * rad;
    const z = Math.sin(ang) * rad;
    const y = getTerrainHeight(x, z);
    if (y > 54) {
      shrubList.push({ x, y, z, s: 0.35 + hash2(i, 17.6) * 0.45 });
    }
  }
  const shrubs = new THREE.InstancedMesh(canopyGeo, folMatWarm, shrubList.length);
  shrubList.forEach((sh, idx) => {
    dummy.position.set(sh.x, sh.y + 0.4 * sh.s, sh.z);
    dummy.scale.set(sh.s * 1.2, sh.s * 0.55, sh.s * 1.2);
    dummy.rotation.set(0, idx * 1.4, 0);
    dummy.updateMatrix();
    shrubs.setMatrixAt(idx, dummy.matrix);
  });
  shrubs.castShadow = true;
  scene.add(shrubs);

  // 4. Hammerodde Lighthouse with HDR Glowing Lantern & Volumetric Beam
  const lx = 185;
  const lz = -255;
  const ly = getTerrainHeight(lx, lz);
  const lhGroup = new THREE.Group();
  lhGroup.position.set(lx, ly, lz);

  const lhTower = new THREE.Mesh(
    new THREE.CylinderGeometry(2.6, 3.6, 21, 16),
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.5 })
  );
  lhTower.position.y = 10.5;
  lhGroup.add(lhTower);

  const lhBand = new THREE.Mesh(
    new THREE.CylinderGeometry(2.85, 3.05, 3.8, 16),
    new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.45 })
  );
  lhBand.position.y = 16.5;
  lhGroup.add(lhBand);

  // HDR emissive lantern triggers subtle bloom!
  const lhLantern = new THREE.Mesh(
    new THREE.CylinderGeometry(2.1, 2.1, 2.6, 14),
    new THREE.MeshStandardMaterial({ color: 0xfff3c4, emissive: 0xffd166, emissiveIntensity: 3.2 })
  );
  lhLantern.position.y = 21.8;
  lhGroup.add(lhLantern);

  const lhCap = new THREE.Mesh(
    new THREE.ConeGeometry(3.0, 4.0, 16),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.35, metalness: 0.5 })
  );
  lhCap.position.y = 24.8;
  lhGroup.add(lhCap);

  const beamGroup = new THREE.Group();
  beamGroup.position.y = 21.8;
  const beamMat = new THREE.MeshBasicMaterial({
    color: 0xfff3b0,
    transparent: true,
    opacity: 0.22,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const beamGeo = new THREE.ConeGeometry(16, 120, 16, 1, true);
  beamGeo.translate(0, -60, 0);
  beamGeo.rotateX(Math.PI / 2);
  const beam1 = new THREE.Mesh(beamGeo, beamMat);
  const beam2 = new THREE.Mesh(beamGeo, beamMat);
  beam2.rotation.y = Math.PI;
  beamGroup.add(beam1, beam2);
  lhGroup.add(beamGroup);
  world.lighthouseBeam = beamGroup;
  scene.add(lhGroup);

  // 5. Sailboats bobbing off Hammerhavn bay
  const hullMat = new THREE.MeshPhysicalMaterial({ color: 0xf8fafc, roughness: 0.25, clearcoat: 0.9 });
  const sailMat = new THREE.MeshStandardMaterial({ color: 0xfffbeb, roughness: 0.65, side: THREE.DoubleSide });
  const boatCoords = [
    [-95, -85],
    [-125, 42],
    [68, -118],
    [95, -135],
    [-55, -145],
  ];
  boatCoords.forEach(([bx, bz], i) => {
    const g = new THREE.Group();
    g.position.set(bx, 0, bz);
    g.rotation.y = i * 1.4;
    const hull = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.85, 5.4), hullMat);
    hull.position.y = 0.25;
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 6.2, 6), trunkMat);
    mast.position.y = 3.2;
    const sailShape = new THREE.BufferGeometry();
    sailShape.setAttribute(
      'position',
      new THREE.BufferAttribute(new Float32Array([0, 1.1, 0, 0, 6.0, 0, 0, 1.3, 3.0]), 3)
    );
    sailShape.computeVertexNormals();
    const sail = new THREE.Mesh(sailShape, sailMat);
    g.add(hull, mast, sail);
    scene.add(g);
    world.boats.push({ group: g, phase: i * 1.7 });
  });

  // 6. Animated Danish Flag (Dannebrog) fluttering at the bridge entrance!
  const fx = 69;
  const fz = -2;
  const fy = getTerrainHeight(fx, fz);
  const pole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.14, 0.2, 13.5, 8),
    new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.3, metalness: 0.5 })
  );
  pole.position.set(fx, fy + 6.75, fz);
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

  const flagGeo = new THREE.PlaneGeometry(4.2, 3.0, 10, 2);
  flagGeo.translate(2.1, 0, 0);
  const flagMat = new THREE.MeshStandardMaterial({ map: flagTex, roughness: 0.6, side: THREE.DoubleSide });
  const flagMesh = new THREE.Mesh(flagGeo, flagMat);
  flagMesh.position.set(fx, fy + 11.8, fz);
  flagMesh.rotation.y = 0.5;
  scene.add(flagMesh);
  world.flagMesh = flagMesh;
  world.flagGeo = flagGeo;
}

// ============================================================================
// Soft Painted Volumetric Sky Clouds & Circling Seagulls
// ============================================================================
function buildVolumetricCloudsAndGulls(scene, world) {
  const cloudTex = createCloudSpriteTexture();
  for (let i = 0; i < 34; i++) {
    const g = new THREE.Group();
    const layers = 3 + (i % 3);
    for (let j = 0; j < layers; j++) {
      const mat = new THREE.SpriteMaterial({
        map: cloudTex,
        color: 0xfff7ed,
        transparent: true,
        opacity: 0.72 + hash2(i, j) * 0.22,
        depthWrite: false,
      });
      const sp = new THREE.Sprite(mat);
      const sx = 85 + hash2(i, j * 3.1) * 95;
      const sy = 38 + hash2(i, j * 5.7) * 34;
      sp.scale.set(sx, sy, 1);
      sp.position.set((j - 1) * 38, (hash2(j, i) - 0.5) * 14, (hash2(i, j) - 0.5) * 34);
      g.add(sp);
      world.cloudSprites.push(sp);
    }
    g.position.set(
      (hash2(i, 1.1) - 0.45) * 1550,
      215 + hash2(i, 2.2) * 115,
      (hash2(i, 3.3) - 0.5) * 1550
    );
    scene.add(g);
    world.clouds.push({ group: g, speed: 1.4 + hash2(i, 4.4) * 2.4 });
  }

  const gullMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc, side: THREE.DoubleSide });
  const wingGeo = new THREE.PlaneGeometry(1.5, 0.4);
  for (let i = 0; i < 12; i++) {
    const g = new THREE.Group();
    const lw = new THREE.Mesh(wingGeo, gullMat);
    lw.position.x = -0.75;
    const rw = new THREE.Mesh(wingGeo, gullMat);
    rw.position.x = 0.75;
    g.add(lw, rw);
    scene.add(g);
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
