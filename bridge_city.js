// bridge_city.js — 15 Temmuz Şehitler Köprüsü (slender amber twin-leg H-towers + crisp blue-white LED curtain),
// textured nocturnal Istanbul waterfront buildings, sparkling hills, hilltop mosque & exact Salacak wet stone promenade.
import * as THREE from 'three';
import { patch, mulberry, U, ATMO_GLSL } from './core.js';
import { createPromenadeTextures, createWaterfrontFacadeTextures } from './textures.js';

export function createBridgeAndCity() {
  const root = new THREE.Group();
  root.name = 'BridgeAndIstanbul';
  const rnd = mulberry(1973);

  // =========================================================================
  // 1. 15 TEMMUZ ŞEHİTLER KÖPRÜSÜ (BOSPHORUS BRIDGE) at z = -1280 m
  // =========================================================================
  const ZB = -1280;
  const X_LEFT = -421;
  const X_RIGHT = 432;
  const X_MID = (X_LEFT + X_RIGHT) * 0.5;
  const SPAN = X_RIGHT - X_LEFT;
  const PYLON_H = 172;
  const DECK_Y = 68;

  const deckYAt = (x) => {
    const t = (x - X_MID) / (SPAN * 0.5);
    return DECK_Y + Math.max(0, 1 - t * t) * 6.5;
  };

  const cableYAt = (x) => {
    if (x >= X_LEFT && x <= X_RIGHT) {
      const u = (x - X_MID) / (SPAN * 0.5);
      return 76.5 + (PYLON_H - 76.5) * u * u;
    } else if (x < X_LEFT) {
      const u = Math.min(1, (X_LEFT - x) / 320);
      return THREE.MathUtils.lerp(PYLON_H, DECK_Y - 14, u) - Math.sin(u * Math.PI) * 14;
    } else {
      const u = Math.min(1, (x - X_RIGHT) / 320);
      return THREE.MathUtils.lerp(PYLON_H, DECK_Y - 14, u) - Math.sin(u * Math.PI) * 14;
    }
  };

  // Rich warm copper-amber architectural uplighting on the iconic twin-legged steel H-towers!
  const matPylon = patch(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color(0x6e4224),
      emissive: new THREE.Color(1.0, 0.46, 0.14),
      emissiveIntensity: 1.28,
      roughness: 0.48,
      metalness: 0.42,
    }),
    (shader) => {
      shader.vertexShader = shader.vertexShader.replace(
        '#include <common>',
        '#include <common>\nvarying float vPylonY;'
      );
      shader.vertexShader = shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nvPylonY = (modelMatrix * vec4(transformed, 1.0)).y;'
      );
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <common>',
        '#include <common>\nvarying float vPylonY;'
      );
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
         float _h = clamp(vPylonY / 172.0, 0.0, 1.0);
         float _dh = (_h - 0.38) * 4.5;
         float _glow = mix(1.30, 0.62, _h) + 0.28 * exp(-_dh * _dh);
         totalEmissiveRadiance *= _glow;`
      );
    }
  );

  const matDeck = patch(new THREE.MeshStandardMaterial({
    color: new THREE.Color(0x202630),
    emissive: new THREE.Color(0.18, 0.16, 0.14),
    emissiveIntensity: 0.45,
    roughness: 0.72,
    metalness: 0.35,
  }));

  function buildPylon(px, angleY) {
    const g = new THREE.Group();
    g.position.set(px, 0, ZB);
    // Orient twin portal legs cleanly across camera view so BOTH glowing amber vertical legs & central open slot read vividly!
    g.rotation.y = angleY;
    for (const lx of [-10.0, 10.0]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(3.8, PYLON_H, 5.2), matPylon);
      leg.position.set(lx, PYLON_H * 0.5, 0);
      g.add(leg);
    }
    // 3 crisp horizontal steel portal crossbeams forming the unmistakable Bosphorus Bridge H-frame!
    for (const cy of [64, 118, 165]) {
      const beam = new THREE.Mesh(new THREE.BoxGeometry(21.5, 4.6, 4.6), matPylon);
      beam.position.set(0, cy, 0);
      g.add(beam);
    }
    const foot = new THREE.Mesh(new THREE.BoxGeometry(28.0, 10.0, 12.0), matDeck);
    foot.position.set(0, 5.0, 0);
    g.add(foot);
    root.add(g);
  }
  buildPylon(X_LEFT, -0.35);
  buildPylon(X_RIGHT, 0.35);

  // Aerodynamic bridge roadway box-girder deck
  const deckSegs = 64;
  const deckPts = [];
  for (let i = 0; i <= deckSegs; i++) {
    const x = THREE.MathUtils.lerp(-760, 770, i / deckSegs);
    deckPts.push(new THREE.Vector3(x, deckYAt(x), ZB));
  }
  const deckGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(deckPts), 64, 2.6, 6, false);
  deckGeo.scale(1, 0.5, 1);
  root.add(new THREE.Mesh(deckGeo, matDeck));

  // Main suspension cable tube
  const matCable = patch(new THREE.MeshStandardMaterial({
    color: new THREE.Color(0x4b6078),
    emissive: new THREE.Color(0.32, 0.48, 0.72),
    emissiveIntensity: 0.72,
    roughness: 0.45,
    metalness: 0.6,
  }));
  const cableCurvePts = [];
  for (let i = 0; i <= 88; i++) {
    const x = THREE.MathUtils.lerp(-745, 755, i / 88);
    cableCurvePts.push(new THREE.Vector3(x, cableYAt(x), ZB + 14.0));
  }
  root.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(cableCurvePts), 88, 0.85, 5, false), matCable));

  // ---- Iconic Bosphorus Bridge Vertical Blue-White LED Curtain + Cable Lights + Deck Streetlamps ----
  const bLedPos = [];
  const bLedCol = [];
  const bLedSize = [];

  const pushLed = (x, y, z, r, g, b, sz) => {
    bLedPos.push(x, y, z);
    bLedCol.push(r, g, b);
    bLedSize.push(sz);
  };

  const suspenderXs = [];
  for (let i = 1; i <= 14; i++) suspenderXs.push(THREE.MathUtils.lerp(-730, X_LEFT - 12, i / 15));
  for (let i = 1; i <= 50; i++) suspenderXs.push(THREE.MathUtils.lerp(X_LEFT + 12, X_RIGHT - 12, i / 51));
  for (let i = 1; i <= 14; i++) suspenderXs.push(THREE.MathUtils.lerp(X_RIGHT + 12, 740, i / 15));

  for (const sx of suspenderXs) {
    const yBot = deckYAt(sx) + 2.8;
    const yTop = cableYAt(sx);
    if (yTop <= yBot + 1.5) continue;
    const step = 4.6;
    const count = Math.max(2, Math.floor((yTop - yBot) / step));
    for (let j = 0; j <= count; j++) {
      const y = THREE.MathUtils.lerp(yBot, yTop, j / count);
      const topBoost = j === count ? 1.45 : 1.0;
      pushLed(sx, y, ZB + 14.5, 1.55 * topBoost, 2.15 * topBoost, 3.05 * topBoost, j === count ? 8.0 : 5.4);
    }
  }

  // Main catenary cable glow beads
  for (let i = 0; i <= 170; i++) {
    const x = THREE.MathUtils.lerp(-740, 750, i / 170);
    pushLed(x, cableYAt(x), ZB + 14.5, 1.55, 2.05, 2.85, 5.8);
  }

  // Crisp continuous warm-white bridge roadway deck lights
  for (let i = 0; i <= 210; i++) {
    const x = THREE.MathUtils.lerp(-755, 765, i / 210);
    const y = deckYAt(x) + 3.2;
    const warm = (i % 3 === 0) ? 1.0 : 0.85;
    pushLed(x, y, ZB + 12.5, 2.35 * warm, 1.92 * warm, 1.45 * warm, 6.4);
  }

  // Aviation red warning lights atop both towers
  for (const px of [X_LEFT, X_RIGHT]) {
    pushLed(px, PYLON_H + 3.0, ZB, 3.2, 0.35, 0.22, 9.0);
  }

  const ledGeo = new THREE.BufferGeometry();
  ledGeo.setAttribute('position', new THREE.Float32BufferAttribute(bLedPos, 3));
  ledGeo.setAttribute('aColor', new THREE.Float32BufferAttribute(bLedCol, 3));
  ledGeo.setAttribute('aSize', new THREE.Float32BufferAttribute(bLedSize, 1));

  const ledMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    toneMapped: false,
    uniforms: {
      uTime: U.uTime,
      uMoonDir: U.uMoonDir,
      uMoonCol: U.uMoonCol,
      uHazeCol: U.uHazeCol,
      uCityGlow: U.uCityGlow,
      uFogP: U.uFogP,
      uPixelScale: { value: 720.0 },
    },
    vertexShader: /* glsl */`
      attribute vec3 aColor;
      attribute float aSize;
      uniform float uPixelScale;
      varying vec3 vCol;
      varying vec3 vWorldPos;
      void main() {
        vCol = aColor;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        vec4 mv = viewMatrix * wp;
        gl_Position = projectionMatrix * mv;
        gl_PointSize = clamp(aSize * (uPixelScale / max(-mv.z, 10.0)), 1.5, 13.0);
      }`,
    fragmentShader: ATMO_GLSL + /* glsl */`
      varying vec3 vCol;
      varying vec3 vWorldPos;
      void main() {
        vec2 c = gl_PointCoord - 0.5;
        float r2 = dot(c, c) * 4.0;
        if (r2 > 1.0) discard;
        float glow = exp(-r2 * 4.8);
        vec3 col = vCol * glow;
        float dist = length(vWorldPos - cameraPosition);
        float trans = exp(-dist * 1.4e-4);
        col *= mix(0.55, 1.0, trans);
        gl_FragColor = vec4(col, glow);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const bridgeLeds = new THREE.Points(ledGeo, ledMat);
  bridgeLeds.frustumCulled = false;
  root.add(bridgeLeds);

  // Moving Bridge Traffic (Headlights & Taillights deterministic with T)
  const carCount = 74;
  const carSeeds = [];
  const carPos = new Float32Array(carCount * 3);
  const carCol = new Float32Array(carCount * 3);
  const carSize = new Float32Array(carCount);
  for (let i = 0; i < carCount; i++) {
    const dir = i % 2 === 0 ? 1 : -1;
    carSeeds.push({ offset: rnd(), speed: 0.015 + rnd() * 0.011, dir, laneZ: ZB + (dir > 0 ? 9.5 : 4.5) });
    if (dir > 0) {
      carCol[i * 3] = 2.6; carCol[i * 3 + 1] = 2.3; carCol[i * 3 + 2] = 1.8;
    } else {
      carCol[i * 3] = 2.7; carCol[i * 3 + 1] = 0.30; carCol[i * 3 + 2] = 0.22;
    }
    carSize[i] = 6.0;
  }
  const carGeo = new THREE.BufferGeometry();
  carGeo.setAttribute('position', new THREE.BufferAttribute(carPos, 3));
  carGeo.setAttribute('aColor', new THREE.BufferAttribute(carCol, 3));
  carGeo.setAttribute('aSize', new THREE.BufferAttribute(carSize, 1));
  const carsPoints = new THREE.Points(carGeo, ledMat);
  carsPoints.frustumCulled = false;
  root.add(carsPoints);

  // =========================================================================
  // 2. DISTANT ISTANBUL SHORELINES, HILLS, TEXTURED WATERFRONT PALACES & MOSQUE
  // =========================================================================
  const matHill = patch(new THREE.MeshStandardMaterial({
    color: new THREE.Color(0x070c13),
    roughness: 0.96,
    metalness: 0.02,
  }));

  const clamp01 = (v) => Math.max(0, Math.min(1, v));
  function createCoastRange(xStart, xEnd, zBase, depth, maxH, seedOffset) {
    const segX = 64, segZ = 10;
    const width = xEnd - xStart;
    const geo = new THREE.PlaneGeometry(width, depth, segX, segZ);
    geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const lx = pos.getX(i);
      const lz = pos.getZ(i);
      const u = (lx + width * 0.5) / width;
      const v = clamp01((depth * 0.5 - lz) / depth);
      const edgeTaper = Math.sin(Math.min(1, u * 5.0) * Math.PI * 0.5) * Math.sin(Math.min(1, (1 - u) * 5.0) * Math.PI * 0.5);
      const ridge =
        Math.sin(u * 7.2 + seedOffset) * 0.34 +
        Math.sin(u * 15.8 + seedOffset * 2.1) * 0.16 +
        Math.cos(u * 29.4 + seedOffset * 0.7) * 0.07 + 0.58;
      pos.setY(i, Math.pow(v, 0.78) * maxH * ridge * edgeTaper - 2.0);
    }
    geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, matHill);
    m.position.set((xStart + xEnd) * 0.5, 0, zBase - depth * 0.5);
    root.add(m);
  }

  createCoastRange(-1350, -395, -1210, 420, 92, 1.3);
  createCoastRange(-650, 680, -1880, 560, 122, 3.7);
  createCoastRange(405, 1480, -1220, 460, 134, 6.2);

  // Subtle Illuminated Hilltop Ottoman Mosque grounded firmly INTO the right Asian hillside (ZERO floating!)
  const mosqueGroup = new THREE.Group();
  mosqueGroup.position.set(780, 52, -1410);
  const matMosqueStone = patch(new THREE.MeshStandardMaterial({
    color: new THREE.Color(0x282420),
    emissive: new THREE.Color(0.85, 0.56, 0.24),
    emissiveIntensity: 0.34,
    roughness: 0.78,
  }));
  const matMosqueRing = patch(new THREE.MeshStandardMaterial({
    color: new THREE.Color(0xffdfa6),
    emissive: new THREE.Color(1.0, 0.72, 0.34),
    emissiveIntensity: 1.35,
    roughness: 0.35,
  }));
  // Dark terraced hill plinth plunging deep down into terrain so it never floats from any camera angle!
  const mTerrace = new THREE.Mesh(new THREE.BoxGeometry(62, 56, 52), matHill);
  mTerrace.position.y = -24;
  const mDome = new THREE.Mesh(new THREE.SphereGeometry(12, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), matMosqueStone);
  mDome.position.y = 11;
  const mBase = new THREE.Mesh(new THREE.BoxGeometry(26, 12, 22), matMosqueStone);
  mBase.position.y = 6;
  mosqueGroup.add(mTerrace, mBase, mDome);
  for (const [mx, mz] of [[-16, 9], [16, 9], [-16, -9], [16, -9]]) {
    const min = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 1.15, 38, 8), matMosqueStone);
    min.position.set(mx, 19, mz);
    const balc = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.5, 1.2, 8), matMosqueRing);
    balc.position.set(mx, 28, mz);
    mosqueGroup.add(min, balc);
  }
  root.add(mosqueGroup);

  // Textured Dark Nocturnal Waterfront Buildings / Palaces with Fine Warm Lit Window Grids (NO glowing white slabs!)
  const wfTex = createWaterfrontFacadeTextures();
  const matYali = patch(new THREE.MeshStandardMaterial({
    map: wfTex.map,
    emissiveMap: wfTex.emissiveMap,
    emissive: new THREE.Color(1.0, 0.76, 0.42),
    emissiveIntensity: 1.05,
    roughness: 0.78,
    metalness: 0.08,
  }));
  const yaliGeo = new THREE.BoxGeometry(1, 1, 1);
  const yaliSpecs = [
    [-680, 9, -1205, 58, 16, 20], [-610, 7, -1208, 46, 13, 18], [-530, 10, -1212, 52, 18, 20],
    [535, 8, -1215, 62, 14, 20], [620, 9, -1212, 70, 16, 22], [725, 8, -1218, 54, 14, 18],
  ];
  const yaliInst = new THREE.InstancedMesh(yaliGeo, matYali, yaliSpecs.length);
  const dummy = new THREE.Object3D();
  yaliSpecs.forEach(([x, y, z, sx, sy, sz], idx) => {
    dummy.position.set(x, y, z);
    dummy.scale.set(sx, sy, sz);
    dummy.rotation.set(0, 0, 0);
    dummy.updateMatrix();
    yaliInst.setMatrixAt(idx, dummy.matrix);
  });
  yaliInst.instanceMatrix.needsUpdate = true;
  root.add(yaliInst);

  // ---- Dense Twinkling Istanbul Hillside & Shoreline City Lights (1 Points draw call!) ----
  const cityPos = [];
  const cityCol = [];
  const citySize = [];
  const cityPhase = [];

  function scatterCityLights(count, xMin, xMax, zFront, zBack, yMax, densityExp = 1.55) {
    for (let i = 0; i < count; i++) {
      const u = rnd();
      const x = THREE.MathUtils.lerp(xMin, xMax, u);
      const depthF = Math.pow(rnd(), densityExp);
      const z = THREE.MathUtils.lerp(zFront, zBack, depthF);
      const hillY = depthF * yMax * (0.45 + 0.55 * Math.sin(u * 9.0 + zFront * 0.01) * 0.5 + 0.32);
      const y = Math.max(2.2, hillY + (rnd() - 0.3) * 14.0);

      const pick = rnd();
      let r, g, b;
      if (pick < 0.60) {
        r = 2.2 + rnd() * 1.0; g = 1.32 + rnd() * 0.55; b = 0.45 + rnd() * 0.25;
      } else if (pick < 0.86) {
        r = 2.0 + rnd() * 0.8; g = 1.72 + rnd() * 0.6; b = 1.15 + rnd() * 0.45;
      } else {
        r = 1.35 + rnd() * 0.5; g = 1.7 + rnd() * 0.55; b = 2.25 + rnd() * 0.65;
      }
      const wfBoost = depthF < 0.14 ? 1.40 : 1.0;
      cityPos.push(x, y, z);
      cityCol.push(r * wfBoost, g * wfBoost, b * wfBoost);
      citySize.push((3.0 + rnd() * 4.5) * wfBoost);
      cityPhase.push(rnd() * Math.PI * 2);
    }
  }

  scatterCityLights(660, -1080, -395, -1202, -1490, 68, 1.70);
  scatterCityLights(1150, -490, 480, -1810, -2250, 94, 1.45);
  scatterCityLights(940, 410, 1220, -1205, -1620, 122, 1.45);

  const cityGeo = new THREE.BufferGeometry();
  cityGeo.setAttribute('position', new THREE.Float32BufferAttribute(cityPos, 3));
  cityGeo.setAttribute('aColor', new THREE.Float32BufferAttribute(cityCol, 3));
  cityGeo.setAttribute('aSize', new THREE.Float32BufferAttribute(citySize, 1));
  cityGeo.setAttribute('aPhase', new THREE.Float32BufferAttribute(cityPhase, 1));

  const cityMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    toneMapped: false,
    uniforms: {
      uTime: U.uTime,
      uPixelScale: { value: 720.0 },
    },
    vertexShader: /* glsl */`
      attribute vec3 aColor;
      attribute float aSize;
      attribute float aPhase;
      uniform float uTime, uPixelScale;
      varying vec3 vCol;
      void main() {
        float tw = 0.85 + 0.15 * sin(uTime * 2.2 + aPhase * 7.0);
        vCol = aColor * tw;
        vec4 mv = viewMatrix * modelMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = clamp(aSize * (uPixelScale / max(-mv.z, 50.0)), 1.3, 8.8);
      }`,
    fragmentShader: /* glsl */`
      varying vec3 vCol;
      void main() {
        vec2 c = gl_PointCoord - 0.5;
        float r2 = dot(c, c) * 4.0;
        if (r2 > 1.0) discard;
        float g = exp(-r2 * 5.2);
        gl_FragColor = vec4(vCol * g * 0.72, g);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const cityPoints = new THREE.Points(cityGeo, cityMat);
  cityPoints.frustumCulled = false;
  root.add(cityPoints);

  // =========================================================================
  // 3. FOREGROUND SALACAK WET STONE PROMENADE (Exact Reference Bottom-Left Wedge!)
  // =========================================================================
  // Placed at y = 3.45 m (1.95 m below camera y = 5.4 m -> true standing eye height on Salacak!)
  // Waterfront edge cuts diagonally from (-9.8, z=-18.5) [u=0, v=0.79] to (-0.5, z=-8.2) [u=0.44, v=0.99]!
  const promTex = createPromenadeTextures();
  const matPromDeck = patch(new THREE.MeshStandardMaterial({
    map: promTex.map,
    bumpMap: promTex.bumpMap,
    bumpScale: 0.09,
    roughnessMap: promTex.roughnessMap,
    roughness: 0.58,
    metalness: 0.08,
    envMapIntensity: 1.6,
    color: new THREE.Color(0x9a8974),
  }));

  const matCurb = patch(new THREE.MeshStandardMaterial({
    map: promTex.map,
    bumpMap: promTex.bumpMap,
    bumpScale: 0.11,
    roughness: 0.52,
    metalness: 0.06,
    envMapIntensity: 1.3,
    color: new THREE.Color(0x7c6f5e),
  }));

  const matSeawall = patch(new THREE.MeshStandardMaterial({
    color: new THREE.Color(0x16191d),
    roughness: 0.90,
    metalness: 0.04,
  }));

  const promGroup = new THREE.Group();
  // Diagonal Salacak waterfront edge matching the exact bottom-left reference wedge (u=0..0.46, v=0.80..1.0)!
  promGroup.position.set(-4.0, 0.32, -11.8);
  promGroup.rotation.y = 0.66;
  root.add(promGroup);

  // Wide paved Salacak stone promenade deck extending back-left behind camera
  const promSlab = new THREE.Mesh(new THREE.BoxGeometry(18.0, 3.65, 28.0), matPromDeck);
  promSlab.position.set(-9.0, 1.62, 0.0);
  promSlab.receiveShadow = true;
  promGroup.add(promSlab);

  // Weathered stone coping curb running cleanly along the diagonal waterfront edge
  const promCurb = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.36, 28.2), matCurb);
  promCurb.position.set(0.05, 3.46, 0.0);
  promCurb.receiveShadow = true;
  promGroup.add(promCurb);

  // Dark wet mossy lower seawall plunging cleanly into Bosphorus water
  const seawall = new THREE.Mesh(new THREE.BoxGeometry(0.95, 3.8, 28.4), matSeawall);
  seawall.position.set(0.42, 1.4, 0.0);
  promGroup.add(seawall);

  // Low weathered stone seating/bollard blocks near far left foreground edge (matching reference bottom-left!)
  const bollard1 = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.88, 0.92), matCurb);
  bollard1.position.set(-0.55, 3.92, -5.8);
  const bollard2 = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.74, 1.25), matCurb);
  bollard2.position.set(-1.35, 3.84, -7.2);
  promGroup.add(bollard1, bollard2);

  // Warm Salacak promenade streetlamp casting rich warm golden-brown sheen across wet stone paving blocks!
  const promWarmLight = new THREE.PointLight(0xffb460, 165, 32, 1.55);
  promWarmLight.position.set(-5.8, 7.6, -5.2);
  root.add(promWarmLight);

  function update(T, renderH = 720) {
    ledMat.uniforms.uPixelScale.value = renderH;
    cityMat.uniforms.uPixelScale.value = renderH;

    const pAttr = carGeo.attributes.position;
    for (let i = 0; i < carCount; i++) {
      const c = carSeeds[i];
      let u = (c.offset + T * c.speed * c.dir) % 1.0;
      if (u < 0) u += 1.0;
      const x = THREE.MathUtils.lerp(-745, 755, u);
      const y = deckYAt(x) + 2.6;
      pAttr.setXYZ(i, x, y, c.laneZ);
    }
    pAttr.needsUpdate = true;
  }

  return { group: root, update };
}
