import * as THREE from 'three';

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
    (fbm(x * 0.036, z * 0.036, 4) * 7.2 + fbm(x * 0.09, z * 0.09, 2) * 2.2) *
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
  h = h * (1 - flatTop) + (70.5 + fbm(x * 0.045, z * 0.045, 2) * 0.9) * flatTop;

  // Approach hill landing smoothly at bridge east end (x=66..84, z=5)
  const approachMask = Math.exp(-Math.pow((x - 74) / 14, 2) - Math.pow((z - 6) / 14, 2));
  h = h * (1 - approachMask * 0.7) + 68.8 * (approachMask * 0.7);

  if (h < 1.6) {
    h = h - (1.6 - h) * 3.2;
  }

  return Math.max(-16, h);
}

// ============================================================================
// Weather & Time-of-Day Presets
// ============================================================================
export const WEATHER_PRESETS = {
  golden: {
    sunPos: new THREE.Vector3(-340, 235, -210),
    sunColor: new THREE.Color(0xfff1d2),
    sunIntensity: 2.8,
    hemiSky: new THREE.Color(0xdcf2ff),
    hemiGround: new THREE.Color(0x526b4e),
    hemiIntensity: 1.05,
    skyTop: new THREE.Color(0x1f62a6),
    skyMid: new THREE.Color(0x63ace0),
    skyHorizon: new THREE.Color(0xf6e6ce),
    fogColor: new THREE.Color(0xc5dfee),
    fogDensity: 0.00058,
    waterDeep: new THREE.Color(0x0b3a58),
    waterShallow: new THREE.Color(0x1f7d94),
    waterSpec: new THREE.Color(0xfff4d6),
    cloudColor: new THREE.Color(0xffffff),
    cloudEmissive: new THREE.Color(0xdbeafe),
    exposure: 1.18,
    rain: false,
  },
  sunset: {
    sunPos: new THREE.Vector3(-480, 92, -165),
    sunColor: new THREE.Color(0xff924c),
    sunIntensity: 3.1,
    hemiSky: new THREE.Color(0xffb58a),
    hemiGround: new THREE.Color(0x3a2d3d),
    hemiIntensity: 0.85,
    skyTop: new THREE.Color(0x1a234e),
    skyMid: new THREE.Color(0x884266),
    skyHorizon: new THREE.Color(0xff9b54),
    fogColor: new THREE.Color(0xd98a6c),
    fogDensity: 0.00068,
    waterDeep: new THREE.Color(0x0d213d),
    waterShallow: new THREE.Color(0x314e6b),
    waterSpec: new THREE.Color(0xffb169),
    cloudColor: new THREE.Color(0xffcdb2),
    cloudEmissive: new THREE.Color(0xd96b52),
    exposure: 1.14,
    rain: false,
  },
  storm: {
    sunPos: new THREE.Vector3(-240, 260, -180),
    sunColor: new THREE.Color(0xcbd5e1),
    sunIntensity: 1.35,
    hemiSky: new THREE.Color(0x7c90a6),
    hemiGround: new THREE.Color(0x283530),
    hemiIntensity: 0.9,
    skyTop: new THREE.Color(0x1e293b),
    skyMid: new THREE.Color(0x475569),
    skyHorizon: new THREE.Color(0x7c8fa1),
    fogColor: new THREE.Color(0x64788a),
    fogDensity: 0.00105,
    waterDeep: new THREE.Color(0x0a2233),
    waterShallow: new THREE.Color(0x1e4a5c),
    waterSpec: new THREE.Color(0xdbeafe),
    cloudColor: new THREE.Color(0x64748b),
    cloudEmissive: new THREE.Color(0x334155),
    exposure: 1.05,
    rain: true,
  },
};

// ============================================================================
// Atmospheric Sky Dome Shader
// ============================================================================
function createSkyDome() {
  const geo = new THREE.SphereGeometry(1850, 32, 24);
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
        vec3 col = mix(uHorizonColor, uMidColor, smoothstep(0.0, 0.24, h));
        col = mix(col, uTopColor, smoothstep(0.22, 0.85, h));

        // Atmospheric sun halo + crisp solar disc
        float sunAmt = max(dot(dir, normalize(uSunDir)), 0.0);
        col += uSunColor * pow(sunAmt, 10.0) * 0.32;
        col += uSunColor * pow(sunAmt, 90.0) * 0.75;
        col += vec3(1.0, 0.98, 0.92) * smoothstep(0.9985, 0.9996, sunAmt) * 1.4;

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });

  const mesh = new THREE.Mesh(geo, mat);
  return { mesh, uniforms };
}

// ============================================================================
// Custom GLSL Animated Baltic Sea Water Shader (Waves, Fresnel, Glint & Foam)
// ============================================================================
function createBalticSea() {
  // Bake terrain elevation near coastline into a fast lookup texture for realistic coastal foam & shallow water!
  const texSize = 256;
  const worldSpan = 1200;
  const data = new Uint8Array(texSize * texSize * 4);
  for (let py = 0; py < texSize; py++) {
    for (let px = 0; px < texSize; px++) {
      const wx = ((px / (texSize - 1)) - 0.5) * worldSpan + 90;
      const wz = ((py / (texSize - 1)) - 0.5) * worldSpan + 10;
      const h = getTerrainHeight(wx, wz);
      // Map height [-16..20] -> [0..255]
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

  const geo = new THREE.PlaneGeometry(3600, 3600, 140, 140);
  geo.rotateX(-Math.PI / 2);

  const uniforms = {
    uTime: { value: 0 },
    uWaveScale: { value: 1.0 },
    uSunDir: { value: WEATHER_PRESETS.golden.sunPos.clone().normalize() },
    uSunColor: { value: WEATHER_PRESETS.golden.waterSpec.clone() },
    uDeepColor: { value: WEATHER_PRESETS.golden.waterDeep.clone() },
    uShallowColor: { value: WEATHER_PRESETS.golden.waterShallow.clone() },
    uSkyColor: { value: WEATHER_PRESETS.golden.skyMid.clone() },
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
        w += sin(p.x * 0.032 + t * 1.45) * 0.52;
        w += cos(p.y * 0.041 - t * 1.15) * 0.44;
        w += sin((p.x * 0.055 + p.y * 0.048) + t * 2.1) * 0.25;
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
      uniform vec3 uFogColor;
      uniform float uFogDensity;
      uniform sampler2D uHeightMap;

      varying vec3 vWorldPos;
      varying float vWaveH;

      float ripple(vec2 p, float t) {
        float r = sin(p.x * 0.14 + t * 1.9) * cos(p.y * 0.16 - t * 1.5);
        r += sin(p.x * 0.31 - p.y * 0.27 + t * 2.7) * 0.5;
        r += cos(p.x * 0.62 + p.y * 0.53 - t * 3.4) * 0.25;
        return r;
      }

      void main() {
        vec2 p = vWorldPos.xz;
        float eps = 0.45;
        float hL = ripple(p - vec2(eps, 0.0), uTime);
        float hR = ripple(p + vec2(eps, 0.0), uTime);
        float hD = ripple(p - vec2(0.0, eps), uTime);
        float hU = ripple(p + vec2(0.0, eps), uTime);

        vec3 N = normalize(vec3((hL - hR) * 0.14 * uWaveScale, 1.0, (hD - hU) * 0.14 * uWaveScale));
        vec3 V = normalize(cameraPosition - vWorldPos);
        vec3 L = normalize(uSunDir);

        // Coastal depth & animated white surf foam via baked terrain height map
        vec2 uv = (p - vec2(90.0, 10.0)) / 1200.0 + 0.5;
        float terrainH = -16.0;
        float edgeFade = smoothstep(0.0, 0.08, uv.x) * smoothstep(1.0, 0.92, uv.x)
                       * smoothstep(0.0, 0.08, uv.y) * smoothstep(1.0, 0.92, uv.y);
        if (edgeFade > 0.001) {
          float sampledH = texture2D(uHeightMap, clamp(uv, 0.0, 1.0)).r * 36.0 - 16.0;
          terrainH = mix(-16.0, sampledH, edgeFade);
        }
        float shallowFactor = smoothstep(-2.0, 1.4, terrainH) * edgeFade;

        vec3 baseCol = mix(uDeepColor, uShallowColor, shallowFactor * 0.85);

        // Fresnel sky reflection
        float fresnel = pow(1.0 - max(dot(N, V), 0.0), 4.0);
        vec3 col = mix(baseCol, uSkyColor, clamp(fresnel * 0.78 + 0.08, 0.0, 0.85));

        // Sparkling Baltic solar specular glint
        vec3 H = normalize(L + V);
        float specTight = pow(max(dot(N, H), 0.0), 190.0) * 2.2;
        float specBroad = pow(max(dot(N, H), 0.0), 28.0) * 0.25;
        col += uSunColor * (specTight + specBroad);

        // Animated surf foam ring hugging the granite cliffs
        float shoreWave = sin(terrainH * 2.4 - uTime * 3.1 + ripple(p * 0.3, uTime) * 1.4);
        float foamEdge = smoothstep(-0.85, 0.45, terrainH) * (1.0 - smoothstep(0.6, 2.0, terrainH)) * edgeFade;
        float foam = smoothstep(0.15, 0.75, foamEdge + shoreWave * 0.22 * foamEdge);
        // Subtle open-sea whitecaps on high wave crests
        float crestFoam = smoothstep(0.85, 1.25, vWaveH) * 0.25;
        col = mix(col, vec3(0.94, 0.97, 1.0), clamp(foam * 0.82 + crestFoam, 0.0, 0.9));

        // Match Three.js FogExp2 seamlessly
        float dist = length(cameraPosition - vWorldPos);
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
// Build Complete Northern Bornholm World
// ============================================================================
export function createWorld(scene, renderer) {
  const world = {
    sunLight: null,
    hemiLight: null,
    sky: null,
    sea: null,
    clouds: [],
    cloudMat: null,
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
  const hemiLight = new THREE.HemisphereLight(0xdcf2ff, 0x526b4e, 1.05);
  scene.add(hemiLight);
  world.hemiLight = hemiLight;

  const sunLight = new THREE.DirectionalLight(0xfff1d2, 2.8);
  sunLight.position.copy(WEATHER_PRESETS.golden.sunPos);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(2048, 2048);
  sunLight.shadow.camera.near = 80;
  sunLight.shadow.camera.far = 920;
  const dShadow = 155;
  sunLight.shadow.camera.left = -dShadow;
  sunLight.shadow.camera.right = dShadow;
  sunLight.shadow.camera.top = dShadow;
  sunLight.shadow.camera.bottom = -dShadow;
  sunLight.shadow.bias = -0.00045;
  scene.add(sunLight);
  world.sunLight = sunLight;

  // Sky & Sea
  world.sky = createSkyDome();
  scene.add(world.sky.mesh);

  world.sea = createBalticSea();
  scene.add(world.sea.mesh);

  // High-resolution Bornholm Terrain
  buildTerrainMesh(scene);

  // Coastal Boulders, Trees, Harbor Boats, Lighthouse, Animated Danish Flag
  buildCoastalDetails(scene, world);

  // Volumetric-style Clouds & Circling Seagulls
  buildCloudsAndGulls(scene, world);

  // Optional Storm Rain Particles
  buildRainSystem(scene, world);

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

    scene.fog = new THREE.FogExp2(p.fogColor.getHex(), p.fogDensity);

    world.sea.uniforms.uSunDir.value.copy(p.sunPos).normalize();
    world.sea.uniforms.uSunColor.value.copy(p.waterSpec);
    world.sea.uniforms.uDeepColor.value.copy(p.waterDeep);
    world.sea.uniforms.uShallowColor.value.copy(p.waterShallow);
    world.sea.uniforms.uSkyColor.value.copy(p.skyMid);
    world.sea.uniforms.uFogColor.value.copy(p.fogColor);
    world.sea.uniforms.uFogDensity.value = p.fogDensity;
    world.sea.uniforms.uWaveScale.value = presetKey === 'storm' ? 1.85 : 1.0;

    if (world.cloudMat) {
      world.cloudMat.color.copy(p.cloudColor);
      world.cloudMat.emissive.copy(p.cloudEmissive);
    }

    if (world.rainSystem) {
      world.rainSystem.visible = p.rain;
    }

    renderer.toneMappingExposure = p.exposure;
  };

  world.update = (elapsed, rawDt, focusPos) => {
    world.sea.uniforms.uTime.value = elapsed;

    // Clouds drift
    for (const c of world.clouds) {
      c.group.position.x += c.speed * rawDt * (world.weather === 'storm' ? 2.4 : 1.0);
      if (c.group.position.x > 760) c.group.position.x = -760;
    }

    // Seagulls soar & flap around Hammershus cliffs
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

    // Sailboats gently bob in Hammerhavn cove
    for (const b of world.boats) {
      b.group.position.y = Math.sin(elapsed * 1.7 + b.phase) * 0.25;
      b.group.rotation.z = Math.sin(elapsed * 1.3 + b.phase) * 0.06;
      b.group.rotation.x = Math.cos(elapsed * 1.1 + b.phase) * 0.04;
    }

    // Rotating lighthouse beacon on Hammerodde
    if (world.lighthouseBeam) {
      world.lighthouseBeam.rotation.y += rawDt * 1.3;
    }

    // Fluttering Danish flag (Dannebrog)
    if (world.flagGeo) {
      const pos = world.flagGeo.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const fx = pos.getX(i); // 0 at pole, up to 3.8 at tip
        const waveZ = Math.sin(fx * 1.9 - elapsed * 8.5) * (fx * 0.14);
        pos.setZ(i, waveZ);
      }
      pos.needsUpdate = true;
    }

    // Storm rain & occasional lightning flash
    if (world.rainSystem && world.rainSystem.visible) {
      world.rainSystem.position.set(focusPos.x, focusPos.y, focusPos.z);
      const rPos = world.rainSystem.geometry.attributes.position;
      for (let i = 0; i < rPos.count; i++) {
        let ry = rPos.getY(i) - 135 * rawDt;
        if (ry < -55) ry += 120;
        rPos.setY(i, ry);
      }
      rPos.needsUpdate = true;

      world.lightningTimer -= rawDt;
      if (world.lightningTimer <= 0) {
        world.lightningTimer = 4.5 + Math.random() * 7;
        world.lightningFlash = 1.0;
      }
      if (world.lightningFlash > 0) {
        world.lightningFlash = Math.max(0, world.lightningFlash - rawDt * 5.5);
        sunLight.intensity = WEATHER_PRESETS.storm.sunIntensity + world.lightningFlash * 5.0;
      }
    }
  };

  world.applyWeather('golden');
  return world;
}

function buildTerrainMesh(scene) {
  const size = 1200;
  const segs = 200;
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
    const n = fbm(x * 0.08, z * 0.08, 2) * 0.09;
    const strata = Math.sin(y * 0.55) * 0.03;

    // Gravel footpath leading east from Slotsbroen
    const pathDist = Math.abs(z - 5.5 - Math.sin((x - 64) * 0.05) * 6);
    const onPath = x > 64 && x < 175 && pathDist < 3.4 && y > 40;

    if (y < 2.8) {
      // Wet dark Bornholm shoreline granite
      cTmp.setRGB(0.32 + n, 0.31 + n, 0.29 + n);
    } else if (ny < 0.77) {
      // Iconic stratified grey-pink Bornholm granite cliffs
      cTmp.setRGB(0.41 + n + strata, 0.38 + n + strata * 0.7, 0.36 + n);
    } else if (onPath) {
      // Sunlit gravel coastal trail
      cTmp.setRGB(0.62 + n, 0.57 + n, 0.47 + n);
    } else if (y > 63 && Math.hypot(x, z) < 42) {
      // Lush sunlit castle plateau grass
      cTmp.setRGB(0.36 + n, 0.5 + n, 0.25 + n);
    } else {
      // Nordic coastal heathland with patches of heather & grass
      const heather = Math.max(0, fbm(x * 0.03 + 12, z * 0.03 - 7, 2));
      cTmp.setRGB(0.28 + n + heather * 0.14, 0.43 + n - heather * 0.06, 0.23 + n + heather * 0.08);
    }

    colors[i * 3] = Math.max(0, Math.min(1, cTmp.r));
    colors[i * 3 + 1] = Math.max(0, Math.min(1, cTmp.g));
    colors[i * 3 + 2] = Math.max(0, Math.min(1, cTmp.b));
  }

  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  const mat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.92,
    metalness: 0.05,
    flatShading: true,
  });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.receiveShadow = true;
  mesh.castShadow = true;
  scene.add(mesh);
}

function buildCoastalDetails(scene, world) {
  // 1. Coastal granite boulders around the base of Hammershus cliff
  const rockGeo = new THREE.DodecahedronGeometry(1, 0);
  const rockMat = new THREE.MeshStandardMaterial({ color: 0x5c5752, roughness: 0.92, flatShading: true });
  const rockList = [];
  for (let i = 0; i < 90; i++) {
    const ang = (i / 90) * Math.PI * 2 + hash2(i, 1.9) * 0.3;
    const rad = 52 + hash2(i, 4.7) * 18;
    const x = Math.cos(ang) * rad;
    const z = Math.sin(ang) * rad;
    const y = getTerrainHeight(x, z);
    if (y > -3 && y < 14) {
      rockList.push({ x, y: Math.max(-0.5, y), z, sx: 2.2 + hash2(i, 8.1) * 4.5, sy: 1.6 + hash2(i, 9.2) * 3.2, sz: 2.2 + hash2(i, 2.3) * 4.2 });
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

  // 2. Layered Nordic pine & birch trees across eastern hills & Slotslyngen
  const trunkGeo = new THREE.CylinderGeometry(0.4, 0.65, 3.6, 5);
  const cone1Geo = new THREE.ConeGeometry(2.7, 5.4, 6);
  const cone2Geo = new THREE.ConeGeometry(2.0, 4.4, 6);
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5c4033, roughness: 0.95 });
  const fol1Mat = new THREE.MeshStandardMaterial({ color: 0x244926, roughness: 0.9, flatShading: true });
  const fol2Mat = new THREE.MeshStandardMaterial({ color: 0x305e30, roughness: 0.9, flatShading: true });

  const trees = [];
  for (let i = 0; i < 240; i++) {
    const x = 66 + hash2(i, 13.3) * 300;
    const z = -110 + hash2(i, 31.7) * 370;
    const y = getTerrainHeight(x, z);
    const onPath = x > 64 && x < 175 && Math.abs(z - 5.5 - Math.sin((x - 64) * 0.05) * 6) < 6;
    if (y > 16 && y < 78 && !onPath && Math.hypot(x - 68, z - 5) > 15) {
      trees.push({ x, y, z, s: 0.7 + hash2(i, 73.1) * 0.85 });
    }
  }
  const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, trees.length);
  const cones1 = new THREE.InstancedMesh(cone1Geo, fol1Mat, trees.length);
  const cones2 = new THREE.InstancedMesh(cone2Geo, fol2Mat, trees.length);
  trees.forEach((p, idx) => {
    dummy.scale.setScalar(p.s);
    dummy.rotation.set(0, idx * 1.9, 0);
    dummy.position.set(p.x, p.y + 1.5 * p.s, p.z);
    dummy.updateMatrix();
    trunks.setMatrixAt(idx, dummy.matrix);

    dummy.position.set(p.x, p.y + 4.8 * p.s, p.z);
    dummy.updateMatrix();
    cones1.setMatrixAt(idx, dummy.matrix);

    dummy.position.set(p.x, p.y + 7.5 * p.s, p.z);
    dummy.updateMatrix();
    cones2.setMatrixAt(idx, dummy.matrix);
  });
  trunks.castShadow = true;
  cones1.castShadow = true;
  cones2.castShadow = true;
  scene.add(trunks, cones1, cones2);

  // 3. Hammerodde Lighthouse on northern granite cape with rotating warm light beam
  const lx = 185;
  const lz = -255;
  const ly = getTerrainHeight(lx, lz);
  const lhGroup = new THREE.Group();
  lhGroup.position.set(lx, ly, lz);

  const lhTower = new THREE.Mesh(
    new THREE.CylinderGeometry(2.6, 3.6, 21, 14),
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.6 })
  );
  lhTower.position.y = 10.5;
  lhGroup.add(lhTower);

  const lhBand = new THREE.Mesh(
    new THREE.CylinderGeometry(2.85, 3.05, 3.8, 14),
    new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.55 })
  );
  lhBand.position.y = 16.5;
  lhGroup.add(lhBand);

  const lhLantern = new THREE.Mesh(
    new THREE.CylinderGeometry(2.1, 2.1, 2.6, 12),
    new THREE.MeshBasicMaterial({ color: 0xffe8a3 })
  );
  lhLantern.position.y = 21.8;
  lhGroup.add(lhLantern);

  const lhCap = new THREE.Mesh(
    new THREE.ConeGeometry(3.0, 4.0, 14),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.45 })
  );
  lhCap.position.y = 24.8;
  lhGroup.add(lhCap);

  // Volumetric lighthouse rotating light beams
  const beamGroup = new THREE.Group();
  beamGroup.position.y = 21.8;
  const beamMat = new THREE.MeshBasicMaterial({
    color: 0xfff3b0,
    transparent: true,
    opacity: 0.22,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const beamGeo = new THREE.ConeGeometry(16, 110, 16, 1, true);
  beamGeo.translate(0, -55, 0);
  beamGeo.rotateX(Math.PI / 2);
  const beam1 = new THREE.Mesh(beamGeo, beamMat);
  const beam2 = new THREE.Mesh(beamGeo, beamMat);
  beam2.rotation.y = Math.PI;
  beamGroup.add(beam1, beam2);
  lhGroup.add(beamGroup);
  world.lighthouseBeam = beamGroup;
  scene.add(lhGroup);

  // 4. Tiny sailboats gently bobbing off Hammerhavn bay
  const hullMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.5 });
  const sailMat = new THREE.MeshStandardMaterial({ color: 0xfffbeb, roughness: 0.7, side: THREE.DoubleSide });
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

  // 5. Animated Danish Flag (Dannebrog) fluttering at the bridge entrance!
  const fx = 69;
  const fz = -2;
  const fy = getTerrainHeight(fx, fz);
  const pole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.14, 0.2, 13.5, 8),
    new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.4 })
  );
  pole.position.set(fx, fy + 6.75, fz);
  scene.add(pole);

  // Canvas texture for Dannebrog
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
  const flagMat = new THREE.MeshStandardMaterial({
    map: flagTex,
    roughness: 0.65,
    side: THREE.DoubleSide,
  });
  const flagMesh = new THREE.Mesh(flagGeo, flagMat);
  flagMesh.position.set(fx, fy + 11.8, fz);
  flagMesh.rotation.y = 0.5;
  scene.add(flagMesh);
  world.flagMesh = flagMesh;
  world.flagGeo = flagGeo;
}

function buildCloudsAndGulls(scene, world) {
  const mat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0xdbeafe,
    emissiveIntensity: 0.42,
    roughness: 0.92,
    flatShading: true,
    transparent: true,
    opacity: 0.9,
  });
  world.cloudMat = mat;
  const puffGeo = new THREE.DodecahedronGeometry(1, 1);

  for (let i = 0; i < 30; i++) {
    const g = new THREE.Group();
    const count = 4 + (i % 3);
    for (let j = 0; j < count; j++) {
      const m = new THREE.Mesh(puffGeo, mat);
      const sx = 16 + hash2(i, j * 3.1) * 20;
      const sy = 5.5 + hash2(i, j * 5.7) * 6.5;
      const sz = 12 + hash2(i, j * 9.3) * 16;
      m.scale.set(sx, sy, sz);
      m.position.set((j - 1.5) * 14, hash2(j, i) * 4.5, (hash2(i, j) - 0.5) * 12);
      g.add(m);
    }
    g.position.set(
      (hash2(i, 1.1) - 0.45) * 1400,
      205 + hash2(i, 2.2) * 105,
      (hash2(i, 3.3) - 0.5) * 1400
    );
    scene.add(g);
    world.clouds.push({ group: g, speed: 1.4 + hash2(i, 4.4) * 2.4 });
  }

  // Circling seagulls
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
  const count = 900;
  const positions = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    positions[i * 3] = (Math.random() - 0.5) * 160;
    positions[i * 3 + 1] = (Math.random() - 0.5) * 120;
    positions[i * 3 + 2] = (Math.random() - 0.5) * 160;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const mat = new THREE.PointsMaterial({
    color: 0xcbd5e1,
    size: 0.65,
    transparent: true,
    opacity: 0.55,
  });
  const pts = new THREE.Points(geo, mat);
  pts.visible = false;
  scene.add(pts);
  world.rainSystem = pts;
}
