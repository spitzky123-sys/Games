'use strict';
// ============================================================================
//  Angled (3/4 view) creeps, painted with the same material kit as the heroes.
//  Each type is pre-rendered once per walk frame (2 frames); per-frame motion
//  (bob, squash, lunge, turn, hover) is applied by the renderer so a lane full
//  of creeps costs one drawImage each.
//  Designs: feet at (0,0), up = -y, facing +x, in "nominal" units which are
//  scaled to the creep's radius at draw time.
// ============================================================================
const CreepAngled = (() => {
  const TAU = Math.PI * 2;
  const K = HeroArt.kit;
  const { MAT, E, S, Q, C, glowAt, line } = K;

  const M = Object.assign({}, MAT, {
    gnollFur: { type: 'fur', c: ['#e0b070', '#9a6430', '#3e240e'], mottle: 0.35, grain: 0.25 },
    greyFur: { type: 'fur', c: ['#dcdce4', '#80808e', '#2e2e38'], mottle: 0.3, grain: 0.25 },
    shell: { type: 'metal', c: ['#b88ae0', '#55307a', '#160a22'], mottle: 0.35, grain: 0.25 },
    broodShell: { type: 'metal', c: ['#c4e690', '#557e2c', '#16280a'], mottle: 0.35, grain: 0.25 },
    trollSkin: { type: 'skin', c: ['#b8eca0', '#64a05c', '#24481f'], mottle: 0.25, grain: 0.1 },
    stone: { type: 'leather', c: ['#d4d2cc', '#85837e', '#34322e'], mottle: 0.6, grain: 0.45 },
    moss: { type: 'fur', c: ['#a8dc70', '#5a8a32', '#22400e'], mottle: 0.3, grain: 0.2 },
    feather: { type: 'fur', c: ['#e6bcff', '#9060b0', '#3a1c50'], mottle: 0.3, grain: 0.2 },
    harpySkin: { type: 'skin', c: ['#ffe6f2', '#e0aac4', '#8a5a70'], mottle: 0.12, grain: 0.06 },
    ogreSkin: { type: 'skin', c: ['#f6d2a0', '#c49a6c', '#6a4a28'], mottle: 0.25, grain: 0.1 },
    ghost: { type: 'cloth', c: ['#f0feff', '#8fdcf0', '#1e5a78'], mottle: 0.2, grain: 0.2 },
    redScale: { type: 'leather', c: ['#ff8a64', '#b8322b', '#4a0c08'], mottle: 0.55, grain: 0.4 },
    darkScale: { type: 'leather', c: ['#a888d4', '#4a2f6b', '#140820'], mottle: 0.55, grain: 0.4 },
    wingRed: { type: 'cloth', c: ['#e8705a', '#8a2620', '#3a0a06'], mottle: 0.4, grain: 0.3 },
    wingDark: { type: 'cloth', c: ['#8a6ab8', '#3a2458', '#12081e'], mottle: 0.4, grain: 0.3 },
    bone: { type: 'skin', c: ['#fffaf0', '#e6d8b8', '#8a7a5a'], mottle: 0.2, grain: 0.1 },
    abomSkin: { type: 'skin', c: ['#e6f6cc', '#9ab47e', '#4a5e38'], mottle: 0.4, grain: 0.15 },
    redArmor: { type: 'metal', c: ['#ffb0a0', '#b8322b', '#4a0c08'], mottle: 0.15, grain: 0.1 },
    iron: { type: 'metal', c: ['#c9ced8', '#5a5f6c', '#1c1f26'], mottle: 0.2, grain: 0.15 },
    robeP: { type: 'cloth', c: ['#b890e0', '#6a3f8f', '#24103a'], mottle: 0.3, grain: 0.25 },
  });
  const eye = (x, cx, cy, r, col) => { glowAt(x, cx, cy, r * 2.4, col); E(x, cx, cy, r * 0.55, r * 0.55, { type: 'skin', c: ['#ffffff', '#fff6c0', '#e0c060'], mottle: 0, grain: 0 }, { ao: 0.1 }); };
  const horn = (x, bx, by, tx, ty, w, m = M.bone) => S(x, [[bx - w, by], [bx + w, by], [tx, ty]], m, { ao: 0.4 });

  // simple legs: d = stride offset for this frame
  function biped(x, f, hipY, hx, w, len, m, foot, d = 3) {
    const s = f ? d : -d;
    C(x, hx[0], hipY, hx[0] + s, -2, w, w * 0.85, Object.assign({}, m, { c: m.c.map((c, i) => i ? c : m.c[1]) }));
    E(x, hx[0] + s + 1.5, -1.3, w * 1.2, w * 0.7, foot, { ao: 0.4 });
    C(x, hx[1], hipY, hx[1] - s, -2, w, w * 0.85, m);
    E(x, hx[1] - s + 1.5, -1.3, w * 1.2, w * 0.7, foot, { ao: 0.4 });
  }
  function quad(x, f, xs, hipY, w, m, foot) {
    const s = f ? 3 : -3;
    const legs = [[xs[0] - 2, s], [xs[1] - 2, -s], [xs[0] + 2, -s], [xs[1] + 2, s]];
    legs.forEach(([lx, o], i) => {
      const mm = i < 2 ? Object.assign({}, m, { c: [m.c[1], m.c[2], m.c[2]] }) : m;
      C(x, lx, hipY, lx + o, -2, w, w * 0.8, mm);
      E(x, lx + o + 1, -1, w * 1.1, w * 0.6, foot, { ao: 0.3 });
    });
  }

  // ---------------------------------------------------------------- designs
  const D = {
    gnoll: { n: 16, b: [-18, -42, 28, 2], draw(x, f, boss) {
      S(x, [[-8, -18], [-13, -16], [-18, -11], [-14, -14]], M.gnollFur, { dir: Math.PI });                  // tail
      biped(x, f, -15, [-3, 2], 2.6, 13, M.gnollFur, M.leather);
      S(x, [[-10, -27], [-2, -32], [8, -29], [9, -18], [3, -14], [-6, -14], [-11, -20]], boss ? M.redArmor : M.gnollFur, { dir: Math.PI / 2 });
      if (!boss) for (const [sx, sy] of [[-6, -24], [0, -27], [-2, -19], [4, -21]]) E(x, sx, sy, 1.4, 1.1, { type: 'skin', c: ['#5a3a1a', '#3a2410', '#1a0e04'], mottle: 0, grain: 0 }, { ao: 0.1 });
      else { E(x, -7, -28, 5, 4.5, M.iron); line(x, -9, -22, 8, -22, '#e2b33c', 1); }
      Q(x, [[-7, -16], [7, -16], [6, -9], [-6, -9]], M.leather, { ao: 0.5 });
      S(x, [[-8, -31], [-3, -35], [3, -34], [2, -29], [-4, -27]], boss ? M.blackHair : M.brownHair, { dir: -Math.PI / 2 }); // mane
      S(x, [[2, -36], [9, -38], [16, -34], [19, -30], [15, -27.5], [8, -27], [3, -30]], M.gnollFur, { dir: 0 });          // head
      for (const ex of [4, 8]) S(x, [[ex - 1.6, -36], [ex + 1.6, -36.5], [ex, -41]], M.gnollFur, { ao: 0.3 });           // ears
      E(x, 18.5, -30.5, 1.4, 1.1, M.darkCloth, { ao: 0.1 });
      eye(x, 11.5, -33, 1.1, boss ? 'rgba(255,200,60,0.95)' : 'rgba(255,80,40,0.95)');
      if (boss) {
        horn(x, 3, -36, -1, -43, 1.6); horn(x, 7, -37, 6, -44, 1.6);
        C(x, 4, -26, 12, -19, 2.4, 2.2, M.gnollFur);
        C(x, -2, -6, 18, -36, 1.4, 1.4, M.wood);
        S(x, [[15, -40], [22, -42], [24, -34], [16, -32]], M.steel); S(x, [[13, -40], [8, -43], [6, -35], [12, -32]], M.steel);
      } else {
        C(x, 4, -26, 11, -20, 2.2, 2, M.gnollFur);
        C(x, -6, -12, 24, -26, 1, 1, M.wood);
        Q(x, [[23, -28.5], [28, -26.8], [23, -24]], M.steel, { ao: 0.3 });
      }
    } },
    wolf: { n: 15, b: [-26, -32, 30, 2], draw(x, f) {
      S(x, [[-13, -20], [-20, -24], [-26, -22], [-22, -18], [-15, -16]], M.greyFur, { dir: Math.PI });
      quad(x, f, [10, -8], -13, 2.4, M.greyFur, M.darkLeather);
      S(x, [[-15, -19], [-6, -24], [8, -24], [15, -19], [12, -12], [-12, -11]], M.greyFur, { dir: Math.PI });
      S(x, [[8, -23], [14, -28], [21, -27], [28, -22], [27, -19], [20, -18], [13, -17]], M.greyFur, { dir: 0 });
      for (const ex of [13, 16]) S(x, [[ex - 1.6, -27], [ex + 1.6, -27.5], [ex - 0.5, -32]], M.greyFur, { ao: 0.3 });
      E(x, 27.5, -21, 1.3, 1.1, M.darkCloth, { ao: 0.1 });
      eye(x, 20, -24.5, 1, 'rgba(255,220,60,0.95)');
      line(x, 21, -18.5, 26, -18.8, 'rgba(255,255,255,0.8)', 0.6);
    } },
    spider: { n: 11, b: [-22, -22, 22, 2], draw(x, f, boss) {
      const shell = boss ? M.broodShell : M.shell;
      const legM = boss ? { type: 'leather', c: ['#4e6a2a', '#2a3a14', '#0c1404'], mottle: 0.3, grain: 0.2 } : M.darkLeather;
      const legs = (far) => {
        for (let i = 0; i < 4; i++) {
          const bx = -2 + i * 3, o = ((i + f) % 2 ? 2.5 : -2.5);
          const kx = bx + (i - 1.5) * 6 + (far ? -2 : 2), ky = -15 - (far ? 0 : 1);
          C(x, bx, -8, kx, ky, 1.2, 1, legM);
          C(x, kx, ky, kx + (i - 1.5) * 3 + o, -1, 1, 0.7, legM);
        }
      };
      legs(true);
      E(x, -7, -10, 9, 7.5, shell, { seed: 4 });
      if (boss) { for (const [ex, ey] of [[-11, -12], [-5, -15], [-9, -7]]) { glowAt(x, ex, ey, 4, 'rgba(200,255,140,0.6)'); E(x, ex, ey, 2.2, 2, M.bone, { ao: 0.3 }); } }
      else Q(x, [[-8, -15], [-5, -11], [-8, -7], [-11, -11]], { type: 'skin', c: ['#ff6a5a', '#c0392b', '#600c08'], mottle: 0.2, grain: 0.1 }, { ao: 0.3 });
      E(x, 4, -9, 5.5, 4.8, shell, { seed: 9 });
      for (const [ex, ey] of [[7.5, -11], [8.6, -9], [6.5, -12.5], [9, -11.5]]) eye(x, ex, ey, 0.75, boss ? 'rgba(210,255,90,0.95)' : 'rgba(255,70,70,0.95)');
      line(x, 9, -7, 11, -5, '#1a0a1a', 0.8); line(x, 7.5, -6.5, 8.5, -4.5, '#1a0a1a', 0.8);
      legs(false);
    } },
    archer: { n: 15, b: [-14, -44, 20, 2], draw(x, f) {
      C(x, -8, -32, -4, -16, 2.4, 2.4, M.leather);
      for (let i = 0; i < 3; i++) line(x, -8.5 + i * 1.3, -32, -9 + i * 1.5, -36, '#e8e2d0', 0.8);
      biped(x, f, -14, [-2, 2.5], 2.4, 12, M.trollSkin, M.leather);
      S(x, [[-7, -28], [5, -29], [7, -20], [5, -12], [-5, -12], [-8, -20]], M.leather, { dir: Math.PI / 2 });
      C(x, -6, -13, 6, -13, 1.3, 1.3, M.darkLeather, { ao: 0.4 });
      E(x, 2, -36, 6.5, 6.8, M.trollSkin);
      S(x, [[6, -38], [12, -37], [13.5, -35], [7, -34]], M.trollSkin, { ao: 0.4 });                  // long nose
      S(x, [[-4, -40], [-8, -46], [-6, -38]], M.trollSkin, { ao: 0.3 });                             // ear
      S(x, [[-4, -42], [0, -46], [5, -45], [3, -42]], { type: 'hair', c: ['#ff8a5a', '#d9422b', '#601408'], mottle: 0.2, grain: 0.2 }, { dir: -Math.PI / 2 });
      eye(x, 5.5, -37.5, 0.9, 'rgba(255,230,100,0.95)');
      horn(x, 7, -32, 9.5, -36, 0.7);
      C(x, 3, -26, 10, -22, 2, 1.8, M.trollSkin);
      x.beginPath(); x.moveTo(11, -38); x.quadraticCurveTo(18, -24, 11, -8); x.strokeStyle = '#3a2410'; x.lineWidth = 2.6; x.stroke(); x.strokeStyle = '#a0703a'; x.lineWidth = 1.5; x.stroke();
      line(x, 11, -38, 10.5, -8, 'rgba(240,240,230,0.85)', 0.4);
      E(x, 11, -22, 1.8, 1.8, M.trollSkin);
    } },
    golem: { n: 22, b: [-22, -50, 24, 2], draw(x, f) {
      const s = f ? 2 : -2;
      Q(x, [[-10 + s, -14], [-3 + s, -14], [-2 + s, 0], [-11 + s, 0]], M.stone, { seed: 2 });
      Q(x, [[2 - s, -14], [10 - s, -14], [11 - s, 0], [1 - s, 0]], M.stone, { seed: 3 });
      E(x, -14, -24, 7, 8.5, M.stone, { seed: 7 });
      S(x, [[-16, -32], [-6, -42], [10, -40], [17, -30], [14, -14], [-12, -12]], M.stone, { dir: 0.4 });
      for (const [a, b, c2, d] of [[-6, -34, 2, -26], [2, -26, -2, -18], [8, -36, 11, -28]]) line(x, a, b, c2, d, 'rgba(120,240,255,0.7)', 0.9);
      glowAt(x, 0, -26, 6, 'rgba(110,230,255,0.4)');
      S(x, [[-10, -40], [-4, -43], [4, -42], [2, -38], [-6, -38]], M.moss, { dir: -Math.PI / 2 });
      E(x, 5, -43, 6, 5, M.stone, { seed: 11 });
      eye(x, 7, -43.5, 1, 'rgba(120,240,255,0.95)'); eye(x, 10, -43, 0.8, 'rgba(120,240,255,0.95)');
      E(x, 14, -24, 7.5, 9, M.stone, { seed: 13 });
      E(x, 16, -14, 5.5, 5, M.stone, { seed: 17 });
      S(x, [[10, -30], [16, -33], [20, -28], [15, -26]], M.moss, { dir: 0 });
    } },
    harpy: { n: 17, b: [-26, -44, 24, 2], draw(x, f) {
      const up = f ? 1 : 0;
      const wing = (dx, m) => S(x, up
        ? [[-2 + dx, -26], [-14 + dx, -42], [-24 + dx, -42], [-20 + dx, -34], [-12 + dx, -24]]
        : [[-2 + dx, -26], [-16 + dx, -26], [-26 + dx, -18], [-18 + dx, -16], [-8 + dx, -20]], m, { dir: up ? -2.4 : Math.PI });
      wing(4, Object.assign({}, M.feather, { c: [M.feather.c[1], M.feather.c[2], '#1a0a28'] }));
      S(x, [[-6, -16], [-12, -10], [-6, -12]], M.feather, { dir: Math.PI });                          // tail feathers
      for (const [tx, o] of [[-2, -1], [2, 1]]) { C(x, tx, -14, tx + o, -4, 1.3, 1, M.bone); for (let k = -1; k <= 1; k++) line(x, tx + o, -4, tx + o + k * 2 + 1, -1, '#e2b33c', 0.8); }
      S(x, [[-5, -26], [4, -27], [6, -18], [3, -13], [-5, -14], [-7, -20]], M.feather, { dir: Math.PI / 2 });
      E(x, 0, -24, 4.5, 3.6, M.harpySkin);
      E(x, 2, -32, 5.4, 5.6, M.harpySkin);
      S(x, [[-4, -33], [-3, -38], [3, -39.5], [7, -36], [3, -35], [-1, -30], [-6, -26]], M.feather, { dir: Math.PI * 0.8 });
      eye(x, 4.5, -32, 0.85, 'rgba(255,100,200,0.95)');
      Q(x, [[6.5, -31], [9.5, -30], [6.5, -29]], M.gold, { ao: 0.2 });
      wing(-2, M.feather);
    } },
    shaman: { n: 16, b: [-14, -48, 22, 2], draw(x, f) {
      const s = f ? 1.5 : -1.5;
      E(x, 2 + s, -1, 3, 1.6, M.leather); E(x, -3 - s, -1, 3, 1.6, M.leather);
      S(x, [[-7, -28], [5, -29], [8, -14], [10, -1], [-9, -1], [-9, -14]], M.robeP, { dir: Math.PI / 2, folds: [[-2, -24, -3, -12, -4, -2], [4, -24, 5, -12, 6, -2]] });
      line(x, -9, -2, 10, -2, '#e2b33c', 1.2);
      for (let i = -2; i <= 2; i++) S(x, [[i * 2.2 - 1, -40], [i * 2.2 + 1, -40], [i * 3, -50]], i % 2 ? M.feather : { type: 'fur', c: ['#ffe08a', '#e0a020', '#7a4a08'], mottle: 0.2, grain: 0.2 }, { dir: -Math.PI / 2, ao: 0.3 });
      E(x, 2, -35, 6.3, 6.5, M.trollSkin);
      S(x, [[2, -40], [9, -39], [10, -33], [6, -30], [2, -32]], M.bone, { ao: 0.5 });                 // mask
      eye(x, 6.5, -36.5, 0.9, 'rgba(120,255,220,0.95)');
      C(x, 3, -25, 10, -20, 2.4, 2.2, M.robeP);
      C(x, 11, -40, 11, 0, 1, 1, M.wood, { dir: Math.PI / 2 });
      glowAt(x, 11, -42, 6, 'rgba(120,255,220,0.7)');
      E(x, 11, -42, 2.2, 2.2, { type: 'metal', c: ['#ffffff', '#7ff9e5', '#1a8a78'], mottle: 0.05, grain: 0.05 }, { ao: 0.3 });
      E(x, 11, -20, 1.8, 1.8, M.trollSkin);
    } },
    ogre: { n: 16, b: [-16, -42, 24, 2], draw(x, f) {
      biped(x, f, -12, [-4, 3], 3.2, 10, M.ogreSkin, M.leather, 2.5);
      E(x, -10, -26, 4.5, 6, M.ogreSkin, { seed: 2 });
      S(x, [[-12, -32], [0, -36], [11, -30], [13, -18], [8, -10], [-8, -10], [-13, -18]], M.ogreSkin, { dir: 0.3 });
      E(x, 4, -18, 7, 6, M.ogreSkin, { seed: 5 });                                                   // belly
      Q(x, [[-10, -12], [10, -12], [8, -5], [-8, -5]], M.leather, { ao: 0.5 });
      E(x, 3, -36, 5.2, 5, M.ogreSkin, { seed: 9 });
      eye(x, 6, -37, 0.8, 'rgba(255,240,180,0.95)');
      horn(x, 6, -33, 7, -35, 0.6); horn(x, 8.5, -33, 9.5, -35, 0.6);
      line(x, 4.5, -33.5, 8.5, -33.5, '#4a2a14', 0.7);
      C(x, 7, -28, 13, -18, 3.6, 3.2, M.ogreSkin);
      C(x, 13, -18, 22, -38, 2, 3.6, M.wood);
      for (const [sx, sy] of [[19, -33], [21.5, -36], [20, -29]]) horn(x, sx, sy, sx + 2.5, sy - 1.5, 0.7, M.steel);
      E(x, 13, -18, 3, 3, M.ogreSkin);
    } },
    wraith: { n: 17, b: [-26, -46, 26, 2], ghost: true, draw(x, f) {
      const w = f ? 2 : -2;
      S(x, [[-8, -30], [6, -32], [10, -20], [8, -8], [4 + w, 0], [-1, -5], [-5 - w, 0], [-9, -6], [-14 + w, -2], [-12, -14]], M.ghost, { dir: Math.PI / 2, folds: [[-4, -26, -6, -14, -8, -4], [3, -26, 4, -14, 5, -6]] });
      S(x, [[-8, -36], [-2, -42], [6, -40], [10, -32], [6, -28], [-6, -28]], { type: 'cloth', c: ['#9fd8ec', '#3a7a98', '#0e2a3a'], mottle: 0.3, grain: 0.2 }, { dir: -Math.PI / 2 });
      E(x, 5, -33, 4, 4.4, M.darkCloth, { ao: 0.4 });
      eye(x, 5, -34, 0.9, 'rgba(180,250,255,0.95)'); eye(x, 8, -34, 0.8, 'rgba(180,250,255,0.95)');
      C(x, 3, -24, 11, -20, 2, 1.8, M.ghost);
      C(x, 12, -44, 12, -2, 0.9, 0.9, M.darkLeather, { dir: Math.PI / 2 });
      x.beginPath(); x.moveTo(12, -44); x.quadraticCurveTo(22, -46, 26, -38); x.quadraticCurveTo(20, -42, 12, -40); x.closePath();
      x.fillStyle = '#dbe8f0'; x.fill(); x.strokeStyle = 'rgba(30,40,50,0.7)'; x.lineWidth = 0.5; x.stroke();
    } },
    drake: { n: 24, b: [-30, -46, 34, 2], draw(x, f, boss) {
      const sc = boss ? M.darkScale : M.redScale, wing = boss ? M.wingDark : M.wingRed;
      const up = f ? 1 : 0;
      const wingShape = (dx) => up
        ? [[-2 + dx, -26], [-8 + dx, -44], [-18 + dx, -46], [-26 + dx, -38], [-16 + dx, -32], [-8 + dx, -24]]
        : [[-2 + dx, -26], [-14 + dx, -28], [-28 + dx, -20], [-22 + dx, -14], [-12 + dx, -18], [-4 + dx, -20]];
      S(x, wingShape(6), Object.assign({}, wing, { c: [wing.c[1], wing.c[2], '#000'] }), { dir: -2 });
      S(x, [[-12, -20], [-20, -18], [-30, -12], [-22, -16], [-12, -15]], sc, { dir: Math.PI });           // tail
      S(x, [[-14, -20], [-4, -27], [8, -26], [14, -20], [10, -13], [-10, -13]], sc, { dir: 0 });
      S(x, [[-6, -16], [6, -15], [8, -13], [-8, -13]], boss ? M.gold : { type: 'skin', c: ['#ffd08a', '#e0a04a', '#7a4a14'], mottle: 0.2, grain: 0.1 }, { ao: 0.3 });
      for (const lx of [-6, 6]) { C(x, lx, -14, lx + 2, -8, 1.8, 1.4, sc); }
      C(x, 8, -22, 16, -32, 3.4, 2.8, sc);
      S(x, [[13, -34], [20, -38], [27, -34], [33, -31], [28, -28], [18, -28]], sc, { dir: 0 });
      horn(x, 16, -36, 11, -43, 1.3, boss ? M.gold : M.bone); horn(x, 19, -37, 17, -45, 1.2, boss ? M.gold : M.bone);
      eye(x, 22, -33.5, 1, boss ? 'rgba(200,120,255,0.95)' : 'rgba(255,220,60,0.95)');
      for (let i = 0; i < 4; i++) S(x, [[-10 + i * 5, -26], [-7 + i * 5, -26.5], [-8.5 + i * 5, -30]], boss ? M.gold : M.bone, { ao: 0.2 });
      S(x, wingShape(0), wing, { dir: -2 });
    } },
    titan: { n: 16, b: [-18, -46, 22, 2], draw(x, f) {
      biped(x, f, -13, [-4, 3.5], 3.4, 10, M.iron, M.iron, 2.2);
      E(x, -11, -27, 6, 6.5, M.iron, { seed: 3 });
      S(x, [[-12, -32], [0, -36], [12, -32], [13, -18], [9, -11], [-9, -11], [-13, -18]], M.iron, { dir: 0.4 });
      for (const [rx, ry] of [[-8, -30], [8, -30], [-8, -15], [8, -15]]) E(x, rx, ry, 0.9, 0.9, M.steel, { ao: 0.2 });
      glowAt(x, 0, -22, 9, 'rgba(255,170,60,0.75)');
      E(x, 0, -22, 3.4, 3.4, { type: 'metal', c: ['#ffffff', '#ffc060', '#c0501a'], mottle: 0.05, grain: 0.05 }, { ao: 0.2 });
      E(x, 3, -37, 5, 4.8, M.iron, { seed: 7 });
      horn(x, 0, -40, -5, -46, 1.4); horn(x, 5, -41, 6, -47, 1.3);
      line(x, 4, -37, 8, -37, 'rgba(255,150,40,0.95)', 1.2); glowAt(x, 6, -37, 3, 'rgba(255,150,40,0.7)');
      E(x, 11, -27, 6.5, 7, M.iron, { seed: 13 });
      for (let i = 0; i < 3; i++) horn(x, 8 + i * 3, -32, 9 + i * 3, -36, 0.8, M.steel);
      C(x, 12, -24, 15, -12, 3.6, 4, M.iron);
      E(x, 15, -11, 3.8, 3.8, M.iron);
    } },
    abomination: { n: 16, b: [-18, -40, 24, 2], draw(x, f) {
      biped(x, f, -10, [-4, 3], 3.2, 8, M.abomSkin, M.leather, 2.2);
      C(x, -12, -26, -18, -12, 2.4, 2, M.abomSkin);
      x.beginPath(); x.arc(-18, -10, 2.4, 0.3, Math.PI * 1.7); x.strokeStyle = '#9aa2ac'; x.lineWidth = 1; x.stroke();
      S(x, [[-13, -28], [-2, -34], [11, -30], [14, -16], [9, -8], [-9, -8], [-14, -16]], M.abomSkin, { dir: 0.3 });
      for (const [a, b, c2, d] of [[-8, -26, 2, -16], [4, -30, 10, -20], [-10, -16, -2, -10]]) {
        line(x, a, b, c2, d, 'rgba(70,30,30,0.8)', 0.8);
        for (let k = 0; k < 4; k++) { const t = k / 3, px = a + (c2 - a) * t, py = b + (d - b) * t; line(x, px - 1, py - 1, px + 1, py + 1, 'rgba(70,30,30,0.8)', 0.5); }
      }
      E(x, 0, -18, 2.6, 2.2, { type: 'skin', c: ['#e88a8a', '#a03030', '#401010'], mottle: 0.2, grain: 0.1 }, { ao: 0.3 });
      E(x, 3, -34, 4.2, 4, M.abomSkin, { seed: 9 });
      eye(x, 5, -34.5, 0.8, 'rgba(255,60,60,0.95)');
      line(x, 4, -31.5, 7, -31.5, 'rgba(60,20,20,0.9)', 0.7);
      C(x, 8, -26, 14, -16, 3.2, 3, M.abomSkin);
      C(x, 14, -16, 16, -30, 1.2, 1.2, M.wood);
      Q(x, [[15, -38], [24, -38], [24, -27], [15, -29]], M.steel, { dir: Math.PI / 2 });
      E(x, 14, -16, 2.8, 2.8, M.abomSkin);
    } },
  };
  D.warlord = { n: 16, b: D.gnoll.b, draw: (x, f) => D.gnoll.draw(x, f, true) };
  D.broodmother = { n: 11, b: D.spider.b, draw: (x, f) => D.spider.draw(x, f, true) };
  D.dragon = { n: 24, b: D.drake.b, draw: (x, f) => D.drake.draw(x, f, true) };

  const cache = {};
  const SETS = { classic: D };
  const design = type => { const th = (typeof Theme !== 'undefined' && Theme.id) || 'classic'; return ((SETS[th] || D)[type]) || D[type]; };
  function sprite(type, frame) {
    const th = (typeof Theme !== 'undefined' && Theme.id) || 'classic';
    const key = th + type + frame;
    if (cache[key]) return cache[key];
    K.tiles();
    const d = design(type), b = d.b;
    const p = K.part(b[0], b[1], b[2], b[3], x => d.draw(x, frame));
    p.scale = CREEPS[type].radius / d.n;
    p.top = b[1] * p.scale;
    p.ghost = !!d.ghost;
    return (cache[key] = p);
  }
  function icon(type, size) {
    const c = Art.mk(size, size), x = c.getContext('2d');
    const p = sprite(type, 0), d = design(type);
    const w = d.b[2] - d.b[0], h = d.b[3] - d.b[1];
    const k = size * 1.12 / Math.max(w, h);
    x.translate(size / 2 - (d.b[0] + w / 2) * k, size * 0.95 - d.b[3] * k);
    x.scale(k, k);
    x.drawImage(p.c, p.x, p.y, p.w, p.h);
    return c;
  }
  // build every sprite ahead of time without blocking the UI
  function prewarm() {
    const keys = [];
    const th = (typeof Theme !== 'undefined' && Theme.id) || 'classic';
    const types = new Set([...Object.keys(D), ...Object.keys(SETS[th] || {})]);
    for (const t of types) for (const f of [0, 1]) keys.push([t, f]);
    let i = 0;
    const step = () => { if (i < keys.length) { sprite(keys[i][0], keys[i][1]); i++; setTimeout(step, 16); } };
    setTimeout(step, 300);
  }
  function addSet(name, designs) { SETS[name] = designs; }
  function extendSet(name, designs) { SETS[name] = Object.assign(SETS[name] || {}, designs); }
  return { sprite, icon, prewarm, addSet, extendSet, types: Object.keys(D), helpers: { M, eye, horn, biped, quad } };
})();
