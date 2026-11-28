'use strict';
// ============================================================================
//  Painting kit shared by the hero and creep art: procedural materials
//  (metal, cloth, leather, fur, hair, skin, wood, glow) with texture and
//  soft ambient occlusion, part sprites, and spring helpers for animation.
// ============================================================================
const HeroArt = (() => {
  const TAU = Math.PI * 2;
  const SC = 4; // sprite pixels per design unit
  const mk = Art.mk;

  // ---------------------------------------------------------------- noise tiles
  function rng(seed) {
    return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  }
  function noiseTile(size, cells, octaves, seed) {
    const R = rng(seed), c = mk(size, size), x = c.getContext('2d');
    const img = x.createImageData(size, size), d = img.data;
    const grids = [];
    for (let o = 0; o < octaves; o++) {
      const n = cells << o, g = new Float32Array(n * n);
      for (let i = 0; i < g.length; i++) g[i] = R();
      grids.push([n, g]);
    }
    for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) {
      let v = 0, amp = 1, tot = 0;
      for (const [n, g] of grids) {
        const fx = i / size * n, fy = j / size * n, x0 = Math.floor(fx), y0 = Math.floor(fy);
        const tx = fx - x0, ty = fy - y0, sx = tx * tx * (3 - 2 * tx), sy = ty * ty * (3 - 2 * ty);
        const a = g[(y0 % n) * n + x0 % n], b = g[(y0 % n) * n + (x0 + 1) % n];
        const cc = g[((y0 + 1) % n) * n + x0 % n], dd = g[((y0 + 1) % n) * n + (x0 + 1) % n];
        v += (a + (b - a) * sx + (cc - a) * sy + (a - b - cc + dd) * sx * sy) * amp; tot += amp; amp *= 0.5;
      }
      v /= tot;
      const k = (j * size + i) * 4, g8 = Math.round(v * 255);
      d[k] = d[k + 1] = d[k + 2] = g8; d[k + 3] = 255;
    }
    x.putImageData(img, 0, 0);
    return c;
  }
  let MOTTLE = null, GRAIN = null;
  function tiles() {
    if (!MOTTLE) { MOTTLE = noiseTile(128, 6, 4, 11); GRAIN = noiseTile(64, 32, 2, 23); }
  }

  // ---------------------------------------------------------------- materials
  const MAT = {
    steel:   { type: 'metal', c: ['#f4f7fa', '#b9c3cf', '#5b6675'], mottle: 0.12, grain: 0.1 },
    darksteel: { type: 'metal', c: ['#c9ced8', '#6a7080', '#2c303a'], mottle: 0.15, grain: 0.12 },
    gold:    { type: 'metal', c: ['#fff1b0', '#e0b040', '#7a5510'], mottle: 0.15, grain: 0.1 },
    silver:  { type: 'metal', c: ['#ffffff', '#cfdbe6', '#7a8ea0'], mottle: 0.1, grain: 0.08 },
    blueCloth: { type: 'cloth', c: ['#5b92e0', '#2f5fa8', '#152c58'], mottle: 0.3, grain: 0.25 },
    purpleCloth: { type: 'cloth', c: ['#8a62c0', '#4c2f78', '#1c0f30'], mottle: 0.35, grain: 0.28 },
    greenCloth: { type: 'cloth', c: ['#78b468', '#3c7a3a', '#173a18'], mottle: 0.35, grain: 0.28 },
    redCloth: { type: 'cloth', c: ['#f07050', '#b8322b', '#4e0e0a'], mottle: 0.3, grain: 0.25 },
    whiteCloth: { type: 'cloth', c: ['#ffffff', '#e6eef5', '#9ab4c8'], mottle: 0.18, grain: 0.18 },
    leather: { type: 'leather', c: ['#a8774a', '#6e4826', '#2e1a0a'], mottle: 0.45, grain: 0.3 },
    darkLeather: { type: 'leather', c: ['#5a4670', '#2e223e', '#100a18'], mottle: 0.4, grain: 0.3 },
    wood:    { type: 'wood', c: ['#a8784a', '#6e4a26', '#3a220c'], mottle: 0.3, grain: 0.2 },
    skin:    { type: 'skin', c: ['#ffd9b8', '#e0a47a', '#8a5434'], mottle: 0.12, grain: 0.06 },
    tanSkin: { type: 'skin', c: ['#f6c08c', '#cf8a58', '#6e3a1a'], mottle: 0.15, grain: 0.07 },
    paleSkin: { type: 'skin', c: ['#fff0e6', '#e8cbb8', '#9a7a68'], mottle: 0.1, grain: 0.05 },
    fur:     { type: 'fur', c: ['#f2e6cf', '#b39a78', '#5a4630'], mottle: 0.3, grain: 0.2 },
    blueHair: { type: 'hair', c: ['#8fc0ff', '#3a6fc0', '#132c5a'], mottle: 0.2, grain: 0.2 },
    auburn:  { type: 'hair', c: ['#e08a4a', '#9a4a1c', '#3e1806'], mottle: 0.2, grain: 0.2 },
    silverHair: { type: 'hair', c: ['#ffffff', '#d8e2ee', '#8696aa'], mottle: 0.15, grain: 0.15 },
    blackHair: { type: 'hair', c: ['#5a3a24', '#2a160a', '#0a0402'], mottle: 0.2, grain: 0.2 },
    brownHair: { type: 'hair', c: ['#8a5a34', '#5a3418', '#200e04'], mottle: 0.2, grain: 0.2 },
    darkCloth: { type: 'cloth', c: ['#2a1d3a', '#140c20', '#050208'], mottle: 0.3, grain: 0.2 },
    emberCloth: { type: 'cloth', c: ['#3a1408', '#1a0602', '#000000'], mottle: 0.3, grain: 0.2 },
    iceGem:  { type: 'metal', c: ['#ffffff', '#8fe3ff', '#2a8ac0'], mottle: 0.05, grain: 0.05 },
    iceMetal: { type: 'metal', c: ['#e6fbff', '#5fc8ef', '#1a5a80'], mottle: 0.1, grain: 0.1 },
  };

  // paint a path with a material: base gradient, texture, detail, ambient occlusion
  function paint(x, path, m, bb, o = {}) {
    const [x0, y0, x1, y1] = bb, w = x1 - x0, h = y1 - y0, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, r = Math.max(w, h) / 2;
    const R = rng(o.seed || (Math.round(x0 * 31 + y0 * 17) | 0) + 7);
    x.save();
    path(x); x.clip();
    const g = x.createRadialGradient(cx - w * 0.22, cy - h * 0.25, r * 0.05, cx, cy, r * 1.15);
    g.addColorStop(0, m.c[0]); g.addColorStop(0.45, m.c[1]); g.addColorStop(1, m.c[2]);
    x.fillStyle = g; x.fillRect(x0 - 2, y0 - 2, w + 4, h + 4);
    const tex = (tile, a, op) => {
      x.save(); x.setTransform(1, 0, 0, 1, 0, 0);
      x.globalAlpha = a; x.globalCompositeOperation = op;
      x.fillStyle = x.createPattern(tile, 'repeat'); x.fillRect(0, 0, x.canvas.width, x.canvas.height);
      x.restore();
    };
    tex(MOTTLE, m.mottle, 'multiply');
    tex(GRAIN, m.grain, 'overlay');
    const dir = o.dir !== undefined ? o.dir : 0;
    x.lineCap = 'round';
    if (m.type === 'metal') {
      x.save(); x.translate(cx, cy); x.rotate(dir + 0.6);
      for (let i = 0; i < 26; i++) {
        const yy = (R() - 0.5) * r * 2;
        x.strokeStyle = R() < 0.5 ? 'rgba(255,255,255,0.10)' : 'rgba(0,0,20,0.08)'; x.lineWidth = 0.25 + R() * 0.4;
        x.beginPath(); x.moveTo(-r, yy); x.lineTo(r, yy + (R() - 0.5) * 2); x.stroke();
      }
      const sb = x.createLinearGradient(-r, 0, r, 0);
      sb.addColorStop(0.28, 'rgba(255,255,255,0)'); sb.addColorStop(0.36, 'rgba(255,255,255,0.55)'); sb.addColorStop(0.44, 'rgba(255,255,255,0)');
      x.fillStyle = sb; x.fillRect(-r, -r, r * 2, r * 2);
      x.restore();
      for (let i = 0; i < 7; i++) {
        const sx = x0 + R() * w, sy = y0 + R() * h, l = 1 + R() * 3, a = R() * TAU;
        x.strokeStyle = 'rgba(255,255,255,0.35)'; x.lineWidth = 0.2;
        x.beginPath(); x.moveTo(sx, sy); x.lineTo(sx + Math.cos(a) * l, sy + Math.sin(a) * l); x.stroke();
      }
    } else if (m.type === 'cloth') {
      x.globalAlpha = 0.07; x.strokeStyle = '#000'; x.lineWidth = 0.2;
      for (let k = -w - h; k < w + h; k += 0.9) {
        x.beginPath(); x.moveTo(x0 + k, y0); x.lineTo(x0 + k + h, y1); x.stroke();
        x.beginPath(); x.moveTo(x0 + k, y1); x.lineTo(x0 + k + h, y0); x.stroke();
      }
      x.globalAlpha = 1;
      for (const f of (o.folds || [])) {
        x.save(); x.shadowColor = 'rgba(0,0,0,0.55)'; x.shadowBlur = 2.2 * SC;
        x.strokeStyle = 'rgba(0,0,0,0.35)'; x.lineWidth = 1.2;
        x.beginPath(); x.moveTo(f[0], f[1]); x.quadraticCurveTo(f[2], f[3], f[4], f[5]); x.stroke();
        x.restore();
        x.strokeStyle = 'rgba(255,255,255,0.16)'; x.lineWidth = 0.8;
        x.beginPath(); x.moveTo(f[0] - 1, f[1] - 1); x.quadraticCurveTo(f[2] - 1, f[3] - 1, f[4] - 1, f[5] - 1); x.stroke();
      }
    } else if (m.type === 'leather') {
      for (let i = 0; i < 40; i++) {
        const bx = x0 + R() * w, by = y0 + R() * h, br = 0.5 + R() * 2;
        x.fillStyle = R() < 0.5 ? 'rgba(0,0,0,0.12)' : 'rgba(255,230,200,0.07)';
        x.beginPath(); x.ellipse(bx, by, br, br * 0.6, R() * 3, 0, TAU); x.fill();
      }
    } else if (m.type === 'wood') {
      x.save(); x.translate(cx, cy); x.rotate(dir);
      for (let i = 0; i < 14; i++) {
        const yy = (R() - 0.5) * r * 2;
        x.strokeStyle = R() < 0.6 ? 'rgba(40,20,5,0.35)' : 'rgba(255,220,170,0.15)'; x.lineWidth = 0.25 + R() * 0.35;
        x.beginPath(); x.moveTo(-r * 1.2, yy); x.bezierCurveTo(-r * 0.3, yy + (R() - 0.5) * 1.5, r * 0.3, yy + (R() - 0.5) * 1.5, r * 1.2, yy); x.stroke();
      }
      x.restore();
    } else if (m.type === 'fur' || m.type === 'hair') {
      const n = Math.round(w * h * (m.type === 'fur' ? 1.4 : 1.1));
      const len = m.type === 'fur' ? 2.2 : 4.5;
      for (let i = 0; i < n; i++) {
        const sx = x0 + R() * w, sy = y0 + R() * h, a = dir + (R() - 0.5) * (m.type === 'fur' ? 1.2 : 0.35), l = len * (0.5 + R());
        x.strokeStyle = R() < 0.5 ? m.c[0] : (R() < 0.5 ? m.c[2] : m.c[1]);
        x.globalAlpha = 0.35 + R() * 0.45; x.lineWidth = m.type === 'fur' ? 0.45 : 0.3;
        x.beginPath(); x.moveTo(sx, sy);
        x.quadraticCurveTo(sx + Math.cos(a) * l * 0.5 + (R() - 0.5), sy + Math.sin(a) * l * 0.5 + (R() - 0.5), sx + Math.cos(a) * l, sy + Math.sin(a) * l);
        x.stroke();
      }
      x.globalAlpha = 1;
    } else if (m.type === 'skin') {
      x.fillStyle = 'rgba(220,90,80,0.07)';
      x.beginPath(); x.ellipse(cx + w * 0.15, cy, w * 0.3, h * 0.3, 0, 0, TAU); x.fill();
    }
    // ambient occlusion along the inside edge
    x.save();
    x.shadowColor = 'rgba(0,0,0,0.75)'; x.shadowBlur = (o.ao || 2.2) * SC;
    x.strokeStyle = 'rgba(0,0,0,0.55)'; x.lineWidth = 1.6;
    path(x); x.stroke();
    x.restore();
    // soft sheen
    x.globalCompositeOperation = 'screen';
    x.globalAlpha = m.type === 'metal' ? 0.55 : 0.18;
    x.drawImage(Art.soft('rgba(255,255,255,0.9)'), cx - w * 0.45, cy - h * 0.48, w * 0.55, h * 0.5);
    x.globalAlpha = 1; x.globalCompositeOperation = 'source-over';
    x.restore();
    path(x);
    x.lineWidth = 0.55; x.strokeStyle = 'rgba(20,12,8,0.55)'; x.stroke();
  }

  const P = {
    ell: (cx, cy, rx, ry, rot = 0) => x => { x.beginPath(); x.ellipse(cx, cy, rx, ry, rot, 0, TAU); },
    poly: pts => x => { x.beginPath(); x.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) x.lineTo(pts[i][0], pts[i][1]); x.closePath(); },
    smooth: pts => x => {
      const n = pts.length; x.beginPath();
      for (let i = 0; i < n; i++) {
        const p0 = pts[i], p1 = pts[(i + 1) % n], mx = (p0[0] + p1[0]) / 2, my = (p0[1] + p1[1]) / 2;
        if (i === 0) x.moveTo(mx, my); else x.quadraticCurveTo(p0[0], p0[1], mx, my);
      }
      const p0 = pts[0], p1 = pts[1]; x.quadraticCurveTo(p0[0], p0[1], (p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2); x.closePath();
    },
    capsule: (ax, ay, bx, by, w1, w2) => x => {
      const ang = Math.atan2(by - ay, bx - ax), nx = -Math.sin(ang), ny = Math.cos(ang);
      x.beginPath(); x.moveTo(ax + nx * w1, ay + ny * w1); x.lineTo(bx + nx * w2, by + ny * w2);
      x.arc(bx, by, w2, ang + Math.PI / 2, ang - Math.PI / 2, true);
      x.lineTo(ax - nx * w1, ay - ny * w1); x.arc(ax, ay, w1, ang - Math.PI / 2, ang + Math.PI / 2, true); x.closePath();
    },
  };
  const bbE = (cx, cy, rx, ry) => [cx - rx, cy - ry, cx + rx, cy + ry];
  const bbP = pts => { let a = Infinity, b = Infinity, c = -Infinity, d = -Infinity; for (const p of pts) { a = Math.min(a, p[0]); b = Math.min(b, p[1]); c = Math.max(c, p[0]); d = Math.max(d, p[1]); } return [a, b, c, d]; };
  const bbC = (ax, ay, bx, by, w) => [Math.min(ax, bx) - w, Math.min(ay, by) - w, Math.max(ax, bx) + w, Math.max(ay, by) + w];
  const E = (x, cx, cy, rx, ry, m, o) => paint(x, P.ell(cx, cy, rx, ry), m, bbE(cx, cy, rx, ry), o);
  const S = (x, pts, m, o) => paint(x, P.smooth(pts), m, bbP(pts), o);
  const Q = (x, pts, m, o) => paint(x, P.poly(pts), m, bbP(pts), o);
  const C = (x, ax, ay, bx, by, w1, w2, m, o) => paint(x, P.capsule(ax, ay, bx, by, w1, w2), m, bbC(ax, ay, bx, by, Math.max(w1, w2)), Object.assign({ dir: Math.atan2(by - ay, bx - ax) }, o || {}));
  function glowAt(x, cx, cy, r, col) { x.drawImage(Art.glow(col), cx - r, cy - r, r * 2, r * 2); }
  function line(x, x1, y1, x2, y2, col, w) { x.strokeStyle = col; x.lineWidth = w; x.lineCap = 'round'; x.beginPath(); x.moveTo(x1, y1); x.lineTo(x2, y2); x.stroke(); }
  function trim(x, path, col, w) { path(x); x.strokeStyle = col; x.lineWidth = w; x.stroke(); }

  // a part is painted once into its own canvas (bounds relative to its pivot)
  function part(bx0, by0, bx1, by1, draw) {
    const pad = 3;
    const w = bx1 - bx0 + pad * 2, h = by1 - by0 + pad * 2;
    const c = mk(w * SC, h * SC), x = c.getContext('2d');
    x.setTransform(SC, 0, 0, SC, (-bx0 + pad) * SC, (-by0 + pad) * SC);
    draw(x);
    const out = mk(c.width, c.height), o = out.getContext('2d');
    o.shadowColor = 'rgba(0,0,0,0.5)'; o.shadowBlur = 2.5 * SC; o.shadowOffsetX = 0.8 * SC; o.shadowOffsetY = 1.2 * SC;
    o.drawImage(c, 0, 0);
    return { c: out, x: bx0 - pad, y: by0 - pad, w, h };
  }
  function drawPart(ctx, p, px, py, ang, sx = 1, sy = 1) {
    ctx.save(); ctx.translate(px, py); if (ang) ctx.rotate(ang); if (sx !== 1 || sy !== 1) ctx.scale(sx, sy);
    ctx.drawImage(p.c, p.x, p.y, p.w, p.h);
    ctx.restore();
  }
  // ---------------------------------------------------------------- animation (springs)
  const ease = t => 1 - Math.pow(1 - t, 3);
  function spring(st, key, target, dt, k = 260, damp = 0.85) {
    const v = key + 'V';
    if (st[key] === undefined) { st[key] = target; st[v] = 0; }
    const c = 2 * Math.sqrt(k) * damp;
    const n = Math.max(1, Math.ceil(dt / 0.008)), h = dt / n;
    for (let i = 0; i < n; i++) { st[v] += (k * (target - st[key]) - c * st[v]) * h; st[key] += st[v] * h; }
  }
  function angLerp(a, b, k) { const d = ((b - a + Math.PI) % TAU + TAU) % TAU - Math.PI; return a + d * k; }

  // shared painting kit (used by the angled-view hero art too)
  const kit = { MAT, paint, P, E, S, Q, C, part, drawPart, glowAt, line, trim, tiles, spring, angLerp, ease, SC };
  return { kit };
})();

