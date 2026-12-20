// sky.js — Calibrated Istanbul Midnight Sky: deep velvet navy-teal gradient, cratered full moon & wispy backlit night clouds.
import * as THREE from 'three';
import { U } from './core.js';

const SKY_VERT = /* glsl */`
varying vec3 vDir;
void main() {
  vDir = position;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;

const SKY_FRAG = /* glsl */`
uniform vec3 uMoonDir, uMoonCol, uHazeCol, uCityGlow;
uniform float uTime;
varying vec3 vDir;

float hash21(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

float vnoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash21(i), hash21(i + vec2(1.0, 0.0)), u.x),
    mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), u.x),
    u.y
  );
}

float fbm(vec2 p) {
  float v = 0.0, a = 0.5;
  mat2 rot = mat2(0.80, 0.60, -0.60, 0.80);
  for (int i = 0; i < 6; i++) {
    v += a * vnoise(p);
    p = rot * p * 2.06 + vec2(13.7, 9.2);
    a *= 0.49;
  }
  return v;
}

void main() {
  vec3 d = normalize(vDir);
  float elev = clamp(d.y, 0.0, 1.0);

  // 1. Deep velvet midnight navy-teal sky gradient (calibrated to reference RGB: top 11,29,43 -> mid 45,63,76)
  vec3 zenithCol = vec3(0.0018, 0.0078, 0.0155);
  vec3 midSkyCol = vec3(0.0085, 0.0205, 0.0335);
  vec3 horizCol  = vec3(0.0185, 0.0320, 0.0455);
  vec3 col = mix(horizCol, midSkyCol, smoothstep(0.0, 0.20, elev));
  col = mix(col, zenithCol, smoothstep(0.16, 0.56, elev));

  // Subtle warm urban horizon dome bounce over distant Istanbul
  float horizGlow = exp(-abs(d.y) * 16.0);
  col += uCityGlow * horizGlow * 0.48;

  // 2. Crisp Moon Atmospheric Scatter & Tight Silver Corona
  float mDot = dot(d, uMoonDir);
  float mAng = acos(clamp(mDot, -1.0, 1.0));
  float wideScatter = pow(max(mDot, 0.0), 7.0) * 0.038 + pow(max(mDot, 0.0), 40.0) * 0.058;
  float tightHalo   = exp(-mAng * 28.0) * 0.24 + exp(-mAng * 98.0) * 0.65;
  col += vec3(0.46, 0.62, 0.80) * wideScatter;
  col += vec3(0.82, 0.90, 1.00) * tightHalo;

  // 3. Multi-Layer Wispy Backlit Stratocumulus Night Clouds (evenly spread smoky wisps across mid-sky & moon halo!)
  if (d.y > 0.006) {
    float hFactor = 1.0 / (d.y + 0.095);
    vec2 wind = vec2(uTime * 0.0038, uTime * 0.0006);

    // Layer A: Organic patchy stratocumulus wisps spanning left-center-right above horizon & behind spire
    vec2 uvA = d.xz * hFactor * vec2(0.58, 0.92) + wind + vec2(0.85, 1.35);
    float warpA = fbm(uvA * 0.80 + vec2(3.1, 2.4));
    float baseA = fbm(uvA * 1.18 + vec2(warpA * 0.58, -warpA * 0.28));
    float fineA = fbm(uvA * 3.10 + vec2(-warpA * 0.35, 1.9));
    float shapeA = baseA - (1.0 - fineA) * 0.22;
    float bandMask = smoothstep(0.025, 0.12, d.y) * (1.0 - smoothstep(0.38, 0.72, d.y));
    float covA = smoothstep(0.38, 0.70, shapeA) * bandMask;

    // Layer B: High wispy silver-edged moonlit cloud veil framing upper sky around moon (just like photo!)
    vec2 uvB = d.xz * (1.0 / (d.y + 0.16)) * vec2(0.85, 1.35) + wind * 1.35 + vec2(1.7, 0.9);
    float nB = fbm(uvB * 1.45 + vec2(warpA * 0.42, 0.0));
    float highMask = smoothstep(0.10, 0.22, d.y) * (1.0 - smoothstep(0.42, 0.74, d.y));
    float covB = smoothstep(0.44, 0.76, nB) * highMask * 0.72;

    float moonClear = smoothstep(0.015, 0.068, mAng);
    float density = clamp((covA * 0.78 + covB * 0.52) * mix(0.10, 1.0, moonClear), 0.0, 0.86);

    float silverBack = pow(max(mDot, 0.0), 5.0) * 0.75 + pow(max(mDot, 0.0), 22.0) * 0.95;
    float rimMask = smoothstep(0.08, 0.42, density) * (1.0 - smoothstep(0.40, 0.84, density));
    float thick = smoothstep(0.18, 0.78, density);

    vec3 cDark = vec3(0.016, 0.028, 0.042);
    vec3 cMid  = vec3(0.046, 0.068, 0.090);
    vec3 cRim  = vec3(0.165, 0.225, 0.285);

    vec3 cloudCol = mix(cMid, cDark, thick * 0.68);
    cloudCol += cRim * silverBack * (0.28 + rimMask * 1.15);
    cloudCol += uCityGlow * exp(-d.y * 9.0) * 0.35;
    float distFade = smoothstep(0.010, 0.085, d.y);
    col = mix(col, cloudCol, density * distFade);
  }

  // 4. Crisp Detailed Full Moon Disc (drawn cleanly over faint edge haze so lunar maria show vividly!)
  float moonRad = 0.0108;
  float moonMask = 1.0 - smoothstep(moonRad * 0.90, moonRad * 1.03, mAng);
  if (moonMask > 0.001) {
    vec3 mRight = normalize(cross(vec3(0.0, 1.0, 0.0), uMoonDir));
    vec3 mUp    = cross(uMoonDir, mRight);
    vec2 mUv    = vec2(dot(d - uMoonDir, mRight), dot(d - uMoonDir, mUp)) / moonRad;
    float r2    = clamp(dot(mUv, mUv), 0.0, 1.0);
    float limb  = mix(0.68, 1.0, sqrt(max(1.0 - r2 * 0.90, 0.0)));
    float maria = fbm(mUv * 2.8 + vec2(3.4, 1.9));
    float crat  = fbm(mUv * 8.5 + vec2(7.1, 4.2));
    float surf  = mix(0.55, 1.06, smoothstep(0.34, 0.68, maria)) * mix(0.88, 1.06, crat);
    // Tuned HDR brightness so lunar surface detail stays readable after Hable tone mapping!
    vec3 moonDisc = vec3(3.15, 3.30, 3.55) * surf * limb;
    col = mix(col, moonDisc, moonMask);
  }

  // Below horizon (for clean reflections; strict a < b smoothstep for Apple Metal safety!)
  if (d.y <= 0.006) {
    float sub = 1.0 - smoothstep(-0.05, 0.006, d.y);
    col = mix(col, vec3(0.004, 0.010, 0.018), sub);
  }

  float cm = max(col.r, max(col.g, col.b));
  col *= min(1.0, 14.0 / max(cm, 1e-4));

  gl_FragColor = vec4(col, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

export function createSky(renderer) {
  const geo = new THREE.SphereGeometry(6500, 64, 32);
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    depthTest: true,
    fog: false,
    toneMapped: false,
    uniforms: {
      uMoonDir: U.uMoonDir,
      uMoonCol: U.uMoonCol,
      uHazeCol: U.uHazeCol,
      uCityGlow: U.uCityGlow,
      uTime: U.uTime,
    },
    vertexShader: SKY_VERT,
    fragmentShader: SKY_FRAG,
  });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.renderOrder = -10;
  mesh.frustumCulled = false;

  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();
  const envSky = new THREE.Mesh(new THREE.SphereGeometry(100, 32, 16), mat.clone());
  envSky.material.uniforms = mat.uniforms;
  envScene.add(envSky);

  const warmBounce = new THREE.Mesh(
    new THREE.SphereGeometry(10, 10, 8),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(0.9, 0.62, 0.34) })
  );
  warmBounce.position.set(-22, 4, -72);
  envScene.add(warmBounce);

  const envRT = pmrem.fromScene(envScene, 0.04, 0.5, 500);
  pmrem.dispose();
  envSky.geometry.dispose();
  warmBounce.geometry.dispose();
  warmBounce.material.dispose();

  return {
    mesh,
    envMap: envRT.texture,
    update(camera) {
      mesh.position.copy(camera.position);
    },
    dispose() {
      geo.dispose();
      mat.dispose();
      envRT.dispose();
    },
  };
}
