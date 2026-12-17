import * as THREE from 'three';

export function makeCanvasTexture(w, h, draw, opts = {}) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  draw(ctx, w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  if (opts.repeat) {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(opts.repeat[0], opts.repeat[1]);
  }
  t.anisotropy = opts.anisotropy ?? 4;
  return t;
}

function speckle(ctx, w, h, colors, count, maxR = 2) {
  for (let i = 0; i < count; i++) {
    ctx.fillStyle = colors[(Math.random() * colors.length) | 0];
    ctx.globalAlpha = 0.04 + Math.random() * 0.08;
    const r = 0.5 + Math.random() * maxR;
    ctx.beginPath();
    ctx.arc(Math.random() * w, Math.random() * h, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

// Blue indoor court surface (subtle mottling so it doesn't look flat plastic).
export function courtTexture() {
  return makeCanvasTexture(512, 1024, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, '#2065a6');
    g.addColorStop(0.5, '#1d5d9c');
    g.addColorStop(1, '#1a5592');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    speckle(ctx, w, h, ['#ffffff', '#0b2c50', '#4b90c9'], 2600, 2.4);
    // faint sheen bands
    ctx.globalAlpha = 0.035;
    ctx.fillStyle = '#ffffff';
    for (let i = 0; i < 7; i++) ctx.fillRect(0, i * 150 + 20, w, 34);
    ctx.globalAlpha = 1;
  });
}

export function freeZoneTexture() {
  return makeCanvasTexture(512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#b6462f';
    ctx.fillRect(0, 0, w, h);
    speckle(ctx, w, h, ['#ffffff', '#5e1d12', '#e58a6b'], 1800, 2.2);
  }, { repeat: [4, 5] });
}

export function woodTexture() {
  return makeCanvasTexture(512, 512, (ctx, w, h) => {
    const rows = 8, ph = h / rows;
    for (let r = 0; r < rows; r++) {
      const base = 58 + Math.random() * 22;
      ctx.fillStyle = `rgb(${base + 38}, ${base + 12}, ${base - 14})`;
      ctx.fillRect(0, r * ph, w, ph);
      // grain
      ctx.strokeStyle = 'rgba(30, 16, 6, 0.18)';
      ctx.lineWidth = 1;
      for (let i = 0; i < 26; i++) {
        const y = r * ph + Math.random() * ph;
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.bezierCurveTo(w * 0.3, y + (Math.random() - 0.5) * 7, w * 0.7, y + (Math.random() - 0.5) * 7, w, y);
        ctx.stroke();
      }
      // plank seam
      ctx.fillStyle = 'rgba(15, 8, 3, 0.5)';
      ctx.fillRect(0, r * ph, w, 2);
      // staggered end joint
      const jx = ((r * 197) % 430) + 40;
      ctx.fillRect(jx, r * ph, 2, ph);
    }
  }, { repeat: [5, 4] });
}

export function wallTexture() {
  return makeCanvasTexture(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#1b2433';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(255,255,255,0.025)';
    for (let x = 0; x < w; x += 32) ctx.fillRect(x, 0, 14, h);
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    for (let y = 0; y < h; y += 64) ctx.fillRect(0, y, w, 3);
  }, { repeat: [8, 3] });
}

// Classic 18-panel look: white base with three colour "petals" (blue / yellow).
export function ballTexture() {
  return makeCanvasTexture(1024, 512, (ctx, w, h) => {
    ctx.fillStyle = '#f4f1e8';
    ctx.fillRect(0, 0, w, h);
    // six vertical lobes, alternate blue / yellow, each split in three panels
    const cols = ['#1d4fa3', '#f2c21b', '#1d4fa3', '#f2c21b', '#1d4fa3', '#f2c21b'];
    const lobeW = w / 6;
    for (let i = 0; i < 6; i++) {
      const x0 = i * lobeW;
      ctx.save();
      ctx.beginPath();
      // curving "petal" shape
      ctx.moveTo(x0 + lobeW * 0.5, 0);
      ctx.bezierCurveTo(x0 + lobeW * 1.08, h * 0.2, x0 + lobeW * 1.08, h * 0.8, x0 + lobeW * 0.5, h);
      ctx.bezierCurveTo(x0 - lobeW * 0.08, h * 0.8, x0 - lobeW * 0.08, h * 0.2, x0 + lobeW * 0.5, 0);
      ctx.closePath();
      ctx.fillStyle = cols[i];
      ctx.fill();
      ctx.clip();
      // two seam lines splitting each colour lobe into three panels
      ctx.strokeStyle = 'rgba(20, 24, 34, 0.75)';
      ctx.lineWidth = 5;
      for (const yy of [h * 0.33, h * 0.67]) {
        ctx.beginPath();
        ctx.moveTo(x0 - lobeW * 0.2, yy);
        ctx.quadraticCurveTo(x0 + lobeW * 0.5, yy + (yy < h * 0.5 ? 26 : -26), x0 + lobeW * 1.2, yy);
        ctx.stroke();
      }
      ctx.restore();
      // seam along lobe edge
      ctx.strokeStyle = 'rgba(20, 24, 34, 0.6)';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(x0 + lobeW * 0.5, 0);
      ctx.bezierCurveTo(x0 + lobeW * 1.08, h * 0.2, x0 + lobeW * 1.08, h * 0.8, x0 + lobeW * 0.5, h);
      ctx.stroke();
    }
    // dark end caps
    ctx.fillStyle = 'rgba(20,24,34,0.25)';
    ctx.fillRect(0, 0, w, 6);
    ctx.fillRect(0, h - 6, w, 6);
  }, { anisotropy: 8 });
}

// Transparent net mesh (10 cm squares).
export function netTexture() {
  return makeCanvasTexture(64, 64, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(16, 20, 28, 0.95)';
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.moveTo(0, 2); ctx.lineTo(w, 2);
    ctx.moveTo(2, 0); ctx.lineTo(2, h);
    ctx.stroke();
  }, { repeat: [95, 8.8], anisotropy: 8 });
}

export function antennaTexture() {
  return makeCanvasTexture(16, 256, (ctx, w, h) => {
    const bands = 18;
    for (let i = 0; i < bands; i++) {
      ctx.fillStyle = i % 2 === 0 ? '#e0262f' : '#f7f7f2';
      ctx.fillRect(0, (i * h) / bands, w, h / bands + 1);
    }
  });
}

export function ledBoardTexture(text = 'READ & REACT  •  VOLLEYBALL  •  ') {
  return makeCanvasTexture(1024, 64, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#081428');
    g.addColorStop(1, '#0c2140');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    ctx.font = '700 34px -apple-system, Helvetica, Arial, sans-serif';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#7fdcff';
    ctx.fillText(text.repeat(4), 12, h / 2 + 1);
  }, { repeat: [2, 1], anisotropy: 8 });
}

export function bannerTexture(title, sub, bg = '#0e2a52', fg = '#ffffff', accent = '#ffcb3d') {
  return makeCanvasTexture(512, 128, (ctx, w, h) => {
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = accent;
    ctx.fillRect(0, 0, w, 10);
    ctx.fillRect(0, h - 10, w, 10);
    ctx.fillStyle = fg;
    ctx.textAlign = 'center';
    ctx.font = '800 52px -apple-system, Helvetica, Arial, sans-serif';
    ctx.fillText(title, w / 2, 62);
    ctx.font = '600 22px -apple-system, Helvetica, Arial, sans-serif';
    ctx.fillStyle = accent;
    ctx.fillText(sub, w / 2, 98);
  });
}

// Soft round blob shadow (for athletes and the ball).
export function blobShadowTexture() {
  return makeCanvasTexture(128, 128, (ctx, w, h) => {
    const g = ctx.createRadialGradient(w / 2, h / 2, 2, w / 2, h / 2, w / 2);
    g.addColorStop(0, 'rgba(0,0,0,0.62)');
    g.addColorStop(0.55, 'rgba(0,0,0,0.34)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  });
}
