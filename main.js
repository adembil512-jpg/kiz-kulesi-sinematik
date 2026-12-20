// main.js — Bosphorus Midnight: Kız Kulesi & Şehir Hatları Ferry cinematic Three.js scene.
import * as THREE from 'three';
import { installAtmosphere, U, MOON_DIR, lerp, clamp } from './core.js';
import { createSky } from './sky.js';
import { createWater } from './water.js';
import { createKizKulesi } from './kizkulesi.js';
import { createVapur, ferryState } from './vapur.js';
import { createBridgeAndCity } from './bridge_city.js';
import { CinematicPost } from './post.js';
import { createBosphorusAudio } from './audio.js';

// Install unified night Bosphorus atmosphere chunk BEFORE creating any materials!
installAtmosphere();

// ---- URL Parameters ----
const Q = new URLSearchParams(location.search);
const numParam = (k, def = null) => {
  if (!Q.has(k)) return def;
  const v = parseFloat(Q.get(k));
  return Number.isFinite(v) ? v : def;
};

const kip = {
  t: Q.has('t') ? numParam('t', 0) : null,
  demo: Q.has('demo'),
  nopost: Q.has('nopost'),
  masa: Q.has('masa'),
  hero: Q.get('hero') || 'tower',
  aci: Q.get('aci'),
  yakin: Q.has('yakin'),
  cam: numParam('cam', null),
  debug: Q.has('debug'),
  letterbox: Q.has('letterbox'),
};
const headlessMode = kip.t !== null || kip.demo || kip.masa;

// Error overlay (so any runtime issue is immediately visible)
(() => {
  const box = document.createElement('pre');
  box.style.cssText =
    'position:fixed;left:8px;bottom:8px;max-width:72vw;max-height:40vh;overflow:auto;margin:0;' +
    'padding:8px 10px;font:12px/1.4 monospace;color:#fff;background:rgba(160,20,20,.9);z-index:999;display:none;white-space:pre-wrap';
  const show = (msg) => {
    box.textContent += msg + '\n';
    box.style.display = 'block';
    if (!box.isConnected) document.body.appendChild(box);
  };
  addEventListener('error', (e) => show(String(e.message || e.error || e)));
  addEventListener('unhandledrejection', (e) => show('Promise: ' + String(e.reason?.message || e.reason)));
})();

// ---- Renderer Setup & Mobile Capability Detection ----
const isMobile = /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent) ||
  (navigator.maxTouchPoints > 1 && Math.min(innerWidth, innerHeight) < 920);
const canvas = document.getElementById('stage');
const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: kip.nopost || kip.masa || isMobile,
  powerPreference: 'high-performance',
});
const glCtx = renderer.getContext();
const hasHalfFloatRT = Boolean(
  glCtx.getExtension('EXT_color_buffer_half_float') || glCtx.getExtension('EXT_color_buffer_float')
);
const usePost = !kip.nopost && !kip.masa && hasHalfFloatRT;

renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = usePost ? THREE.NoToneMapping : THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = usePost ? 1.0 : 1.15;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.info.autoReset = false;

// ---- Build Scene & Heroes ----
const scene = new THREE.Scene();
// Scene fog instance activates #ifdef USE_FOG on all patched materials (actual math is our custom ATMO_GLSL chunk!)
scene.fog = new THREE.FogExp2(0x0b1624, 0.0001);

const camera = new THREE.PerspectiveCamera(32, innerWidth / innerHeight, 0.5, 9000);

// 1. Night Sky & PMREM Environment
const sky = createSky(renderer);
scene.add(sky.mesh);
scene.environment = sky.envMap;
scene.environmentIntensity = 0.55;

// 2. Single Master Moon Directional Light + Deep Night Hemisphere Fill
const moonLight = new THREE.DirectionalLight(0xa4c4ec, 1.15);
moonLight.position.copy(MOON_DIR).multiplyScalar(320).add(new THREE.Vector3(-15, 0, -165));
moonLight.target.position.set(-15, 6, -165);
moonLight.castShadow = true;
const shadowRes = isMobile ? 1024 : 2048;
moonLight.shadow.mapSize.set(shadowRes, shadowRes);
moonLight.shadow.camera.near = 40;
moonLight.shadow.camera.far = 650;
const sBox = 140;
moonLight.shadow.camera.left = -sBox;
moonLight.shadow.camera.right = sBox;
moonLight.shadow.camera.top = sBox;
moonLight.shadow.camera.bottom = -sBox;
moonLight.shadow.bias = -0.0005;
moonLight.shadow.normalBias = 0.05;
moonLight.shadow.intensity = 0.72;
scene.add(moonLight, moonLight.target);

// Cool sky top / dark water bottom hemisphere fill (calibrated for rich night contrast)
const hemi = new THREE.HemisphereLight(0x3a5c82, 0x0e141c, 0.42);
scene.add(hemi);

// Subtle moonlight front-rim bounce so hero masonry & ferry hull silhouettes separate cleanly
const rimFill = new THREE.DirectionalLight(0x4a6c8e, 0.30);
rimFill.position.set(-40, 45, 110);
scene.add(rimFill);

// 3. Hero #1: Kız Kulesi (Maiden's Tower) at exact perspective coordinates (-43.7, 0, -205)
const kizKulesi = createKizKulesi();
kizKulesi.group.position.set(-43.7, 0, -205.0);
// Slight angle so annex facade & projecting arched entrance face the Salacak camera naturally
kizKulesi.group.rotation.y = 0.08;
scene.add(kizKulesi.group);

// 4. Hero #2: Classic Şehir Hatları Ferry (Vapur)
const vapur = createVapur();
scene.add(vapur.group);

// 5. Bosphorus Water (Planar Reflection + Gerstner/FBM Shimmer + Dynamic Ferry Wake)
const water = createWater();
scene.add(water.mesh);

// 6. 15 Temmuz Şehitler Köprüsü (Bosphorus Bridge), Istanbul Hills, City Lights & Salacak Promenade
const bridgeCity = createBridgeAndCity();
scene.add(bridgeCity.group);

// 7. Full Cinematic Film-Lens Post Pipeline
const post = new CinematicPost(renderer);

// Optional URL tuning overrides for rapid look-dev
if (Q.has('exp')) post.film.u.uExposure.value = numParam('exp', 1.55);
if (Q.has('glow')) post.film.u.uGlowK.value = numParam('glow', 0.085);
if (Q.has('grain')) post.film.u.uFx.value.x = numParam('grain', 0.034);
if (Q.has('streak')) post.film.u.uFx.value.y = numParam('streak', 0.075);

// ---- Optional Hero Turntable Mode (?masa=1&hero=tower|ferry&aci=on|yan|arka|ust|ceyrek) ----
const TURNTABLE_ANGLES = { on: [0, 10], yan: [90, 10], arka: [180, 10], ust: [0, 78], ceyrek: [34, 18] };
let masaState = null;
if (kip.masa) {
  const mScene = new THREE.Scene();
  mScene.background = new THREE.Color(0x4c525c);
  mScene.add(new THREE.HemisphereLight(0xdce6f2, 0x353430, 1.35));
  const mKey = new THREE.DirectionalLight(0xfff4e0, 2.3);
  mKey.position.set(40, 65, 55);
  mScene.add(mKey);
  const mBack = new THREE.DirectionalLight(0x88a8d0, 0.9);
  mBack.position.set(-45, 30, -50);
  mScene.add(mBack);

  const heroObj = kip.hero === 'ferry' ? vapur.group : kizKulesi.group;
  heroObj.position.set(0, 0, 0);
  heroObj.rotation.set(0, 0, 0);
  mScene.add(heroObj);

  const box = new THREE.Box3().setFromObject(heroObj);
  const center = box.getCenter(new THREE.Vector3());
  const size = box.getSize(new THREE.Vector3()).length() || 20;
  const plinth = new THREE.Mesh(
    new THREE.CylinderGeometry(size * 0.58, size * 0.62, size * 0.025, 64),
    new THREE.MeshStandardMaterial({ color: 0x62666e, roughness: 0.88 })
  );
  plinth.position.set(center.x, box.min.y - size * 0.015, center.z);
  mScene.add(plinth);

  const mCam = new THREE.PerspectiveCamera(32, innerWidth / innerHeight, size * 0.01, size * 40);
  masaState = {
    scene: mScene,
    camera: mCam,
    update(T) {
      const [az, el] = TURNTABLE_ANGLES[kip.aci] || [(T * 20) % 360, 14];
      const dist = size * (kip.yakin ? 0.72 : 1.55);
      const a = THREE.MathUtils.degToRad(az);
      const e = THREE.MathUtils.degToRad(el);
      mCam.position.set(
        center.x + Math.sin(a) * Math.cos(e) * dist,
        center.y + Math.sin(e) * dist,
        center.z + Math.cos(a) * Math.cos(e) * dist
      );
      mCam.lookAt(center);
    },
  };
}

// ---- 4-Shot 36-Second Cinematic Timeline (pure deterministic function of T!) ----
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const SHOTS = [
  {
    name: 'Salacak Waterfront',
    dur: 10.0,
    fov: 32,
    dof: [14, 175, 4.2],
    edge: 1.5,
    shaft: 0.34,
    hand: 0.32,
    tint: [1.0, 1.0, 1.0],
    cam(u, T, outPos, outLook) {
      // At u = 0 (T=0..2s): exact reference photograph framing from Salacak promenade!
      // Gentle cinematic dolly-in along the wet waterfront without leaving the composition.
      const move = Math.max(0, (u - 0.12) / 0.88);
      outPos.set(lerp(0.0, -1.6, move), lerp(5.4, 5.55, move), lerp(0.0, -7.2, move));
      outLook.set(lerp(0.0, -2.5, move), lerp(16.3, 16.4, move), -200.0);
    },
  },
  {
    name: "Maiden's Tower Approach",
    dur: 8.5,
    fov: 31,
    dof: [18, 96, 5.5],
    edge: 1.8,
    shaft: 0.24,
    hand: 0.40,
    tint: [1.02, 1.0, 0.98],
    cam(u, T, outPos, outLook) {
      // Unobstructed southwest water-level glide showing full Kız Kulesi from rocky island to spire against Bosphorus Bridge & moon!
      outPos.set(lerp(-78.0, -64.0, u), lerp(8.5, 11.8, u), lerp(-118.0, -134.0, u));
      outLook.set(lerp(-40.5, -42.5, u), lerp(21.5, 24.5, u), -205.0);
    },
  },
  {
    name: 'Bosphorus Ferry Passage',
    dur: 8.5,
    fov: 30,
    dof: [20, 62, 6.8],
    edge: 2.0,
    shaft: 0.20,
    hand: 0.58,
    tint: [1.01, 1.0, 0.99],
    cam(u, T, outPos, outLook) {
      // Sweeping low tracking shot framing the entire 42m ferry, foaming wake & glowing Kız Kulesi behind it!
      const fs = ferryState(T);
      outPos.set(
        fs.pos.x + lerp(-12.0, 22.0, u),
        lerp(5.2, 7.2, u),
        fs.pos.z + lerp(62.0, 56.0, u)
      );
      outLook.set(
        fs.pos.x + lerp(-4.0, -1.0, u),
        lerp(7.5, 8.2, u),
        fs.pos.z - 6.0
      );
    },
  },
  {
    name: 'Midnight Strait Finale',
    dur: 9.0,
    fov: 35,
    dof: [12, 220, 3.8],
    edge: 1.4,
    shaft: 0.38,
    hand: 0.22,
    tint: [0.98, 1.01, 1.03],
    cam(u, T, outPos, outLook) {
      // Majestic crane pull-back revealing full Bosphorus sweep: ferry, Kız Kulesi, Bosphorus Bridge & moonlit sky
      outPos.set(lerp(18.0, 36.0, u), lerp(14.5, 23.5, u), lerp(-22.0, 16.0, u));
      outLook.set(lerp(-14.0, -8.0, u), lerp(15.5, 18.0, u), -210.0);
    },
  },
];

const TOTAL_DUR = SHOTS.reduce((s, sh) => s + sh.dur, 0);
const SHOT_STARTS = [];
{
  let acc = 0;
  for (const sh of SHOTS) {
    SHOT_STARTS.push(acc);
    acc += sh.dur;
  }
}

function getShotAt(T) {
  if (kip.cam !== null && kip.cam >= 0 && kip.cam < SHOTS.length) {
    const sh = SHOTS[kip.cam];
    const u = ((T % sh.dur) + sh.dur) % sh.dur / sh.dur;
    return { idx: kip.cam, shot: sh, u, localT: u * sh.dur };
  }
  let tMod = ((T % TOTAL_DUR) + TOTAL_DUR) % TOTAL_DUR;
  for (let i = 0; i < SHOTS.length; i++) {
    if (tMod < SHOTS[i].dur || i === SHOTS.length - 1) {
      return { idx: i, shot: SHOTS[i], u: clamp(tMod / SHOTS[i].dur, 0, 1), localT: tMod };
    }
    tMod -= SHOTS[i].dur;
  }
  return { idx: 0, shot: SHOTS[0], u: 0, localT: 0 };
}

// ---- Playback Clock & Free Camera State ----
let paused = false;
let manualT = kip.t !== null ? kip.t : 0;
let lastWall = performance.now() / 1000;
let freeCamMode = false;
let customCamArr = null;
let audioCtrl = null;
let letterboxOn = kip.letterbox;

const freePos = V(0, 6.5, 2);
let freeYaw = 0;
let freePitch = 0.05;
const keysDown = new Set();

// ---- Sizing, Mobile Portrait Adaptation & Letterbox Layout ----
let renderW = 1280, renderH = 720;
const frameEl = document.getElementById('frame');
const rotateHint = document.getElementById('rotate-hint');
let portraitMode = false;

function adaptFov(baseFov, aspect) {
  if (aspect >= 1.25) return baseFov;
  // Smoothly widen vertical FOV on vertical portrait phone screens so Kız Kulesi & ferry stay framed!
  const halfRad = THREE.MathUtils.degToRad(baseFov * 0.5);
  const adapted = THREE.MathUtils.radToDeg(2 * Math.atan((Math.tan(halfRad) * 1.28) / Math.max(aspect, 0.42)));
  return clamp(adapted, baseFov, 64);
}

function updateSize() {
  const cssVW = innerWidth, cssVH = innerHeight;
  portraitMode = cssVW < cssVH * 0.92;
  if (rotateHint) {
    rotateHint.classList.toggle('show', portraitMode && !headlessMode);
  }
  if (letterboxOn && !portraitMode) {
    frameEl.classList.add('cinema-bars');
  } else {
    frameEl.classList.remove('cinema-bars');
  }
  const rect = frameEl.getBoundingClientRect();
  const cssW = Math.max(2, Math.round(rect.width || cssVW));
  const cssH = Math.max(2, Math.round(rect.height || cssVH));
  // Mobile pixel cap (~0.68 MP) keeps phones silky smooth; desktop cap (~1.5 MP)
  const dpr = Math.min(devicePixelRatio || 1, isMobile ? 1.25 : 1.5);
  let w = Math.round(cssW * dpr);
  let h = Math.round(cssH * dpr);
  const maxPx = isMobile ? 680000 : 1500000;
  if (w * h > maxPx) {
    const s = Math.sqrt(maxPx / (w * h));
    w = Math.round(w * s);
    h = Math.round(h * s);
  }
  renderW = w;
  renderH = h;

  renderer.setPixelRatio(1);
  renderer.setSize(w, h, false);
  camera.aspect = cssW / cssH;
  camera.updateProjectionMatrix();
  if (masaState) {
    masaState.camera.aspect = cssW / cssH;
    masaState.camera.updateProjectionMatrix();
  }
  water.setSize(w, h, isMobile ? 0.38 : 0.5);
  if (usePost) {
    // Mobile uses samples=0 on offscreen HDR target for 100% iOS Safari / Android GPU compatibility + 2x speed
    post.setSize(w, h, isMobile ? 0 : 4);
  }
}
updateSize();
addEventListener('resize', updateSize);
addEventListener('orientationchange', () => setTimeout(updateSize, 180));

// ---- Deterministic Update of World & Camera ----
const camPos = new THREE.Vector3();
const camLook = new THREE.Vector3();

function applyTime(T, dt = 0) {
  U.uTime.value = T;

  // 1. Update animated heroes & bridge traffic
  kizKulesi.update(T);
  vapur.update(T, !kip.masa);

  // Sync shared uniforms for water reflections & dynamic ferry wake
  const fs = ferryState(T);
  U.uFerryPos.value.copy(fs.pos);
  U.uFerryDir.value.copy(fs.dir);
  bridgeCity.update(T, renderH);

  if (masaState) {
    masaState.update(T);
    return { idx: 0, shot: SHOTS[0], u: 0 };
  }

  // 2. Camera placement (custom override, free-fly, or deterministic cinematic shot)
  const info = getShotAt(T);
  const sh = info.shot;

  if (customCamArr) {
    camera.position.set(customCamArr[0], customCamArr[1], customCamArr[2]);
    camera.fov = customCamArr[6] ?? 32;
    camera.updateProjectionMatrix();
    camera.lookAt(customCamArr[3], customCamArr[4], customCamArr[5]);
  } else if (freeCamMode) {
    const speed = (keysDown.has('ShiftLeft') || keysDown.has('ShiftRight') ? 55 : 22) * Math.min(dt, 0.1);
    const fwd = V(-Math.sin(freeYaw) * Math.cos(freePitch), Math.sin(freePitch), -Math.cos(freeYaw) * Math.cos(freePitch));
    const right = V(Math.cos(freeYaw), 0, -Math.sin(freeYaw));
    if (keysDown.has('KeyW') || keysDown.has('ArrowUp')) freePos.addScaledVector(fwd, speed);
    if (keysDown.has('KeyS') || keysDown.has('ArrowDown')) freePos.addScaledVector(fwd, -speed);
    if (keysDown.has('KeyD') || keysDown.has('ArrowRight')) freePos.addScaledVector(right, speed);
    if (keysDown.has('KeyA') || keysDown.has('ArrowLeft')) freePos.addScaledVector(right, -speed);
    if (keysDown.has('KeyE')) freePos.y += speed * 0.7;
    if (keysDown.has('KeyQ')) freePos.y -= speed * 0.7;
    freePos.y = Math.max(1.2, freePos.y);
    camera.position.copy(freePos);
    camera.fov = 34;
    camera.updateProjectionMatrix();
    camera.lookAt(camLook.copy(freePos).add(fwd));
    post.dofSet.set(10, 160, 2.5);
    post.edgeSet = 1.2;
    post.shaftStrength = 0.28;
    post.film.u.uTint.value.set(1, 1, 1);
  } else {
    sh.cam(info.u, T, camPos, camLook);
    // Subtle organic handheld operator breath (zero jump at T=0; pure sine function of T!)
    const h = sh.hand;
    camPos.x += Math.sin(T * 0.62) * 0.04 * h;
    camPos.y += (Math.sin(T * 0.85) * 0.035 + Math.sin(T * 1.95) * 0.012) * h;
    camera.position.copy(camPos);
    camera.fov = adaptFov(sh.fov, camera.aspect);
    camera.updateProjectionMatrix();
    camera.lookAt(camLook);
    // Subtle operator roll
    camera.rotateZ(Math.sin(T * 0.51 + 0.7) * 0.0022 * h);

    // Per-shot optical parameters
    post.dofSet.set(sh.dof[0], sh.dof[1], sh.dof[2]);
    post.edgeSet = sh.edge;
    post.shaftStrength = sh.shaft;
    post.film.u.uTint.value.set(sh.tint[0], sh.tint[1], sh.tint[2]);
  }

  // Keep sky dome locked around camera
  sky.update(camera);
  return info;
}

// ---- Minimal Cinematic HUD Wiring (hidden in headless/screenshot modes ?t=, ?demo=1, ?masa=1) ----
const hud = document.getElementById('hud');
const btnPlay = document.getElementById('btn-play');
const btnCam = document.getElementById('btn-cam');
const btnBars = document.getElementById('btn-bars');
const btnSound = document.getElementById('btn-sound');
const btnFull = document.getElementById('btn-full');
const seekBar = document.getElementById('seek');
const shotLabel = document.getElementById('shot-label');
const timeLabel = document.getElementById('time-label');
const soundPill = document.getElementById('sound-pill');

if (headlessMode) {
  hud?.classList.add('hidden');
  soundPill?.classList.add('hidden');
}

// Build shot cut ticks on seek bar
const ticksEl = document.getElementById('ticks');
if (ticksEl) {
  SHOT_STARTS.forEach((st, idx) => {
    if (idx === 0) return;
    const tick = document.createElement('span');
    tick.className = 'tick';
    tick.style.left = `${(st / TOTAL_DUR) * 100}%`;
    tick.title = `${idx + 1}. ${SHOTS[idx].name}`;
    ticksEl.appendChild(tick);
  });
}

function toggleAudio() {
  if (!audioCtrl) {
    const ctx = new AudioContext();
    ctx.resume();
    audioCtrl = createBosphorusAudio(ctx);
    if (btnSound) btnSound.textContent = 'Sound On';
    soundPill?.classList.add('hidden');
  } else {
    const nextMute = !audioCtrl.isMuted();
    audioCtrl.setMuted(nextMute);
    if (btnSound) btnSound.textContent = nextMute ? 'Sound Off' : 'Sound On';
  }
}

function toggleFreeCam() {
  freeCamMode = !freeCamMode;
  if (freeCamMode) {
    freePos.copy(camera.position);
    const dir = new THREE.Vector3();
    camera.getWorldDirection(dir);
    freeYaw = Math.atan2(-dir.x, -dir.z);
    freePitch = Math.asin(clamp(dir.y, -0.95, 0.95));
  }
  if (btnCam) btnCam.textContent = freeCamMode ? 'Trailer Cam' : 'Free Cam';
}

btnPlay?.addEventListener('click', () => {
  paused = !paused;
  btnPlay.textContent = paused ? 'Play' : 'Pause';
});
btnCam?.addEventListener('click', toggleFreeCam);
btnBars?.addEventListener('click', () => {
  letterboxOn = !letterboxOn;
  btnBars.textContent = letterboxOn ? '16:9 Full' : '21:9 Cinema';
  updateSize();
});
btnSound?.addEventListener('click', toggleAudio);
soundPill?.addEventListener('click', toggleAudio);
btnFull?.addEventListener('click', () => {
  const el = document.documentElement;
  if (!document.fullscreenElement) (el.requestFullscreen || el.webkitRequestFullscreen)?.call(el);
  else document.exitFullscreen?.();
});
seekBar?.addEventListener('input', (e) => {
  manualT = parseFloat(e.target.value) * TOTAL_DUR;
  if (kip.t !== null) kip.t = manualT;
});

// Pointer drag for free camera + HUD auto-hide
let dragging = false, lastX = 0, lastY = 0;
let hudTimer = null;
function wakeHud() {
  if (headlessMode || !hud) return;
  hud.classList.add('visible');
  clearTimeout(hudTimer);
  hudTimer = setTimeout(() => hud.classList.remove('visible'), 3200);
}
addEventListener('pointermove', (e) => {
  wakeHud();
  if (dragging && freeCamMode) {
    freeYaw -= (e.clientX - lastX) * 0.0035;
    freePitch = clamp(freePitch - (e.clientY - lastY) * 0.0035, -1.1, 1.1);
    lastX = e.clientX;
    lastY = e.clientY;
  }
});
canvas.addEventListener('pointerdown', (e) => {
  if (freeCamMode) { dragging = true; lastX = e.clientX; lastY = e.clientY; }
  wakeHud();
});
addEventListener('pointerup', () => { dragging = false; });

addEventListener('keydown', (e) => {
  keysDown.add(e.code);
  if (e.code === 'Space') { e.preventDefault(); paused = !paused; if (btnPlay) btnPlay.textContent = paused ? 'Play' : 'Pause'; }
  if (e.code === 'KeyM') toggleAudio();
  if (e.code === 'KeyC') toggleFreeCam();
  if (e.code === 'KeyL') { letterboxOn = !letterboxOn; updateSize(); }
  if (e.code === 'KeyF') btnFull?.click();
  if (e.code === 'Digit1') manualT = SHOT_STARTS[0];
  if (e.code === 'Digit2') manualT = SHOT_STARTS[1];
  if (e.code === 'Digit3') manualT = SHOT_STARTS[2];
  if (e.code === 'Digit4') manualT = SHOT_STARTS[3];
});
addEventListener('keyup', (e) => keysDown.delete(e.code));

// ---- Motor & Debug Hooks (compatible with both bak.mjs AND cinematic tools!) ----
const motorStatus = {
  fps: 0,
  T: 0,
  hazir: false,
  kare: 0,
  kip,
  renderer: 'webgl',
};
window.__motor = motorStatus;

function renderOneFrame(T, dt = 0) {
  const info = applyTime(T, dt);
  renderer.info.reset();

  if (masaState) {
    renderer.setRenderTarget(null);
    renderer.render(masaState.scene, masaState.camera);
  } else {
    // Pass 0: Real-time planar water reflection (half-res)
    water.renderReflection(renderer, scene, camera, sky);

    // Main render: full cinematic HDR post chain or safe fallback
    if (!usePost) {
      renderer.setRenderTarget(null);
      renderer.render(scene, camera);
    } else {
      post.render(scene, camera);
    }
  }

  // Update minimal HUD readout
  if (!headlessMode && info) {
    const tLoop = ((T % TOTAL_DUR) + TOTAL_DUR) % TOTAL_DUR;
    if (seekBar && document.activeElement !== seekBar) seekBar.value = (tLoop / TOTAL_DUR).toFixed(4);
    if (shotLabel) shotLabel.textContent = `${info.idx + 1}. ${info.shot.name}`;
    if (timeLabel) {
      const m = Math.floor(tLoop / 60);
      const s = Math.floor(tLoop % 60).toString().padStart(2, '0');
      timeLabel.textContent = `${m}:${s} / 0:${Math.round(TOTAL_DUR)}`;
    }
  }
}

window.__seek = (t) => {
  kip.t = t;
  manualT = t;
  renderOneFrame(t, 0);
};
window.__cam = (arr) => {
  customCamArr = arr;
  renderOneFrame(manualT, 0);
};

// Optional ?debug=1 luminance & draw-call telemetry
let debugCanvas = null, debugCtx = null, nextDebug = 1.5;
if (kip.debug) {
  debugCanvas = Object.assign(document.createElement('canvas'), { width: 64, height: 36 });
  debugCtx = debugCanvas.getContext('2d', { willReadFrequently: true });
}

// ---- Main Animation Loop ----
let fpsFrames = 0;
let fpsStart = performance.now();

renderer.setAnimationLoop(() => {
  const nowSec = performance.now() / 1000;
  const dt = Math.min(0.1, Math.max(0, nowSec - lastWall));
  lastWall = nowSec;

  let T;
  if (kip.t !== null) {
    T = kip.t;
  } else {
    if (!paused) manualT += dt;
    T = manualT;
  }

  renderOneFrame(T, dt);

  motorStatus.T = T;
  motorStatus.kare++;
  if (motorStatus.kare >= 2) motorStatus.hazir = true;

  fpsFrames++;
  const ms = performance.now();
  if (ms - fpsStart >= 1000) {
    motorStatus.fps = Math.round((fpsFrames * 1000) / (ms - fpsStart));
    fpsFrames = 0;
    fpsStart = ms;
  }

  if (kip.debug && nowSec >= nextDebug && debugCtx) {
    debugCtx.drawImage(renderer.domElement, 0, 0, 64, 36);
    const px = debugCtx.getImageData(0, 0, 64, 36).data;
    const L = [];
    for (let i = 0; i < px.length; i += 4) {
      L.push((0.2126 * px[i] + 0.7152 * px[i + 1] + 0.0722 * px[i + 2]) / 255);
    }
    L.sort((a, b) => a - b);
    console.warn(
      `[durum] T=${T.toFixed(2)} p1=${L[23].toFixed(3)} p50=${L[1152].toFixed(3)} ` +
      `p99=${L[2280].toFixed(3)} calls=${renderer.info.render.calls} tris=${renderer.info.render.triangles}`
    );
    nextDebug = nowSec + 2.0;
  }
});
