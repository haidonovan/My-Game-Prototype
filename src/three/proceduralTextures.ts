import * as THREE from 'three';

export interface ProceduralTextureSet {
  gunmetalMap: THREE.CanvasTexture;
  gunmetalBump: THREE.CanvasTexture;
  carbonFiberMap: THREE.CanvasTexture;
  woodGrainMap: THREE.CanvasTexture;
  barkMap: THREE.CanvasTexture;
  stoneMap: THREE.CanvasTexture;
  grassMap: THREE.CanvasTexture;
  sandMap: THREE.CanvasTexture;
  oceanBump: THREE.CanvasTexture;
  crateHazardMap: THREE.CanvasTexture;
  dispose: () => void;
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  return [c, ctx];
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  isColor: boolean,
  maxAnisotropy: number,
  repeatX = 1,
  repeatY = 1,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = Math.max(1, maxAnisotropy);
  tex.needsUpdate = true;
  return tex;
}

export function createProceduralTextures(maxAnisotropy = 4): ProceduralTextureSet {
  // 1) Brushed Gunmetal (albedo + linear bump)
  const [gmC, gmCtx] = makeCanvas(256, 256);
  gmCtx.fillStyle = '#cbd5e1';
  gmCtx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y++) {
    const v = 195 + Math.floor(Math.sin(y * 0.7) * 14 + (Math.random() - 0.5) * 26);
    gmCtx.fillStyle = `rgb(${v},${v + 2},${v + 5})`;
    gmCtx.fillRect(0, y, 256, 1);
  }
  for (let i = 0; i < 420; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    const len = 18 + Math.random() * 55;
    gmCtx.fillStyle = Math.random() > 0.5 ? 'rgba(255,255,255,0.12)' : 'rgba(15,23,42,0.14)';
    gmCtx.fillRect(x, y, len, 1);
  }
  const gunmetalMap = finalizeTexture(gmC, true, maxAnisotropy, 2, 2);

  const [gmbC, gmbCtx] = makeCanvas(256, 256);
  gmbCtx.fillStyle = '#808080';
  gmbCtx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y++) {
    const g = 112 + Math.floor((Math.random() - 0.5) * 52);
    gmbCtx.fillStyle = `rgb(${g},${g},${g})`;
    gmbCtx.fillRect(0, y, 256, 1);
  }
  const gunmetalBump = finalizeTexture(gmbC, false, maxAnisotropy, 2, 2);

  // 2) Carbon Fiber Tactical Weave
  const [cfC, cfCtx] = makeCanvas(128, 128);
  cfCtx.fillStyle = '#1e293b';
  cfCtx.fillRect(0, 0, 128, 128);
  for (let y = 0; y < 128; y += 8) {
    for (let x = 0; x < 128; x += 8) {
      const odd = ((x + y) / 8) % 2 === 0;
      cfCtx.fillStyle = odd ? '#334155' : '#0f172a';
      cfCtx.fillRect(x, y, 7, 7);
      cfCtx.fillStyle = odd ? 'rgba(148,163,184,0.18)' : 'rgba(2,6,23,0.35)';
      cfCtx.fillRect(x + 1, y + 1, 5, 2);
    }
  }
  const carbonFiberMap = finalizeTexture(cfC, true, maxAnisotropy, 4, 4);

  // 3) Warm Walnut Wood Grain
  const [wdC, wdCtx] = makeCanvas(256, 256);
  wdCtx.fillStyle = '#854d0e';
  wdCtx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 2) {
    const wave = Math.sin(y * 0.14) * 14 + Math.cos(y * 0.05) * 9;
    const r = Math.min(255, Math.max(40, Math.round(126 + wave)));
    const g = Math.min(255, Math.max(20, Math.round(70 + wave * 0.55)));
    const b = Math.min(255, Math.max(10, Math.round(28 + wave * 0.25)));
    wdCtx.fillStyle = `rgb(${r},${g},${b})`;
    wdCtx.fillRect(0, y, 256, 2);
  }
  for (let i = 0; i < 65; i++) {
    wdCtx.strokeStyle = 'rgba(42, 18, 4, 0.24)';
    wdCtx.lineWidth = 1 + Math.random() * 1.5;
    wdCtx.beginPath();
    const sy = Math.random() * 256;
    wdCtx.moveTo(0, sy);
    wdCtx.bezierCurveTo(85, sy + (Math.random() - 0.5) * 14, 170, sy + (Math.random() - 0.5) * 14, 256, sy);
    wdCtx.stroke();
  }
  const woodGrainMap = finalizeTexture(wdC, true, maxAnisotropy, 2, 2);

  // 4) Tree Bark
  const [bkC, bkCtx] = makeCanvas(256, 256);
  bkCtx.fillStyle = '#5c3a21';
  bkCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 340; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    const h = 16 + Math.random() * 44;
    const w = 2 + Math.random() * 5;
    bkCtx.fillStyle = Math.random() > 0.45 ? 'rgba(30, 16, 6, 0.42)' : 'rgba(130, 92, 58, 0.34)';
    bkCtx.fillRect(x, y, w, h);
  }
  const barkMap = finalizeTexture(bkC, true, maxAnisotropy, 2, 3);

  // 5) Stratified Mineral Stone
  const [stC, stCtx] = makeCanvas(256, 256);
  stCtx.fillStyle = '#64748b';
  stCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 900; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    const sz = 2 + Math.random() * 11;
    const shade = 75 + Math.floor(Math.random() * 68);
    stCtx.fillStyle = `rgba(${shade}, ${shade + 6}, ${shade + 14}, 0.45)`;
    stCtx.fillRect(x, y, sz, sz * 0.7);
  }
  for (let c = 0; c < 18; c++) {
    stCtx.strokeStyle = 'rgba(15, 23, 42, 0.35)';
    stCtx.lineWidth = 1.4;
    stCtx.beginPath();
    let cx = Math.random() * 256;
    let cy = Math.random() * 256;
    stCtx.moveTo(cx, cy);
    for (let s = 0; s < 4; s++) {
      cx += (Math.random() - 0.5) * 42;
      cy += (Math.random() - 0.5) * 42;
      stCtx.lineTo(cx, cy);
    }
    stCtx.stroke();
  }
  const stoneMap = finalizeTexture(stC, true, maxAnisotropy, 2, 2);

  // 6) Island Grass Turf
  const [grC, grCtx] = makeCanvas(256, 256);
  grCtx.fillStyle = '#4d7c0f';
  grCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 1600; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    const g = 98 + Math.floor(Math.random() * 52);
    const r = Math.floor(g * 0.56);
    const b = Math.floor(g * 0.16);
    grCtx.fillStyle = `rgba(${r},${g},${b},0.48)`;
    grCtx.fillRect(x, y, 2 + Math.random() * 4, 2 + Math.random() * 4);
  }
  const grassMap = finalizeTexture(grC, true, maxAnisotropy, 8, 8);

  // 7) Coastal Sand
  const [snC, snCtx] = makeCanvas(256, 256);
  snCtx.fillStyle = '#e5c17d';
  snCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 1400; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    const base = 198 + Math.floor(Math.random() * 44);
    snCtx.fillStyle = `rgba(${base}, ${base - 24}, ${base - 82}, 0.42)`;
    snCtx.fillRect(x, y, 2, 2);
  }
  const sandMap = finalizeTexture(snC, true, maxAnisotropy, 8, 8);

  // 8) Ocean Wave Bump
  const [ocC, ocCtx] = makeCanvas(256, 256);
  ocCtx.fillStyle = '#808080';
  ocCtx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 2) {
    for (let x = 0; x < 256; x += 2) {
      const h =
        128 +
        Math.sin(x * 0.098 + y * 0.049) * 38 +
        Math.cos(y * 0.147 - x * 0.049) * 28;
      const v = Math.max(0, Math.min(255, Math.round(h)));
      ocCtx.fillStyle = `rgb(${v},${v},${v})`;
      ocCtx.fillRect(x, y, 2, 2);
    }
  }
  const oceanBump = finalizeTexture(ocC, false, maxAnisotropy, 28, 28);

  // 9) Tactical Crate & Helipad Hazard Stripes
  const [hzC, hzCtx] = makeCanvas(128, 128);
  hzCtx.fillStyle = '#0f172a';
  hzCtx.fillRect(0, 0, 128, 128);
  hzCtx.fillStyle = '#f59e0b';
  for (let i = -128; i < 256; i += 24) {
    hzCtx.beginPath();
    hzCtx.moveTo(i, 0);
    hzCtx.lineTo(i + 12, 0);
    hzCtx.lineTo(i + 140, 128);
    hzCtx.lineTo(i + 128, 128);
    hzCtx.closePath();
    hzCtx.fill();
  }
  const crateHazardMap = finalizeTexture(hzC, true, maxAnisotropy, 2, 1);

  const all = [
    gunmetalMap,
    gunmetalBump,
    carbonFiberMap,
    woodGrainMap,
    barkMap,
    stoneMap,
    grassMap,
    sandMap,
    oceanBump,
    crateHazardMap,
  ];

  return {
    gunmetalMap,
    gunmetalBump,
    carbonFiberMap,
    woodGrainMap,
    barkMap,
    stoneMap,
    grassMap,
    sandMap,
    oceanBump,
    crateHazardMap,
    dispose: () => {
      all.forEach((t) => t.dispose());
    },
  };
}

export function makeSignTexture(
  text: string,
  borderCol: string,
  textCol: string,
  maxAnisotropy = 4,
): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 128);
  const grad = ctx.createLinearGradient(0, 0, 0, 128);
  grad.addColorStop(0, '#0f172a');
  grad.addColorStop(1, '#020617');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 128);

  ctx.strokeStyle = borderCol;
  ctx.lineWidth = 6;
  ctx.strokeRect(6, 6, 500, 116);
  ctx.strokeStyle = 'rgba(255,255,255,0.14)';
  ctx.lineWidth = 2;
  ctx.strokeRect(14, 14, 484, 100);

  ctx.fillStyle = textCol;
  ctx.font = 'bold 38px "Chakra Petch", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 256, 66);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.max(1, maxAnisotropy);
  tex.needsUpdate = true;
  return tex;
}
