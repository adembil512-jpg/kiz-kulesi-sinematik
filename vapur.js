// vapur.js — Hero #2: Classic Istanbul Şehir Hatları Ferry (Vapur) — refined curved hull, recessed gangway, anchor funnel & masts.
import * as THREE from 'three';
import { patch, mulberry } from './core.js';
import {
  createFerryWindowStripTexture,
  createFunnelTexture,
  createTurkishFlagTexture,
  createGlowSpriteTexture,
} from './textures.js';

/**
 * Deterministic ferry world trajectory as a pure function of T.
 * At T = 2.0s: x = +20.8 m, z = -122.0 m (exact reference match!) gliding steadily leftward (-X).
 */
export function ferryState(T) {
  const x = 23.9 - T * 1.55;
  const z = -122.0 + Math.sin(T * 0.06) * 2.0;
  const yaw = 0.072; // ~4.1 deg showing graceful raked white bow & full lit port broadside
  const heave = Math.sin(T * 1.25) * 0.08 + Math.sin(T * 2.1) * 0.025;
  const pitch = Math.sin(T * 1.05 + 0.4) * 0.008;
  const roll = Math.sin(T * 0.88 + 1.1) * 0.013;
  return {
    pos: new THREE.Vector3(x, heave, z),
    dir: new THREE.Vector3(-Math.cos(yaw), 0, Math.sin(yaw)).normalize(),
    yaw,
    pitch,
    roll,
  };
}

export function createVapur() {
  const root = new THREE.Group();
  root.name = 'SehirHatlariVapur';
  const rnd = mulberry(1851);

  const winLower = createFerryWindowStripTexture(16, 404);
  const winUpper = createFerryWindowStripTexture(15, 707);
  const funnelTex = createFunnelTexture();
  const flagTex = createTurkishFlagTexture();
  const glowTex = createGlowSpriteTexture();

  // ---- Shared patched PBR materials ----
  const matHullBlack = patch(new THREE.MeshStandardMaterial({
    color: new THREE.Color(0x13161b),
    roughness: 0.44,
    metalness: 0.28,
    envMapIntensity: 1.3,
  }));

  const matHullRed = patch(new THREE.MeshStandardMaterial({
    color: new THREE.Color(0x4e1412),
    roughness: 0.60,
    metalness: 0.10,
  }));

  const matHullWhite = patch(new THREE.MeshStandardMaterial({
    color: new THREE.Color(0xdcd6c8),
    roughness: 0.56,
    metalness: 0.08,
    envMapIntensity: 1.0,
  }));

  const matDeckWood = patch(new THREE.MeshStandardMaterial({
    color: new THREE.Color(0x3f3224),
    roughness: 0.80,
    metalness: 0.04,
  }));

  const matMastWood = patch(new THREE.MeshStandardMaterial({
    color: new THREE.Color(0x7c542c),
    roughness: 0.65,
    metalness: 0.12,
  }));

  const matSteelDark = patch(new THREE.MeshStandardMaterial({
    color: new THREE.Color(0x1e2228),
    roughness: 0.50,
    metalness: 0.55,
  }));

  const matFunnel = patch(new THREE.MeshStandardMaterial({
    map: funnelTex,
    roughness: 0.48,
    metalness: 0.24,
    envMapIntensity: 1.2,
    // Subtle warm maritime funnel illumination so the ochre yellow & anchor emblem read crisply at night!
    emissive: new THREE.Color(0x3a2c14),
    emissiveMap: funnelTex,
    emissiveIntensity: 0.34,
  }));

  const matWinLower = patch(new THREE.MeshStandardMaterial({
    map: winLower.map,
    emissiveMap: winLower.emissiveMap,
    emissive: new THREE.Color(1.0, 0.84, 0.58),
    emissiveIntensity: 1.65,
    roughness: 0.25,
    metalness: 0.15,
  }));

  const matWinUpper = patch(new THREE.MeshStandardMaterial({
    map: winUpper.map,
    emissiveMap: winUpper.emissiveMap,
    emissive: new THREE.Color(1.0, 0.86, 0.62),
    emissiveIntensity: 1.75,
    roughness: 0.25,
    metalness: 0.15,
  }));

  // Recessed boarding gangway: subtle warm upper ceiling spill fading to darker shaded deck corridor!
  const matGangwayBack = patch(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color(0x4a3420),
      emissive: new THREE.Color(1.0, 0.62, 0.26),
      emissiveIntensity: 0.72,
      roughness: 0.55,
    }),
    (shader) => {
      shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying float vGangY;');
      shader.vertexShader = shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvGangY = position.y;');
      shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vGangY;');
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
         float _gy = clamp((vGangY + 1.3) / 2.6, 0.0, 1.0);
         totalEmissiveRadiance *= mix(0.22, 1.35, _gy * _gy);`
      );
    }
  );

  const matCeilingGlow = patch(new THREE.MeshStandardMaterial({
    color: new THREE.Color(0xfff0d6),
    emissive: new THREE.Color(1.0, 0.86, 0.64),
    emissiveIntensity: 1.55,
    roughness: 0.35,
  }));

  const matBridgeGlass = patch(new THREE.MeshStandardMaterial({
    color: new THREE.Color(0x0c1318),
    emissive: new THREE.Color(0.24, 0.22, 0.14),
    emissiveIntensity: 0.28,
    roughness: 0.14,
    metalness: 0.65,
    envMapIntensity: 1.6,
  }));

  const matLifebuoyRed = patch(new THREE.MeshStandardMaterial({
    color: new THREE.Color(0x9e281d),
    roughness: 0.56,
    metalness: 0.06,
  }));

  const matLifebuoyWhite = patch(new THREE.MeshStandardMaterial({
    color: new THREE.Color(0xe6dfd2),
    roughness: 0.56,
    metalness: 0.06,
  }));

  // =========================================================================
  // 1. SLEEK SCULPTED SHIP HULL (bow at -X = -21.5m, stern at +X = +20.8m)
  // =========================================================================
  function makeHullLayerShape(bowX, sternX, halfBeam, bowFullness = 0.72) {
    const s = new THREE.Shape();
    s.moveTo(bowX, 0);
    s.bezierCurveTo(
      bowX * bowFullness, halfBeam * 0.55,
      bowX * 0.38, halfBeam,
      bowX * 0.12, halfBeam
    );
    s.lineTo(sternX * 0.58, halfBeam);
    s.bezierCurveTo(
      sternX * 0.86, halfBeam,
      sternX, halfBeam * 0.62,
      sternX, 0
    );
    s.bezierCurveTo(
      sternX, -halfBeam * 0.62,
      sternX * 0.86, -halfBeam,
      sternX * 0.58, -halfBeam
    );
    s.lineTo(bowX * 0.12, -halfBeam);
    s.bezierCurveTo(
      bowX * 0.38, -halfBeam,
      bowX * bowFullness, -halfBeam * 0.55,
      bowX, 0
    );
    return s;
  }

  function makeExtrudedHull(bowX, sternX, halfBeam, height, yBottom, mat, fullness = 0.72, bevel = 0.06) {
    const geo = new THREE.ExtrudeGeometry(makeHullLayerShape(bowX, sternX, halfBeam, fullness), {
      depth: height,
      bevelEnabled: bevel > 0,
      bevelThickness: bevel,
      bevelSize: bevel,
      bevelSegments: 2,
      curveSegments: 20,
    });
    geo.rotateX(-Math.PI / 2);
    const m = new THREE.Mesh(geo, mat);
    m.position.y = yBottom;
    m.castShadow = true;
    m.receiveShadow = true;
    return m;
  }

  // Red antifouling lower keel
  root.add(makeExtrudedHull(-18.8, 19.6, 3.95, 1.35, -1.15, matHullRed, 0.76, 0.05));
  // Dark charcoal-black main hull with raked bow flare
  root.add(makeExtrudedHull(-19.8, 20.4, 4.25, 1.95, 0.20, matHullBlack, 0.74, 0.06));
  // Black fender rub-rail belt
  root.add(makeExtrudedHull(-20.2, 20.7, 4.46, 0.24, 2.08, matHullBlack, 0.74, 0.02));
  // Crisp white upper hull sheer strake sweeping gracefully forward to a raked bow!
  root.add(makeExtrudedHull(-21.2, 20.8, 4.38, 1.35, 2.15, matHullWhite, 0.72, 0.05));
  // Smooth raised curved white forecastle sheer at the bow (follows exact hull curve — ZERO flat protruding planks!)
  const fcsShape = new THREE.Shape();
  fcsShape.moveTo(-21.8, 0);
  fcsShape.bezierCurveTo(-19.2, 2.35, -16.0, 3.85, -13.2, 4.32);
  fcsShape.lineTo(-13.2, 3.98);
  fcsShape.bezierCurveTo(-15.8, 3.52, -18.8, 2.08, -21.1, 0);
  fcsShape.bezierCurveTo(-18.8, -2.08, -15.8, -3.52, -13.2, -3.98);
  fcsShape.lineTo(-13.2, -4.32);
  fcsShape.bezierCurveTo(-16.0, -3.85, -19.2, -2.35, -21.8, 0);
  const fcsGeo = new THREE.ExtrudeGeometry(fcsShape, { depth: 1.55, bevelEnabled: true, bevelSize: 0.04, bevelThickness: 0.04, curveSegments: 16 });
  fcsGeo.rotateX(-Math.PI / 2);
  const fcsMesh = new THREE.Mesh(fcsGeo, matHullWhite);
  fcsMesh.position.y = 3.42;
  root.add(fcsMesh);

  // Main wooden deck floor
  root.add(makeExtrudedHull(-20.6, 20.4, 4.18, 0.14, 3.40, matDeckWood, 0.72, 0.0));

  // Forward deck anchor windlass & mooring bollards on bow deck
  const windlass = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.9, 1.8), matSteelDark);
  windlass.position.set(-16.5, 3.95, 0);
  root.add(windlass);

  // =========================================================================
  // 2. LOWER PASSENGER SALOON DECK WITH TRUE RECESSED BOARDING GANGWAY
  // =========================================================================
  // Forward lower saloon section (left of midship gangway: x = -14.2 .. -7.2)
  const lowFwdCabin = new THREE.Mesh(new THREE.BoxGeometry(7.2, 2.85, 7.6), matHullWhite);
  lowFwdCabin.position.set(-10.7, 4.88, 0);
  root.add(lowFwdCabin);

  // Aft lower saloon section (right of midship gangway: x = -3.4 .. +13.8)
  const lowAftCabin = new THREE.Mesh(new THREE.BoxGeometry(17.2, 2.85, 7.6), matHullWhite);
  lowAftCabin.position.set(5.2, 4.88, 0);
  root.add(lowAftCabin);

  // Recessed Midship Boarding Gangway Cavity (x = -7.1 .. -3.4): recessed warm interior wall + dark frame + railings!
  const gangCore = new THREE.Mesh(new THREE.BoxGeometry(3.7, 2.65, 4.8), matGangwayBack);
  gangCore.position.set(-5.25, 4.82, 0);
  const gangFloor = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.22, 7.7), matDeckWood);
  gangFloor.position.set(-5.25, 3.55, 0);
  const gangCeil = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.20, 7.7), matCeilingGlow);
  gangCeil.position.set(-5.25, 6.18, 0);
  // Crisp vertical boarding gate stanchions silhouetted in front of the warm recessed doorway
  for (const gx of [-6.95, -5.25, -3.55]) {
    for (const gz of [3.72, -3.72]) {
      const gp = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 2.6, 6), matSteelDark);
      gp.position.set(gx, 4.85, gz);
      root.add(gp);
    }
  }
  root.add(gangCore, gangFloor, gangCeil);

  // Glowing lower cabin window strips (split cleanly around recessed gangway!)
  const wFwdGeo = new THREE.PlaneGeometry(6.2, 1.32);
  const wFwdPort = new THREE.Mesh(wFwdGeo, matWinLower);
  wFwdPort.position.set(-10.7, 5.02, 3.83);
  const wFwdStbd = new THREE.Mesh(wFwdGeo, matWinLower);
  wFwdStbd.position.set(-10.7, 5.02, -3.83);
  wFwdStbd.rotation.y = Math.PI;

  const wAftGeo = new THREE.PlaneGeometry(16.2, 1.32);
  const wAftPort = new THREE.Mesh(wAftGeo, matWinLower);
  wAftPort.position.set(5.2, 5.02, 3.83);
  const wAftStbd = new THREE.Mesh(wAftGeo, matWinLower);
  wAftStbd.position.set(5.2, 5.02, -3.83);
  wAftStbd.rotation.y = Math.PI;
  root.add(wFwdPort, wFwdStbd, wAftPort, wAftStbd);

  // Middle Deck Slab (ends cleanly at x = -15.4m so it NEVER pokes past the curved bow!)
  root.add(makeExtrudedHull(-15.4, 20.5, 4.28, 0.24, 6.26, matHullWhite, 0.85, 0.04));

  // Warm illuminated ceiling over aft lower open stern gallery
  const aftLowGlow = new THREE.Mesh(new THREE.BoxGeometry(6.6, 0.14, 6.4), matCeilingGlow);
  aftLowGlow.position.set(16.8, 6.18, 0);
  const aftBulkhead = new THREE.Mesh(new THREE.BoxGeometry(0.24, 2.5, 6.2), matWinLower);
  aftBulkhead.position.set(13.9, 4.85, 0);
  root.add(aftLowGlow, aftBulkhead);

  // =========================================================================
  // 3. UPPER SALOON DECK, OPEN STERN GALLERY & CLASSIC LIFEBUOYS
  // =========================================================================
  const upperCabin = new THREE.Mesh(new THREE.BoxGeometry(22.6, 2.68, 7.2), matHullWhite);
  upperCabin.position.set(-1.3, 7.86, 0);
  upperCabin.castShadow = true;
  root.add(upperCabin);

  // Upper saloon glowing window strips
  const upperWinGeo = new THREE.PlaneGeometry(21.4, 1.28);
  const upperWinPort = new THREE.Mesh(upperWinGeo, matWinUpper);
  upperWinPort.position.set(-1.3, 7.96, 3.63);
  const upperWinStbd = new THREE.Mesh(upperWinGeo, matWinUpper);
  upperWinStbd.position.set(-1.3, 7.96, -3.63);
  upperWinStbd.rotation.y = Math.PI;
  root.add(upperWinPort, upperWinStbd);

  // Upper Sun-Deck Roof Canopy (trimmed cleanly at x = -13.6m — zero overhang past forward cabin!)
  root.add(makeExtrudedHull(-13.6, 20.0, 4.22, 0.24, 9.20, matHullWhite, 0.86, 0.04));

  // Warm ceiling glow in aft upper open promenade
  const aftUpGlow = new THREE.Mesh(new THREE.BoxGeometry(9.4, 0.14, 6.6), matCeilingGlow);
  aftUpGlow.position.set(14.7, 9.10, 0);
  root.add(aftUpGlow);

  // White railing skirt along aft upper gallery
  const aftSkirtL = new THREE.Mesh(new THREE.BoxGeometry(9.8, 1.02, 0.15), matHullWhite);
  aftSkirtL.position.set(14.6, 7.02, 4.14);
  const aftSkirtR = aftSkirtL.clone();
  aftSkirtR.position.z = -4.14;
  root.add(aftSkirtL, aftSkirtR);

  // White stanchion columns supporting aft galleries (InstancedMesh)
  const postGeo = new THREE.CylinderGeometry(0.075, 0.075, 2.75, 6);
  const postPositions = [];
  for (let x = 10.6; x <= 18.8; x += 2.05) {
    postPositions.push([x, 4.85, 4.08], [x, 4.85, -4.08]);
    postPositions.push([x, 7.82, 4.06], [x, 7.82, -4.06]);
  }
  for (let i = -2; i <= 2; i++) {
    const a = i * 0.45;
    const px = 19.6 + Math.cos(a) * 0.3;
    const pz = Math.sin(a) * 3.1;
    postPositions.push([px, 4.85, pz], [px, 7.82, pz]);
  }
  const postInst = new THREE.InstancedMesh(postGeo, matHullWhite, postPositions.length);
  const dummy = new THREE.Object3D();
  postPositions.forEach(([px, py, pz], idx) => {
    dummy.position.set(px, py, pz);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    postInst.setMatrixAt(idx, dummy.matrix);
  });
  postInst.instanceMatrix.needsUpdate = true;
  root.add(postInst);

  // Crisp neat row of Red-and-White Lifebuoys along upper aft railing (matching reference photo!)
  const buoyGeo = new THREE.TorusGeometry(0.39, 0.12, 8, 16);
  const buoyBandGeo = new THREE.BoxGeometry(0.18, 0.92, 0.28);
  const buoyCount = 16;
  const buoyInstR = new THREE.InstancedMesh(buoyGeo, matLifebuoyRed, buoyCount);
  const buoyBandInst = new THREE.InstancedMesh(buoyBandGeo, matLifebuoyWhite, buoyCount);
  let bIdx = 0;
  for (const sideZ of [4.24, -4.24]) {
    for (let i = 0; i < 8; i++) {
      const bx = 10.3 + i * 1.12;
      dummy.position.set(bx, 7.20, sideZ);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      buoyInstR.setMatrixAt(bIdx, dummy.matrix);
      dummy.scale.set(1, 1, 0.9);
      dummy.updateMatrix();
      buoyBandInst.setMatrixAt(bIdx, dummy.matrix);
      bIdx++;
    }
  }
  buoyInstR.instanceMatrix.needsUpdate = true;
  buoyBandInst.instanceMatrix.needsUpdate = true;
  root.add(buoyInstR, buoyBandInst);

  // Subtle passenger silhouettes standing on open stern decks
  const personGeo = new THREE.CapsuleGeometry(0.20, 1.12, 4, 6);
  const personCoords = [
    [15.2, 4.35, 3.55], [16.5, 4.35, 3.60], [17.9, 4.35, 2.7],
    [12.3, 7.42, 3.50], [13.1, 7.42, 3.55], [16.9, 7.42, 3.3],
  ];
  const personInst = new THREE.InstancedMesh(personGeo, matSteelDark, personCoords.length);
  personCoords.forEach(([px, py, pz], idx) => {
    dummy.position.set(px, py, pz);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    personInst.setMatrixAt(idx, dummy.matrix);
  });
  personInst.instanceMatrix.needsUpdate = true;
  root.add(personInst);

  // =========================================================================
  // 4. CAPTAIN'S WHEELHOUSE / NAVIGATION BRIDGE (dark glazed windows + white mullions!)
  // =========================================================================
  const bridgeBody = new THREE.Mesh(new THREE.BoxGeometry(6.6, 2.15, 6.0), matHullWhite);
  bridgeBody.position.set(-8.2, 10.50, 0);
  const bridgeRoof = new THREE.Mesh(new THREE.BoxGeometry(7.3, 0.22, 7.2), matHullWhite);
  bridgeRoof.position.set(-8.2, 11.65, 0);
  const bridgeGlass = new THREE.Mesh(new THREE.BoxGeometry(6.72, 0.88, 6.12), matBridgeGlass);
  bridgeGlass.position.set(-8.22, 10.82, 0);
  const bridgeWing = new THREE.Mesh(new THREE.BoxGeometry(2.0, 1.05, 8.6), matHullWhite);
  bridgeWing.position.set(-9.4, 9.95, 0);
  root.add(bridgeBody, bridgeRoof, bridgeGlass, bridgeWing);

  // Crisp vertical white window mullions along wheelhouse glass
  for (let mx = -11.0; mx <= -5.4; mx += 1.4) {
    const mull = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.92, 6.20), matHullWhite);
    mull.position.set(mx, 10.82, 0);
    root.add(mull);
  }

  // =========================================================================
  // 5. ICONIC YELLOW-AND-BLACK ŞEHİR HATLARI FUNNEL (Anchor Emblem facing camera!)
  // =========================================================================
  const funnelGroup = new THREE.Group();
  funnelGroup.position.set(-1.5, 9.40, 0);
  funnelGroup.rotation.z = -0.11;
  root.add(funnelGroup);

  const funBase = new THREE.Mesh(new THREE.BoxGeometry(5.6, 1.15, 3.7), matHullWhite);
  funBase.position.y = 0.56;
  funnelGroup.add(funBase);

  // Rotate UV cylinder by PI/2 BEFORE scaling ellipse so u=0.25/0.75 anchor emblems face +Z and -Z cleanly!
  const funGeo = new THREE.CylinderGeometry(1.40, 1.62, 4.45, 28);
  funGeo.rotateY(Math.PI / 2);
  funGeo.scale(1.36, 1.0, 0.86);
  const funMesh = new THREE.Mesh(funGeo, matFunnel);
  funMesh.position.y = 2.82;
  funMesh.castShadow = true;
  funnelGroup.add(funMesh);

  const exh1 = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.36, 0.85, 10), matSteelDark);
  exh1.position.set(-0.4, 5.15, 0);
  const exh2 = exh1.clone();
  exh2.position.x = 0.48;
  funnelGroup.add(exh1, exh2);

  for (const lz of [2.5, -2.5]) {
    const boat = new THREE.Mesh(new THREE.CapsuleGeometry(0.55, 2.3, 6, 10), matHullWhite);
    boat.rotation.z = Math.PI / 2;
    boat.position.set(3.2, 9.92, lz);
    root.add(boat);
  }

  // =========================================================================
  // 6. FORWARD SIGNAL MAST, TALL AFT MAIN MAST & RIGGING
  // =========================================================================
  const fwdMast = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.13, 8.6, 8), matMastWood);
  fwdMast.position.set(-13.2, 13.5, 0);
  fwdMast.rotation.z = -0.06;
  const fwdYard = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, 2.5, 6), matMastWood);
  fwdYard.rotation.x = Math.PI / 2;
  fwdYard.position.set(-13.3, 15.6, 0);
  root.add(fwdMast, fwdYard);

  const mainMast = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.21, 14.6, 10), matMastWood);
  mainMast.position.set(7.4, 16.5, 0);
  mainMast.rotation.z = -0.055;
  const mainYard = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 4.2, 6), matMastWood);
  mainYard.rotation.x = Math.PI / 2;
  mainYard.position.set(7.65, 19.8, 0);
  const gaff = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.055, 3.6, 6), matMastWood);
  gaff.position.set(8.8, 17.9, 0);
  gaff.rotation.z = -0.78;
  root.add(mainMast, mainYard, gaff);

  const stayPts = [
    -12.9, 17.4, 0,  -20.8, 4.6, 0,
    -12.9, 17.4, 0,  -8.2, 11.6, 0,
    7.8, 23.2, 0,    -8.0, 11.6, 0,
    7.8, 23.2, 0,    19.4, 9.4, 0,
    7.6, 20.6, 0,    7.4, 9.4, 3.8,
    7.6, 20.6, 0,    7.4, 9.4, -3.8,
  ];
  const stayGeo = new THREE.BufferGeometry();
  stayGeo.setAttribute('position', new THREE.Float32BufferAttribute(stayPts, 3));
  const stayMat = patch(new THREE.LineBasicMaterial({ color: 0x3b444f, transparent: true, opacity: 0.6 }));
  root.add(new THREE.LineSegments(stayGeo, stayMat));

  // Subtle nocturnal stern Turkish flag
  const sternStaff = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, 3.0, 6), matMastWood);
  sternStaff.position.set(20.0, 10.5, 0);
  sternStaff.rotation.z = -0.32;
  const sFlagGeo = new THREE.PlaneGeometry(1.55, 1.0, 10, 4);
  sFlagGeo.translate(0.775, 0, 0);
  const sFlagBase = new Float32Array(sFlagGeo.attributes.position.array);
  const sFlagMat = patch(new THREE.MeshStandardMaterial({
    map: flagTex,
    roughness: 0.82,
    side: THREE.DoubleSide,
    color: new THREE.Color(0x9a8888),
    emissive: new THREE.Color(0x160405),
    emissiveIntensity: 0.12,
  }));
  const sternFlag = new THREE.Mesh(sFlagGeo, sFlagMat);
  sternFlag.position.set(20.3, 11.4, 0);
  root.add(sternStaff, sternFlag);

  // =========================================================================
  // 7. BALANCED LOCAL SHIP LIGHTS, NAVIGATION LAMPS & EXHAUST WISPS
  // =========================================================================
  const gangwayLight = new THREE.PointLight(0xffbc6e, 110, 28, 1.80);
  gangwayLight.position.set(-5.25, 5.1, 6.2);
  root.add(gangwayLight);

  const sternLight = new THREE.PointLight(0xffdcb0, 155, 36, 1.80);
  sternLight.position.set(14.6, 8.2, 6.6);
  root.add(sternLight);

  // Subtle moonlight/harbor fill along the white port hull + gentle bow lamp so the raked bow reads crisply!
  const hullFill = new THREE.PointLight(0xd2e0f0, 105, 46, 1.72);
  hullFill.position.set(-2.0, 7.2, 14.0);
  root.add(hullFill);

  const bowLamp = new THREE.PointLight(0xffd496, 48, 16, 1.75);
  bowLamp.position.set(-16.5, 5.4, 5.2);
  root.add(bowLamp);

  const makeNavSprite = (color, scale, pos) => {
    const m = new THREE.SpriteMaterial({
      map: glowTex,
      color: new THREE.Color(...color),
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      transparent: true,
      fog: false,
      toneMapped: false,
    });
    const sp = new THREE.Sprite(m);
    sp.position.set(...pos);
    sp.scale.set(scale, scale, 1);
    root.add(sp);
    return sp;
  };
  makeNavSprite([2.4, 2.0, 1.3], 1.5, [-12.9, 17.8, 0]);    // Forward masthead
  makeNavSprite([2.2, 1.8, 1.2], 1.6, [7.9, 23.8, 0]);      // Main masthead
  makeNavSprite([2.8, 0.30, 0.16], 1.25, [-9.4, 10.6, 4.4]); // Port red nav lamp
  makeNavSprite([0.22, 2.5, 0.48], 1.25, [-9.4, 10.6, -4.4]); // Starboard green
  makeNavSprite([1.8, 1.2, 0.55], 2.2, [-5.25, 5.2, 4.1]);   // Soft gangway porch light
  makeNavSprite([1.8, 1.5, 0.95], 1.8, [19.8, 8.4, 0]);      // Stern white light

  // Soft deterministic night exhaust wisps drifting aft from funnel
  const wispCount = 14;
  const wispGeo = new THREE.BufferGeometry();
  const wispPos = new Float32Array(wispCount * 3);
  const wispSeeds = [];
  for (let i = 0; i < wispCount; i++) {
    wispSeeds.push({ phase: i / wispCount, jitterZ: (rnd() - 0.5) * 0.9, jitterY: (rnd() - 0.5) * 0.5 });
  }
  wispGeo.setAttribute('position', new THREE.BufferAttribute(wispPos, 3));
  const wispMat = new THREE.PointsMaterial({
    map: glowTex,
    color: new THREE.Color(0.16, 0.21, 0.28),
    size: 4.8,
    transparent: true,
    opacity: 0.14,
    depthWrite: false,
    sizeAttenuation: true,
    fog: false,
    toneMapped: false,
  });
  const wisps = new THREE.Points(wispGeo, wispMat);
  root.add(wisps);

  function update(T, inWorld = true) {
    if (inWorld) {
      const st = ferryState(T);
      root.position.copy(st.pos);
      root.rotation.set(st.roll, st.yaw, st.pitch);
    } else {
      root.position.set(0, 0, 0);
      root.rotation.set(0, 0, 0);
    }

    const fp = sFlagGeo.attributes.position;
    for (let i = 0; i < fp.count; i++) {
      const bx = sFlagBase[i * 3];
      const by = sFlagBase[i * 3 + 1];
      const pin = Math.min(1, bx / 1.55);
      fp.setXYZ(i, bx, by, Math.sin(bx * 4.2 - T * 6.5) * 0.13 * pin * pin);
    }
    fp.needsUpdate = true;

    const wp = wispGeo.attributes.position;
    for (let i = 0; i < wispCount; i++) {
      const s = wispSeeds[i];
      const age = (T * 0.14 + s.phase) % 1.0;
      const wx = -1.1 + age * 14.5;
      const wy = 14.4 + Math.pow(age, 0.72) * 5.0 + Math.sin(T * 1.4 + i) * 0.22 + s.jitterY * age;
      const wz = s.jitterZ * age * 2.2 + Math.cos(T * 1.1 + i * 2.0) * 0.32 * age;
      wp.setXYZ(i, wx, wy, wz);
    }
    wp.needsUpdate = true;
  }

  return { group: root, update };
}
