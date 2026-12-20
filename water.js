// water.js — Choppy dark Bosphorus midnight water: fine high-frequency ripples, broken sparkling light columns & churning ferry wake.
import * as THREE from 'three';
import { U, ATMO_GLSL, rt } from './core.js';

const WATER_VERT = /* glsl */`
uniform float uTime;
uniform mat4 uReflectMat;
varying vec3 vWorldPos;
varying vec4 vReflCoord;

float swell(vec2 p, float t) {
  float h = 0.0;
  h += sin(dot(p, vec2(0.18, 0.32)) - t * 1.25) * 0.065;
  h += sin(dot(p, vec2(-0.28, 0.24)) - t * 1.55) * 0.042;
  h += sin(dot(p, vec2(0.12, -0.44)) - t * 1.95) * 0.025;
  return h;
}

void main() {
  vec4 wp = modelMatrix * vec4(position, 1.0);
  float dist = length(wp.xz - cameraPosition.xz);
  float dispFade = 1.0 - smoothstep(160.0, 900.0, dist);
  wp.y += swell(wp.xz, uTime) * dispFade;
  vWorldPos = wp.xyz;
  vReflCoord = uReflectMat * wp;
  gl_Position = projectionMatrix * viewMatrix * wp;
}`;

const WATER_FRAG = ATMO_GLSL + /* glsl */`
uniform sampler2D tReflect;
uniform float uTime;
uniform vec3 uTowerPos, uFerryPos, uFerryDir;
varying vec3 vWorldPos;
varying vec4 vReflCoord;

float hash21(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

float vnoise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash21(i), hash21(i + vec2(1.0, 0.0)), u.x),
    mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), u.x),
    u.y
  );
}

float sq(float x) { return x * x; }

// Sharp choppy ridge wave noise (creates authentic crisp Bosphorus wavelets instead of smooth blobs!)
float ridgeWave(vec2 p) {
  float n = vnoise(p);
  return 1.0 - abs(n * 2.0 - 1.0);
}

float waveH(vec2 p, float t, float foot) {
  float h = 0.0;
  // 5 short, crisp choppy harbor gravity waves
  vec4 ws[5];
  ws[0] = vec4( 0.18,  0.98, 0.135, 5.4);
  ws[1] = vec4(-0.34,  0.94, 0.095, 3.6);
  ws[2] = vec4( 0.56,  0.83, 0.062, 2.3);
  ws[3] = vec4(-0.48, -0.88, 0.044, 1.65);
  ws[4] = vec4( 0.80, -0.60, 0.030, 1.15);

  for (int i = 0; i < 5; i++) {
    vec2 d = normalize(ws[i].xy);
    float L = ws[i].w;
    float k = 6.2831853 / L;
    float aa = 1.0 - smoothstep(0.14 * L, 0.58 * L, foot);
    float ph = k * dot(d, p) - sqrt(9.81 * k) * t * 0.88;
    // Sharpened crests via trochoidal harmonics
    h += ws[i].z * aa * (sin(ph) + 0.30 * sin(2.0 * ph) + 0.08 * sin(3.0 * ph));
  }

  // 3 octaves of anisotropic choppy capillary ridges (stretched horizontally along X so crests catch horizontal reflection shards!)
  float aa1 = 1.0 - smoothstep(0.35, 2.6, foot);
  float aa2 = 1.0 - smoothstep(0.14, 1.1, foot);
  float aa3 = 1.0 - smoothstep(0.05, 0.45, foot);

  vec2 p1 = vec2(p.x * 0.28, p.y * 0.92) + vec2(t * 0.30, -t * 0.42);
  vec2 p2 = vec2(p.x * 0.68, p.y * 2.10) + vec2(-t * 0.48, t * 0.65);
  vec2 p3 = vec2(p.x * 1.45, p.y * 4.30) + vec2(t * 0.75, -t * 0.90);

  h += (ridgeWave(p1) - 0.5) * 0.22 * aa1;
  h += (ridgeWave(p2) - 0.5) * 0.13 * aa2;
  h += (ridgeWave(p3) - 0.5) * 0.065 * aa3;
  return h;
}

vec3 computeWaterNormal(vec2 p, float t, float foot) {
  float eps = clamp(foot * 0.28, 0.032, 0.38);
  float h0 = waveH(p, t, foot);
  float hx = waveH(p + vec2(eps, 0.0), t, foot);
  float hz = waveH(p + vec2(0.0, eps), t, foot);
  // Slightly accentuate Z-slope so choppy crests break reflected columns into crisp horizontal glitter bars!
  return normalize(vec3(-(hx - h0) / eps * 0.85, 1.0, -(hz - h0) / eps * 1.25));
}

void main() {
  vec3 toCam = cameraPosition - vWorldPos;
  float dist = length(toCam);
  vec3 V = toCam / max(dist, 1e-4);

  float foot = 1.4 * (fwidth(vWorldPos.x) + fwidth(vWorldPos.z));
  vec3 N = computeWaterNormal(vWorldPos.xz, uTime, foot);

  // ---- Dynamic Ferry Bow Wave & Churning Twin-Screw Stern Wake ----
  vec2 fFwd = normalize(uFerryDir.xz);
  vec2 fRight = vec2(-fFwd.y, fFwd.x);
  vec2 relF = vWorldPos.xz - uFerryPos.xz;
  float along = dot(relF, fFwd);   // + forward toward bow (~ +21m), - aft toward stern (~ -21m)
  float side  = dot(relF, fRight);

  float foam = 0.0;
  float wakeTurb = 0.0;

  // Bow foam splash & Kelvin V-wave spreading aft from bow (Apple Metal safe: sq() + strict a < b smoothstep!)
  if (along < 28.0 && along > -95.0) {
    float aheadFade = 1.0 - smoothstep(20.0, 27.0, along);
    float aftFromBow = max(0.0, 21.0 - along);
    float vHalfW = 2.6 + aftFromBow * 0.22;
    float onV = exp(-sq((abs(side) - vHalfW) / (1.6 + aftFromBow * 0.06)));
    float bowSplash = exp(-sq((along - 18.8) / 4.2)) * exp(-sq(side / 4.2));
    float bowSkirt  = smoothstep(-6.0, 19.0, along) * (1.0 - smoothstep(18.5, 23.5, along)) * exp(-sq((abs(side) - 4.3) / 1.7)) * 0.75;
    float fn1 = vnoise(vec2(along * 0.65 + uTime * 2.4, side * 1.15));
    float fn2 = vnoise(vec2(along * 1.85 + uTime * 3.9, side * 2.60));
    float froth = smoothstep(0.24, 0.72, fn1 * 0.58 + fn2 * 0.42);
    foam += aheadFade * ((bowSplash * 1.25 + bowSkirt) * (0.45 + 0.55 * froth));
    foam += aheadFade * onV * smoothstep(2.0, 10.0, aftFromBow) * exp(-aftFromBow * 0.025) * froth * 0.68;
    wakeTurb += aheadFade * (bowSplash + onV * exp(-aftFromBow * 0.028)) * 0.85;
  }

  // Prominent streaky white stern propeller wake trailing right behind the ferry
  if (along < -16.0 && along > -175.0) {
    float tail = max(0.0, -(along + 18.0));
    float tailStart = 1.0 - smoothstep(-21.0, -16.0, along);
    float wBase = 3.5 + tail * 0.11;
    float env = tailStart * exp(-sq(side / wBase)) * exp(-tail * 0.015);
    float s1 = vnoise(vec2(tail * 0.34 - uTime * 2.0, side * 1.05));
    float s2 = vnoise(vec2(tail * 1.10 - uTime * 3.2, side * 2.25 + s1 * 1.7));
    float s3 = ridgeWave(vec2(tail * 0.80 - uTime * 2.5, side * 1.85));
    float streak = smoothstep(0.22, 0.74, s1 * 0.40 + s2 * 0.34 + s3 * 0.26);
    float sternChurn = tailStart * exp(-tail * 0.048) * exp(-sq(side / 4.5));
    foam += sternChurn * (0.55 + 0.45 * streak) + env * streak * 1.05;
    wakeTurb += env * 1.15;
  }

  // Subtle foaming collar lapping around Kız Kulesi rocky island
  vec2 relT = (vWorldPos.xz - uTowerPos.xz) / vec2(23.0, 12.0);
  float tRad = length(relT);
  float lap = exp(-sq((tRad - 1.02) / 0.12));
  float lapN = vnoise(vWorldPos.xz * 0.75 + vec2(uTime * 0.5, -uTime * 0.4));
  foam += lap * smoothstep(0.42, 0.85, lapN) * 0.22;

  if (wakeTurb > 0.01) {
    float wn1 = vnoise(vWorldPos.xz * 1.8 + uTime * 2.8) - 0.5;
    float wn2 = vnoise(vWorldPos.xz * 1.8 + vec2(5.2, 3.1) - uTime * 2.2) - 0.5;
    N = normalize(N + vec3(wn1, 0.0, wn2) * wakeTurb * 0.50);
  }

  // ---- Planar Reflection with Choppy Wave-Crest Shimmer ----
  vec2 baseUv = vReflCoord.xy / max(vReflCoord.w, 1e-4);
  float distScale = clamp(85.0 / max(dist, 20.0), 0.26, 1.45);

  // Stronger vertical slope distortion breaks bright lights into realistic elongated sparkling bars!
  vec2 distort = vec2(N.x * 0.058, N.z * 0.225) * distScale;

  // Gather across choppy vertical slope spread to form authentic shimmering nocturnal light columns
  vec3 reflAvg = vec3(0.0);
  vec3 reflPeak = vec3(0.0);
  float wSum = 0.0;
  for (int i = -3; i <= 3; i++) {
    float fi = float(i);
    float w = exp(-fi * fi * 0.22);
    float micro = sin(vWorldPos.z * 3.4 + vWorldPos.x * 0.45 + fi * 1.9 + uTime * 2.8) * 0.0022 * distScale;
    vec2 suv = clamp(baseUv + distort + vec2(micro, fi * 0.022 * distScale * (0.45 + abs(N.z) * 1.5)), 0.002, 0.998);
    vec3 s = texture2D(tReflect, suv).rgb;
    reflAvg += s * w;
    reflPeak = max(reflPeak, s * exp(-fi * fi * 0.14));
    wSum += w;
  }
  reflAvg /= wSum;

  // Choppy wave-face modulation: rich dark steel-blue troughs + crisp sparkling wave-crest shards!
  float slopeFacing = smoothstep(-0.14, 0.24, N.z);
  float glintSparkle = smoothstep(0.08, 0.34, N.z);
  float reflLum = dot(reflAvg, vec3(0.2126, 0.7152, 0.0722));
  float lightSourceMask = smoothstep(0.06, 0.42, reflLum);
  vec3 refl = mix(reflAvg * mix(0.46, 1.05, slopeFacing), reflPeak * 1.32, glintSparkle * (0.42 + 0.58 * lightSourceMask));

  // Calibrated water Fresnel so choppy foreground steel-blue ripples read richly (target water_mid_dark RGB 36,40,45!)
  float NdotV = clamp(dot(N, V), 0.0, 1.0);
  float fresnel = 0.04 + 0.96 * pow(1.0 - NdotV, 4.0);
  float reflMix = clamp(fresnel * 0.98 + lightSourceMask * 0.48 * slopeFacing + 0.10, 0.16, 0.95);

  // Rich midnight navy-slate Bosphorus water body
  vec3 deepWater = vec3(0.0055, 0.0110, 0.0175);
  vec3 troughTint = vec3(0.0135, 0.0220, 0.0315);
  vec3 waterBody = mix(deepWater, troughTint, slopeFacing * 0.78);

  // Analytical crisp Moon Glitter Path across choppy facets
  vec3 H_moon = normalize(uMoonDir + V);
  float moonSpec = pow(max(dot(N, H_moon), 0.0), 140.0) * 1.55
                 + pow(max(dot(N, H_moon), 0.0), 26.0) * 0.095;
  vec3 moonGlint = vec3(0.72, 0.84, 1.0) * moonSpec;

  // Warm shimmer glints directly below Kız Kulesi & Ferry
  vec3 toTower = vec3(uTowerPos.x, 7.0, uTowerPos.z) - vWorldPos;
  float dT = length(toTower);
  vec3 H_t = normalize(toTower / max(dT, 1.0) + V);
  float tSpec = pow(max(dot(N, H_t), 0.0), 48.0) * (1450.0 / (dT * dT + 190.0));
  vec3 towerGlint = vec3(1.0, 0.84, 0.62) * tSpec * 0.42;

  vec3 toFerry = vec3(uFerryPos.x, 4.2, uFerryPos.z) - vWorldPos;
  float dF = length(toFerry);
  vec3 H_f = normalize(toFerry / max(dF, 1.0) + V);
  float fSpec = pow(max(dot(N, H_f), 0.0), 52.0) * (950.0 / (dF * dF + 130.0));
  vec3 ferryGlint = vec3(0.98, 0.92, 0.82) * fSpec * 0.46;

  vec3 col = mix(waterBody, refl, reflMix);
  col += moonGlint + towerGlint + ferryGlint;

  // Composite crisp silvery-white frothy bow spray & streaky stern wake
  foam = clamp(foam, 0.0, 1.0);
  if (foam > 0.005) {
    float nearFerry = exp(-dF * 0.025);
    vec3 foamCol = mix(vec3(0.22, 0.28, 0.35), vec3(0.68, 0.65, 0.58), nearFerry);
    col = mix(col, foamCol, foam * 0.90);
  }

  col = atmoApply(col, vWorldPos, cameraPosition);

  float mMax = max(col.r, max(col.g, col.b));
  col *= min(1.0, 14.0 / max(mMax, 1e-4));

  gl_FragColor = vec4(col, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

export function createWater(width = 4800, depth = 3600) {
  const geo = new THREE.PlaneGeometry(width, depth, 140, 140);
  geo.rotateX(-Math.PI / 2);

  const reflRT = rt(640, 360, {
    depthBuffer: true,
    samples: 0,
    minFilter: THREE.LinearFilter,
    magFilter: THREE.LinearFilter,
  });

  const reflCam = new THREE.PerspectiveCamera();
  const reflMat = new THREE.Matrix4();
  const biasMat = new THREE.Matrix4().set(
    0.5, 0.0, 0.0, 0.5,
    0.0, 0.5, 0.0, 0.5,
    0.0, 0.0, 0.5, 0.5,
    0.0, 0.0, 0.0, 1.0
  );
  const clipPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0.12);

  const mat = new THREE.ShaderMaterial({
    fog: false,
    toneMapped: false,
    uniforms: {
      tReflect: { value: reflRT.texture },
      uReflectMat: { value: reflMat },
      uTime: U.uTime,
      uMoonDir: U.uMoonDir,
      uMoonCol: U.uMoonCol,
      uHazeCol: U.uHazeCol,
      uCityGlow: U.uCityGlow,
      uFogP: U.uFogP,
      uTowerPos: U.uTowerPos,
      uFerryPos: U.uFerryPos,
      uFerryDir: U.uFerryDir,
    },
    vertexShader: WATER_VERT,
    fragmentShader: WATER_FRAG,
  });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(0, 0, -1400);
  mesh.receiveShadow = false;
  mesh.frustumCulled = false;

  const targetPos = new THREE.Vector3();
  const camDir = new THREE.Vector3();
  const camUp = new THREE.Vector3();

  return {
    mesh,
    reflRT,
    setSize(w, h, scale = 0.5) {
      const rw = Math.max(192, Math.round(w * scale));
      const rh = Math.max(112, Math.round(h * scale));
      if (reflRT.width !== rw || reflRT.height !== rh) {
        reflRT.setSize(rw, rh);
      }
    },
    renderReflection(renderer, scene, camera, sky) {
      mesh.visible = false;

      reflCam.fov = camera.fov;
      reflCam.aspect = camera.aspect;
      reflCam.near = camera.near;
      reflCam.far = camera.far;
      reflCam.updateProjectionMatrix();

      reflCam.position.set(camera.position.x, -camera.position.y, camera.position.z);
      camera.getWorldDirection(camDir);
      camDir.y = -camDir.y;
      camUp.copy(camera.up).applyQuaternion(camera.quaternion);
      camUp.y = -camUp.y;
      targetPos.copy(reflCam.position).add(camDir);
      reflCam.up.copy(camUp);
      reflCam.lookAt(targetPos);
      reflCam.updateMatrixWorld();

      reflMat.copy(biasMat);
      reflMat.multiply(reflCam.projectionMatrix);
      reflMat.multiply(reflCam.matrixWorldInverse);

      if (sky) sky.update(reflCam);

      const prevTarget = renderer.getRenderTarget();
      const prevClip = renderer.clippingPlanes;
      const prevShadow = renderer.shadowMap.autoUpdate;

      renderer.clippingPlanes = [clipPlane];
      renderer.shadowMap.autoUpdate = false;
      renderer.setRenderTarget(reflRT);
      renderer.setClearColor(0x010408, 1);
      renderer.clear(true, true, true);
      renderer.render(scene, reflCam);

      renderer.clippingPlanes = prevClip;
      renderer.shadowMap.autoUpdate = prevShadow;
      renderer.setRenderTarget(prevTarget);
      if (sky) sky.update(camera);
      mesh.visible = true;
    },
    dispose() {
      geo.dispose();
      mat.dispose();
      reflRT.dispose();
    },
  };
}
