// kizkulesi.js — Hero #1: Kız Kulesi (Maiden's Tower), rocky islet, Ottoman annex, miniature lighthouse & moored boats.
import * as THREE from 'three';
import { patch, mulberry } from './core.js';
import {
  createStoneMasonryTextures,
  createPlasterTextures,
  createTerracottaTextures,
  createLeadDomeTextures,
  createTurkishFlagTexture,
  createGlowSpriteTexture,
} from './textures.js';

export function createKizKulesi() {
  const root = new THREE.Group();
  root.name = 'KizKulesi';
  const rnd = mulberry(1453);

  const stoneTex = createStoneMasonryTextures();
  const plasterTex = createPlasterTextures();
  const roofTex = createTerracottaTextures();
  const domeTex = createLeadDomeTextures();
  const flagTex = createTurkishFlagTexture();
  const glowTex = createGlowSpriteTexture();

  // ---- Shared patched PBR materials (zero unpatched materials!) ----
  const matStone = patch(new THREE.MeshStandardMaterial({
    map: stoneTex.map,
    bumpMap: stoneTex.bumpMap,
    bumpScale: 0.24,
    roughnessMap: stoneTex.roughnessMap,
    roughness: 0.90,
    metalness: 0.03,
    color: new THREE.Color(0xb4b1a9), // authentic weathered pale grey Anatolian limestone
  }));

  const matDarkBand = patch(new THREE.MeshStandardMaterial({
    color: new THREE.Color(0x28292b),
    roughness: 0.78,
    metalness: 0.22,
  }));

  const matPlaster = patch(new THREE.MeshStandardMaterial({
    map: plasterTex.map,
    bumpMap: plasterTex.bumpMap,
    bumpScale: 0.08,
    roughness: 0.82,
    metalness: 0.02,
    color: new THREE.Color(0xefe6d6),
  }));

  const matWhiteTrim = patch(new THREE.MeshStandardMaterial({
    color: new THREE.Color(0xf6efe0),
    roughness: 0.65,
    metalness: 0.04,
  }));

  const matRoof = patch(new THREE.MeshStandardMaterial({
    map: roofTex.map,
    bumpMap: roofTex.bumpMap,
    bumpScale: 0.16,
    roughness: 0.78,
    metalness: 0.05,
    color: new THREE.Color(0x9a3d28),
  }));

  // Lead cupola dome with crisp silver moonlight sheen & authentic warm golden cornice uplight ring!
  const matLeadDome = patch(
    new THREE.MeshStandardMaterial({
      map: domeTex.map,
      bumpMap: domeTex.bumpMap,
      bumpScale: 0.18,
      roughness: 0.36,
      metalness: 0.54,
      envMapIntensity: 2.5,
      color: new THREE.Color(0xa6b4c4),
      emissive: new THREE.Color(0x161f2a),
      emissiveIntensity: 0.38,
    }),
    (shader) => {
      shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying float vDomeH;');
      shader.vertexShader = shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvDomeH = position.y;');
      shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vDomeH;');
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <lights_fragment_end>',
        `#include <lights_fragment_end>
         float _hs = max(reflectedLight.directSpecular.r, max(reflectedLight.directSpecular.g, reflectedLight.directSpecular.b));
         reflectedLight.directSpecular *= 1.0 / (1.0 + _hs / 3.0);
         float _nv = smoothstep(0.05, 0.30, abs(dot(normal, normalize(vViewPosition))));
         reflectedLight.directSpecular *= mix(0.32, 1.0, _nv);
         reflectedLight.indirectSpecular *= mix(0.45, 1.0, _nv);
         // Warm Ottoman cornice uplight grazing the lower bell of the lead cupola
         float _ring = exp(-max(vDomeH, 0.0) * 0.72);
         reflectedLight.directDiffuse += vec3(0.48, 0.34, 0.18) * _ring;`
      );
    }
  );

  const matRock = patch(new THREE.MeshStandardMaterial({
    color: new THREE.Color(0x212428),
    roughness: 0.92,
    metalness: 0.05,
  }));

  const matQuay = patch(new THREE.MeshStandardMaterial({
    map: stoneTex.map,
    bumpMap: stoneTex.bumpMap,
    bumpScale: 0.18,
    color: new THREE.Color(0x6c6860),
    roughness: 0.85,
    metalness: 0.05,
  }));

  const matGold = patch(new THREE.MeshStandardMaterial({
    color: new THREE.Color(0xc89b44),
    roughness: 0.44,
    metalness: 0.82,
    emissive: new THREE.Color(0x4a2e0a),
    emissiveIntensity: 0.45,
  }));

  const matRedTrim = patch(new THREE.MeshStandardMaterial({
    color: new THREE.Color(0x7c1f1c),
    roughness: 0.65,
    metalness: 0.08,
  }));

  // Emissive warm architectural window glow (balanced creamy amber, zero blown-out white)
  const matWinWarm = patch(new THREE.MeshStandardMaterial({
    color: new THREE.Color(0xffe6bc),
    emissive: new THREE.Color(1.0, 0.74, 0.40),
    emissiveIntensity: 1.45,
    roughness: 0.22,
    metalness: 0.1,
  }));

  // Upper octagonal gallery windows: dark reflective arched glass with subtle warm interior depth (matching photo!)
  const matUpperArchGlass = patch(new THREE.MeshStandardMaterial({
    color: new THREE.Color(0x1a1e26),
    emissive: new THREE.Color(0.55, 0.36, 0.16),
    emissiveIntensity: 0.45,
    roughness: 0.18,
    metalness: 0.42,
    envMapIntensity: 1.2,
  }));

  const matWinSoft = patch(new THREE.MeshStandardMaterial({
    color: new THREE.Color(0xffe2b4),
    emissive: new THREE.Color(1.0, 0.72, 0.36),
    emissiveIntensity: 0.92,
    roughness: 0.25,
    metalness: 0.1,
  }));

  const matDoorGlow = patch(new THREE.MeshStandardMaterial({
    color: new THREE.Color(0xffe8c2),
    emissive: new THREE.Color(1.0, 0.68, 0.32),
    emissiveIntensity: 1.85,
    roughness: 0.2,
  }));

  const matWinDark = patch(new THREE.MeshStandardMaterial({
    color: new THREE.Color(0x16191f),
    roughness: 0.25,
    metalness: 0.35,
  }));

  // =========================================================================
  // 1. ROCKY ISLET, QUAY WALLS & BREAKWATER BOULDERS
  // =========================================================================
  const quayShape = new THREE.Shape();
  quayShape.moveTo(-13.5, -6.5);
  quayShape.lineTo(24.5, -6.0);
  quayShape.lineTo(26.5, -1.0);
  quayShape.lineTo(25.0, 6.2);
  quayShape.lineTo(14.0, 8.2);
  quayShape.lineTo(-10.0, 8.0);
  quayShape.lineTo(-15.0, 3.5);
  quayShape.closePath();

  const quayGeo = new THREE.ExtrudeGeometry(quayShape, {
    depth: 2.4,
    bevelEnabled: true,
    bevelThickness: 0.22,
    bevelSize: 0.28,
    bevelSegments: 2,
  });
  quayGeo.rotateX(-Math.PI / 2);
  const quayMesh = new THREE.Mesh(quayGeo, matQuay);
  quayMesh.position.y = -0.5;
  quayMesh.receiveShadow = true;
  root.add(quayMesh);

  // Instanced smooth organic wet coastal boulders ringing the islet at waterline
  const rockGeo = new THREE.IcosahedronGeometry(1.0, 2);
  const rPos = rockGeo.attributes.position;
  for (let i = 0; i < rPos.count; i++) {
    const vx = rPos.getX(i), vy = rPos.getY(i), vz = rPos.getZ(i);
    const n = 0.84 + 0.22 * Math.sin(vx * 2.5 + vy * 1.9) * Math.cos(vz * 2.8);
    rPos.setXYZ(i, vx * n, vy * n * 0.56, vz * n);
  }
  rockGeo.computeVertexNormals();

  const rockCount = 78;
  const rockInst = new THREE.InstancedMesh(rockGeo, matRock, rockCount);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < rockCount; i++) {
    const ang = (i / rockCount) * Math.PI * 2 + (rnd() - 0.5) * 0.14;
    const rx = 5.5 + Math.cos(ang) * (22.5 + (rnd() - 0.5) * 4.0);
    const rz = 0.5 + Math.sin(ang) * (9.5 + (rnd() - 0.5) * 3.0);
    const s = 0.9 + rnd() * 2.1;
    dummy.position.set(rx, -0.15 + rnd() * 0.95, rz);
    dummy.rotation.set(rnd() * Math.PI, rnd() * Math.PI, rnd() * Math.PI);
    dummy.scale.set(s * (0.9 + rnd() * 0.5), s * (0.55 + rnd() * 0.45), s * (0.9 + rnd() * 0.5));
    dummy.updateMatrix();
    rockInst.setMatrixAt(i, dummy.matrix);
  }
  rockInst.instanceMatrix.needsUpdate = true;
  root.add(rockInst);

  // =========================================================================
  // 2. LOWER OTTOMAN WHITE ANNEX BUILDING & PROJECTING ENTRY PORTICO
  // =========================================================================
  const annexGroup = new THREE.Group();
  root.add(annexGroup);

  // Main white annex block wrapping around tower base and extending east (+X)
  const annexBody = new THREE.Mesh(new THREE.BoxGeometry(26.0, 5.8, 12.2), matPlaster);
  annexBody.position.set(8.2, 4.8, -0.2);
  annexBody.castShadow = true;
  annexBody.receiveShadow = true;
  annexGroup.add(annexBody);

  // Subtle plinth molding along annex base & top cornice
  const annexPlinth = new THREE.Mesh(new THREE.BoxGeometry(26.5, 0.9, 12.7), matStone);
  annexPlinth.position.set(8.2, 2.35, -0.2);
  annexGroup.add(annexPlinth);

  const annexEave = new THREE.Mesh(new THREE.BoxGeometry(27.2, 0.38, 13.4), matDarkBand);
  annexEave.position.set(8.2, 7.75, -0.2);
  annexGroup.add(annexEave);

  // Hipped pitched terracotta Ottoman roof over annex
  const roofGeo = new THREE.ConeGeometry(1.0, 1.0, 4);
  roofGeo.rotateY(Math.PI / 4);
  const annexRoof = new THREE.Mesh(roofGeo, matRoof);
  annexRoof.scale.set(19.6, 3.6, 9.8);
  annexRoof.position.set(8.2, 9.65, -0.2);
  annexGroup.add(annexRoof);

  // Secondary roof ridge beam for architectural crispness
  const roofRidge = new THREE.Mesh(new THREE.BoxGeometry(16.0, 0.35, 0.45), matRoof);
  roofRidge.position.set(8.2, 11.1, -0.2);
  annexGroup.add(roofRidge);

  // Small stone chimney on annex roof
  const chimney = new THREE.Mesh(new THREE.BoxGeometry(1.0, 2.4, 1.0), matPlaster);
  chimney.position.set(16.0, 10.2, -1.8);
  annexGroup.add(chimney);

  // Central Projecting Entry Portico facing camera (+Z, matching the iconic arched doorway in reference!)
  const porticoX = 9.4;
  const portico = new THREE.Mesh(new THREE.BoxGeometry(7.2, 5.9, 3.0), matPlaster);
  portico.position.set(porticoX, 4.85, 6.4);
  annexGroup.add(portico);

  // Triangular gable pediment over portico
  const pedShape = new THREE.Shape();
  pedShape.moveTo(-4.0, 0);
  pedShape.lineTo(4.0, 0);
  pedShape.lineTo(0, 2.6);
  pedShape.closePath();
  const pedGeo = new THREE.ExtrudeGeometry(pedShape, { depth: 3.6, bevelEnabled: false });
  const pediment = new THREE.Mesh(pedGeo, matPlaster);
  pediment.position.set(porticoX, 7.75, 4.7);
  annexGroup.add(pediment);

  // Gable roof slopes over portico
  const pRoofL = new THREE.Mesh(new THREE.BoxGeometry(4.8, 0.28, 4.1), matRoof);
  pRoofL.position.set(porticoX - 2.0, 9.15, 6.5);
  pRoofL.rotation.z = 0.58;
  const pRoofR = new THREE.Mesh(new THREE.BoxGeometry(4.8, 0.28, 4.1), matRoof);
  pRoofR.position.set(porticoX + 2.0, 9.15, 6.5);
  pRoofR.rotation.z = -0.58;
  annexGroup.add(pRoofL, pRoofR);

  // Ornate red-framed arched entrance doorway glowing warm amber
  const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(2.5, 3.7, 0.35), matRedTrim);
  doorFrame.position.set(porticoX, 3.85, 7.82);
  const doorArch = new THREE.Mesh(new THREE.CylinderGeometry(1.25, 1.25, 0.35, 16), matRedTrim);
  doorArch.rotation.x = Math.PI / 2;
  doorArch.position.set(porticoX, 5.65, 7.82);
  const doorPane = new THREE.Mesh(new THREE.BoxGeometry(1.85, 3.2, 0.22), matDoorGlow);
  doorPane.position.set(porticoX, 3.8, 7.90);
  const doorArchGlow = new THREE.Mesh(new THREE.CylinderGeometry(0.92, 0.92, 0.22, 16), matDoorGlow);
  doorArchGlow.rotation.x = Math.PI / 2;
  doorArchGlow.position.set(porticoX, 5.4, 7.90);
  annexGroup.add(doorFrame, doorArch, doorPane, doorArchGlow);

  // Warm illuminated rectangular windows across annex front facade (left & right of portico)
  const annexWinXs = [-1.8, 1.2, 4.1, 14.7, 17.6, 19.9];
  for (const wx of annexWinXs) {
    const frame = new THREE.Mesh(new THREE.BoxGeometry(1.55, 2.35, 0.28), matDarkBand);
    frame.position.set(wx, 4.7, 5.95);
    const pane = new THREE.Mesh(new THREE.BoxGeometry(1.22, 2.0, 0.16), matWinWarm);
    pane.position.set(wx, 4.7, 6.03);
    const mullV = new THREE.Mesh(new THREE.BoxGeometry(0.09, 2.05, 0.24), matWhiteTrim);
    mullV.position.set(wx, 4.7, 6.08);
    const mullH = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.09, 0.24), matWhiteTrim);
    mullH.position.set(wx, 4.85, 6.08);
    const lintel = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.24, 0.42), matWhiteTrim);
    lintel.position.set(wx, 5.98, 6.0);
    annexGroup.add(frame, pane, mullV, mullH, lintel);
  }
  // Small portico side windows & pediment medallion window
  for (const dx of [-2.4, 2.4]) {
    const sp = new THREE.Mesh(new THREE.BoxGeometry(0.85, 1.7, 0.18), matWinWarm);
    sp.position.set(porticoX + dx, 4.7, 7.9);
    annexGroup.add(sp);
  }
  const pedWin = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.2, 14), matWinWarm);
  pedWin.rotation.x = Math.PI / 2;
  pedWin.position.set(porticoX, 8.75, 8.3);
  annexGroup.add(pedWin);

  // Back & side annex windows (for orbiting camera shots!)
  for (const wx of [-2.0, 2.5, 7.0, 11.5, 16.0, 19.5]) {
    const bp = new THREE.Mesh(new THREE.BoxGeometry(1.3, 2.0, 0.18), matWinSoft);
    bp.position.set(wx, 4.7, -6.36);
    annexGroup.add(bp);
  }
  for (const wz of [-3.0, 0.0, 3.0]) {
    const ep = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.0, 1.3), matWinSoft);
    ep.position.set(21.25, 4.7, wz);
    annexGroup.add(ep);
  }

  // =========================================================================
  // 3. MINIATURE WHITE-AND-RED LIGHTHOUSE BEACON AT EAST TIP OF ISLAND (+X)
  // =========================================================================
  const lhGroup = new THREE.Group();
  lhGroup.position.set(23.6, 1.9, 1.2);
  root.add(lhGroup);

  const lhBase = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.45, 5.4, 12), matPlaster);
  lhBase.position.y = 2.7;
  const lhRedBand = new THREE.Mesh(new THREE.CylinderGeometry(1.18, 1.28, 1.4, 12), matRedTrim);
  lhRedBand.position.y = 3.2;
  const lhGallery = new THREE.Mesh(new THREE.CylinderGeometry(1.38, 1.15, 0.45, 12), matWhiteTrim);
  lhGallery.position.y = 5.55;
  const lhLantern = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.75, 1.35, 12), matWinWarm);
  lhLantern.position.y = 6.4;
  const lhCap = new THREE.Mesh(new THREE.ConeGeometry(0.95, 1.15, 12), matRedTrim);
  lhCap.position.y = 7.6;
  lhGroup.add(lhBase, lhRedBand, lhGallery, lhLantern, lhCap);

  // =========================================================================
  // 4. MAIN MEDIEVAL STONE TOWER SHAFT (CENTERED AT x=0, z=0)
  // =========================================================================
  // Battered lower stone foundation rising smoothly from the quay
  const baseShaft = new THREE.Mesh(new THREE.BoxGeometry(11.4, 6.2, 11.4), matStone);
  baseShaft.position.set(0, 5.0, 0);
  baseShaft.castShadow = true;
  baseShaft.receiveShadow = true;
  root.add(baseShaft);

  // Main upper square stone masonry tower body (y = 8.1 .. 23.2 m)
  const mainShaft = new THREE.Mesh(new THREE.BoxGeometry(10.6, 15.2, 10.6), matStone);
  mainShaft.position.set(0, 15.6, 0);
  mainShaft.castShadow = true;
  mainShaft.receiveShadow = true;
  root.add(mainShaft);

  // Iconic horizontal dark string courses & steel/stone cornice bands (exact visual cues in reference!)
  for (const by of [8.2, 12.6, 17.6, 22.8]) {
    const band = new THREE.Mesh(new THREE.BoxGeometry(11.05, 0.42, 11.05), matDarkBand);
    band.position.y = by;
    root.add(band);
  }
  // Subtle corner stone quoins / dark vertical framing ribs on the stone shaft
  for (const sx of [-5.28, 5.28]) {
    for (const sz of [-5.28, 5.28]) {
      const corner = new THREE.Mesh(new THREE.BoxGeometry(0.32, 14.8, 0.32), matDarkBand);
      corner.position.set(sx, 15.5, sz);
      root.add(corner);
    }
  }
  // Subtle recessed diagonal steel restoration bracing accents on shaft mid-bay (like the reference!)
  const braceGeo = new THREE.BoxGeometry(9.6, 0.22, 0.14);
  for (const side of [0, 1, 2, 3]) {
    const bg = new THREE.Group();
    bg.rotation.y = side * (Math.PI / 2);
    const b1 = new THREE.Mesh(braceGeo, matDarkBand);
    b1.position.set(0, 15.1, 5.33);
    b1.rotation.z = 0.48;
    const b2 = new THREE.Mesh(braceGeo, matDarkBand);
    b2.position.set(0, 15.1, 5.33);
    b2.rotation.z = -0.48;
    bg.add(b1, b2);
    root.add(bg);
  }

  // Deep-set arched medieval tower windows on all 4 sides
  for (let s = 0; s < 4; s++) {
    const wg = new THREE.Group();
    wg.rotation.y = s * (Math.PI / 2);
    for (const wy of [10.4, 15.2, 20.1]) {
      const recess = new THREE.Mesh(new THREE.BoxGeometry(1.5, 2.25, 0.25), matWinDark);
      recess.position.set(0, wy, 5.28);
      const glow = new THREE.Mesh(new THREE.BoxGeometry(1.05, 1.75, 0.12), wy === 20.1 ? matWinWarm : matWinSoft);
      glow.position.set(0, wy, 5.35);
      wg.add(recess, glow);
    }
    root.add(wg);
  }

  // =========================================================================
  // 5. PROJECTING OCTAGONAL WHITE GALLERY / BALCONY & CORBELS (y = 22.8 .. 30.2 m)
  // =========================================================================
  // Wide projecting gallery slab
  const galFloor = new THREE.Mesh(new THREE.CylinderGeometry(7.2, 6.2, 1.35, 8), matPlaster);
  galFloor.rotation.y = Math.PI / 8;
  galFloor.position.y = 23.6;
  root.add(galFloor);

  // 16 sleek stone corbel brackets tucked cleanly beneath the projecting octagonal gallery overhang
  const corbelGeo = new THREE.BoxGeometry(0.32, 1.15, 0.95);
  const corbelInst = new THREE.InstancedMesh(corbelGeo, matStone, 16);
  for (let i = 0; i < 16; i++) {
    const ang = (i / 16) * Math.PI * 2;
    dummy.position.set(Math.sin(ang) * 5.25, 22.65, Math.cos(ang) * 5.25);
    dummy.rotation.set(-0.28, ang, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    corbelInst.setMatrixAt(i, dummy.matrix);
  }
  corbelInst.instanceMatrix.needsUpdate = true;
  root.add(corbelInst);

  // Balcony balustrade: top handrail ring + 32 instanced vertical balusters
  const railRing = new THREE.Mesh(new THREE.TorusGeometry(6.95, 0.14, 8, 8), matWhiteTrim);
  railRing.rotation.x = Math.PI / 2;
  railRing.rotation.z = Math.PI / 8;
  railRing.position.y = 25.55;
  root.add(railRing);

  const railMid = new THREE.Mesh(new THREE.TorusGeometry(6.95, 0.10, 6, 8), matWhiteTrim);
  railMid.rotation.x = Math.PI / 2;
  railMid.rotation.z = Math.PI / 8;
  railMid.position.y = 24.45;
  root.add(railMid);

  const balGeo = new THREE.CylinderGeometry(0.08, 0.10, 1.25, 6);
  const balInst = new THREE.InstancedMesh(balGeo, matWhiteTrim, 32);
  for (let i = 0; i < 32; i++) {
    const seg = Math.floor(i / 4);
    const frac = (i % 4) / 4;
    const a0 = (seg / 8) * Math.PI * 2 + Math.PI / 8;
    const a1 = ((seg + 1) / 8) * Math.PI * 2 + Math.PI / 8;
    const r = 6.85;
    const bx = THREE.MathUtils.lerp(Math.cos(a0) * r, Math.cos(a1) * r, frac);
    const bz = THREE.MathUtils.lerp(Math.sin(a0) * r, Math.sin(a1) * r, frac);
    dummy.position.set(bx, 24.92, bz);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    balInst.setMatrixAt(i, dummy.matrix);
  }
  balInst.instanceMatrix.needsUpdate = true;
  root.add(balInst);

  // Upper Octagonal White Lantern Drum (y = 24.2 .. 30.2 m) with glowing arched windows!
  const drum = new THREE.Mesh(new THREE.CylinderGeometry(4.85, 5.15, 6.0, 8), matPlaster);
  drum.rotation.y = Math.PI / 8;
  drum.position.y = 27.2;
  root.add(drum);

  // Decorative cornice & upper gallery overhang below dome
  const drumCornice = new THREE.Mesh(new THREE.CylinderGeometry(5.55, 5.05, 0.72, 8), matWhiteTrim);
  drumCornice.rotation.y = Math.PI / 8;
  drumCornice.position.y = 30.35;
  root.add(drumCornice);

  // 8 arched gallery windows around the upper drum (dark reflective glass arches framed by warmly lit cream pilasters!)
  for (let i = 0; i < 8; i++) {
    const ang = (i / 8) * Math.PI * 2;
    const fg = new THREE.Group();
    fg.rotation.y = ang;

    const wFrame = new THREE.Mesh(new THREE.BoxGeometry(2.15, 3.4, 0.25), matDarkBand);
    wFrame.position.set(0, 27.2, 4.72);
    const wGlow = new THREE.Mesh(new THREE.BoxGeometry(1.65, 2.85, 0.14), matUpperArchGlass);
    wGlow.position.set(0, 27.15, 4.80);
    const wArch = new THREE.Mesh(new THREE.CylinderGeometry(0.82, 0.82, 0.14, 12), matUpperArchGlass);
    wArch.rotation.x = Math.PI / 2;
    wArch.position.set(0, 28.55, 4.80);
    // Pilaster column between faces
    const pil = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.26, 5.8, 8), matWhiteTrim);
    pil.position.set(1.92, 27.2, 4.65);

    fg.add(wFrame, wGlow, wArch, pil);
    root.add(fg);
  }

  // =========================================================================
  // 6. RIBBED LEAD BELL/ONION CUPOLA DOME, LANTERN FINIAL & FLAGPOLE SPIRE
  // =========================================================================
  const domePts = [
    new THREE.Vector2(5.10, 0.0),
    new THREE.Vector2(5.28, 0.55),
    new THREE.Vector2(5.05, 1.55),
    new THREE.Vector2(4.42, 2.80),
    new THREE.Vector2(3.40, 4.05),
    new THREE.Vector2(2.35, 5.15),
    new THREE.Vector2(1.75, 5.95),
    new THREE.Vector2(1.62, 6.45),
  ];
  const domeGeo = new THREE.LatheGeometry(domePts, 24);
  const domeMesh = new THREE.Mesh(domeGeo, matLeadDome);
  domeMesh.position.y = 30.65;
  root.add(domeMesh);

  // Small arched dormer accent lights at base of dome
  for (let i = 0; i < 4; i++) {
    const ang = i * (Math.PI / 2);
    const dg = new THREE.Group();
    dg.rotation.y = ang;
    const dorm = new THREE.Mesh(new THREE.BoxGeometry(1.0, 1.15, 0.7), matWhiteTrim);
    dorm.position.set(0, 31.35, 4.85);
    const dPane = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.72, 0.15), matWinWarm);
    dPane.position.set(0, 31.35, 5.18);
    dg.add(dorm, dPane);
    root.add(dg);
  }

  // Illuminated golden cupola lantern finial (y = 37.1 .. 40.3 m)
  const finBase = new THREE.Mesh(new THREE.CylinderGeometry(1.95, 1.75, 0.55, 12), matWhiteTrim);
  finBase.position.y = 37.25;
  const finGlow = new THREE.Mesh(new THREE.CylinderGeometry(1.18, 1.18, 1.95, 12), matWinWarm);
  finGlow.position.y = 38.45;
  const finRoof = new THREE.Mesh(new THREE.ConeGeometry(1.65, 1.55, 12), matLeadDome);
  finRoof.position.y = 40.15;
  const finOrb = new THREE.Mesh(new THREE.SphereGeometry(0.38, 12, 10), matGold);
  finOrb.position.y = 41.15;
  root.add(finBase, finGlow, finRoof, finOrb);

  // Tall tapered flagpole spire rising dramatically into the night sky (y = 41.2 .. 55.2 m)
  const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.24, 14.2, 10), matGold);
  spire.position.y = 48.3;
  root.add(spire);

  // Subtle nocturnal Turkish Flag fluttering deterministically with T (authentic scale & muted night cloth!)
  const flagGeo = new THREE.PlaneGeometry(2.35, 1.45, 14, 5);
  flagGeo.translate(1.175, 0, 0);
  const flagBasePos = new Float32Array(flagGeo.attributes.position.array);
  const matFlag = patch(new THREE.MeshStandardMaterial({
    map: flagTex,
    roughness: 0.82,
    metalness: 0.02,
    side: THREE.DoubleSide,
    color: new THREE.Color(0x9a8888),
    emissive: new THREE.Color(0x180405),
    emissiveIntensity: 0.12,
  }));
  const flagMesh = new THREE.Mesh(flagGeo, matFlag);
  flagMesh.position.set(0.10, 47.6, 0);
  flagMesh.rotation.y = Math.PI * 0.92;
  root.add(flagMesh);

  // =========================================================================
  // 7. PIER & TWO MOORED BOATS ON WEST SIDE OF ISLAND (-X)
  // =========================================================================
  const matWoodDark = patch(new THREE.MeshStandardMaterial({
    color: new THREE.Color(0x241d18),
    roughness: 0.84,
    metalness: 0.08,
  }));

  const pier = new THREE.Mesh(new THREE.BoxGeometry(10.5, 0.45, 3.6), matWoodDark);
  pier.position.set(-14.2, 1.25, 3.2);
  root.add(pier);

  const mooredBoats = [];
  function makeMooredBoat(x, z, len, yaw) {
    const g = new THREE.Group();
    g.position.set(x, 0.35, z);
    g.rotation.y = yaw;
    const hull = new THREE.Mesh(new THREE.BoxGeometry(len, 1.6, len * 0.32), matWoodDark);
    hull.position.y = 0.4;
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(len * 0.62, 1.45, len * 0.25), matPlaster);
    cabin.position.set(-len * 0.04, 1.85, 0);
    const cRoof = new THREE.Mesh(new THREE.BoxGeometry(len * 0.68, 0.22, len * 0.28), matDarkBand);
    cRoof.position.set(-len * 0.04, 2.62, 0);
    const win = new THREE.Mesh(new THREE.BoxGeometry(len * 0.48, 0.62, len * 0.265), matWinSoft);
    win.position.set(-len * 0.04, 1.92, 0);
    g.add(hull, cabin, cRoof, win);
    root.add(g);
    mooredBoats.push({ group: g, baseY: 0.35, phase: x * 0.3 });
  }
  makeMooredBoat(-11.5, 6.2, 12.8, 0.06);
  makeMooredBoat(-27.5, 5.2, 9.6, -0.35);

  // =========================================================================
  // 8. WARM ARCHITECTURAL UPLIGHTING & SUBTLE LAMP CORES
  // =========================================================================
  // Physically tuned warm architectural floodlights (creamy warm tungsten matching reference RGB 126,119,106!)
  const lightAnnex = new THREE.PointLight(0xffd296, 380, 66, 1.72);
  lightAnnex.position.set(9.0, 5.2, 14.5);
  root.add(lightAnnex);

  const lightShaft = new THREE.PointLight(0xffe6c8, 490, 76, 1.70);
  lightShaft.position.set(-1.5, 16.0, 14.5);
  root.add(lightShaft);

  const lightGallery = new THREE.PointLight(0xffddb0, 310, 52, 1.72);
  lightGallery.position.set(0.0, 29.0, 12.0);
  root.add(lightGallery);

  // Back fill floodlight for orbiting camera shots
  const lightBack = new THREE.PointLight(0xffc074, 240, 52, 1.8);
  lightBack.position.set(4.0, 10.0, -14.0);
  root.add(lightBack);

  // Compact warm floodlight halo sprites (fog: false so clean additive glow)
  const spriteMatWarm = new THREE.SpriteMaterial({
    map: glowTex,
    color: new THREE.Color(1.85, 1.35, 0.78),
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    transparent: true,
    opacity: 0.65,
    fog: false,
    toneMapped: false,
  });

  const fixturePositions = [
    [-2.5, 2.7, 6.4], [3.5, 2.7, 6.4], [9.4, 6.2, 8.2], [15.5, 2.7, 6.4], [20.5, 2.7, 6.4],
    [0.0, 23.4, 6.8], [-4.8, 23.4, 4.8], [4.8, 23.4, 4.8],
  ];
  for (const [fx, fy, fz] of fixturePositions) {
    const sp = new THREE.Sprite(spriteMatWarm);
    sp.position.set(fx, fy, fz);
    sp.scale.set(2.4, 2.4, 1);
    root.add(sp);
  }

  // Breathing lighthouse beacon sprite at east island tip
  const beaconMat = new THREE.SpriteMaterial({
    map: glowTex,
    color: new THREE.Color(2.4, 2.0, 1.4),
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    transparent: true,
    opacity: 0.85,
    fog: false,
    toneMapped: false,
  });
  const beaconSprite = new THREE.Sprite(beaconMat);
  beaconSprite.position.set(23.6, 8.35, 1.2);
  beaconSprite.scale.set(3.2, 3.2, 1);
  root.add(beaconSprite);

  // Subtle red maritime warning tip at spire top
  const spireTipMat = new THREE.SpriteMaterial({
    map: glowTex,
    color: new THREE.Color(2.4, 0.32, 0.16),
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    transparent: true,
    opacity: 0.85,
    fog: false,
    toneMapped: false,
  });
  const spireTip = new THREE.Sprite(spireTipMat);
  spireTip.position.set(0, 55.4, 0);
  spireTip.scale.set(1.2, 1.2, 1);
  root.add(spireTip);

  // Deterministic animation update as a pure function of T
  function update(T) {
    const pos = flagGeo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const bx = flagBasePos[i * 3];
      const by = flagBasePos[i * 3 + 1];
      const pin = Math.min(1, bx / 2.35);
      const wave =
        Math.sin(bx * 3.4 - T * 5.2) * 0.22 * pin * pin +
        Math.sin(bx * 6.5 - T * 8.4 + by * 1.4) * 0.06 * pin;
      pos.setXYZ(i, bx, by + Math.sin(bx * 2.1 - T * 3.1) * 0.04 * pin, wave);
    }
    pos.needsUpdate = true;

    // Gentle wave bobbing on moored boats
    for (const b of mooredBoats) {
      b.group.position.y = b.baseY + Math.sin(T * 1.4 + b.phase) * 0.08;
      b.group.rotation.z = Math.sin(T * 1.1 + b.phase) * 0.018;
      b.group.rotation.x = Math.cos(T * 1.3 + b.phase) * 0.014;
    }

    // Slow maritime breathing beacon (never hard jarring blinks)
    const pulse = 0.55 + 0.45 * Math.pow(0.5 + 0.5 * Math.sin(T * 1.45), 2.0);
    beaconMat.opacity = 0.55 + 0.45 * pulse;
    const bs = 3.2 + 2.2 * pulse;
    beaconSprite.scale.set(bs, bs, 1);

    const tipPulse = 0.6 + 0.4 * (0.5 + 0.5 * Math.sin(T * 2.1 + 1.2));
    spireTipMat.opacity = tipPulse;
  }

  return { group: root, update };
}
