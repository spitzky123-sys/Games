'use strict';
// ============================================================================
//  Procedural art: terrain, creature sprites, hero drawing, glow sprites.
// ============================================================================
const Art = (() => {
  const TAU = Math.PI * 2;
  function rng(seed) {
    return function () {
      seed |= 0; seed = seed + 0x6D2B79F5 | 0;
      let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  function mk(w, h) {
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h));
    return c;
  }
  function circle(ctx, x, y, r, fill, stroke, lw) {
    ctx.beginPath(); ctx.arc(x, y, r, 0, TAU);
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.lineWidth = lw || 1; ctx.strokeStyle = stroke; ctx.stroke(); }
  }
  function ellipse(ctx, x, y, rx, ry, fill, rot = 0, stroke, lw) {
    ctx.beginPath(); ctx.ellipse(x, y, Math.abs(rx), Math.abs(ry), rot, 0, TAU);
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.lineWidth = lw || 1; ctx.strokeStyle = stroke; ctx.stroke(); }
  }
  function shade(ctx, x, y, r, light, dark) {
    const g = ctx.createRadialGradient(x - r * 0.25, y - r * 0.25, r * 0.1, x, y, r * 1.05);
    g.addColorStop(0, light); g.addColorStop(1, dark);
    return g;
  }
  function poly(ctx, pts, fill, stroke, lw) {
    ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
    ctx.closePath();
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.lineWidth = lw || 1; ctx.strokeStyle = stroke; ctx.stroke(); }
  }
  function line(ctx, x1, y1, x2, y2, color, w, cap = 'round') {
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2);
    ctx.strokeStyle = color; ctx.lineWidth = w; ctx.lineCap = cap; ctx.stroke();
  }
  function shadeColor(hex, amt) {
    let c = hex.replace('#', '');
    if (c.length === 3) c = c.split('').map(x => x + x).join('');
    const n = parseInt(c, 16);
    let r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
    const f = amt < 0 ? 0 : 255, p = Math.abs(amt);
    r = Math.round((f - r) * p + r); g = Math.round((f - g) * p + g); b = Math.round((f - b) * p + b);
    return `rgb(${r},${g},${b})`;
  }

  // ------------------------------------------------------------- glow sprites
  const glowCache = {};
  function glow(color) {
    if (glowCache[color]) return glowCache[color];
    const c = mk(64, 64), x = c.getContext('2d');
    const g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, color); g.addColorStop(0.35, color);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    x.fillStyle = g; x.fillRect(0, 0, 64, 64);
    // white hot core
    const g2 = x.createRadialGradient(32, 32, 0, 32, 32, 12);
    g2.addColorStop(0, 'rgba(255,255,255,0.8)'); g2.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = g2; x.fillRect(0, 0, 64, 64);
    return (glowCache[color] = c);
  }
  const softCache = {};
  function soft(color) { // soft disk without hot core
    if (softCache[color]) return softCache[color];
    const c = mk(64, 64), x = c.getContext('2d');
    const g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, color); g.addColorStop(1, 'rgba(0,0,0,0)');
    x.fillStyle = g; x.fillRect(0, 0, 64, 64);
    return (softCache[color] = c);
  }

  // ------------------------------------------------------------- terrain
  // ------------------------------------------------------------- terrain
  function nearPath(x, y, pad) {
    for (let i = 1; i < PATH.length; i++) {
      if (U.segDist(x, y, PATH[i - 1][0], PATH[i - 1][1], PATH[i][0], PATH[i][1]).d < pad) return true;
    }
    return false;
  }
  function pathDist(x, y) {
    let m = Infinity;
    for (let i = 1; i < PATH.length; i++) m = Math.min(m, U.segDist(x, y, PATH[i - 1][0], PATH[i - 1][1], PATH[i][0], PATH[i][1]).d);
    return m;
  }
  function pointOnPath(R) {
    const d = R() * GROUND.total;
    let i = 1;
    while (i < GROUND.cum.length - 1 && GROUND.cum[i] < d) i++;
    const a = PATH[i - 1], b = PATH[i];
    const t = (d - GROUND.cum[i - 1]) / (GROUND.cum[i] - GROUND.cum[i - 1]);
    const ang = Math.atan2(b[1] - a[1], b[0] - a[0]);
    return { x: a[0] + (b[0] - a[0]) * t, y: a[1] + (b[1] - a[1]) * t, ang };
  }
  function pathTrace(x) {
    x.beginPath();
    x.moveTo(PATH[0][0], PATH[0][1]);
    for (let i = 1; i < PATH.length; i++) x.lineTo(PATH[i][0], PATH[i][1]);
  }
  function strokePath(x, w, color) {
    pathTrace(x);
    x.lineWidth = w; x.strokeStyle = color; x.lineJoin = 'round'; x.lineCap = 'round';
    x.stroke();
  }

  // value noise (seeded, fractal)
  function makeNoise(seed) {
    const R = rng(seed), vals = new Float32Array(256), perm = new Uint8Array(512);
    for (let i = 0; i < 256; i++) { vals[i] = R(); perm[i] = i; }
    for (let i = 255; i > 0; i--) { const j = (R() * (i + 1)) | 0; const t = perm[i]; perm[i] = perm[j]; perm[j] = t; }
    for (let i = 0; i < 256; i++) perm[i + 256] = perm[i];
    const h = (i, j) => vals[perm[(perm[i & 255] + j) & 255]];
    function n2(x, y) {
      const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
      const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
      const a = h(xi, yi), b = h(xi + 1, yi), c = h(xi, yi + 1), d = h(xi + 1, yi + 1);
      return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
    }
    return (x, y, oct = 4) => {
      let amp = 1, f = 1, s = 0, n = 0;
      for (let o = 0; o < oct; o++) { s += n2(x * f, y * f) * amp; n += amp; amp *= 0.5; f *= 2.03; }
      return s / n;
    };
  }
  // low-res colour field upscaled smoothly
  function fieldCanvas(w, h, cell, fn) {
    const cw = Math.ceil(w / cell), ch = Math.ceil(h / cell);
    const c = mk(cw, ch), x = c.getContext('2d');
    const img = x.createImageData(cw, ch), d = img.data;
    for (let j = 0; j < ch; j++) {
      for (let i = 0; i < cw; i++) {
        const col = fn(i * cell, j * cell), k = (j * cw + i) * 4;
        d[k] = col[0]; d[k + 1] = col[1]; d[k + 2] = col[2]; d[k + 3] = col[3] === undefined ? 255 : col[3];
      }
    }
    x.putImageData(img, 0, 0);
    return c;
  }
  const mixc = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

  function drawRock(x, cx, cy, s, R) {
    x.drawImage(soft('rgba(0,0,0,0.55)'), cx - s * 1.1 + s * 0.3, cy - s * 0.7 + s * 0.35, s * 2.2, s * 1.4);
    const pts = [];
    const n = 8;
    for (let i = 0; i < n; i++) {
      const a = i / n * TAU, rr = s * (0.72 + R() * 0.32);
      pts.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr * 0.78]);
    }
    poly(x, pts, shade(x, cx, cy, s, '#b9b5aa', '#4d4a45'), 'rgba(30,28,25,0.6)', 1.2);
    // facet highlight + crack
    poly(x, [pts[4], pts[5], pts[6], [cx - s * 0.1, cy - s * 0.1]], 'rgba(255,255,255,0.13)');
    line(x, cx - s * 0.2, cy - s * 0.05, cx + s * 0.25, cy + s * 0.2, 'rgba(40,35,30,0.45)', 1);
    if (R() < 0.6) ellipse(x, cx + s * (R() - 0.5) * 0.6, cy - s * 0.25, s * 0.38, s * 0.2, 'rgba(96,140,60,0.75)');
  }
  function drawBush(x, cx, cy, s, R) {
    x.drawImage(soft('rgba(0,0,0,0.5)'), cx - s * 1.2 + s * 0.3, cy - s * 0.8 + s * 0.4, s * 2.4, s * 1.6);
    const base = ['#2f6a2c', '#3a7533', '#2c5f35'][(R() * 3) | 0];
    for (let i = 0; i < 6; i++) {
      const a = R() * TAU, d = R() * s * 0.45;
      const bx = cx + Math.cos(a) * d, by = cy + Math.sin(a) * d;
      circle(x, bx, by, s * (0.4 + R() * 0.2), shade(x, bx, by, s * 0.5, shadeColor(base, 0.22), shadeColor(base, -0.3)));
    }
    if (R() < 0.5) {
      const bc = R() < 0.5 ? '#d8344a' : '#4a62d8';
      for (let i = 0; i < 6; i++) circle(x, cx + (R() - 0.5) * s, cy + (R() - 0.5) * s * 0.8, 1.8, bc);
    }
  }
  function drawMushrooms(x, cx, cy, R) {
    const n = 5 + (R() * 6 | 0);
    for (let i = 0; i < n; i++) {
      const a = i / n * TAU, rr = 18 + R() * 6;
      const mx = cx + Math.cos(a) * rr, my = cy + Math.sin(a) * rr * 0.8;
      ellipse(x, mx + 1.5, my + 2, 4, 2.4, 'rgba(0,0,0,0.3)');
      circle(x, mx, my, 3.6, shade(x, mx, my, 3.6, '#ffb08a', '#b23a2a'));
      circle(x, mx - 1, my - 1, 0.8, '#fff2e0');
    }
  }
  function drawLog(x, cx, cy, R) {
    const ang = R() * Math.PI, len = 40 + R() * 30;
    x.save(); x.translate(cx, cy); x.rotate(ang);
    x.drawImage(soft('rgba(0,0,0,0.5)'), -len / 2 - 8 + 4, -14 + 5, len + 16, 28);
    const g = x.createLinearGradient(0, -8, 0, 8);
    g.addColorStop(0, '#9a6b3f'); g.addColorStop(0.5, '#6e4a2a'); g.addColorStop(1, '#3e2915');
    x.fillStyle = g; x.fillRect(-len / 2, -8, len, 16);
    for (let i = 0; i < 4; i++) line(x, -len / 2 + 6 + i * len / 4, -6, -len / 2 + 14 + i * len / 4, 5, 'rgba(40,25,10,0.5)', 1);
    ellipse(x, len / 2, 0, 4, 8, '#c49a6a', 0, '#6e4a2a', 1.5);
    circle(x, len / 2, 0, 2.5, '#9a6b3f');
    ellipse(x, -len / 4, -7, 7, 3, 'rgba(96,140,60,0.8)');
    x.restore();
  }
  function drawPillar(x, cx, cy, R) {
    x.drawImage(soft('rgba(0,0,0,0.55)'), cx - 20 + 10, cy - 14 + 10, 40, 28);
    circle(x, cx, cy, 15, shade(x, cx, cy, 15, '#d4ccbb', '#7a7264'), '#4d473d', 1.5);
    for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; line(x, cx + Math.cos(a) * 9, cy + Math.sin(a) * 9, cx + Math.cos(a) * 14, cy + Math.sin(a) * 14, 'rgba(80,72,60,0.6)', 1); }
    circle(x, cx, cy, 8, 'rgba(255,255,255,0.12)');
    // fallen chunk
    const a = R() * TAU;
    const fx = cx + Math.cos(a) * 30, fy = cy + Math.sin(a) * 24;
    x.save(); x.translate(fx, fy); x.rotate(a);
    x.drawImage(soft('rgba(0,0,0,0.45)'), -16, -8, 36, 22);
    x.fillStyle = shade(x, 0, 0, 14, '#cfc7b6', '#7a7264'); x.fillRect(-14, -9, 28, 18);
    x.strokeStyle = '#4d473d'; x.lineWidth = 1.2; x.strokeRect(-14, -9, 28, 18);
    x.restore();
    if (R() < 0.7) ellipse(x, cx + 6, cy - 6, 6, 3, 'rgba(96,140,60,0.8)');
  }

  // ---- winter helpers
  function snowCap(x, cx, cy, rx, ry, a = 0.95) {
    ellipse(x, cx + rx * 0.12, cy + ry * 0.35, rx, ry * 0.9, 'rgba(90,120,170,0.25)');
    ellipse(x, cx, cy, rx, ry, shade(x, cx, cy, Math.max(rx, ry), `rgba(255,255,255,${a})`, `rgba(205,222,240,${a})`));
  }
  function drawPresent(x, cx, cy, R) {
    const s = 7 + R() * 6, cols = [['#e0383a', '#8a1416'], ['#2e8a4a', '#12452a'], ['#3a6ad8', '#1a3070'], ['#e8b030', '#8a5a08'], ['#8a4ad0', '#3e1a70']];
    const [c1, c2] = cols[(R() * cols.length) | 0], rib = R() < 0.5 ? '#f2d060' : '#f4f4f4';
    x.drawImage(soft('rgba(0,0,30,0.45)'), cx - s * 1.2 + 3, cy - s * 0.8 + 4, s * 2.6, s * 2);
    x.fillStyle = shade(x, cx, cy, s * 1.2, c1, c2); x.fillRect(cx - s, cy - s * 0.8, s * 2, s * 1.6);
    x.strokeStyle = 'rgba(0,0,0,0.4)'; x.lineWidth = 1; x.strokeRect(cx - s, cy - s * 0.8, s * 2, s * 1.6);
    x.fillStyle = rib; x.fillRect(cx - s * 0.15, cy - s * 0.8, s * 0.3, s * 1.6); x.fillRect(cx - s, cy - s * 0.12, s * 2, s * 0.24);
    ellipse(x, cx - s * 0.3, cy - s * 0.1, s * 0.35, s * 0.2, rib, -0.5); ellipse(x, cx + s * 0.3, cy - s * 0.1, s * 0.35, s * 0.2, rib, 0.5);
    snowCap(x, cx - s * 0.4, cy - s * 0.55, s * 0.5, s * 0.22, 0.85);
  }
  function drawCandyCane(x, cx, cy, R) {
    const ang = R() * TAU, L = 22 + R() * 10;
    x.save(); x.translate(cx, cy); x.rotate(ang);
    x.drawImage(soft('rgba(0,0,30,0.4)'), -L / 2 - 4, -4, L + 14, 14);
    x.beginPath(); x.moveTo(-L / 2, 0); x.lineTo(L / 2, 0); x.arc(L / 2, -6, 6, Math.PI / 2, -Math.PI / 2, true);
    x.lineCap = 'round'; x.strokeStyle = '#f6f6f6'; x.lineWidth = 4.5; x.stroke();
    x.setLineDash([3.5, 3.5]); x.strokeStyle = '#d8282c'; x.lineWidth = 4.5; x.stroke(); x.setLineDash([]);
    x.restore();
  }
  function drawSnowman(x, cx, cy, R) {
    x.drawImage(soft('rgba(0,0,40,0.4)'), cx - 22 + 6, cy - 16 + 8, 48, 38);
    circle(x, cx, cy + 6, 16, shade(x, cx, cy + 6, 16, '#ffffff', '#b8cbe0'));
    circle(x, cx - 2, cy - 4, 11, shade(x, cx - 2, cy - 4, 11, '#ffffff', '#b8cbe0'));
    circle(x, cx - 3, cy - 12, 7.5, shade(x, cx - 3, cy - 12, 7.5, '#ffffff', '#b8cbe0'));
    ellipse(x, cx - 4, cy - 16, 6, 3, '#1a1a22'); ellipse(x, cx - 4, cy - 18, 3.6, 2.6, '#26262e');
    poly(x, [[cx + 2, cy - 12], [cx + 9, cy - 11], [cx + 2, cy - 10]], '#f08a20');
    for (const yy of [-6, -2, 2]) circle(x, cx - 1, cy + yy, 1.2, '#1a1a22');
    line(x, cx - 9, cy - 5, cx - 13, cy - 8, '#d8282c', 3); // scarf tail
  }
  function drawHolly(x, cx, cy, s, R) {
    x.drawImage(soft('rgba(0,0,30,0.45)'), cx - s * 1.2 + s * 0.3, cy - s * 0.8 + s * 0.4, s * 2.4, s * 1.6);
    for (let i = 0; i < 7; i++) {
      const a = R() * TAU, d = R() * s * 0.45, bx = cx + Math.cos(a) * d, by = cy + Math.sin(a) * d;
      circle(x, bx, by, s * (0.38 + R() * 0.18), shade(x, bx, by, s * 0.5, '#3f8a46', '#12381a'));
    }
    for (let i = 0; i < 7; i++) circle(x, cx + (R() - 0.5) * s * 0.9, cy + (R() - 0.5) * s * 0.7, 2.2, shade(x, cx, cy, 3, '#ff5a5a', '#a01010'));
    snowCap(x, cx - s * 0.25, cy - s * 0.35, s * 0.6, s * 0.35);
  }

  // canopy (drawn on the overlay layer, above units)
  function drawCanopy(x, cx, cy, s, R, kind) {
    if (kind === 'snowpine') {
      for (let l = 0; l < 4; l++) {
        const rr = s * (1 - l * 0.2), pts = [], n = 10;
        for (let i = 0; i < n * 2; i++) {
          const a = i / (n * 2) * TAU + l * 0.35;
          const rad = i % 2 ? rr * 0.6 : rr * (0.92 + R() * 0.1);
          pts.push([cx + Math.cos(a) * rad - l * s * 0.03, cy + Math.sin(a) * rad - l * s * 0.06]);
        }
        poly(x, pts, ['#173a2a', '#1f4a33', '#295a3e', '#34684a'][l], l === 0 ? 'rgba(8,20,16,0.7)' : null, 1.5);
        // snow resting on the upper-left of each tier
        for (let k = 0; k < 6; k++) {
          const a = -2.4 + (R() - 0.5) * 1.8, d = rr * (0.35 + R() * 0.5);
          snowCap(x, cx + Math.cos(a) * d - l * s * 0.03, cy + Math.sin(a) * d - l * s * 0.06, rr * (0.16 + R() * 0.1), rr * (0.1 + R() * 0.06), 0.92);
        }
      }
      snowCap(x, cx - s * 0.12, cy - s * 0.28, s * 0.14, s * 0.12);
      return;
    }
    if (kind === 'pine') {
      for (let l = 0; l < 4; l++) {
        const rr = s * (1 - l * 0.2), pts = [], n = 10;
        for (let i = 0; i < n * 2; i++) {
          const a = i / (n * 2) * TAU + l * 0.35;
          const rad = i % 2 ? rr * 0.6 : rr * (0.92 + R() * 0.1);
          pts.push([cx + Math.cos(a) * rad - l * s * 0.03, cy + Math.sin(a) * rad - l * s * 0.06]);
        }
        const c = ['#173d22', '#1f4f2b', '#296235', '#357642'][l];
        poly(x, pts, c, l === 0 ? 'rgba(8,20,10,0.7)' : null, 1.5);
      }
      circle(x, cx - s * 0.12, cy - s * 0.25, s * 0.14, '#4c9655');
    } else {
      const base = ['#2a5c27', '#336a2c', '#3c7631', '#2d6634', '#45732a'][(R() * 5) | 0];
      const blobs = 6 + Math.floor(R() * 3);
      const bl = [];
      for (let i = 0; i < blobs; i++) {
        const a = R() * TAU, d = R() * s * 0.45;
        bl.push([cx + Math.cos(a) * d, cy + Math.sin(a) * d, s * (0.42 + R() * 0.22)]);
      }
      // dark outline & under-layer
      for (const b of bl) circle(x, b[0], b[1], b[2] + 2, 'rgba(10,25,8,0.8)');
      for (const b of bl) circle(x, b[0], b[1], b[2], shadeColor(base, -0.25));
      for (const b of bl) {
        const bx = b[0] - s * 0.1, by = b[1] - s * 0.13;
        circle(x, bx, by, b[2] * 0.8, shade(x, bx, by, b[2] * 0.9, shadeColor(base, 0.25), base));
      }
      // leaf clusters + sun highlights
      for (let i = 0; i < 22; i++) {
        const a = R() * TAU, d = R() * s * 0.75;
        const lx = cx + Math.cos(a) * d - s * 0.12, ly = cy + Math.sin(a) * d - s * 0.16;
        circle(x, lx, ly, s * (0.05 + R() * 0.05), R() < 0.5 ? 'rgba(170,225,120,0.28)' : 'rgba(20,50,15,0.3)');
      }
      if (R() < 0.25) for (let i = 0; i < 5; i++) circle(x, cx + (R() - 0.5) * s, cy + (R() - 0.5) * s, 2.5, R() < 0.5 ? '#f05a5a' : '#ffe17a');
    }
  }

  function drawPond(x, cx, cy, r, R, N, frozen) {
    const pts = [];
    for (let i = 0; i < 40; i++) {
      const a = i / 40 * TAU;
      const rr = r * (0.75 + N(Math.cos(a) * 2 + cx * 0.01, Math.sin(a) * 2 + cy * 0.01, 2) * 0.5);
      pts.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr * 0.78]);
    }
    const expand = (k) => pts.map(p => [cx + (p[0] - cx) * k, cy + (p[1] - cy) * k]);
    poly(x, expand(1.18), 'rgba(110,90,60,0.85)');
    poly(x, expand(1.08), '#5d5236');
    const g = x.createRadialGradient(cx - r * 0.2, cy - r * 0.2, r * 0.1, cx, cy, r);
    if (frozen) { g.addColorStop(0, '#eaf8ff'); g.addColorStop(0.6, '#b8dcf0'); g.addColorStop(1, '#7aa8c8'); }
    else { g.addColorStop(0, '#3f9ac0'); g.addColorStop(0.7, '#1f5f86'); g.addColorStop(1, '#173e58'); }
    poly(x, pts, g);
    if (frozen) {
      for (let i = 0; i < 9; i++) { // cracks and frost
        const a = R() * TAU, l = r * (0.3 + R() * 0.5);
        x.beginPath(); x.moveTo(cx, cy);
        let px2 = cx, py2 = cy;
        for (let k = 1; k <= 4; k++) { px2 = cx + Math.cos(a + (R() - 0.5) * 0.5) * l * k / 4; py2 = cy + Math.sin(a + (R() - 0.5) * 0.5) * l * k / 4 * 0.78; x.lineTo(px2, py2); }
        x.strokeStyle = 'rgba(255,255,255,0.7)'; x.lineWidth = 1; x.stroke();
      }
      for (let i = 0; i < 6; i++) snowCap(x, cx + (R() - 0.5) * r * 1.4, cy + (R() - 0.5) * r, 8 + R() * 10, 4 + R() * 5, 0.8);
      return;
    }
    // shore stones
    for (let i = 0; i < 18; i++) {
      const p = pts[(R() * pts.length) | 0], s = 3 + R() * 5;
      const px = cx + (p[0] - cx) * 1.1, py = cy + (p[1] - cy) * 1.1;
      ellipse(x, px, py, s, s * 0.7, shade(x, px, py, s, '#c9c3b3', '#6d675b'));
    }
    // lily pads
    for (let i = 0; i < 7; i++) {
      const a = R() * TAU, d = R() * r * 0.6;
      const lx = cx + Math.cos(a) * d, ly = cy + Math.sin(a) * d * 0.75, s = 6 + R() * 6;
      x.beginPath(); x.moveTo(lx, ly); x.arc(lx, ly, s, a + 0.3, a + TAU - 0.3); x.closePath();
      x.fillStyle = '#4f9a3c'; x.fill(); x.strokeStyle = '#2e6a25'; x.lineWidth = 1; x.stroke();
      if (R() < 0.35) circle(x, lx, ly, 2.6, '#ffb0d8');
    }
    // reeds
    for (let i = 0; i < 26; i++) {
      const p = pts[(R() * pts.length) | 0];
      const px = cx + (p[0] - cx) * 1.12, py = cy + (p[1] - cy) * 1.12;
      for (let k = 0; k < 3; k++) {
        const a = -Math.PI / 2 + (R() - 0.5) * 0.9, l = 10 + R() * 12;
        line(x, px, py, px + Math.cos(a) * l, py + Math.sin(a) * l, R() < 0.5 ? '#6a8a3a' : '#88a04a', 1.6);
      }
    }
  }

  const PONDS = [{ x: 680, y: 1080, r: 95 }, { x: 1180, y: 1610, r: 80 }, { x: 1230, y: 420, r: 75 }];

  function buildTerrain(scale, theme) {
    const W = theme === 'xmas';
    const c = mk(WORLD_W * scale, WORLD_H * scale), x = c.getContext('2d');
    const canopy = mk(WORLD_W, WORLD_H), cx2 = canopy.getContext('2d');
    x.scale(scale, scale);
    const R = rng(1337), N = makeNoise(7), N2 = makeNoise(99);

    // ---- ground colour field
    const lush = W ? [200, 214, 232] : [34, 70, 30], mid = W ? [228, 238, 248] : [68, 112, 44], light = W ? [250, 252, 255] : [104, 142, 58],
      dry = W ? [212, 224, 240] : [138, 132, 70], dark = W ? [110, 130, 165] : [24, 48, 24];
    const ground = fieldCanvas(WORLD_W, WORLD_H, 6, (px, py) => {
      const n = N(px / 300, py / 300, 4), d = N2(px / 55, py / 55, 3), dr = N(px / 520 + 40, py / 520 + 17, 3);
      let col = n < 0.5 ? mixc(lush, mid, n / 0.5) : mixc(mid, light, (n - 0.5) / 0.5);
      if (dr > 0.6) col = mixc(col, dry, Math.min(1, (dr - 0.6) * 2.2));
      const pd = pathDist(px, py);
      if (pd < 150) col = mixc(col, W ? [190, 202, 218] : [96, 120, 52], (1 - pd / 150) * 0.3); // trampled near road
      const edge = Math.min(px, WORLD_W - px, py) / 160;
      if (edge < 1) col = mixc(dark, col, Math.max(0, edge));
      const k = W ? 0.94 + d * 0.1 : 0.85 + d * 0.3;
      return [Math.min(255, col[0] * k), Math.min(255, col[1] * k), Math.min(255, col[2] * k)];
    });
    x.imageSmoothingEnabled = true;
    x.drawImage(ground, 0, 0, WORLD_W, WORLD_H);

    // ---- grass blades (batched)
    const gcol = W ? ['#8a8a6a', '#a09a78', '#6a6e5a', '#b8c8d8', '#ffffff', '#d8e4f0', '#c0ccda'] : ['#4f7f38', '#5c8f40', '#3a6429', '#6b9a48', '#456f31', '#2f5524', '#7aa84f'];
    const gb = gcol.map(() => [new Path2D(), new Path2D()]);
    for (let i = 0; i < (W ? 9000 : 32000); i++) {
      const px = R() * WORLD_W, py = R() * WORLD_H;
      if (pathDist(px, py) < 64) continue;
      const len = 3 + R() * 7, a = -Math.PI / 2 + (R() - 0.5) * 1.2;
      const path = gb[(R() * gcol.length) | 0][R() < 0.5 ? 0 : 1];
      path.moveTo(px, py); path.lineTo(px + Math.cos(a) * len, py + Math.sin(a) * len);
    }
    x.lineCap = 'round'; x.lineWidth = 1.4;
    gcol.forEach((col, k) => { x.strokeStyle = col; x.globalAlpha = 0.55; x.stroke(gb[k][0]); x.globalAlpha = 0.9; x.stroke(gb[k][1]); });
    x.globalAlpha = 1;

    // ---- road: soft AO edge, dirt texture clipped to the road shape, stone edging
    x.save();
    x.shadowColor = 'rgba(10,8,4,0.7)'; x.shadowBlur = 22 * scale;
    strokePath(x, 160, W ? 'rgba(120,140,170,0.8)' : 'rgba(60,45,28,0.9)');
    x.restore();
    const mask = mk(WORLD_W * scale, WORLD_H * scale), mx = mask.getContext('2d');
    mx.scale(scale, scale);
    strokePath(mx, 152, '#fff');
    mx.globalCompositeOperation = 'source-in';
    const dirt = fieldCanvas(WORLD_W, WORLD_H, 5, (px, py) => {
      const n = N2(px / 90, py / 90, 4), d = N(px / 18, py / 18, 2);
      const col = W ? mixc([168, 182, 200], [222, 230, 240], n) : mixc([104, 80, 52], [158, 128, 88], n);
      const k = 0.82 + d * 0.32;
      return [col[0] * k, col[1] * k, col[2] * k];
    });
    mx.imageSmoothingEnabled = true;
    mx.drawImage(dirt, 0, 0, WORLD_W, WORLD_H);
    // worn centre + ruts
    mx.globalCompositeOperation = 'source-atop';
    strokePath(mx, 70, W ? 'rgba(160,180,205,0.3)' : 'rgba(210,180,130,0.13)');
    for (const o of [-28, 28]) {
      mx.beginPath();
      for (let i = 0; i < PATH.length; i++) {
        const a = PATH[Math.max(0, i - 1)], b = PATH[Math.min(PATH.length - 1, i + 1)];
        const ang = Math.atan2(b[1] - a[1], b[0] - a[0]) + Math.PI / 2;
        const px = PATH[i][0] + Math.cos(ang) * o, py = PATH[i][1] + Math.sin(ang) * o;
        if (i === 0) mx.moveTo(px, py); else mx.lineTo(px, py);
      }
      mx.lineWidth = 10; mx.strokeStyle = W ? 'rgba(90,110,140,0.3)' : 'rgba(55,40,22,0.22)'; mx.lineJoin = 'round'; mx.stroke();
    }
    // speckles
    const pcol = W ? ['#ffffff', '#e8f0fa', '#a8b8cc', '#8898ae', '#ffffff', '#c8d6e6'] : ['#a3845b', '#6f563a', '#94764f', '#7a5f40', '#b09068', '#c2a678'];
    const pb = pcol.map(() => new Path2D());
    for (let i = 0; i < 9000; i++) {
      const p = pointOnPath(R), off = (R() - 0.5) * 150;
      const px = p.x + Math.cos(p.ang + Math.PI / 2) * off, py = p.y + Math.sin(p.ang + Math.PI / 2) * off;
      const rx = 0.8 + R() * 2.4, ry = 0.8 + R() * 1.6;
      const path = pb[(R() * pcol.length) | 0];
      path.moveTo(px + rx, py); path.ellipse(px, py, rx, ry, 0, 0, TAU);
    }
    mx.globalAlpha = 0.55;
    pcol.forEach((col, k) => { mx.fillStyle = col; mx.fill(pb[k]); });
    mx.globalAlpha = 1;
    x.setTransform(1, 0, 0, 1, 0, 0);
    x.drawImage(mask, 0, 0);
    x.setTransform(scale, 0, 0, scale, 0, 0);
    mask.width = mask.height = 1; // free memory
    // pebbles
    for (let i = 0; i < 380; i++) {
      const p = pointOnPath(R), off = (R() - 0.5) * 140;
      const px = p.x + Math.cos(p.ang + Math.PI / 2) * off, py = p.y + Math.sin(p.ang + Math.PI / 2) * off;
      const s = 1.5 + R() * 3.5;
      ellipse(x, px + 1, py + 1.5, s, s * 0.7, 'rgba(0,0,0,0.3)');
      ellipse(x, px, py, s, s * 0.7, shade(x, px, py, s, '#d6cebb', '#7a7262'));
    }
    // edging stones along both road borders
    for (let i = 0; i < 1300; i++) {
      const p = pointOnPath(R), side = R() < 0.5 ? -1 : 1, off = side * (74 + R() * 6);
      const px = p.x + Math.cos(p.ang + Math.PI / 2) * off, py = p.y + Math.sin(p.ang + Math.PI / 2) * off;
      if (py < 120 || py > WORLD_H - 140) continue;
      const s = 3.5 + R() * 4;
      ellipse(x, px + 1.5, py + 2, s * 1.1, s * 0.8, 'rgba(0,0,0,0.35)');
      ellipse(x, px, py, s * 1.1, s * 0.8, shade(x, px, py, s, '#bdb6a6', '#6a6458'), R() * 3);
      if (W) snowCap(x, px - s * 0.2, py - s * 0.3, s * 0.9, s * 0.55, 0.9);
    }
    // grass tufts overhanging the edges
    const tuft = new Path2D();
    for (let i = 0; i < 2200; i++) {
      const p = pointOnPath(R), side = R() < 0.5 ? -1 : 1, off = side * (66 + R() * 22);
      const px = p.x + Math.cos(p.ang + Math.PI / 2) * off, py = p.y + Math.sin(p.ang + Math.PI / 2) * off;
      for (let k = 0; k < 4; k++) {
        const a = -Math.PI / 2 + (R() - 0.5) * 1.5, len = 4 + R() * 8;
        tuft.moveTo(px, py); tuft.lineTo(px + Math.cos(a) * len, py + Math.sin(a) * len);
      }
    }
    if (!W) {
      x.lineWidth = 1.6; x.strokeStyle = '#4f8236'; x.stroke(tuft);
      x.globalAlpha = 0.6; x.strokeStyle = '#7bab50'; x.lineWidth = 1; x.stroke(tuft); x.globalAlpha = 1;
    } else {
      // snow banks along the cleared road
      for (let i = 0; i < 700; i++) {
        const p = pointOnPath(R), side = R() < 0.5 ? -1 : 1, off = side * (80 + R() * 14);
        x.globalAlpha = 0.75;
        x.drawImage(soft('rgba(255,255,255,0.95)'), p.x + Math.cos(p.ang + Math.PI / 2) * off - 12, p.y + Math.sin(p.ang + Math.PI / 2) * off - 8, 24, 16);
      }
      x.globalAlpha = 1;
    }

    // ---- flowers (clusters)
    const fl = ['#f4f1de', '#f2cc4f', '#c88de0', '#ef8fa8', '#8fd0f0', '#ff9a5a'];
    if (W) {
      for (let i = 0; i < 160; i++) { const px = R() * WORLD_W, py = R() * WORLD_H, r = 30 + R() * 70; x.globalAlpha = 0.5; x.drawImage(soft('rgba(255,255,255,0.9)'), px - r, py - r * 0.6, r * 2, r * 1.2); x.drawImage(soft('rgba(120,150,200,0.25)'), px - r * 0.8 + r * 0.3, py + r * 0.2, r * 1.6, r * 0.6); }
      x.globalAlpha = 1;
      for (let i = 0; i < 1500; i++) circle(x, R() * WORLD_W, R() * WORLD_H, 0.7 + R() * 0.8, R() < 0.5 ? 'rgba(255,255,255,0.95)' : 'rgba(200,230,255,0.9)');
    }
    for (let i = 0; i < (W ? 0 : 260); i++) {
      const px = R() * WORLD_W, py = R() * WORLD_H;
      if (nearPath(px, py, 100)) continue;
      const col = fl[(R() * fl.length) | 0];
      for (let k = 0; k < 7; k++) {
        const fx = px + (R() - 0.5) * 34, fy = py + (R() - 0.5) * 26;
        circle(x, fx + 0.6, fy + 0.8, 2.2, 'rgba(0,0,0,0.25)');
        circle(x, fx, fy, 2 + R() * 0.8, col);
        circle(x, fx, fy, 0.8, '#ffe680');
      }
    }

    // ---- fountain plaza
    const F = FOUNTAIN;
    x.drawImage(soft('rgba(0,0,0,0.6)'), F.x - 175, F.y - 165, 350, 340);
    circle(x, F.x, F.y, 146, '#5e5a52');
    circle(x, F.x, F.y, 142, shade(x, F.x, F.y, 142, '#aaa597', '#77736a'));
    for (let ring = 0; ring < 4; ring++) {
      const rr = 40 + ring * 26, n = 10 + ring * 7;
      for (let i = 0; i < n; i++) {
        const a = i / n * TAU + ring;
        x.beginPath(); x.arc(F.x, F.y, rr + 12, a, a + TAU / n - 0.05);
        x.arc(F.x, F.y, rr - 12, a + TAU / n - 0.05, a, true); x.closePath();
        x.fillStyle = ['#9d988d', '#b2ada2', '#8d897f', '#a6a194'][(i + ring) % 4];
        x.fill();
        x.strokeStyle = 'rgba(40,35,30,0.45)'; x.lineWidth = 1.5; x.stroke();
      }
    }
    for (let i = 0; i < 8; i++) { // little pillars around the plaza
      const a = i / 8 * TAU + 0.2, px = F.x + Math.cos(a) * 150, py = F.y + Math.sin(a) * 150;
      if (py > F.y + 60 && Math.abs(px - F.x) < 90) continue;
      x.drawImage(soft('rgba(0,0,0,0.5)'), px - 10, py - 4, 26, 20);
      circle(x, px, py, 9, shade(x, px, py, 9, '#d8d2c4', '#7c776b'), '#4d473d', 1);
    }
    circle(x, F.x, F.y, 50, '#5d594f');
    circle(x, F.x, F.y, 46, shade(x, F.x, F.y, 46, '#8c877c', '#5d594f'));
    circle(x, F.x, F.y, 40, W ? shade(x, F.x, F.y, 40, '#f2fbff', '#9ccbe8') : shade(x, F.x, F.y, 40, '#86dcff', '#165f8c'));
    if (W) for (let i = 0; i < 14; i++) { const a = R() * TAU, d = 60 + R() * 80; snowCap(x, F.x + Math.cos(a) * d, F.y + Math.sin(a) * d, 10 + R() * 16, 5 + R() * 7, 0.85); }

    // ---- spawn ring
    x.drawImage(soft('rgba(0,0,0,0.7)'), SPAWN.x - 120, 60 - 110, 240, 230);
    circle(x, SPAWN.x, 60, 88, '#3e3844');
    for (let i = 0; i < 14; i++) {
      const a = i / 14 * TAU, px = SPAWN.x + Math.cos(a) * 80, py = 60 + Math.sin(a) * 80;
      circle(x, px, py, 12, shade(x, px, py, 12, '#948c9e', '#3a3442'), '#221d28', 1);
      if (i % 2) circle(x, px, py, 4, '#a06ad8');
    }
    circle(x, SPAWN.x, 60, 66, '#140b18');

    // ---- props
    const placed = [];
    const ok = (px, py, pad, own) => {
      if (nearPath(px, py, pad)) return false;
      if (U.dist(px, py, F.x, F.y) < 240) return false;
      if (U.dist(px, py, SPAWN.x, 60) < 170) return false;
      if (py > WORLD_H - 130) return false;
      for (const p of PONDS) if (U.dist(px, py, p.x, p.y) < p.r * 1.3 + own) return false;
      for (const p of placed) if (U.dist(px, py, p[0], p[1]) < p[2] + own) return false;
      return true;
    };
    for (const p of PONDS) drawPond(x, p.x, p.y, p.r, R, N, W);
    // ruins near bends
    for (const [px, py] of [[470, 560], [1130, 1060], [470, 1530], [1100, 760]]) {
      if (!ok(px, py, 95, 30)) continue;
      if (W) drawSnowman(x, px, py, R); else drawPillar(x, px, py, R);
      placed.push([px, py, 40]);
    }
    for (let i = 0; i < 26; i++) {
      const px = R() * WORLD_W, py = R() * WORLD_H;
      if (!ok(px, py, 100, 40)) continue;
      placed.push([px, py, 40]);
      const t = R();
      if (W) { if (t < 0.45) drawPresent(x, px, py, R); else if (t < 0.75) drawCandyCane(x, px, py, R); else drawSnowman(x, px, py, R); }
      else if (t < 0.4) drawLog(x, px, py, R); else drawMushrooms(x, px, py, R);
    }
    for (let i = 0; i < 120; i++) {
      const px = R() * WORLD_W, py = R() * WORLD_H, s = 7 + R() * 15;
      if (!ok(px, py, 96, s)) continue;
      placed.push([px, py, s]); drawRock(x, px, py, s, R);
      if (W) snowCap(x, px - s * 0.15, py - s * 0.3, s * 0.75, s * 0.45);
    }
    for (let i = 0; i < 90; i++) {
      const px = R() * WORLD_W, py = R() * WORLD_H, s = 12 + R() * 12;
      if (!ok(px, py, 96, s)) continue;
      placed.push([px, py, s]); if (W) drawHolly(x, px, py, s, R); else drawBush(x, px, py, s, R);
    }

    // ---- trees: shadows + trunks on the ground, canopies on the overlay
    const trees = [];
    const tryTree = (px, py, s) => {
      if (!ok(px, py, 112 + s * 0.4, s * 0.7)) return;
      trees.push([px, py, s, W ? 'snowpine' : R() < 0.35 ? 'pine' : 'oak']);
      placed.push([px, py, s * 0.75]);
    };
    for (let i = 0; i < 320; i++) {
      const side = i % 4;
      let px, py;
      if (side === 0) { px = R() * 120; py = R() * WORLD_H; }
      else if (side === 1) { px = WORLD_W - R() * 120; py = R() * WORLD_H; }
      else if (side === 2) { px = R() * WORLD_W; py = R() * 100; }
      else { px = R() * WORLD_W; py = R() * WORLD_H; }
      tryTree(px, py, 34 + R() * 32);
    }
    // groves
    for (let g = 0; g < 12; g++) {
      const gx = R() * WORLD_W, gy = 150 + R() * (WORLD_H - 400);
      for (let k = 0; k < 7; k++) tryTree(gx + (R() - 0.5) * 160, gy + (R() - 0.5) * 140, 30 + R() * 24);
    }
    trees.sort((a, b) => a[1] - b[1]);
    for (const t of trees) {
      x.drawImage(soft(W ? 'rgba(40,60,100,0.45)' : 'rgba(0,10,0,0.62)'), t[0] - t[2] * 1.25 + t[2] * 0.45, t[1] - t[2] * 1.0 + t[2] * 0.5, t[2] * 2.5, t[2] * 2.0);
      circle(x, t[0] + 2, t[1] + 4, t[2] * 0.2, '#3a2614');
      circle(x, t[0], t[1], t[2] * 0.16, '#5a3c20');
    }
    for (const t of trees) drawCanopy(cx2, t[0], t[1], t[2], R, t[3]);

    // ---- southern wall with gate
    const wy = WORLD_H - 70;
    x.drawImage(soft('rgba(0,0,0,0.7)'), -100, wy - 60, WORLD_W + 200, 120);
    for (let row = 0; row < 4; row++) {
      for (let col = 0; col < 60; col++) {
        const bw = 44, bh = 18, bx = col * bw - (row % 2) * 22, by = wy + row * bh;
        if (bx + bw > 690 && bx < 910) continue;
        const t = R();
        x.fillStyle = t < 0.33 ? '#8a8378' : t < 0.66 ? '#7a7368' : '#958e82';
        x.fillRect(bx + 1, by + 1, bw - 2, bh - 2);
        x.fillStyle = 'rgba(255,255,255,0.1)'; x.fillRect(bx + 1, by + 1, bw - 2, 3);
        x.fillStyle = 'rgba(0,0,0,0.18)'; x.fillRect(bx + 1, by + bh - 4, bw - 2, 3);
        if (R() < 0.15) ellipse(x, bx + R() * bw, by + 3, 7, 3, 'rgba(96,140,60,0.7)');
      }
    }
    // crenellations
    for (let col = 0; col < 40; col++) {
      const bx = col * 44 + 4;
      if (bx + 34 > 690 && bx < 910) continue;
      x.fillStyle = '#a39b8e'; x.fillRect(bx, wy - 14, 30, 14);
      x.fillStyle = 'rgba(0,0,0,0.25)'; x.fillRect(bx, wy - 3, 30, 3);
    }
    for (const tx of [660, 940]) {
      x.drawImage(soft('rgba(0,0,0,0.6)'), tx - 60, wy - 30, 130, 120);
      circle(x, tx, wy + 22, 44, '#4f4a42');
      circle(x, tx, wy + 22, 42, shade(x, tx, wy + 22, 42, '#b3ac9f', '#5f594f'));
      for (let i = 0; i < 10; i++) {
        const a = i / 10 * TAU;
        circle(x, tx + Math.cos(a) * 36, wy + 22 + Math.sin(a) * 36, 6, shade(x, tx + Math.cos(a) * 36, wy + 22 + Math.sin(a) * 36, 6, '#a39b8e', '#5a544a'));
      }
      circle(x, tx, wy + 22, 26, '#2e2a25');
    }
    if (W) {
      for (let col = 0; col < 40; col++) { const bx = col * 44 + 4; if (bx + 34 > 690 && bx < 910) continue; snowCap(x, bx + 15, wy - 14, 17, 4.5); }
      for (const tx of [660, 940]) snowCap(x, tx - 6, wy + 10, 30, 14, 0.9);
      for (let i = 0; i < 70; i++) { const ix = R() * WORLD_W; if (ix > 690 && ix < 910) continue; poly(x, [[ix - 2, wy - 2], [ix + 2, wy - 2], [ix, wy + 6 + R() * 8]], 'rgba(220,240,255,0.85)'); }
    }
    x.fillStyle = '#1e1712'; x.fillRect(700, wy + 4, 200, 66);
    for (let i = 0; i < 9; i++) line(x, 708 + i * 23, wy + 4, 708 + i * 23, wy + 70, '#4a3a2a', 4);
    for (let i = 0; i < 3; i++) line(x, 700, wy + 18 + i * 20, 900, wy + 18 + i * 20, '#3a2c1e', 3);
    return { ground: c, canopy };
  }

  // river that separates the two lanes
  function buildRiver(gap, scale, theme) {
    const W = theme === 'xmas';
    const c = mk(gap * scale, WORLD_H * scale), x = c.getContext('2d');
    x.scale(scale, scale);
    const R = rng(4242), N = makeNoise(31);
    const bankL = y => 70 + N(3, y / 260, 3) * 70, bankR = y => gap - 70 - N(9, y / 260, 3) * 70;
    // banks (grass to sand)
    const field = fieldCanvas(gap, WORLD_H, 6, (px, py) => {
      const l = bankL(py), r = bankR(py);
      const n = N(px / 60, py / 60, 3);
      if (px > l && px < r) {
        const t = Math.min(px - l, r - px) / ((r - l) / 2);
        if (W) return mixc([236, 248, 255], [150, 196, 226], Math.min(1, t * 1.3)).map(v => Math.min(255, v * (0.94 + n * 0.1)));
        return mixc([60, 120, 140], [18, 58, 96], Math.min(1, t * 1.3)).map(v => v * (0.9 + n * 0.2));
      }
      const d = px <= l ? l - px : px - r;
      const sand = W ? [214, 224, 238] : [150, 132, 90], grass = W ? [236, 242, 250] : [56, 96, 40];
      const col = d < 26 ? mixc(W ? [170, 186, 206] : [96, 84, 58], sand, d / 26) : mixc(sand, grass, Math.min(1, (d - 26) / 40));
      const k = W ? 0.95 + n * 0.08 : 0.85 + n * 0.3;
      return [Math.min(255, col[0] * k), Math.min(255, col[1] * k), Math.min(255, col[2] * k)];
    });
    x.imageSmoothingEnabled = true;
    x.drawImage(field, 0, 0, gap, WORLD_H);
    // rocks in and along the river
    for (let i = 0; i < 70; i++) {
      const py = R() * WORLD_H, side = R();
      const px = side < 0.4 ? bankL(py) + (R() - 0.3) * 30 : side < 0.8 ? bankR(py) + (R() - 0.7) * 30 : U.lerp(bankL(py), bankR(py), R());
      const rs = 6 + R() * 14;
      drawRock(x, px, py, rs, R);
      if (W) snowCap(x, px - rs * 0.15, py - rs * 0.3, rs * 0.75, rs * 0.45);
    }
    if (W) for (let i = 0; i < 160; i++) { // cracks in the ice
      const py = R() * WORLD_H, px = U.lerp(bankL(py) + 20, bankR(py) - 20, R()), a = R() * TAU, l = 10 + R() * 30;
      line(x, px, py, px + Math.cos(a) * l, py + Math.sin(a) * l, 'rgba(255,255,255,0.65)', 1);
    }
    // reeds
    const reed = new Path2D();
    for (let i = 0; i < 500; i++) {
      const py = R() * WORLD_H, px = (R() < 0.5 ? bankL(py) - 4 : bankR(py) + 4) + (R() - 0.5) * 16;
      for (let k = 0; k < 3; k++) { const a = -Math.PI / 2 + (R() - 0.5) * 1, l = 8 + R() * 14; reed.moveTo(px, py); reed.lineTo(px + Math.cos(a) * l, py + Math.sin(a) * l); }
    }
    x.strokeStyle = W ? '#a89a7a' : '#7a9a44'; x.lineWidth = 1.6; x.stroke(reed);
    c.bankL = bankL; c.bankR = bankR;
    return c;
  }

  function buildClouds() {
    const c = mk(512, 512), x = c.getContext('2d');
    const R = rng(77);
    for (let i = 0; i < 9; i++) {
      const cx = 60 + R() * 392, cy = 60 + R() * 392, r = 50 + R() * 90;
      for (let k = 0; k < 6; k++) {
        const bx = cx + (R() - 0.5) * r, by = cy + (R() - 0.5) * r * 0.6, br = r * (0.5 + R() * 0.5);
        x.drawImage(soft('rgba(0,0,0,0.5)'), bx - br, by - br, br * 2, br * 2);
      }
    }
    return c;
  }

  return { buildTerrain, buildRiver, buildClouds, PONDS, glow, soft, circle, ellipse, line, poly, shadeColor, mk };
})();
