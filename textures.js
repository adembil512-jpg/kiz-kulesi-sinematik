// textures.js — Deterministic high-detail procedural PBR textures for Kız Kulesi, Şehir Hatları Ferry & Salacak pier.
import * as THREE from 'three';
import { mulberry } from './core.js';

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')];
}

function toTex(canvas, { srgb = true, repeat = [1, 1], aniso = 8 } = {}) {
  const t = new THREE.CanvasTexture(canvas);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(repeat[0], repeat[1]);
  t.anisotropy = aniso;
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.magFilter = THREE.LinearFilter;
  t.generateMipmaps = true;
  t.needsUpdate = true;
  return t;
}

// 1. Weathered Anatolian Limestone Masonry (Kız Kulesi main medieval shaft)
export function createStoneMasonryTextures() {
  const W = 512, H = 512;
  const [cCol, gCol] = makeCanvas(W, H);
  const [cBmp, gBmp] = makeCanvas(W, H);
  const [cRgh, gRgh] = makeCanvas(W, H);
  const rnd = mulberry(4211);

  // Mortar base
  gCol.fillStyle = '#3b3935';
  gCol.fillRect(0, 0, W, H);
  gBmp.fillStyle = '#202020';
  gBmp.fillRect(0, 0, W, H);
  gRgh.fillStyle = '#e8e8e8';
  gRgh.fillRect(0, 0, W, H);

  const rows = 14;
  const rowH = H / rows;
  for (let r = 0; r < rows; r++) {
    const y = r * rowH;
    const cols = 6 + (r % 2);
    const offset = (r % 2) * (W / cols * 0.5);
    for (let i = -1; i <= cols; i++) {
      const bw = W / cols;
      const x = i * bw + offset;
      const jitter = (rnd() - 0.5) * 4;
      const pad = 2.5;
      const shade = 118 + Math.floor((rnd() - 0.5) * 44);
      const warm = Math.floor((rnd() - 0.35) * 14);
      const rC = Math.min(255, Math.max(40, shade + warm));
      const gC = Math.min(255, Math.max(40, shade + Math.floor(warm * 0.6)));
      const bC = Math.min(255, Math.max(40, shade - Math.floor(warm * 0.5)));

      gCol.fillStyle = `rgb(${rC},${gC},${bC})`;
      gCol.fillRect(x + pad + jitter * 0.3, y + pad, bw - pad * 2, rowH - pad * 2);

      // Stone surface micro-variation
      for (let s = 0; s < 14; s++) {
        const sx = x + pad + rnd() * (bw - pad * 2);
        const sy = y + pad + rnd() * (rowH - pad * 2);
        const sw = 3 + rnd() * 14;
        const sh = 2 + rnd() * 8;
        const alpha = 0.06 + rnd() * 0.1;
        gCol.fillStyle = rnd() > 0.5 ? `rgba(255,248,232,${alpha})` : `rgba(30,28,24,${alpha})`;
        gCol.fillRect(sx, sy, sw, sh);
      }

      const bh = 165 + Math.floor((rnd() - 0.5) * 55);
      gBmp.fillStyle = `rgb(${bh},${bh},${bh})`;
      gBmp.fillRect(x + pad + jitter * 0.3, y + pad, bw - pad * 2, rowH - pad * 2);

      const rg = 198 + Math.floor((rnd() - 0.5) * 35);
      gRgh.fillStyle = `rgb(${rg},${rg},${rg})`;
      gRgh.fillRect(x + pad + jitter * 0.3, y + pad, bw - pad * 2, rowH - pad * 2);
    }
  }

  // Vertical rain-wash & sea-spray soot streaks
  for (let i = 0; i < 48; i++) {
    const sx = rnd() * W;
    const sw = 4 + rnd() * 18;
    const grad = gCol.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, 'rgba(20,22,20,0.22)');
    grad.addColorStop(0.35 + rnd() * 0.4, 'rgba(20,22,20,0.04)');
    grad.addColorStop(1, 'rgba(20,22,20,0.15)');
    gCol.fillStyle = grad;
    gCol.fillRect(sx, 0, sw, H);
  }

  return {
    map: toTex(cCol, { srgb: true, repeat: [2, 2.2] }),
    bumpMap: toTex(cBmp, { srgb: false, repeat: [2, 2.2] }),
    roughnessMap: toTex(cRgh, { srgb: false, repeat: [2, 2.2] }),
  };
}

// 2. Plastered White Ottoman Facade with subtle weathering & damp lower edge
export function createPlasterTextures() {
  const W = 512, H = 512;
  const [cCol, gCol] = makeCanvas(W, H);
  const [cBmp, gBmp] = makeCanvas(W, H);
  const rnd = mulberry(7103);

  gCol.fillStyle = '#ddd6c8';
  gCol.fillRect(0, 0, W, H);
  gBmp.fillStyle = '#808080';
  gBmp.fillRect(0, 0, W, H);

  for (let i = 0; i < 700; i++) {
    const x = rnd() * W, y = rnd() * H;
    const rad = 6 + rnd() * 28;
    const warm = rnd() > 0.5;
    gCol.fillStyle = warm ? 'rgba(248,240,226,0.06)' : 'rgba(110,102,88,0.05)';
    gCol.beginPath();
    gCol.arc(x, y, rad, 0, Math.PI * 2);
    gCol.fill();

    const bv = 115 + Math.floor(rnd() * 26);
    gBmp.fillStyle = `rgba(${bv},${bv},${bv},0.16)`;
    gBmp.fillRect(x, y, rad * 0.7, rad * 0.5);
  }

  // Subtle vertical grime streaks near top & damp stone base
  const topGrad = gCol.createLinearGradient(0, 0, 0, H);
  topGrad.addColorStop(0, 'rgba(42,36,28,0.22)');
  topGrad.addColorStop(0.14, 'rgba(42,36,28,0.0)');
  topGrad.addColorStop(0.84, 'rgba(42,38,32,0.0)');
  topGrad.addColorStop(1, 'rgba(38,34,26,0.28)');
  gCol.fillStyle = topGrad;
  gCol.fillRect(0, 0, W, H);

  return {
    map: toTex(cCol, { srgb: true, repeat: [1, 1] }),
    bumpMap: toTex(cBmp, { srgb: false, repeat: [1, 1] }),
  };
}

// 3. Ottoman Terracotta Roof Tiles (Alaturka kiremit)
export function createTerracottaTextures() {
  const W = 512, H = 512;
  const [cCol, gCol] = makeCanvas(W, H);
  const [cBmp, gBmp] = makeCanvas(W, H);
  const rnd = mulberry(9911);

  gCol.fillStyle = '#4f2014';
  gCol.fillRect(0, 0, W, H);
  gBmp.fillStyle = '#282828';
  gBmp.fillRect(0, 0, W, H);

  const cols = 16, rows = 14;
  const cw = W / cols, rh = H / rows;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const x = c * cw, y = r * rh;
      const v = (rnd() - 0.5) * 28;
      const rr = Math.min(220, Math.max(60, 128 + v));
      const gg = Math.min(140, Math.max(25, 52 + v * 0.45));
      const bb = Math.min(90, Math.max(18, 34 + v * 0.3));
      const g = gCol.createLinearGradient(x, y, x + cw, y);
      g.addColorStop(0, `rgb(${rr * 0.55 | 0},${gg * 0.55 | 0},${bb * 0.55 | 0})`);
      g.addColorStop(0.45, `rgb(${rr | 0},${gg | 0},${bb | 0})`);
      g.addColorStop(0.75, `rgb(${rr * 0.85 | 0},${gg * 0.85 | 0},${bb * 0.85 | 0})`);
      g.addColorStop(1, `rgb(${rr * 0.45 | 0},${gg * 0.45 | 0},${bb * 0.45 | 0})`);
      gCol.fillStyle = g;
      gCol.fillRect(x + 1, y + 1, cw - 1.5, rh - 1.5);

      const bg = gBmp.createLinearGradient(x, y, x + cw, y);
      bg.addColorStop(0, '#303030');
      bg.addColorStop(0.5, '#e0e0e0');
      bg.addColorStop(1, '#303030');
      gBmp.fillStyle = bg;
      gBmp.fillRect(x + 1, y + 1, cw - 1.5, rh - 2);
    }
  }

  return {
    map: toTex(cCol, { srgb: true, repeat: [3, 2] }),
    bumpMap: toTex(cBmp, { srgb: false, repeat: [3, 2] }),
  };
}

// 4. Ribbed Lead Cupola Metal Texture (Kız Kulesi dome)
export function createLeadDomeTextures() {
  const W = 512, H = 512;
  const [cCol, gCol] = makeCanvas(W, H);
  const [cBmp, gBmp] = makeCanvas(W, H);
  const rnd = mulberry(5521);

  gCol.fillStyle = '#383f47';
  gCol.fillRect(0, 0, W, H);
  gBmp.fillStyle = '#707070';
  gBmp.fillRect(0, 0, W, H);

  const panels = 16;
  const pw = W / panels;
  for (let i = 0; i < panels; i++) {
    const x = i * pw;
    const tone = 52 + Math.floor((rnd() - 0.5) * 14);
    gCol.fillStyle = `rgb(${tone},${tone + 6},${tone + 12})`;
    gCol.fillRect(x + 2, 0, pw - 4, H);
    // Raised lead seam rib
    gCol.fillStyle = '#20262c';
    gCol.fillRect(x, 0, 3, H);
    gBmp.fillStyle = '#f0f0f0';
    gBmp.fillRect(x, 0, 3, H);
  }
  // Subtle patina variation
  for (let i = 0; i < 200; i++) {
    gCol.fillStyle = rnd() > 0.5 ? 'rgba(130,150,165,0.05)' : 'rgba(15,20,25,0.08)';
    gCol.fillRect(rnd() * W, rnd() * H, 6 + rnd() * 25, 10 + rnd() * 60);
  }

  return {
    map: toTex(cCol, { srgb: true, repeat: [1, 1] }),
    bumpMap: toTex(cBmp, { srgb: false, repeat: [1, 1] }),
  };
}

// 5. Turkish Flag Canvas Texture
export function createTurkishFlagTexture() {
  const W = 256, H = 170;
  const [c, g] = makeCanvas(W, H);
  g.fillStyle = '#b9121b';
  g.fillRect(0, 0, W, H);

  // Subtle fabric weave
  g.fillStyle = 'rgba(0,0,0,0.06)';
  for (let y = 0; y < H; y += 3) g.fillRect(0, y, W, 1);

  // Crescent
  g.fillStyle = '#f2ede4';
  g.beginPath();
  g.arc(W * 0.36, H * 0.5, H * 0.25, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = '#b9121b';
  g.beginPath();
  g.arc(W * 0.405, H * 0.5, H * 0.20, 0, Math.PI * 2);
  g.fill();

  // 5-pointed star
  g.fillStyle = '#f2ede4';
  const cx = W * 0.555, cy = H * 0.5, rOut = H * 0.125, rIn = rOut * 0.39;
  g.beginPath();
  for (let i = 0; i < 10; i++) {
    const ang = -Math.PI + (i * Math.PI) / 5;
    const rad = i % 2 === 0 ? rOut : rIn;
    const px = cx + Math.cos(ang) * rad;
    const py = cy + Math.sin(ang) * rad;
    if (i === 0) g.moveTo(px, py); else g.lineTo(px, py);
  }
  g.closePath();
  g.fill();

  const t = toTex(c, { srgb: true, repeat: [1, 1] });
  t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
  return t;
}

// 6. Warm Glowing Ferry Cabin Window Strip Texture (rich multi-pane interior depth)
export function createFerryWindowStripTexture(windowCount = 14, seed = 313) {
  const W = 1024, H = 128;
  const [cCol, gCol] = makeCanvas(W, H);
  const [cEmi, gEmi] = makeCanvas(W, H);
  const rnd = mulberry(seed);

  // Painted white hull surrounds
  gCol.fillStyle = '#c8c3b6';
  gCol.fillRect(0, 0, W, H);
  gEmi.fillStyle = '#000000';
  gEmi.fillRect(0, 0, W, H);

  const step = W / windowCount;
  for (let i = 0; i < windowCount; i++) {
    const x = i * step + step * 0.12;
    const w = step * 0.76;
    const y = H * 0.16;
    const h = H * 0.68;

    // Dark recessed steel window frame
    gCol.fillStyle = '#1f2226';
    gCol.fillRect(x - 3, y - 3, w + 6, h + 6);

    const lit = rnd() > 0.08;
    const warmth = 0.78 + rnd() * 0.35;
    if (lit) {
      // Warm tungsten-cream interior glow gradient (realistic ship saloon lighting, not neon orange)
      const grad = gEmi.createLinearGradient(x, y, x, y + h);
      const r1 = Math.min(255, Math.floor(255 * warmth));
      const g1 = Math.min(255, Math.floor(224 * warmth));
      const b1 = Math.min(255, Math.floor(156 * warmth));
      grad.addColorStop(0.0, `rgb(${r1},${g1},${b1})`);
      grad.addColorStop(0.45, `rgb(${Math.floor(r1 * 0.86)},${Math.floor(g1 * 0.80)},${Math.floor(b1 * 0.64)})`);
      grad.addColorStop(1.0, `rgb(${Math.floor(r1 * 0.36)},${Math.floor(g1 * 0.28)},${Math.floor(b1 * 0.20)})`);

      gEmi.fillStyle = grad;
      gEmi.fillRect(x, y, w, h);
      gCol.fillStyle = grad;
      gCol.fillRect(x, y, w, h);

      // Silhouetted cabin mullions / passenger head hints for photographic realism
      if (rnd() > 0.45) {
        gEmi.fillStyle = 'rgba(28,16,8,0.68)';
        const px = x + w * (0.2 + rnd() * 0.55);
        gEmi.beginPath();
        gEmi.arc(px, y + h * 0.58, h * 0.14, 0, Math.PI * 2);
        gEmi.fill();
        gEmi.fillRect(px - h * 0.16, y + h * 0.70, h * 0.32, h * 0.30);
      }

      // Vertical brass/wood window sash bar
      gEmi.fillStyle = '#1a1510';
      gEmi.fillRect(x + w * 0.48, y, 3, h);
      gCol.fillStyle = '#1a1510';
      gCol.fillRect(x + w * 0.48, y, 3, h);
    } else {
      gCol.fillStyle = '#161b22';
      gCol.fillRect(x, y, w, h);
    }
  }

  return {
    map: toTex(cCol, { srgb: true, repeat: [1, 1] }),
    emissiveMap: toTex(cEmi, { srgb: true, repeat: [1, 1] }),
  };
}

// 7. Şehir Hatları Iconic Yellow-and-Black Funnel Texture with Dark Anchor Emblem
export function createFunnelTexture() {
  const W = 512, H = 512;
  const [c, g] = makeCanvas(W, H);

  // Classic Şehir Hatları warm ochre yellow body
  g.fillStyle = '#d49a2a';
  g.fillRect(0, 0, W, H);

  // Top black funnel cap band
  g.fillStyle = '#16181c';
  g.fillRect(0, 0, W, H * 0.30);
  // Thin white separation stripe
  g.fillStyle = '#e8e2d4';
  g.fillRect(0, H * 0.30, W, H * 0.032);

  // Subtle soot weathering below black cap
  const soot = g.createLinearGradient(0, H * 0.33, 0, H * 0.65);
  soot.addColorStop(0, 'rgba(18,16,14,0.34)');
  soot.addColorStop(1, 'rgba(18,16,14,0.0)');
  g.fillStyle = soot;
  g.fillRect(0, H * 0.33, W, H * 0.32);

  // Draw maritime anchor emblem on both port & starboard faces (u = 0.25 and u = 0.75)
  for (const cx of [W * 0.25, W * 0.75]) {
    const cy = H * 0.60;
    g.save();
    g.translate(cx, cy);
    g.strokeStyle = '#1b1d22';
    g.fillStyle = '#1b1d22';
    g.lineWidth = 10;
    g.lineCap = 'round';
    // Ring
    g.beginPath();
    g.arc(0, -46, 12, 0, Math.PI * 2);
    g.stroke();
    // Vertical shank
    g.beginPath();
    g.moveTo(0, -34);
    g.lineTo(0, 44);
    g.stroke();
    // Cross stock
    g.beginPath();
    g.moveTo(-26, -18);
    g.lineTo(26, -18);
    g.stroke();
    // Curved flukes
    g.beginPath();
    g.arc(0, 12, 34, 0.22 * Math.PI, 0.78 * Math.PI);
    g.stroke();
    g.restore();
  }

  return toTex(c, { srgb: true, repeat: [1, 1] });
}

// 8. Wet Salacak Waterfront Stone Paving Texture (Foreground Embankment)
export function createPromenadeTextures() {
  const W = 512, H = 512;
  const [cCol, gCol] = makeCanvas(W, H);
  const [cBmp, gBmp] = makeCanvas(W, H);
  const [cRgh, gRgh] = makeCanvas(W, H);
  const rnd = mulberry(8827);

  gCol.fillStyle = '#1e1d1b';
  gCol.fillRect(0, 0, W, H);
  gBmp.fillStyle = '#1a1a1a';
  gBmp.fillRect(0, 0, W, H);
  gRgh.fillStyle = '#f0f0f0';
  gRgh.fillRect(0, 0, W, H);

  const cols = 6, rows = 8;
  const cw = W / cols, rh = H / rows;
  for (let r = 0; r < rows; r++) {
    const off = (r % 2) * cw * 0.5;
    for (let c = -1; c <= cols; c++) {
      const x = c * cw + off;
      const y = r * rh;
      const base = 62 + Math.floor((rnd() - 0.5) * 26);
      const warm = Math.floor((rnd() - 0.3) * 10);
      gCol.fillStyle = `rgb(${base + warm},${base + Math.floor(warm * 0.6)},${base - Math.floor(warm * 0.4)})`;
      gCol.fillRect(x + 2, y + 2, cw - 4, rh - 4);

      const bv = 155 + Math.floor((rnd() - 0.5) * 45);
      gBmp.fillStyle = `rgb(${bv},${bv},${bv})`;
      gBmp.fillRect(x + 2, y + 2, cw - 4, rh - 4);

      // Wet sheen patches (low roughness puddles on stone slabs!)
      const wet = rnd() < 0.42;
      const rv = wet ? 45 + Math.floor(rnd() * 50) : 145 + Math.floor(rnd() * 65);
      gRgh.fillStyle = `rgb(${rv},${rv},${rv})`;
      gRgh.fillRect(x + 2, y + 2, cw - 4, rh - 4);
    }
  }

  // Broad wet sea-spray reflection streaks
  for (let i = 0; i < 30; i++) {
    const rx = rnd() * W, ry = rnd() * H;
    const rad = 22 + rnd() * 55;
    const grad = gRgh.createRadialGradient(rx, ry, 4, rx, ry, rad);
    grad.addColorStop(0, 'rgba(28,28,28,0.65)');
    grad.addColorStop(1, 'rgba(28,28,28,0.0)');
    gRgh.fillStyle = grad;
    gRgh.beginPath();
    gRgh.arc(rx, ry, rad, 0, Math.PI * 2);
    gRgh.fill();
  }

  return {
    map: toTex(cCol, { srgb: true, repeat: [7, 4] }),
    bumpMap: toTex(cBmp, { srgb: false, repeat: [7, 4] }),
    roughnessMap: toTex(cRgh, { srgb: false, repeat: [7, 4] }),
  };
}

// 9. Soft radial glow sprite texture (for architectural floodlight cores, beacons & distant lamps)
export function createGlowSpriteTexture() {
  const S = 128;
  const [c, g] = makeCanvas(S, S);
  const grad = g.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2);
  grad.addColorStop(0.0, 'rgba(255,255,255,1.0)');
  grad.addColorStop(0.14, 'rgba(255,244,220,0.85)');
  grad.addColorStop(0.38, 'rgba(255,200,130,0.28)');
  grad.addColorStop(0.72, 'rgba(255,170,95,0.06)');
  grad.addColorStop(1.0, 'rgba(0,0,0,0.0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, S, S);
  const t = toTex(c, { srgb: true, repeat: [1, 1] });
  t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
  return t;
}

// 10. Distant Istanbul Waterfront Building / Yalı Facade (dark nocturnal masonry + tiny warm illuminated window grid)
export function createWaterfrontFacadeTextures() {
  const W = 512, H = 128;
  const [cCol, gCol] = makeCanvas(W, H);
  const [cEmi, gEmi] = makeCanvas(W, H);
  const rnd = mulberry(6421);

  gCol.fillStyle = '#12161d';
  gCol.fillRect(0, 0, W, H);
  gEmi.fillStyle = '#000000';
  gEmi.fillRect(0, 0, W, H);

  // Subtle architectural pilaster & cornice bands
  gCol.fillStyle = '#1d222b';
  gCol.fillRect(0, 0, W, 14);
  gCol.fillRect(0, H - 18, W, 18);

  const cols = 28, rows = 3;
  const cw = W / cols, rh = (H - 36) / rows;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (rnd() < 0.28) continue;
      const x = c * cw + 4;
      const y = 18 + r * rh + 5;
      const w = cw - 8;
      const h = rh - 10;
      const br = 0.55 + rnd() * 0.45;
      const warm = rnd() > 0.18;
      const rr = Math.min(255, Math.floor((warm ? 255 : 210) * br));
      const gg = Math.min(255, Math.floor((warm ? 196 : 225) * br));
      const bb = Math.min(255, Math.floor((warm ? 105 : 245) * br));
      gEmi.fillStyle = `rgb(${rr},${gg},${bb})`;
      gEmi.fillRect(x, y, w, h);
      gCol.fillStyle = `rgb(${rr},${gg},${bb})`;
      gCol.fillRect(x, y, w, h);
    }
  }

  return {
    map: toTex(cCol, { srgb: true, repeat: [1, 1] }),
    emissiveMap: toTex(cEmi, { srgb: true, repeat: [1, 1] }),
  };
}
