// post.js — Full cinematic film-lens HDR post chain adapted from threejs-cinematic-scenes (Last Harbor night look).
// Pass order: MSAAx4 HDR Scene -> Half-Res SAO (fixed pixel noise) -> Half-Res Anamorphic Oval DOF ->
//             Karis-Weighted 6-Mip Bloom -> Anamorphic Streaks + Subtle Ghosts -> Moon Atmospheric Shafts ->
//             Film Pass (barrel distortion, micro edge CA, halation, Hable filmic, midnight teal/amber grade, vignette, sRGB, 3-oct film grain).
import * as THREE from 'three';
import { FSPass, rt, U } from './core.js';

const DEPTH_FN = /* glsl */`
uniform sampler2D tDepth;
uniform vec4 uProj; // tanX, tanY, near, far
float linZ(float d) {
  return uProj.z * uProj.w / max(uProj.w - d * (uProj.w - uProj.z), 1e-5);
}
float ign(vec2 p) {
  return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715))));
}
uniform float uEdge;
float edgeCoc(vec2 uv) {
  vec2 p = uv * 2.0 - 1.0;
  return uEdge * smoothstep(0.32, 1.25, p.x * p.x + p.y * p.y * 0.32);
}
`;

// 1. Half-Res Scalable Ambient Obscurance (fixed per-pixel noise -> zero shadow shimmer!)
const AO_FRAG = DEPTH_FN + /* glsl */`
uniform vec2 uRes;
uniform vec2 uAO; // radius (m), intensity
vec3 posAt(vec2 uv) {
  float z = linZ(texture(tDepth, uv).r);
  return vec3((uv * 2.0 - 1.0) * uProj.xy * z, z);
}
void main() {
  float d0 = texture(tDepth, vUv).r;
  if (d0 >= 0.999995) { o = vec4(1.0, 1e4, 0.0, 1.0); return; }
  vec3 P = posAt(vUv);
  if (P.z > 650.0) { o = vec4(1.0, P.z, 0.0, 1.0); return; }
  vec2 px = 1.0 / uRes;
  vec3 pr = posAt(vUv + vec2(px.x, 0.0)), pl = posAt(vUv - vec2(px.x, 0.0));
  vec3 pu = posAt(vUv + vec2(0.0, px.y)), pd = posAt(vUv - vec2(0.0, px.y));
  vec3 dx = abs(pr.z - P.z) < abs(P.z - pl.z) ? pr - P : P - pl;
  vec3 dy = abs(pu.z - P.z) < abs(P.z - pd.z) ? pu - P : P - pd;
  vec3 N = normalize(cross(dy, dx));
  float R = uAO.x * clamp(P.z * 0.008, 0.35, 2.8);
  float rU = min(R / max(P.z * uProj.x, 1e-3) * 0.5, 0.045);
  float asp = uRes.x / uRes.y;
  float ang = ign(gl_FragCoord.xy) * 6.2831853;
  float sum = 0.0;
  for (int i = 0; i < 10; i++) {
    float fi = (float(i) + 0.5) / 10.0;
    float a = ang + float(i) * 2.39996;
    vec2 suv = clamp(vUv + vec2(cos(a), sin(a) * asp) * rU * sqrt(fi), 0.001, 0.999);
    float zs = linZ(textureLod(tDepth, suv, 0.0).r);
    vec3 v = vec3((suv * 2.0 - 1.0) * uProj.xy * zs, zs) - P;
    float vv = dot(v, v);
    float vn = dot(v, N);
    float f = max(R * R - vv, 0.0);
    sum += f * f * f * max((vn - 0.002 * P.z - 0.02) / (vv + 0.015), 0.0);
  }
  float A = max(0.0, 1.0 - sum * (4.2 / max(pow(R, 6.0) * 10.0, 1e-4)) * uAO.y);
  A = mix(A, 1.0, smoothstep(320.0, 650.0, P.z));
  o = vec4(A, P.z, 0.0, 1.0);
}`;

const AO_BLUR = /* glsl */`
uniform sampler2D tAO;
uniform vec2 uDir;
void main() {
  vec2 c = texture(tAO, vUv).rg;
  float s = c.r, w = 1.0;
  for (int i = -3; i <= 3; i++) {
    if (i == 0) continue;
    vec2 t = textureLod(tAO, vUv + uDir * float(i), 0.0).rg;
    float k = exp(-float(i * i) * 0.22) * exp(-abs(t.g - c.g) / (0.045 * c.g + 0.08));
    s += t.r * k;
    w += k;
  }
  o = vec4(s / w, c.g, 0.0, 1.0);
}`;

// 2. AO Composite + NaN guard
const COMP_FRAG = /* glsl */`
uniform sampler2D tScene, tAO;
void main() {
  vec3 c = texture(tScene, vUv).rgb * mix(1.0, texture(tAO, vUv).r, 0.82);
  if (any(isnan(c)) || any(isinf(c))) c = vec3(0.0);
  o = vec4(c, 1.0);
}`;

// 3. Anamorphic Oval Bokeh DOF + subtle edge softness (skipped cheaply when CoC < 0.45 px)
const DOF_FRAG = DEPTH_FN + /* glsl */`
uniform sampler2D tColor;
uniform vec2 uRes;
uniform vec3 uDof; // K, focusDistance(m), maxPx
float coc(float z, vec2 uv) {
  return min(uDof.x * abs(1.0 / max(z, 0.5) - 1.0 / max(uDof.y, 0.5)) + edgeCoc(uv), uDof.z);
}
void main() {
  vec3 col = texture(tColor, vUv).rgb;
  if (uDof.z < 0.5) { o = vec4(col, 1.0); return; }
  float d0 = texture(tDepth, vUv).r;
  float z0 = d0 >= 0.999995 ? 1e5 : linZ(d0);
  float c0 = coc(z0, vUv);
  if (c0 < 0.45 && edgeCoc(vUv) < 0.35) { o = vec4(col, 1.0); return; }
  float tot = 1.0, radius = 0.85;
  float stepK = max(1.25, uDof.z * uDof.z / 64.0);
  float rot = ign(gl_FragCoord.xy) * 6.2831853;
  for (int i = 0; i < 32; i++) {
    if (radius >= uDof.z) break;
    float a = rot + float(i) * 2.39996323;
    vec2 tc = clamp(vUv + vec2(cos(a) * 0.62, sin(a)) * radius / uRes, 0.001, 0.999);
    float ds = textureLod(tDepth, tc, 0.0).r;
    float zs = ds >= 0.999995 ? 1e5 : linZ(ds);
    float cs = coc(zs, tc);
    if (zs > z0) cs = min(cs, c0 * 2.0);
    float m = smoothstep(radius - 0.5, radius + 0.5, cs);
    col += mix(col / tot, textureLod(tColor, tc, 0.0).rgb, m);
    tot += 1.0;
    radius += stepK / radius;
  }
  o = vec4(col / tot, 1.0);
}`;

// 4. Karis-Weighted Bloom Mip Chain
const DOWN_FRAG = /* glsl */`
uniform sampler2D tSrc;
uniform vec2 uTexel;
uniform float uKaris;
vec3 S(vec2 d) { return texture(tSrc, vUv + d * uTexel).rgb; }
float kw(vec3 c) { return 1.0 / (1.0 + dot(c, vec3(0.2126, 0.7152, 0.0722))); }
void main() {
  vec3 a = S(vec2(-2, 2)), b = S(vec2(0, 2)), c = S(vec2(2, 2));
  vec3 d = S(vec2(-2, 0)), e = S(vec2(0, 0)), f = S(vec2(2, 0));
  vec3 g = S(vec2(-2, -2)), h = S(vec2(0, -2)), i = S(vec2(2, -2));
  vec3 j = S(vec2(-1, 1)), k = S(vec2(1, 1)), l = S(vec2(-1, -1)), m = S(vec2(1, -1));
  if (uKaris > 0.5) {
    vec3 g0 = (a+b+d+e)*0.25, g1 = (b+c+e+f)*0.25, g2 = (d+e+g+h)*0.25, g3 = (e+f+h+i)*0.25, g4 = (j+k+l+m)*0.25;
    float w0 = kw(g0), w1 = kw(g1), w2 = kw(g2), w3 = kw(g3), w4 = kw(g4);
    float ws = 0.125 * (w0 + w1 + w2 + w3) + 0.5 * w4;
    o = vec4(((g0*w0 + g1*w1 + g2*w2 + g3*w3) * 0.125 + g4*w4*0.5) / max(ws, 1e-4), 1.0);
  } else {
    o = vec4(e*0.125 + (a+c+g+i)*0.03125 + (b+d+f+h)*0.0625 + (j+k+l+m)*0.125, 1.0);
  }
}`;

const UP_FRAG = /* glsl */`
uniform sampler2D tSrc, tAdd;
uniform vec2 uTexel;
uniform float uW;
void main() {
  vec2 t = uTexel;
  vec3 s = texture(tSrc, vUv).rgb * 4.0;
  s += (texture(tSrc, vUv + vec2(t.x, 0.0)).rgb + texture(tSrc, vUv - vec2(t.x, 0.0)).rgb
      + texture(tSrc, vUv + vec2(0.0, t.y)).rgb + texture(tSrc, vUv - vec2(0.0, t.y)).rgb) * 2.0;
  s += texture(tSrc, vUv + t).rgb + texture(tSrc, vUv - t).rgb
     + texture(tSrc, vUv + vec2(t.x, -t.y)).rgb + texture(tSrc, vUv + vec2(-t.x, t.y)).rgb;
  o = vec4(mix(texture(tAdd, vUv).rgb, s / 16.0, uW), 1.0);
}`;

// 5. Anamorphic Horizontal Streaks (subtle cine-lens flare on brightest lamps & moon)
const BRIGHT_FRAG = /* glsl */`
uniform sampler2D tSrc;
uniform vec2 uTexel;
uniform vec2 uTh; // threshold, clamp
vec3 pick(vec2 uv) {
  vec3 c = min(texture(tSrc, uv).rgb, vec3(uTh.y));
  float l = max(c.r, max(c.g, c.b));
  return c * max(l - uTh.x, 0.0) / max(l, 1e-4);
}
void main() {
  vec3 s = (pick(vUv + uTexel * vec2(0.5, 0.5)) + pick(vUv + uTexel * vec2(-0.5, 0.5))
          + pick(vUv + uTexel * vec2(0.5, -0.5)) + pick(vUv + uTexel * vec2(-0.5, -0.5))) * 0.25;
  o = vec4(s, 1.0);
}`;

const HBLUR_FRAG = /* glsl */`
uniform sampler2D tSrc, tAdd;
uniform float uTx;
uniform float uUp;
void main() {
  vec3 s = texture(tSrc, vUv).rgb * 0.34;
  s += (texture(tSrc, vUv + vec2(uTx * 1.4, 0.0)).rgb + texture(tSrc, vUv - vec2(uTx * 1.4, 0.0)).rgb) * 0.24;
  s += (texture(tSrc, vUv + vec2(uTx * 3.3, 0.0)).rgb + texture(tSrc, vUv - vec2(uTx * 3.3, 0.0)).rgb) * 0.09;
  o = vec4(uUp > 0.0 ? texture(tAdd, vUv).rgb + s * uUp : s, 1.0);
}`;

// 6. Quarter-Res Subtle Moon Light Shafts (sky pixels only, fixed pixel jitter!)
const SHAFT_FRAG = /* glsl */`
uniform sampler2D tSrc, tDepth;
uniform vec4 uMoon; // moonUv.xy, strength, threshold
void main() {
  if (uMoon.z <= 0.001) { o = vec4(0.0, 0.0, 0.0, 1.0); return; }
  vec2 uv = vUv;
  vec2 dl = (uMoon.xy - uv) * (0.85 / 28.0);
  uv += dl * fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
  vec3 acc = vec3(0.0);
  float dec = 1.0;
  for (int i = 0; i < 28; i++) {
    uv += dl;
    vec2 cu = clamp(uv, 0.001, 0.999);
    float sky = step(0.99999, textureLod(tDepth, cu, 0.0).r);
    vec3 c = textureLod(tSrc, cu, 0.0).rgb;
    float l = max(c.r, max(c.g, c.b));
    acc += c * (max(l - uMoon.w, 0.0) / max(l, 1e-3)) * sky * dec;
    dec *= 0.94;
  }
  o = vec4(acc * (uMoon.z / 28.0), 1.0);
}`;

// 7. Final Cine Lens & Film Emulation Pass (calibrated to Istanbul reference RGB & luminance curve!)
const FILM_FRAG = /* glsl */`
uniform sampler2D tColor, tBloom, tStreak, tShaft;
uniform vec2 uRes;
uniform float uTime, uExposure, uGlowK, uBloomMix, uFade;
uniform vec4 uFx;    // x: grainAmt, y: streakAmt, z: caAmt, w: barrelK
uniform vec2 uGrade; // x: vignette, y: shadowPull
uniform vec3 uTint;

float h1(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * 0.1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}
float gn(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(h1(i), h1(i + vec2(1, 0)), f.x), mix(h1(i + vec2(0, 1)), h1(i + vec2(1, 1)), f.x), f.y);
}
vec3 hable(vec3 x) {
  return ((x * (0.15 * x + 0.05) + 0.004) / (x * (0.15 * x + 0.50) + 0.06)) - 0.0667;
}
vec2 lens(vec2 p, float k) {
  float r2 = p.x * p.x + p.y * p.y * 0.32;
  return p * (1.0 + k * r2) / (1.0 + k * 1.32);
}

void main() {
  vec2 p = vUv * 2.0 - 1.0;
  float r2 = p.x * p.x + p.y * p.y * 0.32;
  float k = uFx.w, ca = uFx.z;

  vec2 uvG = clamp(lens(p, k) * 0.5 + 0.5, 0.0005, 0.9995);
  vec2 uvR = clamp(lens(p * (1.0 + ca * r2), k) * 0.5 + 0.5, 0.0005, 0.9995);
  vec2 uvB = clamp(lens(p * (1.0 - ca * r2), k) * 0.5 + 0.5, 0.0005, 0.9995);

  vec3 col = vec3(texture(tColor, uvR).r, texture(tColor, uvG).g, texture(tColor, uvB).b);
  vec3 bloom = texture(tBloom, uvG).rgb;

  // Optical lens diffusion + restrained night glow around light sources
  col = mix(col, bloom, uBloomMix + 0.025 * smoothstep(0.50, 1.38, r2));
  col += bloom * uGlowK;

  // Film halation: warm red-orange photochemical bleed around high-luminance highlights
  float bl = max(bloom.r, max(bloom.g, bloom.b));
  col += vec3(1.0, 0.36, 0.12) * max(bl - 1.05, 0.0) * 0.055;

  // Subtle horizontal anamorphic streaks (cooler blue-tinted optical flare)
  vec3 st = texture(tStreak, uvG).rgb;
  float sl = dot(st, vec3(0.3, 0.5, 0.2));
  col += mix(st, vec3(0.55, 0.72, 1.0) * sl * 1.1, 0.32) * uFx.y;

  // Faint opposing lens ghost
  vec2 gv = vec2(1.0) - uvG;
  col += texture(tStreak, gv).rgb * vec3(0.45, 0.65, 1.0) * 0.009;

  // Subtle cool moonlit atmospheric shafts
  col += texture(tShaft, uvG).rgb * vec3(0.76, 0.88, 1.0);

  // Exposure + natural highlight rolloff + Hable filmic curve
  col *= uExposure;
  float l0 = dot(col, vec3(0.2126, 0.7152, 0.0722));
  col = mix(col, vec3(l0), smoothstep(1.6, 10.0, l0) * 0.38);
  col = max(hable(col * 1.92) / hable(vec3(11.2)), 0.0);

  // Reference-calibrated Istanbul Midnight Film Grade (targeting exact ref p1=7, p50=45, p99=185, MeanSat=0.45):
  float l = dot(col, vec3(0.2126, 0.7152, 0.0722));
  col *= mix(vec3(0.84, 1.01, 1.08), vec3(1.04, 0.99, 0.93), smoothstep(0.14, 0.72, l));
  col = mix(col, col * vec3(0.79, 1.02, 1.12), (1.0 - smoothstep(0.0, 0.34, l)) * 0.56);

  // Crisp true-film black toe (p1 ≈ 7, zero milky washout) + photographic S-curve + rich colour separation
  col = max(col - vec3(0.0009), 0.0) * (1.0 / (1.0 - 0.0009));
  col = pow(max(col, 0.0), vec3(0.93));
  col = mix(col, col * col * (3.0 - 2.0 * col), 0.58);
  {
    float ls = dot(col, vec3(0.2126, 0.7152, 0.0722));
    col = max(mix(vec3(ls), col, 1.20), 0.0);
  }
  col *= uTint;

  // Deepen shadows cleanly while preserving sparkling highlights
  {
    float lg = dot(col, vec3(0.2126, 0.7152, 0.0722));
    col *= mix(1.0 - uGrade.y, 1.0, smoothstep(0.0, 0.38, lg));
    col *= 1.0 + 0.14 * smoothstep(0.34, 0.86, lg);
  }

  // Gentle optical vignette
  col *= 1.0 - uGrade.x * smoothstep(0.26, 1.38, r2);

  // Linear -> sRGB display encoding
  col = mix(col * 12.92, 1.055 * pow(max(col, 0.0), vec3(1.0 / 2.4)) - 0.055, step(0.0031308, col));

  // True 3-octave rounded 24fps film grain (frame-relative size, strongest in mid-tones)
  float f24 = floor(uTime * 24.0);
  vec2 gp = gl_FragCoord.xy * (1080.0 / max(uRes.y, 1.0)) / 1.35
          + vec2(h1(vec2(f24, 2.3)), h1(vec2(f24, 7.9))) * 977.0;
  float ga = gn(gp) + gn(gp * 1.93 + 17.0) * 0.62 + gn(gp * 3.71 + 51.0) * 0.38;
  float gVal = (ga - 1.0) * 1.32;
  float lDisp = clamp(dot(col, vec3(0.2126, 0.7152, 0.0722)), 0.0, 1.0);
  float resp = mix(0.32, 1.0, 4.0 * lDisp * (1.0 - lDisp));
  vec3 cGrain = vec3(gn(gp * 1.4 + 211.0), gn(gp * 1.4 + 307.0), gn(gp * 1.4 + 401.0)) - 0.5;
  col += (vec3(gVal) + cGrain * 0.18) * uFx.x * resp;

  // Micro dither to eliminate 8-bit sky gradient banding
  col += (h1(gl_FragCoord.xy + 13.7) - 0.5) * 0.0025;

  col *= uFade;
  o = vec4(clamp(col, 0.0, 1.0), 1.0);
}`;

export class CinematicPost {
  constructor(renderer) {
    this.r = renderer;
    this.proj = { value: new THREE.Vector4() };
    this.edge = { value: 1.6 };

    this.ao = new FSPass(AO_FRAG, {
      tDepth: { value: null },
      uProj: this.proj,
      uEdge: this.edge,
      uRes: { value: new THREE.Vector2() },
      uAO: { value: new THREE.Vector2(3.2, 0.85) },
    });
    this.aoBlur = new FSPass(AO_BLUR, {
      tAO: { value: null },
      uDir: { value: new THREE.Vector2() },
    });
    this.comp = new FSPass(COMP_FRAG, {
      tScene: { value: null },
      tAO: { value: null },
    });
    this.dof = new FSPass(DOF_FRAG, {
      tDepth: { value: null },
      tColor: { value: null },
      uProj: this.proj,
      uEdge: this.edge,
      uRes: { value: new THREE.Vector2() },
      uDof: { value: new THREE.Vector3(18, 170, 5.5) },
    });
    this.down = new FSPass(DOWN_FRAG, {
      tSrc: { value: null },
      uTexel: { value: new THREE.Vector2() },
      uKaris: { value: 0 },
    });
    this.up = new FSPass(UP_FRAG, {
      tSrc: { value: null },
      tAdd: { value: null },
      uTexel: { value: new THREE.Vector2() },
      uW: { value: 0.5 },
    });
    this.bright = new FSPass(BRIGHT_FRAG, {
      tSrc: { value: null },
      uTexel: { value: new THREE.Vector2() },
      uTh: { value: new THREE.Vector2(1.95, 14.0) },
    });
    this.hblur = new FSPass(HBLUR_FRAG, {
      tSrc: { value: null },
      tAdd: { value: null },
      uTx: { value: 0 },
      uUp: { value: 0 },
    });
    this.shaft = new FSPass(SHAFT_FRAG, {
      tSrc: { value: null },
      tDepth: { value: null },
      uMoon: { value: new THREE.Vector4(0.6, 0.86, 0.42, 0.65) },
    });
    this.film = new FSPass(FILM_FRAG, {
      tColor: { value: null },
      tBloom: { value: null },
      tStreak: { value: null },
      tShaft: { value: null },
      uRes: { value: new THREE.Vector2() },
      uTime: U.uTime,
      uExposure: { value: 1.02 },
      uGlowK: { value: 0.044 },
      uBloomMix: { value: 0.015 },
      uFade: { value: 1.0 },
      uFx: { value: new THREE.Vector4(0.026, 0.052, 0.0010, 0.032) }, // grain, streak, ca, distort
      uGrade: { value: new THREE.Vector2(0.18, 0.18) }, // vignette, shadowPull
      uTint: { value: new THREE.Vector3(1.0, 1.0, 1.0) },
    });

    this.dofSet = new THREE.Vector3(16, 175, 4.5);
    this.edgeSet = 1.6;
    this.shaftStrength = 0.35;
    this.moonProj = new THREE.Vector3();
    this.all = null;
  }

  setSize(w, h, samples = 4) {
    const rw = Math.max(2, w | 0);
    const rh = Math.max(2, h | 0);
    if (this.all && this.w === rw && this.h === rh) return;
    this.dispose();
    this.w = rw;
    this.h = rh;

    const depthTexture = new THREE.DepthTexture(rw, rh);
    depthTexture.type = THREE.UnsignedIntType;
    depthTexture.minFilter = depthTexture.magFilter = THREE.NearestFilter;

    this.main = rt(rw, rh, { samples, depthBuffer: true, depthTexture });
    const hw = Math.ceil(rw / 2), hh = Math.ceil(rh / 2);
    const qw = Math.ceil(rw / 4), qh = Math.ceil(rh / 4);

    this.aoA = rt(hw, hh);
    this.aoB = rt(hw, hh);
    this.compRT = rt(rw, rh);
    this.dofRT = rt(rw, rh);

    this.mips = [];
    this.ups = [];
    let mw = hw, mh = hh;
    for (let i = 0; i < 6; i++) {
      this.mips.push(rt(mw, mh));
      if (i < 5) this.ups.push(rt(mw, mh));
      mw = Math.max(2, Math.ceil(mw / 2));
      mh = Math.max(2, Math.ceil(mh / 2));
    }

    this.brightRT = rt(qw, qh);
    this.shaftRT = rt(qw, qh);
    this.st = [];
    this.stUp = [];
    let sw = qw;
    for (let i = 0; i < 4; i++) {
      sw = Math.max(2, Math.ceil(sw / 2));
      this.st.push(rt(sw, qh));
      if (i < 3) this.stUp.push(rt(sw, qh));
    }

    this.all = [
      this.main, this.aoA, this.aoB, this.compRT, this.dofRT,
      this.brightRT, this.shaftRT, ...this.mips, ...this.ups, ...this.st, ...this.stUp,
    ];
  }

  dispose() {
    if (this.all) {
      for (const t of this.all) t.dispose();
      if (this.main?.depthTexture) this.main.depthTexture.dispose();
    }
    this.all = null;
  }

  render(scene, camera) {
    const r = this.r, w = this.w, h = this.h;
    if (!this.main) return;

    const tanY = Math.tan((camera.fov * Math.PI) / 360);
    const tanX = tanY * camera.aspect;
    this.proj.value.set(tanX, tanY, camera.near, camera.far);

    // 1. Main HDR MSAAx4 Scene Pass
    r.setRenderTarget(this.main);
    r.setClearColor(0x02060c, 1);
    r.clear(true, true, true);
    r.render(scene, camera);
    const depth = this.main.depthTexture;

    // 2. Half-Res SAO + Bilateral Depth-Aware Blur
    this.ao.u.tDepth.value = depth;
    this.ao.u.uRes.value.set(this.aoA.width, this.aoA.height);
    this.ao.render(r, this.aoA);
    this.aoBlur.u.tAO.value = this.aoA.texture;
    this.aoBlur.u.uDir.value.set(1 / this.aoA.width, 0);
    this.aoBlur.render(r, this.aoB);
    this.aoBlur.u.tAO.value = this.aoB.texture;
    this.aoBlur.u.uDir.value.set(0, 1 / this.aoA.height);
    this.aoBlur.render(r, this.aoA);

    // 3. Composite Scene * AO
    this.comp.u.tScene.value = this.main.texture;
    this.comp.u.tAO.value = this.aoA.texture;
    this.comp.render(r, this.compRT);

    // 4. Anamorphic Oval Bokeh DOF + Edge Softness
    const scaleH = h / 720;
    this.edge.value = this.edgeSet * scaleH;
    this.dof.u.tDepth.value = depth;
    this.dof.u.tColor.value = this.compRT.texture;
    this.dof.u.uRes.value.set(w, h);
    this.dof.u.uDof.value.set(this.dofSet.x * scaleH, this.dofSet.y, this.dofSet.z * scaleH);
    this.dof.render(r, this.dofRT);

    // 5. 6-Level Karis-Weighted HDR Bloom Pyramid
    let src = this.dofRT;
    for (let i = 0; i < this.mips.length; i++) {
      this.down.u.tSrc.value = src.texture;
      this.down.u.uTexel.value.set(1 / src.width, 1 / src.height);
      this.down.u.uKaris.value = i === 0 ? 1 : 0;
      this.down.render(r, this.mips[i]);
      src = this.mips[i];
    }
    let upSrc = this.mips[this.mips.length - 1];
    for (let i = this.ups.length - 1; i >= 0; i--) {
      this.up.u.tSrc.value = upSrc.texture;
      this.up.u.tAdd.value = this.mips[i].texture;
      this.up.u.uTexel.value.set(1 / upSrc.width, 1 / upSrc.height);
      this.up.u.uW.value = 0.56;
      this.up.render(r, this.ups[i]);
      upSrc = this.ups[i];
    }

    // 6. Anamorphic Horizontal Streaks (from Karis-filtered half-res bloom level 0 -> flicker-free!)
    this.bright.u.tSrc.value = this.mips[0].texture;
    this.bright.u.uTexel.value.set(1 / this.mips[0].width, 1 / this.mips[0].height);
    this.bright.render(r, this.brightRT);

    let sSrc = this.brightRT;
    // Unbind tAdd before downsample loop to prevent WebGL framebuffer feedback loop!
    this.hblur.u.tAdd.value = null;
    for (let i = 0; i < this.st.length; i++) {
      this.hblur.u.tSrc.value = sSrc.texture;
      this.hblur.u.uTx.value = 1 / sSrc.width;
      this.hblur.u.uUp.value = 0;
      this.hblur.render(r, this.st[i]);
      sSrc = this.st[i];
    }
    let stUp = this.st[this.st.length - 1];
    for (let i = this.stUp.length - 1; i >= 0; i--) {
      this.hblur.u.tSrc.value = stUp.texture;
      this.hblur.u.tAdd.value = this.st[i].texture;
      this.hblur.u.uTx.value = 1 / stUp.width;
      this.hblur.u.uUp.value = 0.52;
      this.hblur.render(r, this.stUp[i]);
      stUp = this.stUp[i];
    }

    // 7. Subtle Quarter-Res Moon Atmospheric Light Shafts (only when moon is in front of camera)
    this.moonProj.copy(U.uMoonDir.value).multiplyScalar(3000).add(camera.position).project(camera);
    const inFront = this.moonProj.z < 1.0;
    const mUx = this.moonProj.x * 0.5 + 0.5;
    const mUy = this.moonProj.y * 0.5 + 0.5;
    const onScreen = inFront && mUx > -0.35 && mUx < 1.35 && mUy > -0.25 && mUy < 1.35;
    this.shaft.u.tSrc.value = this.mips[0].texture;
    this.shaft.u.tDepth.value = depth;
    this.shaft.u.uMoon.value.set(mUx, mUy, onScreen ? this.shaftStrength : 0.0, 0.72);
    this.shaft.render(r, this.shaftRT);

    // 8. Final Film Emulation Pass directly to screen
    this.film.u.tColor.value = this.dofRT.texture;
    this.film.u.tBloom.value = this.ups[0].texture;
    this.film.u.tStreak.value = this.stUp[0].texture;
    this.film.u.tShaft.value = this.shaftRT.texture;
    this.film.u.uRes.value.set(w, h);
    this.film.render(r, null);
  }
}
