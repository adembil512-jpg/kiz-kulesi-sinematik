// core.js — Shared uniforms, fullscreen pass helper, night Bosphorus atmosphere chunk & material patcher.
import * as THREE from 'three';

// ---- Fullscreen triangle pass (WebGL2 / GLSL3) ----
const FS_GEO = new THREE.BufferGeometry();
FS_GEO.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
const FS_CAM = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
const FS_VERT = /* glsl */`
in vec3 position;
out vec2 vUv;
void main() {
  vUv = position.xy * 0.5 + 0.5;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}`;

export class FSPass {
  constructor(frag, uniforms = {}, opts = {}) {
    this.mat = new THREE.RawShaderMaterial({
      glslVersion: THREE.GLSL3,
      vertexShader: FS_VERT,
      fragmentShader:
        'precision highp float;\nprecision highp int;\nprecision highp sampler2D;\n' +
        'in vec2 vUv;\nlayout(location=0) out vec4 o;\n' + frag,
      uniforms,
      depthTest: false,
      depthWrite: false,
      ...opts,
    });
    this.u = this.mat.uniforms;
    this.mesh = new THREE.Mesh(FS_GEO, this.mat);
    this.mesh.frustumCulled = false;
  }
  render(renderer, target) {
    renderer.setRenderTarget(target);
    renderer.render(this.mesh, FS_CAM);
  }
}

export function rt(w, h, o = {}) {
  return new THREE.WebGLRenderTarget(Math.max(1, w | 0), Math.max(1, h | 0), {
    type: THREE.HalfFloatType,
    format: THREE.RGBAFormat,
    minFilter: THREE.LinearFilter,
    magFilter: THREE.LinearFilter,
    depthBuffer: false,
    generateMipmaps: false,
    ...o,
  });
}

// ---- Exact Moon Direction matching reference image (u=0.596, v=0.138 at fov=32, pitch=+3.12 deg) ----
export const MOON_DIR = new THREE.Vector3(0.098, 0.262, -1.0).normalize();

// ---- Shared uniforms bound into EVERY patched material ----
export const U = {
  uTime: { value: 0 },
  uMoonDir: { value: MOON_DIR.clone() },
  uMoonCol: { value: new THREE.Vector3(0.76, 0.87, 1.0) },
  // x: height fog density at y=0, y: falloff per meter, z: uniform far density, w: mist multiplier
  uFogP: { value: new THREE.Vector4(1.65e-4, 0.018, 9.5e-5, 1.0) },
  // Deep midnight slate-teal Bosphorus night haze (calibrated to reference RGBs)
  uHazeCol: { value: new THREE.Vector3(0.011, 0.022, 0.036) },
  // Subtle warm city horizon bounce in the distance
  uCityGlow: { value: new THREE.Vector3(0.028, 0.022, 0.016) },
  // Hero warm light positions
  uTowerPos: { value: new THREE.Vector3(-43.7, 6.0, -205.0) },
  uFerryPos: { value: new THREE.Vector3(21.4, 2.5, -122.0) },
  uFerryDir: { value: new THREE.Vector3(-0.996, 0.0, 0.087) },
};

// ---- Shared Night Bosphorus Atmosphere GLSL ----
export const ATMO_GLSL = /* glsl */`
uniform vec3 uMoonDir, uMoonCol, uHazeCol, uCityGlow;
uniform vec4 uFogP;

vec3 atmoColor(vec3 rd) {
  float elev = clamp(rd.y, 0.0, 1.0);
  float horizonBand = exp(-abs(rd.y) * 10.5);
  float moonAlign = max(dot(rd, uMoonDir), 0.0);
  vec3 c = mix(uHazeCol * 1.15, uHazeCol * 0.40, pow(elev, 0.55));
  c += uCityGlow * horizonBand * 0.45;
  c += uMoonCol * (pow(moonAlign, 7.0) * 0.032 + pow(moonAlign, 48.0) * 0.045);
  return c;
}

vec3 atmoApply(vec3 col, vec3 wPos, vec3 camPos) {
  vec3 d = wPos - camPos;
  float dist = length(d);
  vec3 rd = d / max(dist, 1e-4);
  float k = uFogP.y;
  float dy = d.y;
  float h0 = max(camPos.y, 0.0);
  float h1 = max(wPos.y, 0.0);
  float heightInt;
  if (abs(dy) < 1e-3) {
    heightInt = exp(-k * h0) * dist;
  } else {
    heightInt = (exp(-k * h0) - exp(-k * h1)) / (k * dy) * dist;
    heightInt = clamp(abs(heightInt), 0.0, dist);
  }
  float opticalDepth = (uFogP.x * heightInt + uFogP.z * dist) * uFogP.w;
  float fogF = 1.0 - exp(-opticalDepth);
  fogF *= smoothstep(24.0, 160.0, dist);
  vec3 haze = atmoColor(rd);
  return mix(col, haze, clamp(fogF, 0.0, 0.84));
}
`;

let atmosphereInstalled = false;
export function installAtmosphere() {
  if (atmosphereInstalled) return;
  atmosphereInstalled = true;
  // Use mvPosition (present in ALL Three.js materials including SpriteMaterial & PointsMaterial!)
  THREE.ShaderChunk.fog_pars_vertex = '#ifdef USE_FOG\n varying vec3 vAtmoV;\n#endif\n';
  THREE.ShaderChunk.fog_vertex = '#ifdef USE_FOG\n vAtmoV = mvPosition.xyz;\n#endif\n';
  THREE.ShaderChunk.fog_pars_fragment = '#ifdef USE_FOG\n varying vec3 vAtmoV;\n' + ATMO_GLSL + '\n#endif\n';
  THREE.ShaderChunk.fog_fragment = /* glsl */`
#ifdef USE_FOG
  {
    vec3 aW = cameraPosition + transpose(mat3(viewMatrix)) * vAtmoV;
    gl_FragColor.rgb = atmoApply(gl_FragColor.rgb, aW, cameraPosition);
    // Clamp HDR single-pixel glints before MSAA resolve so specular edges never strobe
    float aMax = max(gl_FragColor.r, max(gl_FragColor.g, gl_FragColor.b));
    gl_FragColor.rgb *= min(1.0, 16.0 / max(aMax, 1e-4));
  }
#endif
`;
}

let KEY = 0;
/**
 * Route EVERY scene material through patch() so all materials share U and compile against our atmosphere chunk.
 */
export function patch(mat, hook = null, extraUniforms = null) {
  const key = 'bosphorus_' + (KEY++);
  const prevCompile = mat.onBeforeCompile;
  mat.onBeforeCompile = (shader, renderer) => {
    if (prevCompile) prevCompile(shader, renderer);
    Object.assign(shader.uniforms, U);
    if (extraUniforms) Object.assign(shader.uniforms, extraUniforms);
    if (hook) hook(shader);
    mat.userData.shader = shader;
  };
  mat.customProgramCacheKey = () => key;
  mat.fog = true;
  return mat;
}

/**
 * Helper for ShaderMaterials that want our fog chunk manually without Three's standard lighting chunks.
 */
export function clampHDRGlsl() {
  return /* glsl */`
    float _m = max(col.r, max(col.g, col.b));
    col *= min(1.0, 16.0 / max(_m, 1e-4));
  `;
}

export function mulberry(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const smooth = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

export const lerp = (a, b, t) => a + (b - a) * t;
export const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
