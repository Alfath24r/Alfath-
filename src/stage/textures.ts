import * as THREE from 'three';
import type { CalendarSpec, PaintingId } from './types';

function createCanvasTex(
  canvas: HTMLCanvasElement,
  rx: number,
  ry: number,
  isColor: boolean,
  anisotropy: number,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(rx, ry);
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.anisotropy = Math.min(8, Math.max(1, anisotropy));
  tex.needsUpdate = true;
  return tex;
}

export function makePlasterTextures(anisotropy: number) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const g = c.getContext('2d')!;
  const b = document.createElement('canvas');
  b.width = 512;
  b.height = 512;
  const bg = b.getContext('2d')!;

  g.fillStyle = '#f4f1ea';
  g.fillRect(0, 0, 512, 512);
  bg.fillStyle = '#808080';
  bg.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 1400; i++) {
    const x = (i * 173) % 512;
    const y = (i * 311) % 512;
    const r = 10 + (i % 42);
    g.fillStyle = i % 3 === 0 ? 'rgba(95,78,58,0.03)' : 'rgba(255,255,255,0.025)';
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    g.fill();
    bg.fillStyle = i % 2 === 0 ? 'rgba(182,182,182,0.045)' : 'rgba(78,78,78,0.045)';
    bg.beginPath();
    bg.arc(x, y, r * 0.7, 0, Math.PI * 2);
    bg.fill();
  }

  for (let i = 0; i < 2400; i++) {
    const x = (i * 97 + 13) % 512;
    const y = (i * 223 + 7) % 512;
    bg.fillStyle = i % 2 === 0 ? 'rgba(220,220,220,0.12)' : 'rgba(50,50,50,0.12)';
    bg.fillRect(x, y, 2, 2);
  }

  const vg = g.createLinearGradient(0, 0, 0, 512);
  vg.addColorStop(0.0, 'rgba(30,22,14,0.05)');
  vg.addColorStop(0.18, 'rgba(0,0,0,0)');
  vg.addColorStop(0.75, 'rgba(0,0,0,0)');
  vg.addColorStop(1.0, 'rgba(42,32,20,0.15)');
  g.fillStyle = vg;
  g.fillRect(0, 0, 512, 512);

  return {
    diff: createCanvasTex(c, 1, 1, true, anisotropy),
    bump: createCanvasTex(b, 1, 1, false, anisotropy),
  };
}

export function makeWoodTextures(anisotropy: number) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const g = c.getContext('2d')!;
  const b = document.createElement('canvas');
  b.width = 512;
  b.height = 512;
  const bg = b.getContext('2d')!;

  g.fillStyle = '#d4beaa';
  g.fillRect(0, 0, 512, 512);
  bg.fillStyle = '#808080';
  bg.fillRect(0, 0, 512, 512);

  for (let y = 0; y < 512; y += 2) {
    const w = Math.sin(y * 0.09) * 16 + Math.cos(y * 0.27) * 9;
    const v = Math.max(120, Math.min(235, Math.floor(194 + w)));
    g.fillStyle = `rgb(${v},${v - 26},${v - 54})`;
    g.fillRect(0, y, 512, 2);
    const bv = Math.max(50, Math.min(210, Math.floor(128 + w * 2.2)));
    bg.fillStyle = `rgb(${bv},${bv},${bv})`;
    bg.fillRect(0, y, 512, 2);
  }

  for (let k = 0; k < 5; k++) {
    const cx = (k * 130 + 60) % 512;
    const cy = (k * 190 + 90) % 512;
    g.strokeStyle = 'rgba(72,42,18,0.16)';
    g.lineWidth = 2;
    for (let r = 8; r < 52; r += 8) {
      g.beginPath();
      g.ellipse(cx, cy, r * 2.8, r * 0.45, 0, 0, Math.PI * 2);
      g.stroke();
    }
  }

  return {
    diff: createCanvasTex(c, 1, 1, true, anisotropy),
    bump: createCanvasTex(b, 1, 1, false, anisotropy),
  };
}

export function makeFabricTextures(anisotropy: number) {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const g = c.getContext('2d')!;
  const b = document.createElement('canvas');
  b.width = 128;
  b.height = 128;
  const bg = b.getContext('2d')!;

  g.fillStyle = '#e5ded7';
  g.fillRect(0, 0, 128, 128);
  bg.fillStyle = '#707070';
  bg.fillRect(0, 0, 128, 128);

  for (let y = 0; y < 128; y += 4) {
    for (let x = 0; x < 128; x += 4) {
      const alt = (x + y) % 8 === 0;
      g.fillStyle = alt ? 'rgba(255,255,255,0.16)' : 'rgba(20,10,5,0.14)';
      g.fillRect(x, y, 3, 3);
      bg.fillStyle = alt ? '#b8b8b8' : '#4a4a4a';
      bg.fillRect(x, y, 3, 3);
    }
  }

  return {
    diff: createCanvasTex(c, 4, 4, true, anisotropy),
    bump: createCanvasTex(b, 4, 4, false, anisotropy),
  };
}

export function makeTegelTextures(anisotropy: number) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const g = c.getContext('2d')!;
  const b = document.createElement('canvas');
  b.width = 512;
  b.height = 512;
  const bg = b.getContext('2d')!;
  const step = 128;
  bg.fillStyle = '#202020';
  bg.fillRect(0, 0, 512, 512);

  for (let ty = 0; ty < 4; ty++) {
    for (let tx = 0; tx < 4; tx++) {
      const x = tx * step;
      const y = ty * step;
      const alt = (tx + ty) % 2 === 0;
      g.fillStyle = alt ? '#c99c4e' : '#b88b3f';
      g.fillRect(x, y, step, step);
      const rg = g.createRadialGradient(x + 64, y + 64, 8, x + 64, y + 64, 72);
      rg.addColorStop(0, 'rgba(255,235,180,0.16)');
      rg.addColorStop(1, 'rgba(62,40,12,0.2)');
      g.fillStyle = rg;
      g.fillRect(x, y, step, step);
      bg.fillStyle = '#cfcfcf';
      bg.fillRect(x + 3, y + 3, step - 6, step - 6);

      g.fillStyle = '#4e5233';
      (
        [
          [0, 0],
          [step, 0],
          [0, step],
          [step, step],
        ] as Array<[number, number]>
      ).forEach(([px, py]) => {
        g.beginPath();
        g.arc(x + px, y + py, 18, 0, Math.PI * 2);
        g.fill();
      });

      g.strokeStyle = '#60421b';
      g.lineWidth = 4;
      g.strokeRect(x + 12, y + 12, step - 24, step - 24);

      g.fillStyle = '#4a3214';
      g.beginPath();
      g.moveTo(x + 64, y + 20);
      g.lineTo(x + 108, y + 64);
      g.lineTo(x + 64, y + 108);
      g.lineTo(x + 20, y + 64);
      g.closePath();
      g.fill();

      g.fillStyle = '#e8d199';
      g.beginPath();
      g.moveTo(x + 64, y + 36);
      g.lineTo(x + 92, y + 64);
      g.lineTo(x + 64, y + 92);
      g.lineTo(x + 36, y + 64);
      g.closePath();
      g.fill();

      g.fillStyle = '#7c431f';
      g.beginPath();
      g.arc(x + 64, y + 64, 10, 0, Math.PI * 2);
      g.fill();

      g.strokeStyle = '#3f2c12';
      g.lineWidth = 5;
      g.strokeRect(x, y, step, step);
    }
  }

  return {
    diff: createCanvasTex(c, 5.2, 4.0, true, anisotropy),
    bump: createCanvasTex(b, 5.2, 4.0, false, anisotropy),
  };
}

export function makeTerracottaTextures(anisotropy: number) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const g = c.getContext('2d')!;
  const b = document.createElement('canvas');
  b.width = 512;
  b.height = 512;
  const bg = b.getContext('2d')!;
  g.fillStyle = '#3d190b';
  g.fillRect(0, 0, 512, 512);
  bg.fillStyle = '#242424';
  bg.fillRect(0, 0, 512, 512);

  const step = 128;
  const shades = ['#9c4320', '#8b3717', '#a84b26', '#913c1b', '#a04521'];
  for (let ty = 0; ty < 4; ty++) {
    for (let tx = 0; tx < 4; tx++) {
      const x = tx * step;
      const y = ty * step;
      g.fillStyle = shades[(tx * 3 + ty * 2) % shades.length];
      g.fillRect(x + 4, y + 4, step - 8, step - 8);
      const rg = g.createLinearGradient(x, y, x + step, y + step);
      rg.addColorStop(0, 'rgba(255,198,130,0.14)');
      rg.addColorStop(1, 'rgba(40,12,4,0.22)');
      g.fillStyle = rg;
      g.fillRect(x + 4, y + 4, step - 8, step - 8);
      bg.fillStyle = '#d4d4d4';
      bg.fillRect(x + 5, y + 5, step - 10, step - 10);
    }
  }

  return {
    diff: createCanvasTex(c, 2.2, 4.4, true, anisotropy),
    bump: createCanvasTex(b, 2.2, 4.4, false, anisotropy),
  };
}

export function makeRugTexture(anisotropy: number) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 384;
  const g = c.getContext('2d')!;
  g.fillStyle = '#5a1816';
  g.fillRect(0, 0, 512, 384);
  g.strokeStyle = '#c89b46';
  g.lineWidth = 14;
  g.strokeRect(18, 18, 476, 348);
  g.strokeStyle = '#2d1a14';
  g.lineWidth = 8;
  g.strokeRect(36, 36, 440, 312);
  g.strokeStyle = '#9f6a2f';
  g.lineWidth = 4;
  g.strokeRect(52, 52, 408, 280);
  g.fillStyle = '#d4af5f';
  for (let x = 68; x <= 444; x += 26) {
    g.fillRect(x, 12, 8, 8);
    g.fillRect(x, 364, 8, 8);
  }
  g.fillStyle = '#361010';
  g.beginPath();
  g.ellipse(256, 192, 118, 72, 0, 0, Math.PI * 2);
  g.fill();
  g.strokeStyle = '#d4af5f';
  g.lineWidth = 5;
  g.stroke();
  g.fillStyle = '#8b2923';
  g.beginPath();
  g.moveTo(256, 134);
  g.lineTo(324, 192);
  g.lineTo(256, 250);
  g.lineTo(188, 192);
  g.closePath();
  g.fill();
  g.strokeStyle = '#ecc878';
  g.lineWidth = 3;
  g.stroke();
  g.fillStyle = '#d4af5f';
  g.beginPath();
  g.arc(256, 192, 18, 0, Math.PI * 2);
  g.fill();
  for (let y = 0; y < 384; y += 3) {
    g.fillStyle = 'rgba(0,0,0,0.08)';
    g.fillRect(0, y, 512, 1);
  }
  return createCanvasTex(c, 1, 1, true, anisotropy);
}

export function makeRattanTextures(anisotropy: number) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const g = c.getContext('2d')!;
  const b = document.createElement('canvas');
  b.width = 256;
  b.height = 256;
  const bg = b.getContext('2d')!;
  g.fillStyle = '#6c431f';
  g.fillRect(0, 0, 256, 256);
  bg.fillStyle = '#404040';
  bg.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 16) {
    for (let x = 0; x < 256; x += 16) {
      const odd = (x / 16 + y / 16) % 2 === 0;
      g.fillStyle = odd ? '#b58046' : '#8d5d2e';
      g.fillRect(x + 1, y + 1, 14, 14);
      g.fillStyle = odd ? 'rgba(255,220,168,0.22)' : 'rgba(40,22,8,0.24)';
      if (odd) g.fillRect(x + 1, y + 5, 14, 5);
      else g.fillRect(x + 5, y + 1, 5, 14);
      bg.fillStyle = odd ? '#d0d0d0' : '#858585';
      bg.fillRect(x + 2, y + 2, 12, 12);
    }
  }
  return {
    diff: createCanvasTex(c, 2, 5, true, anisotropy),
    bump: createCanvasTex(b, 2, 5, false, anisotropy),
  };
}

export function makeBatikTexture(base: string, gold: string, anisotropy: number) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const g = c.getContext('2d')!;
  g.fillStyle = base;
  g.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 64) {
    for (let x = 0; x < 256; x += 64) {
      g.fillStyle = 'rgba(210,154,79,0.20)';
      (
        [
          [16, 16],
          [48, 16],
          [16, 48],
          [48, 48],
        ] as Array<[number, number]>
      ).forEach(([px, py]) => {
        g.beginPath();
        g.ellipse(x + px, y + py, 16, 9, Math.PI / 4, 0, Math.PI * 2);
        g.fill();
      });
      g.strokeStyle = gold;
      g.lineWidth = 2.5;
      (
        [
          [18, 18],
          [46, 18],
          [18, 46],
          [46, 46],
        ] as Array<[number, number]>
      ).forEach(([px, py]) => {
        g.beginPath();
        g.arc(x + px, y + py, 10, 0, Math.PI * 2);
        g.stroke();
      });
      g.fillStyle = '#f3d08b';
      g.beginPath();
      g.arc(x + 32, y + 32, 4.5, 0, Math.PI * 2);
      g.fill();
    }
  }
  return createCanvasTex(c, 1.5, 2.8, true, anisotropy);
}

export function makeAndesiteTexture(anisotropy: number) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const g = c.getContext('2d')!;
  g.fillStyle = '#3f4b5b';
  g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 650; i++) {
    const x = (i * 53) % 256;
    const y = (i * 97) % 256;
    g.fillStyle = i % 2 === 0 ? 'rgba(15,23,42,0.26)' : 'rgba(226,232,240,0.09)';
    g.fillRect(x, y, 4, 4);
  }
  g.strokeStyle = '#1e293b';
  g.lineWidth = 5;
  for (let i = 0; i <= 256; i += 64) {
    g.beginPath();
    g.moveTo(i, 0);
    g.lineTo(i, 256);
    g.stroke();
    g.beginPath();
    g.moveTo(0, i);
    g.lineTo(256, i);
    g.stroke();
  }
  return createCanvasTex(c, 1.5, 1.5, true, anisotropy);
}

export function drawCalendarCanvas(canvas: HTMLCanvasElement, spec: CalendarSpec) {
  const g = canvas.getContext('2d')!;
  const w = canvas.width;
  const h = canvas.height;
  g.fillStyle = '#fff9ec';
  g.fillRect(0, 0, w, h);

  // Header spiral
  g.fillStyle = spec.accentColor;
  g.fillRect(0, 0, w, 146);
  g.fillStyle = '#e2e8f0';
  for (let rx = 44; rx < w - 30; rx += 54) {
    g.beginPath();
    g.arc(rx, 24, 10, 0, Math.PI * 2);
    g.fill();
  }

  g.fillStyle = '#fef3c7';
  g.font = '800 44px sans-serif';
  g.textAlign = 'center';
  g.fillText(spec.monthYear, w / 2, 108);

  if (spec.highlightBadge) {
    g.fillStyle = '#f59e0b';
    g.fillRect(110, 162, w - 220, 44);
    g.fillStyle = '#111827';
    g.font = '800 24px sans-serif';
    g.fillText(spec.highlightBadge, w / 2, 192);
  }

  // Day number circled
  g.fillStyle = '#111827';
  g.font = '800 246px sans-serif';
  g.fillText(spec.dayNumber, w / 2, 434);
  g.strokeStyle = spec.highlightBadge ? '#d97706' : '#dc2626';
  g.lineWidth = 11;
  g.beginPath();
  g.ellipse(w / 2, 348, 152, 128, -0.06, 0, Math.PI * 2);
  g.stroke();

  g.fillStyle = spec.accentColor;
  g.font = '800 42px sans-serif';
  g.fillText(spec.dayName, w / 2, 548);
  g.fillStyle = '#475569';
  g.font = '700 24px sans-serif';
  g.fillText(spec.subText, w / 2, 594);

  g.strokeStyle = spec.accentColor;
  g.lineWidth = 14;
  g.strokeRect(7, 7, w - 14, h - 14);
}

export function makeCalendarTexture(spec: CalendarSpec, anisotropy: number) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 640;
  drawCalendarCanvas(c, spec);
  const tex = createCanvasTex(c, 1, 1, true, anisotropy);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  return { canvas: c, texture: tex };
}

export function drawJeparaPaintingCanvas(canvas: HTMLCanvasElement, id: PaintingId) {
  const g = canvas.getContext('2d')!;
  const w = canvas.width;
  const h = canvas.height;
  g.clearRect(0, 0, w, h);

  if (id === 'pesisir') {
    const sky = g.createLinearGradient(0, 0, 0, 265);
    sky.addColorStop(0.0, '#102542');
    sky.addColorStop(0.38, '#4d3250');
    sky.addColorStop(0.7, '#d96b27');
    sky.addColorStop(1.0, '#fcd34d');
    g.fillStyle = sky;
    g.fillRect(0, 0, w, 265);

    g.fillStyle = 'rgba(255,214,140,0.24)';
    g.beginPath();
    g.ellipse(180, 125, 110, 22, 0, 0, Math.PI * 2);
    g.fill();
    g.beginPath();
    g.ellipse(470, 96, 130, 18, 0, 0, Math.PI * 2);
    g.fill();

    const sg = g.createRadialGradient(410, 175, 12, 410, 175, 115);
    sg.addColorStop(0, '#fffbeb');
    sg.addColorStop(0.4, '#fde047');
    sg.addColorStop(1, 'rgba(251,146,60,0)');
    g.fillStyle = sg;
    g.fillRect(280, 50, 260, 220);

    // Gunung Muria silhouette
    g.fillStyle = '#3b2433';
    g.beginPath();
    g.moveTo(0, 252);
    g.lineTo(130, 198);
    g.lineTo(250, 232);
    g.lineTo(350, 212);
    g.lineTo(480, 240);
    g.lineTo(w, 252);
    g.lineTo(w, 266);
    g.lineTo(0, 266);
    g.closePath();
    g.fill();

    // Sea
    const sea = g.createLinearGradient(0, 252, 0, h);
    sea.addColorStop(0, '#18445c');
    sea.addColorStop(1, '#081b29');
    g.fillStyle = sea;
    g.fillRect(0, 252, w, h - 252);

    for (let r = 0; r < 14; r++) {
      const rw = 120 - r * 5 + Math.sin(r * 1.4) * 18;
      g.fillStyle = `rgba(254,240,138,${(0.48 - r * 0.028).toFixed(3)})`;
      g.fillRect(410 - rw / 2 + Math.sin(r) * 10, 258 + r * 10, rw, 5);
    }

    // Shore + palms
    g.fillStyle = '#17110e';
    g.beginPath();
    g.moveTo(0, 345);
    g.quadraticCurveTo(140, 292, 310, 370);
    g.lineTo(310, h);
    g.lineTo(0, h);
    g.closePath();
    g.fill();

    const drawPalm = (bx: number, by: number, tx: number, ty: number, sc: number) => {
      g.strokeStyle = '#120d0a';
      g.lineWidth = 11 * sc;
      g.beginPath();
      g.moveTo(bx, by);
      g.quadraticCurveTo((bx + tx) / 2 + 12, (by + ty) / 2, tx, ty);
      g.stroke();
      g.lineWidth = 6 * sc;
      [-2.6, -2.0, -1.2, -0.45, 0.25, 0.9].forEach((a) => {
        g.beginPath();
        g.moveTo(tx, ty);
        g.quadraticCurveTo(
          tx + Math.cos(a) * 32 * sc,
          ty + Math.sin(a) * 20 * sc - 12,
          tx + Math.cos(a) * 60 * sc,
          ty + Math.sin(a) * 36 * sc + 14,
        );
        g.stroke();
      });
    };
    drawPalm(98, 340, 148, 152, 1.0);
    drawPalm(52, 355, 78, 212, 0.72);

    // Perahu nelayan Jepara
    g.fillStyle = '#0c0807';
    g.beginPath();
    g.moveTo(435, 312);
    g.lineTo(548, 304);
    g.lineTo(526, 326);
    g.lineTo(448, 328);
    g.closePath();
    g.fill();
    g.beginPath();
    g.moveTo(494, 308);
    g.lineTo(494, 232);
    g.lineTo(534, 298);
    g.closePath();
    g.fill();
  } else if (id === 'ukiran') {
    // Classic Jepara gold-on-indigo floral carving motif + coastal medallion
    const bg = g.createRadialGradient(w / 2, h / 2, 40, w / 2, h / 2, 380);
    bg.addColorStop(0, '#462815');
    bg.addColorStop(1, '#1c0f08');
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);

    g.strokeStyle = '#d4a652';
    g.lineWidth = 6;
    g.strokeRect(20, 20, w - 40, h - 40);
    g.lineWidth = 2;
    g.strokeRect(32, 32, w - 64, h - 64);

    // Swirling Jepara Relung flora motifs in corners
    const drawCornerFlourish = (cx: number, cy: number, sx: number, sy: number) => {
      g.save();
      g.translate(cx, cy);
      g.scale(sx, sy);
      g.strokeStyle = '#e0b35e';
      g.lineWidth = 6;
      g.beginPath();
      g.moveTo(0, 0);
      g.bezierCurveTo(60, 0, 120, 25, 110, 75);
      g.bezierCurveTo(100, 110, 55, 100, 62, 65);
      g.stroke();
      g.beginPath();
      g.moveTo(0, 0);
      g.bezierCurveTo(0, 60, 25, 120, 75, 110);
      g.stroke();
      g.fillStyle = '#c89238';
      g.beginPath();
      g.arc(36, 36, 12, 0, Math.PI * 2);
      g.fill();
      g.restore();
    };
    drawCornerFlourish(36, 36, 1, 1);
    drawCornerFlourish(w - 36, 36, -1, 1);
    drawCornerFlourish(36, h - 36, 1, -1);
    drawCornerFlourish(w - 36, h - 36, -1, -1);

    // Center sea medallion
    g.save();
    g.beginPath();
    g.ellipse(w / 2, h / 2, 165, 122, 0, 0, Math.PI * 2);
    g.clip();
    const sky = g.createLinearGradient(0, 88, 0, h / 2 + 12);
    sky.addColorStop(0, '#1e3a5f');
    sky.addColorStop(1, '#e69b3a');
    g.fillStyle = sky;
    g.fillRect(140, 80, 360, 160);
    g.fillStyle = '#0f3047';
    g.fillRect(140, h / 2 + 8, 360, 140);
    // Sun & boat silhouette
    g.fillStyle = '#fde68a';
    g.beginPath();
    g.arc(w / 2, h / 2 + 6, 32, Math.PI, 0);
    g.fill();
    g.fillStyle = '#091521';
    g.beginPath();
    g.moveTo(w / 2 - 42, h / 2 + 42);
    g.lineTo(w / 2 + 42, h / 2 + 38);
    g.lineTo(w / 2 + 28, h / 2 + 54);
    g.lineTo(w / 2 - 30, h / 2 + 54);
    g.closePath();
    g.fill();
    g.restore();

    g.strokeStyle = '#ecc878';
    g.lineWidth = 7;
    g.beginPath();
    g.ellipse(w / 2, h / 2, 165, 122, 0, 0, Math.PI * 2);
    g.stroke();

    g.fillStyle = '#f3d692';
    g.font = '700 20px Georgia, serif';
    g.textAlign = 'center';
    g.fillText('JEPARA · UKIR & PESISIR', w / 2, h - 38);
  } else {
    // Mantingan carved stone archway & coastal dusk
    const bg = g.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#172335');
    bg.addColorStop(0.55, '#6a4a3f');
    bg.addColorStop(1, '#c78a4e');
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);

    // Distant sunset glow
    const sun = g.createRadialGradient(w / 2, 230, 18, w / 2, 230, 175);
    sun.addColorStop(0, '#fef3c7');
    sun.addColorStop(0.45, '#f59e0b');
    sun.addColorStop(1, 'rgba(245,158,11,0)');
    g.fillStyle = sun;
    g.fillRect(100, 60, 440, 300);

    // Mantingan triple-tiered roof silhouette
    g.fillStyle = '#1e1612';
    g.beginPath();
    g.moveTo(w / 2 - 190, 210);
    g.lineTo(w / 2 + 190, 210);
    g.lineTo(w / 2 + 125, 152);
    g.lineTo(w / 2 - 125, 152);
    g.closePath();
    g.fill();
    g.beginPath();
    g.moveTo(w / 2 - 115, 148);
    g.lineTo(w / 2 + 115, 148);
    g.lineTo(w / 2 + 65, 102);
    g.lineTo(w / 2 - 65, 102);
    g.closePath();
    g.fill();
    g.beginPath();
    g.moveTo(w / 2 - 58, 98);
    g.lineTo(w / 2 + 58, 98);
    g.lineTo(w / 2, 54);
    g.closePath();
    g.fill();

    // Carved coral stone wall + arched doorway
    g.fillStyle = '#e8dcc6';
    g.fillRect(120, 210, 400, 175);
    g.fillStyle = '#c4b193';
    for (let y = 218; y < 385; y += 22) {
      g.fillRect(120, y, 400, 2);
    }
    g.fillStyle = '#2d1c14';
    g.beginPath();
    g.arc(w / 2, 305, 58, Math.PI, 0);
    g.lineTo(w / 2 + 58, 385);
    g.lineTo(w / 2 - 58, 385);
    g.closePath();
    g.fill();

    // Ornamental stone medallions
    g.strokeStyle = '#7c5530';
    g.lineWidth = 4;
    [186, 454].forEach((mx) => {
      g.beginPath();
      g.arc(mx, 286, 30, 0, Math.PI * 2);
      g.stroke();
      g.beginPath();
      g.arc(mx, 286, 16, 0, Math.PI * 2);
      g.stroke();
    });

    g.fillStyle = '#fef3c7';
    g.font = '700 18px Georgia, serif';
    g.textAlign = 'center';
    g.fillText('MANTINGAN · JEPARA', w / 2, h - 14);
  }
}

export function makeJeparaPaintingTexture(id: PaintingId, anisotropy: number) {
  const c = document.createElement('canvas');
  c.width = 640;
  c.height = 420;
  drawJeparaPaintingCanvas(c, id);
  const tex = createCanvasTex(c, 1, 1, true, anisotropy);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  return { canvas: c, texture: tex };
}

export function makeTVNewsTexture(anisotropy: number) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 288;
  const g = c.getContext('2d')!;
  const bg = g.createLinearGradient(0, 0, 0, 288);
  bg.addColorStop(0, '#0f2744');
  bg.addColorStop(1, '#06111f');
  g.fillStyle = bg;
  g.fillRect(0, 0, 512, 288);
  g.fillStyle = '#1d4ed8';
  g.fillRect(28, 30, 224, 146);
  g.fillStyle = '#38bdf8';
  g.beginPath();
  g.arc(140, 102, 48, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = '#0b192c';
  g.font = 'bold 20px sans-serif';
  g.textAlign = 'center';
  g.fillText('2020', 140, 110);
  g.textAlign = 'left';
  g.fillStyle = '#fde047';
  g.font = '800 22px sans-serif';
  g.fillText('BERITA UTAMA', 274, 72);
  g.fillStyle = '#f8fafc';
  g.font = '600 18px sans-serif';
  g.fillText('PANDEMI COVID-19', 274, 110);
  g.fillText('ISOLASI MANDIRI', 274, 138);
  g.fillStyle = '#b91c1c';
  g.fillRect(0, 206, 512, 82);
  g.fillStyle = '#ffffff';
  g.font = '800 30px sans-serif';
  g.fillText('BREAKING NEWS', 26, 246);
  g.fillStyle = '#fecaca';
  g.font = '600 18px sans-serif';
  g.fillText('Tetap di rumah · Cuci tangan · Jaga jarak', 26, 274);
  const tex = createCanvasTex(c, 1, 1, true, anisotropy);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  return tex;
}

export function makeCertificateTexture(anisotropy: number) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 192;
  const g = c.getContext('2d')!;
  g.fillStyle = '#f8eed3';
  g.fillRect(0, 0, 256, 192);
  g.strokeStyle = '#991b1b';
  g.lineWidth = 6;
  g.strokeRect(10, 10, 236, 172);
  g.fillStyle = '#7f1d1d';
  g.font = 'bold 18px serif';
  g.textAlign = 'center';
  g.fillText('SERTIFIKAT', 128, 48);
  g.font = 'bold 14px serif';
  g.fillText('SANGGAR SRIMUJI', 128, 70);
  g.fillStyle = '#374151';
  g.fillRect(46, 90, 164, 4);
  g.fillRect(46, 106, 140, 4);
  g.fillRect(46, 122, 152, 4);
  g.fillStyle = '#dc2626';
  g.beginPath();
  g.arc(188, 148, 18, 0, Math.PI * 2);
  g.fill();
  return createCanvasTex(c, 1, 1, true, anisotropy);
}

export function makeRadialGlowTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const g = c.getContext('2d')!;
  const rg = g.createRadialGradient(128, 128, 6, 128, 128, 124);
  rg.addColorStop(0.0, 'rgba(255,255,255,0.88)');
  rg.addColorStop(0.38, 'rgba(255,244,214,0.38)');
  rg.addColorStop(0.75, 'rgba(255,230,180,0.08)');
  rg.addColorStop(1.0, 'rgba(0,0,0,0.0)');
  g.fillStyle = rg;
  g.fillRect(0, 0, 256, 256);
  const t = new THREE.CanvasTexture(c);
  t.needsUpdate = true;
  return t;
}

export function makeContactShadowTexture() {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const g = c.getContext('2d')!;
  const rg = g.createRadialGradient(64, 64, 6, 64, 64, 60);
  rg.addColorStop(0.0, 'rgba(0,0,0,0.62)');
  rg.addColorStop(0.55, 'rgba(0,0,0,0.22)');
  rg.addColorStop(1.0, 'rgba(0,0,0,0.0)');
  g.fillStyle = rg;
  g.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c);
  t.needsUpdate = true;
  return t;
}
