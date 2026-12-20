import * as BABYLON from '@babylonjs/core';
import { createSmokeFireTexture } from './pbr.js?v=22';

// ============================================================================
// V6 ULTRA FRONTIER GRAPHICS PIPELINE (Babylon.js 7 WebGPU + WebGL2 Fallback)
// - Adaptive Graphics Manager: Auto-detects ULTRA (desktop) vs MOBILE (60 FPS)
// - WebGPUEngine (async init) with seamless fallback to WebGL2 Engine
// - 4-Cascade Stabilized Shadow Maps (2048px Ultra / 1024px Mobile)
// - VolumetricLightScatteringPostProcess (Bornholm Sun God Rays)
// - Procedural PMREM ReflectionProbe Environment Cubemap
// - SSAO2 + HDR DefaultRenderingPipeline (Half-Res Bloom, Sharpen, CA<=0.0035, FXAA, ACES)
// - MotionBlurPostProcess scaling subtly above Mach 0.95 on Ultra
// - GPUParticleSystem (8,000 cap Ultra / 300 CPU Mobile) w/ Normal/Alpha blending
// - 4 Pooled Dynamic Explosion PointLights (inverse-square falloff)
// - Shift+I lazy-loaded Babylon Inspector
// ============================================================================

const TIER_KEY = 'hammershus_v6ultra_tier';

// Shared Right-Handed YXZ Rotation Helper (1:1 parity with Three.js rotation.order='YXZ')
// Local +X = right, +Y = up, -Z = forward
const _tmpMat = new BABYLON.Matrix();
const _tmpFwd = new BABYLON.Vector3();
const _tmpRight0 = new BABYLON.Vector3();
const _tmpUp0 = new BABYLON.Vector3();
const _tmpRight = new BABYLON.Vector3();
const _tmpUp = new BABYLON.Vector3();
const _tmpBack = new BABYLON.Vector3();

export function setYXZQuaternion(node, pitch, yaw, roll) {
  const cp = Math.cos(pitch);
  const sp = Math.sin(pitch);
  const cy = Math.cos(yaw);
  const sy = Math.sin(yaw);
  const cr = Math.cos(roll);
  const sr = Math.sin(roll);

  _tmpFwd.set(-sy * cp, sp, -cy * cp);
  _tmpRight0.set(cy, 0, -sy);
  BABYLON.Vector3.CrossToRef(_tmpRight0, _tmpFwd, _tmpUp0);

  _tmpRight.set(
    _tmpRight0.x * cr + _tmpUp0.x * sr,
    _tmpRight0.y * cr + _tmpUp0.y * sr,
    _tmpRight0.z * cr + _tmpUp0.z * sr
  );
  _tmpUp.set(
    -_tmpRight0.x * sr + _tmpUp0.x * cr,
    -_tmpRight0.y * sr + _tmpUp0.y * cr,
    -_tmpRight0.z * sr + _tmpUp0.z * cr
  );
  _tmpBack.set(-_tmpFwd.x, -_tmpFwd.y, -_tmpFwd.z);

  BABYLON.Matrix.FromXYZAxesToRef(_tmpRight, _tmpUp, _tmpBack, _tmpMat);
  if (!node.rotationQuaternion) node.rotationQuaternion = new BABYLON.Quaternion();
  BABYLON.Quaternion.FromRotationMatrixToRef(_tmpMat, node.rotationQuaternion);
  return node.rotationQuaternion;
}

export function forwardFromYawPitch(yaw, pitch, out = new BABYLON.Vector3()) {
  const cp = Math.cos(pitch);
  out.set(-Math.sin(yaw) * cp, Math.sin(pitch), -Math.cos(yaw) * cp);
  return out;
}

export function detectDefaultGraphicsTier() {
  try {
    const saved = localStorage.getItem(TIER_KEY);
    if (saved === 'ultra' || saved === 'mobile') return saved;
  } catch {}
  const isCoarse = window.matchMedia?.('(pointer: coarse)').matches;
  const isSmall = window.innerWidth <= 760 || window.innerHeight <= 520;
  const isMobileUA = /Mobi|Android|iPhone|iPad|iPod/i.test(navigator.userAgent || '');
  return (isCoarse || isSmall || isMobileUA) ? 'mobile' : 'ultra';
}

export async function createUltraEngine(canvas) {
  const maxDPR = Math.min(window.devicePixelRatio || 1, 2);

  // Attempt native WebGPU Engine first!
  try {
    if (typeof navigator !== 'undefined' && navigator.gpu && BABYLON.WebGPUEngine) {
      const supported = await BABYLON.WebGPUEngine.IsSupportedAsync;
      if (supported) {
        let maxVaryings = 16;
        let deviceDescriptor = undefined;
        try {
          const adapter = await navigator.gpu.requestAdapter({ powerPreference: 'high-performance' });
          if (adapter?.limits) {
            const availVars = adapter.limits.maxInterStageShaderVariables || 16;
            const availComps = adapter.limits.maxInterStageShaderComponents || 60;
            maxVaryings = availVars;
            if (availVars > 16) {
              const reqLimits = { maxInterStageShaderVariables: Math.min(28, availVars) };
              if (availComps > 60) reqLimits.maxInterStageShaderComponents = Math.min(112, availComps);
              deviceDescriptor = { requiredLimits: reqLimits };
            }
          }
        } catch {}

        const webgpu = new BABYLON.WebGPUEngine(canvas, {
          antialias: true,
          adaptToDeviceRatio: true,
          powerPreference: 'high-performance',
          deviceDescriptor,
        });
        await webgpu.initAsync();
        webgpu.setHardwareScalingLevel(1 / maxDPR);
        return { engine: webgpu, backend: 'WebGPU', maxVaryings };
      }
    }
  } catch (err) {
    console.warn('[V6-ULTRA] WebGPU unavailable, falling back cleanly to WebGL2:', err?.message || err);
  }

  // Seamless WebGL2 fallback
  const webgl = new BABYLON.Engine(canvas, true, {
    preserveDrawingBuffer: false,
    stencil: true,
    powerPreference: 'high-performance',
    antialias: true,
    adaptToDeviceRatio: true,
  });
  webgl.setHardwareScalingLevel(1 / maxDPR);
  return { engine: webgl, backend: 'WebGL2', maxVaryings: 32 };
}

export function createGraphicsManager(engine, scene, camera, sunLight, sunDiscMesh, backend, maxVaryings = 32) {
  let tier = detectDefaultGraphicsTier();
  let csm = null;
  let defaultPipeline = null;
  let ssaoPipeline = null;
  let vls = null;
  let motionBlur = null;
  let envProbe = null;
  let envRenderMeshes = [];
  let currentWeather = 'golden';
  let inspectorLoading = false;
  let inspectorLoaded = false;

  const shadowCasters = new Set();
  let lastVlsMeshCount = -1;

  function isExcludedFromVLS(m) {
    if (!m || m === sunDiscMesh) return false;
    if (m instanceof BABYLON.LinesMesh) return true;
    const mat = m.material;
    if (!mat) return true;
    if (
      m.name === 'skyDome' ||
      m.name === 'balticSea' ||
      m.name === 'stormRainEnv' ||
      m.name === 'machCone' ||
      m.name === 'rwWetPuddle' ||
      m.name.startsWith('wingTrail_') ||
      m.name.startsWith('swRing_') ||
      m.name.startsWith('flare_') ||
      m.name.startsWith('fmBeam_') ||
      m.name.startsWith('lhBeam_') ||
      m.name.startsWith('aaBeam_') ||
      m.name.startsWith('cl_')
    ) {
      return true;
    }
    // Babylon 7.39 WebGPU VLS occlusion pass expects diffuseSampler when rendering StandardMaterial meshes
    if (mat instanceof BABYLON.StandardMaterial && !mat.diffuseTexture) return true;
    return false;
  }

  scene.onBeforeRenderObservable.add(() => {
    if (vls && scene.meshes.length !== lastVlsMeshCount) {
      lastVlsMeshCount = scene.meshes.length;
      vls.excludedMeshes = scene.meshes.filter(isExcludedFromVLS);
    }
  });

  // =========================================================================
  // 1. 4 POOLED DYNAMIC EXPLOSION POINT LIGHTS (Physical Inverse-Square Falloff)
  // =========================================================================
  const explosionLights = [];
  for (let i = 0; i < 4; i++) {
    const pl = new BABYLON.PointLight(`expLight_${i}`, new BABYLON.Vector3(0, -500, 0), scene);
    pl.diffuse = new BABYLON.Color3(1.0, 0.52, 0.14);
    pl.specular = new BABYLON.Color3(1.0, 0.65, 0.28);
    pl.intensity = 0;
    pl.range = 240;
    pl.falloffType = BABYLON.Light.FALLOFF_PHYSICAL;
    explosionLights.push({ light: pl, intensity: 0, decayRate: 5.0 });
  }
  let lightCursor = 0;

  function triggerExplosionLight(pos, intensity = 5500, color = null, decayRate = 4.2) {
    // Pick dimmest slot or cycle round-robin
    let slot = explosionLights[lightCursor];
    lightCursor = (lightCursor + 1) % explosionLights.length;
    for (const s of explosionLights) {
      if (s.intensity < slot.intensity) slot = s;
    }
    slot.light.position.set(pos.x, pos.y + 6, pos.z);
    if (color) slot.light.diffuse.copyFrom(color);
    else slot.light.diffuse.set(1.0, 0.48, 0.12);
    slot.intensity = Math.max(slot.intensity, intensity);
    slot.light.intensity = slot.intensity;
    slot.decayRate = decayRate;
  }

  // =========================================================================
  // 2. GPU PARTICLE SYSTEMS (8,000 Ultra / 300 CPU Mobile — Normal Blending!)
  // =========================================================================
  const smokeFireTex = createSmokeFireTexture(scene);
  let firePS = null;
  let smokePS = null;
  let emberPS = null;
  let waterPS = null;

  function buildParticleSystems() {
    [firePS, smokePS, emberPS, waterPS].forEach((ps) => {
      if (ps) {
        ps.stop();
        ps.dispose();
      }
    });

    const useGPU =
      tier === 'ultra' &&
      backend !== 'WebGPU' &&
      BABYLON.GPUParticleSystem &&
      BABYLON.GPUParticleSystem.IsSupported;
    const makeSys = (name, cap) =>
      useGPU ? new BABYLON.GPUParticleSystem(name, { capacity: cap }, scene) : new BABYLON.ParticleSystem(name, cap, scene);
    const isUltraTier = tier === 'ultra';

    // A. Saturated Molten-Orange / Crimson Fireball Plumes (BLENDMODE_STANDARD -> ZERO whiteout!)
    firePS = makeSys('ultraFirePS', isUltraTier ? 3200 : 110);
    firePS.particleTexture = smokeFireTex;
    firePS.blendMode = BABYLON.ParticleSystem.BLENDMODE_STANDARD;
    firePS.emitter = new BABYLON.Vector3(0, -500, 0);
    firePS.minEmitBox = new BABYLON.Vector3(-4, -2, -4);
    firePS.maxEmitBox = new BABYLON.Vector3(4, 3, 4);
    firePS.color1 = new BABYLON.Color4(1.0, 0.54, 0.10, 0.94);
    firePS.color2 = new BABYLON.Color4(0.92, 0.26, 0.05, 0.92);
    firePS.colorDead = new BABYLON.Color4(0.14, 0.07, 0.05, 0.0);
    firePS.minSize = 6.5;
    firePS.maxSize = 15.5;
    firePS.minLifeTime = 0.65;
    firePS.maxLifeTime = 1.45;
    firePS.emitRate = 0;
    firePS.gravity = new BABYLON.Vector3(0, 8.5, 0);
    firePS.direction1 = new BABYLON.Vector3(-22, 12, -22);
    firePS.direction2 = new BABYLON.Vector3(22, 34, 22);
    firePS.minEmitPower = 0.7;
    firePS.maxEmitPower = 1.45;
    firePS.updateSpeed = 0.016;
    firePS.start();

    // B. Billowing Dark Charcoal Soot Smoke (Normal/Alpha blending framing blasts)
    smokePS = makeSys('ultraSmokePS', isUltraTier ? 2800 : 100);
    smokePS.particleTexture = smokeFireTex;
    smokePS.blendMode = BABYLON.ParticleSystem.BLENDMODE_STANDARD;
    smokePS.emitter = new BABYLON.Vector3(0, -500, 0);
    smokePS.minEmitBox = new BABYLON.Vector3(-6, -1, -6);
    smokePS.maxEmitBox = new BABYLON.Vector3(6, 5, 6);
    smokePS.color1 = new BABYLON.Color4(0.16, 0.14, 0.13, 0.78);
    smokePS.color2 = new BABYLON.Color4(0.09, 0.08, 0.08, 0.72);
    smokePS.colorDead = new BABYLON.Color4(0.08, 0.08, 0.08, 0.0);
    smokePS.minSize = 10.0;
    smokePS.maxSize = 24.0;
    smokePS.minLifeTime = 2.4;
    smokePS.maxLifeTime = 4.6;
    smokePS.emitRate = 0;
    smokePS.gravity = new BABYLON.Vector3(0, 6.2, 0);
    smokePS.direction1 = new BABYLON.Vector3(-14, 8, -14);
    smokePS.direction2 = new BABYLON.Vector3(14, 22, 14);
    smokePS.minEmitPower = 0.6;
    smokePS.maxEmitPower = 1.3;
    smokePS.updateSpeed = 0.016;
    smokePS.start();

    // C. Hot Molten Embers & Sparks (crisp amber-gold streaks)
    emberPS = makeSys('ultraEmberPS', isUltraTier ? 2000 : 60);
    emberPS.particleTexture = smokeFireTex;
    emberPS.blendMode = BABYLON.ParticleSystem.BLENDMODE_STANDARD;
    emberPS.emitter = new BABYLON.Vector3(0, -500, 0);
    emberPS.minEmitBox = new BABYLON.Vector3(-3, -1, -3);
    emberPS.maxEmitBox = new BABYLON.Vector3(3, 3, 3);
    emberPS.color1 = new BABYLON.Color4(1.0, 0.78, 0.24, 1.0);
    emberPS.color2 = new BABYLON.Color4(1.0, 0.38, 0.06, 0.96);
    emberPS.colorDead = new BABYLON.Color4(0.3, 0.08, 0.02, 0.0);
    emberPS.minSize = 0.8;
    emberPS.maxSize = 2.4;
    emberPS.minLifeTime = 1.0;
    emberPS.maxLifeTime = 2.4;
    emberPS.emitRate = 0;
    emberPS.gravity = new BABYLON.Vector3(0, -26, 0);
    emberPS.direction1 = new BABYLON.Vector3(-42, 18, -42);
    emberPS.direction2 = new BABYLON.Vector3(42, 54, 42);
    emberPS.minEmitPower = 0.85;
    emberPS.maxEmitPower = 1.65;
    emberPS.updateSpeed = 0.016;
    emberPS.start();

    // D. Baltic Sea Water Splash Plume
    waterPS = makeSys('ultraWaterPS', isUltraTier ? 1200 : 40);
    waterPS.particleTexture = smokeFireTex;
    waterPS.blendMode = BABYLON.ParticleSystem.BLENDMODE_STANDARD;
    waterPS.emitter = new BABYLON.Vector3(0, -500, 0);
    waterPS.minEmitBox = new BABYLON.Vector3(-3, 0, -3);
    waterPS.maxEmitBox = new BABYLON.Vector3(3, 1, 3);
    waterPS.color1 = new BABYLON.Color4(0.92, 0.97, 1.0, 0.88);
    waterPS.color2 = new BABYLON.Color4(0.75, 0.90, 0.98, 0.82);
    waterPS.colorDead = new BABYLON.Color4(0.85, 0.95, 1.0, 0.0);
    waterPS.minSize = 3.2;
    waterPS.maxSize = 9.5;
    waterPS.minLifeTime = 0.8;
    waterPS.maxLifeTime = 1.6;
    waterPS.emitRate = 0;
    waterPS.gravity = new BABYLON.Vector3(0, -26, 0);
    waterPS.direction1 = new BABYLON.Vector3(-14, 14, -14);
    waterPS.direction2 = new BABYLON.Vector3(14, 34, 14);
    waterPS.minEmitPower = 0.7;
    waterPS.maxEmitPower = 1.3;
    waterPS.updateSpeed = 0.016;
    waterPS.start();
  }

  function burstParticles(ps, origin, count, spread = 4) {
    if (!ps || count <= 0) return;
    if (ps.emitter instanceof BABYLON.Vector3) {
      ps.emitter.set(origin.x, origin.y, origin.z);
    }
    ps.minEmitBox.set(-spread, -spread * 0.4, -spread);
    ps.maxEmitBox.set(spread, spread * 0.7, spread);
    // For GPUParticleSystem, burst cleanly using manualEmitCount + start()
    ps.manualEmitCount = (ps.manualEmitCount || 0) + count;
  }

  function burstExplosion(origin, power = 1.0, isWater = false, isMissile = false) {
    const scale = tier === 'ultra' ? 1.0 : 0.28;
    if (isWater) {
      burstParticles(waterPS, origin, Math.round((isMissile ? 45 : 140) * power * scale), isMissile ? 3 : 6);
      return;
    }

    // Warm molten-orange dynamic explosion flash (balanced so PBR masonry never washes out pure white!)
    const lightPow = (isMissile ? 190 : 480) * Math.min(1.6, power);
    triggerExplosionLight(origin, lightPow, new BABYLON.Color3(1.0, 0.44, 0.10), isMissile ? 5.8 : 3.6);

    const fireCnt = Math.round((isMissile ? 40 : 145) * Math.min(1.5, power) * scale);
    const smokeCnt = Math.round((isMissile ? 38 : 135) * Math.min(1.5, power) * scale);
    const emberCnt = Math.round((isMissile ? 55 : 220) * Math.min(1.5, power) * scale);

    burstParticles(firePS, origin, Math.max(8, fireCnt), (isMissile ? 2.8 : 5.5) * Math.sqrt(power));
    burstParticles(smokePS, origin, Math.max(8, smokeCnt), (isMissile ? 4.0 : 7.5) * Math.sqrt(power));
    burstParticles(emberPS, origin, Math.max(10, emberCnt), (isMissile ? 2.4 : 4.8) * Math.sqrt(power));
  }

  function burstFlakAirburst(origin, nearPlayer = false) {
    const scale = tier === 'ultra' ? 1.0 : 0.35;
    burstParticles(smokePS, origin, Math.max(6, Math.round(28 * scale)), 3.2);
    if (nearPlayer) {
      burstParticles(firePS, origin, Math.max(5, Math.round(22 * scale)), 2.5);
    }
    triggerExplosionLight(
      origin,
      nearPlayer ? 360 : 160,
      nearPlayer ? new BABYLON.Color3(1.0, 0.32, 0.08) : new BABYLON.Color3(1.0, 0.58, 0.18),
      7.5
    );
  }

  function burstWaterSkim(origin) {
    burstParticles(waterPS, origin, tier === 'ultra' ? 10 : 4, 1.8);
  }

  // =========================================================================
  // 3. 4-CASCADE STABILIZED SHADOW MAPS
  // =========================================================================
  function buildShadows() {
    if (csm) {
      csm.dispose();
      csm = null;
    }
    try {
      const mapSize = tier === 'ultra' ? 2048 : 1024;
      csm = new BABYLON.CascadedShadowGenerator(mapSize, sunLight);
      csm.numCascades = 4;
      csm.stabilizeCascades = true;
      csm.lambda = 0.7;
      csm.cascadeBlendPercentage = 0.12;
      csm.shadowMaxZ = 680;
      csm.autoCalcDepthBounds = false;
      csm.bias = 0.00075;
      csm.normalBias = 0.04;
      // QUALITY_MEDIUM avoids Babylon 7.39's upstream CSMPCF1 WGSL double-comma typo on WebGPU!
      csm.filteringQuality = BABYLON.ShadowGenerator.QUALITY_MEDIUM;
      csm.usePercentageCloserFiltering = true;

      for (const m of shadowCasters) {
        if (m && !m.isDisposed()) {
          csm.addShadowCaster(m, false);
        }
      }
    } catch (err) {
      console.warn('[V6-ULTRA] CSM fallback:', err?.message || err);
    }
  }

  function registerShadowCaster(mesh, includeDescendants = false) {
    if (!mesh) return;
    if (includeDescendants && mesh.getChildMeshes) {
      for (const child of mesh.getChildMeshes(false)) {
        shadowCasters.add(child);
        if (csm) csm.addShadowCaster(child, false);
      }
    }
    if (mesh.getTotalVertices && mesh.getTotalVertices() > 0) {
      shadowCasters.add(mesh);
      if (csm) csm.addShadowCaster(mesh, false);
    }
  }

  // =========================================================================
  // 4. PROCEDURAL PMREM REFLECTION PROBE ENVIRONMENT
  // =========================================================================
  function buildEnvironmentProbe() {
    if (envProbe) {
      envProbe.dispose();
      envProbe = null;
    }
    try {
      const size = tier === 'ultra' ? 256 : 128;
      envProbe = new BABYLON.ReflectionProbe('bornholmPMREM', size, scene, true, true);
      envProbe.position.set(0, 90, 0);
      envProbe.refreshRate = BABYLON.RenderTargetTexture.REFRESHRATE_RENDER_ONCE;
      envRenderMeshes.forEach((m) => {
        if (m && !m.isDisposed()) envProbe.renderList.push(m);
      });
      scene.environmentTexture = envProbe.cubeTexture;
      scene.environmentIntensity = 0.92;
    } catch (err) {
      console.warn('[V6-ULTRA] ReflectionProbe skipped:', err?.message || err);
    }
  }

  function setEnvironmentMeshes(meshes) {
    envRenderMeshes = meshes.filter(Boolean);
    buildEnvironmentProbe();
  }

  function refreshEnvironment() {
    if (envProbe) {
      envProbe.refreshRate = BABYLON.RenderTargetTexture.REFRESHRATE_RENDER_ONCE;
    }
  }

  // =========================================================================
  // 5. POST-PROCESSING STACK (VLS God Rays + SSAO2 + HDR DefaultPipeline + MotionBlur)
  // =========================================================================
  function buildPostProcessing() {
    if (vls) { try { vls.dispose(camera); } catch {} vls = null; }
    if (ssaoPipeline) { try { ssaoPipeline.dispose(); } catch {} ssaoPipeline = null; }
    if (motionBlur) { try { motionBlur.dispose(camera); } catch {} motionBlur = null; }
    if (defaultPipeline) { try { defaultPipeline.dispose(); } catch {} defaultPipeline = null; }

    const isUltra = tier === 'ultra';

    // A. SSAO Rendering Pipeline (Ultra only — uses SSAORenderingPipeline on WebGPU to avoid PrePass 16-varying limit, SSAO2 on WebGL2!)
    if (isUltra) {
      try {
        if (backend === 'WebGL2' && BABYLON.SSAO2RenderingPipeline && BABYLON.SSAO2RenderingPipeline.IsSupported) {
          ssaoPipeline = new BABYLON.SSAO2RenderingPipeline(
            'ultraSSAO2',
            scene,
            { ssaoRatio: 0.5, blurRatio: 1.0 },
            [camera],
            false
          );
          ssaoPipeline.radius = 2.6;
          ssaoPipeline.totalStrength = 0.95;
          ssaoPipeline.expensiveBlur = false;
          ssaoPipeline.samples = 16;
          ssaoPipeline.maxZ = 480;
        } else if (BABYLON.SSAORenderingPipeline) {
          ssaoPipeline = new BABYLON.SSAORenderingPipeline(
            'ultraSSAO',
            scene,
            { ssaoRatio: 0.5, combineRatio: 1.0 },
            [camera]
          );
          ssaoPipeline.fallOff = 0.000001;
          ssaoPipeline.area = 1.0;
          ssaoPipeline.radius = 0.0008;
          ssaoPipeline.totalStrength = 0.72;
          ssaoPipeline.base = 0.55;
        }
      } catch (err) {
        console.warn('[V6-ULTRA] SSAO disabled cleanly:', err?.message || err);
        ssaoPipeline = null;
      }
    }

    // B. Volumetric Light Scattering God Rays (Bornholm Sun Shafts across Slotsbroen & Manteltårnet!)
    if (isUltra && sunDiscMesh && BABYLON.VolumetricLightScatteringPostProcess) {
      try {
        vls = new BABYLON.VolumetricLightScatteringPostProcess(
          'bornholmGodRays',
          0.5,
          camera,
          sunDiscMesh,
          60,
          BABYLON.Texture.BILINEAR_SAMPLINGMODE,
          engine,
          false
        );
        vls.useCustomMeshPosition = false;
        vls.exposure = currentWeather === 'storm' ? 0.0 : currentWeather === 'sunset' ? 0.28 : 0.22;
        vls.decay = 0.968;
        vls.weight = 0.56;
        vls.density = 0.92;
        lastVlsMeshCount = -1;
        vls.excludedMeshes = scene.meshes.filter(isExcludedFromVLS);
      } catch (err) {
        console.warn('[V6-ULTRA] VLS God Rays disabled cleanly:', err?.message || err);
        vls = null;
      }
    }

    // C. HDR Default Rendering Pipeline (Half-Res Bloom, Sharpen, Subtle CA<=0.0035, FXAA, ACES)
    try {
      defaultPipeline = new BABYLON.DefaultRenderingPipeline('ultraHDR', true, scene, [camera]);
      defaultPipeline.samples = isUltra ? 4 : 1;
      defaultPipeline.fxaaEnabled = true;

      defaultPipeline.bloomEnabled = true;
      defaultPipeline.bloomThreshold = 0.92;
      defaultPipeline.bloomWeight = isUltra ? 0.34 : 0.24;
      defaultPipeline.bloomKernel = isUltra ? 48 : 32;
      defaultPipeline.bloomScale = 0.5; // Half-resolution bloom!

      defaultPipeline.sharpenEnabled = isUltra;
      if (defaultPipeline.sharpen) {
        defaultPipeline.sharpen.edgeAmount = 0.34;
        defaultPipeline.sharpen.colorAmount = 1.0;
      }

      defaultPipeline.chromaticAberrationEnabled = true;
      if (defaultPipeline.chromaticAberration) {
        defaultPipeline.chromaticAberration.aberrationAmount = 4; // subtle <= 0.0035 UV offset
        defaultPipeline.chromaticAberration.radialIntensity = 0.85;
      }

      defaultPipeline.imageProcessingEnabled = true;
      const ip = defaultPipeline.imageProcessing;
      ip.toneMappingEnabled = true;
      ip.toneMappingType = BABYLON.ImageProcessingConfiguration.TONEMAPPING_ACES;
      ip.exposure = 1.08;
      ip.contrast = 1.08;
      ip.vignetteEnabled = true;
      ip.vignetteWeight = 1.5;
      ip.vignetteStretch = 0.5;
      ip.vignetteColor = new BABYLON.Color4(0.03, 0.06, 0.12, 0);
      ip.vignetteBlendMode = BABYLON.ImageProcessingConfiguration.VIGNETTEBLENDMODE_MULTIPLY;
    } catch (err) {
      console.warn('[V6-ULTRA] DefaultRenderingPipeline fallback:', err?.message || err);
    }

    // D. Motion Blur Post-Process scaling subtly above Mach 0.95 (Ultra only!)
    if (isUltra && BABYLON.MotionBlurPostProcess && (backend === 'WebGL2' || maxVaryings >= 20)) {
      try {
        motionBlur = new BABYLON.MotionBlurPostProcess(
          'machMotionBlur',
          scene,
          1.0,
          camera,
          BABYLON.Texture.BILINEAR_SAMPLINGMODE,
          engine,
          false
        );
        motionBlur.isObjectBased = false;
        motionBlur.motionStrength = 0.0;
        motionBlur.motionBlurSamples = 16;
      } catch (err) {
        console.warn('[V6-ULTRA] MotionBlur disabled cleanly:', err?.message || err);
        motionBlur = null;
      }
    }

    // Always keep scene imageProcessing ACES enabled even without pipeline
    scene.imageProcessingConfiguration.toneMappingEnabled = true;
    scene.imageProcessingConfiguration.toneMappingType = BABYLON.ImageProcessingConfiguration.TONEMAPPING_ACES;
  }

  // =========================================================================
  // 6. TIER SWITCHING, WEATHER SYNC & PER-FRAME UPDATE
  // =========================================================================
  const tierListeners = [];

  function applyTier(nextTier) {
    tier = nextTier === 'mobile' ? 'mobile' : 'ultra';
    try { localStorage.setItem(TIER_KEY, tier); } catch {}
    const maxDPR = tier === 'ultra' ? Math.min(window.devicePixelRatio || 1, 2) : Math.min(window.devicePixelRatio || 1, 1.75);
    engine.setHardwareScalingLevel(1 / maxDPR);

    buildShadows();
    buildEnvironmentProbe();
    buildPostProcessing();
    buildParticleSystems();

    tierListeners.forEach((fn) => fn(tier));
    return tier;
  }

  function applyWeather(presetKey, exposure = 1.08) {
    currentWeather = presetKey;
    if (defaultPipeline?.imageProcessing) {
      defaultPipeline.imageProcessing.exposure = exposure;
    }
    if (vls) {
      vls.exposure = presetKey === 'storm' ? 0.0 : presetKey === 'sunset' ? 0.28 : 0.22;
    }
    refreshEnvironment();
  }

  function update(dt, { speed = 0, boosting = false, shake = 0, flying = false } = {}) {
    // Decay 4 pooled dynamic explosion PointLights
    for (const s of explosionLights) {
      if (s.intensity > 0.5) {
        s.intensity *= Math.exp(-s.decayRate * dt);
        s.light.intensity = s.intensity;
      } else if (s.intensity > 0) {
        s.intensity = 0;
        s.light.intensity = 0;
      }
    }

    // Subtle Chromatic Aberration (strictly <= 0.0035 UV offset -> max aberrationAmount ~14)
    if (defaultPipeline?.chromaticAberration) {
      const targetCA = shake > 0.1 ? Math.min(14, 5 + shake * 2.2) : (flying && boosting ? 9.5 : 3.5);
      defaultPipeline.chromaticAberration.aberrationAmount +=
        (targetCA - defaultPipeline.chromaticAberration.aberrationAmount) * Math.min(1, dt * 8);
    }

    if (defaultPipeline?.imageProcessing) {
      const targetVig = flying && boosting ? 2.4 : 1.45;
      defaultPipeline.imageProcessing.vignetteWeight +=
        (targetVig - defaultPipeline.imageProcessing.vignetteWeight) * Math.min(1, dt * 6);
    }

    // Motion Blur scaling subtly above Mach 0.95 (~142 m/s) on Ultra!
    if (motionBlur) {
      const machFactor = flying ? Math.max(0, Math.min(1, (speed - 142) / 55)) : 0;
      const targetBlur = machFactor * 0.42;
      motionBlur.motionStrength += (targetBlur - motionBlur.motionStrength) * Math.min(1, dt * 6);
    }
  }

  // =========================================================================
  // 7. SHIFT+I LAZY-LOADED BABYLON INSPECTOR
  // =========================================================================
  function toggleInspector() {
    if (scene.debugLayer && scene.debugLayer.isVisible()) {
      scene.debugLayer.hide();
      return;
    }
    if (inspectorLoaded && scene.debugLayer) {
      scene.debugLayer.show({ embedMode: true });
      return;
    }
    if (inspectorLoading) return;
    inspectorLoading = true;
    const script = document.createElement('script');
    script.src = 'https://cdn.babylonjs.com/inspector/babylon.inspector.bundle.js';
    script.async = true;
    script.onload = () => {
      inspectorLoading = false;
      inspectorLoaded = true;
      try {
        scene.debugLayer.show({ embedMode: true });
      } catch (e) {
        console.warn('[V6-ULTRA] Inspector show failed:', e);
      }
    };
    script.onerror = () => {
      inspectorLoading = false;
    };
    document.head.appendChild(script);
  }

  // Initial build
  applyTier(tier);

  return {
    backend,
    getTier: () => tier,
    isUltra: () => tier === 'ultra',
    setTier: applyTier,
    toggleTier: () => applyTier(tier === 'ultra' ? 'mobile' : 'ultra'),
    onTierChange: (fn) => tierListeners.push(fn),
    registerShadowCaster,
    setEnvironmentMeshes,
    refreshEnvironment,
    applyWeather,
    triggerExplosionLight,
    burstExplosion,
    burstFlakAirburst,
    burstWaterSkim,
    update,
    toggleInspector,
    getCSM: () => csm,
    getSmokeFireTexture: () => smokeFireTex,
  };
}
