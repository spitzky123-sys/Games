'use strict';
// ============================================================================
//  Map themes. "Winter Holiday" re-skins the heroes, creeps and terrain.
//  Only names and art change; all stats/abilities are identical so balance
//  is unaffected.
// ============================================================================
const Theme = (() => {
  let id = 'classic';
  try { id = localStorage.getItem('lb_map') || 'classic'; } catch (e) { /* ignore */ }

  const CREEPS_X = {
    gnoll: 'Mischief Elf', wolf: 'Frost Wolf', spider: 'Gingerbread Man', archer: 'Snowball Imp', golem: 'Snow Golem',
    harpy: 'Frost Owl', shaman: 'Cocoa Gnome', ogre: 'Yeti', wraith: 'Ghost of Christmas Past', drake: 'Ice Wyvern',
    titan: 'Toy Soldier Colossus', warlord: 'Krampus', broodmother: 'Gingerbread Witch', abomination: 'Abominable Snowman', dragon: 'Frost Dragon', tyrant: 'The Snow Tyrant',
  };
  const HEROES_X = {
    warden: { name: 'Crackle', title: 'Nutcracker Captain', color: '#c0392b', role: 'Tank / Crowd control',
      blurb: 'A towering toy soldier. Smashes packs flat, shrugs off hits and cleaves through crowds.',
      ab: [['Nutcracker Slam', '🥁'], ['Tin Plating', '🛡️'], ['Candy Cleave', '🍬'], ['Toyquake', '🎁']] },
    shade: { name: 'Jinx', title: 'Rogue Elf', color: '#2e8a4a',
      blurb: 'The quickest elf in the workshop. Drops down chimneys, spins like a top and crits hard.',
      ab: [['Chimney Drop', '🎄'], ['Tinsel Twister', '🌀'], ['Peppermint Edge', '🍭'], ['Midnight Delivery', '🔔']] },
    ranger: { name: 'Holly', title: 'Reindeer Ranger', color: '#8a5a34',
      blurb: 'Antlered archer of the north woods. Volleys shred waves while snow traps hold the lane.',
      ab: [['Antler Arrow', '🏹'], ['Sleigh Volley', '🦌'], ['Snow Trap', '☃️'], ['Arrow Blizzard', '🌨️']] },
    pyro: { name: 'Ember', title: 'Yule Mage', color: '#c0392b',
      blurb: 'Keeper of the hearth fire. Hurls blazing yule logs and calls down a shower of comets.',
      ab: [['Yule Log', '🪵'], ['Hearth Wave', '🔥'], ['Mulled Spirit', '☕'], ['Comet Shower', '☄️']] },
    oracle: { name: 'Crystal', title: 'Snow Queen', color: '#6fb8e8',
      blurb: 'Queen of the long night. Endless mana, howling storms and an eternal winter freeze.',
      ab: [['Snowflake Nova', '❄️'], ['Winter Storm', '🌨️'], ['Northern Lights', '✨'], ['Eternal Winter', '🧊']] },
    berserker: { name: 'Kringle', title: 'Brawler of the North', color: '#c0392b',
      blurb: 'Jolly until provoked. Heals by dealing damage and grows huge when someone is on the naughty list.',
      ab: [['Candy Cane Spin', '🍭'], ['Sugar Rush', '🍪'], ['Milk & Cookies', '🥛'], ['Naughty List', '📜']] },
  };
  const ORIG = {};
  for (const h of HEROES) ORIG[h.id] = { name: h.name, title: h.title, color: h.color, role: h.role, blurb: h.blurb, ab: h.abilities.map(a => [a.name, a.icon]) };

  function apply() {
    const X = id === 'xmas';
    CREEP_NAME_OVERRIDE = X ? CREEPS_X : null;
    for (const h of HEROES) {
      const o = X ? Object.assign({}, ORIG[h.id], HEROES_X[h.id]) : ORIG[h.id];
      h.name = o.name; h.title = o.title; h.color = o.color; h.role = o.role; h.blurb = o.blurb;
      h.abilities.forEach((a, i) => { a.name = o.ab[i][0]; a.icon = o.ab[i][1]; });
    }
  }
  apply();
  return {
    get id() { return id; },
    get name() { return id === 'xmas' ? '❄ Winter Holiday' : 'Classic'; },
    set(v) { id = v === 'xmas' ? 'xmas' : 'classic'; try { localStorage.setItem('lb_map', id); } catch (e) { /* ignore */ } apply(); },
  };
})();

// ============================================================================
//  Holiday hero art (angled view)
// ============================================================================
(() => {
  const K = HeroArt.kit;
  const { MAT, P, E, S, Q, C, part, glowAt, line, trim } = K;
  const { face, leg } = HeroAngled;
  const X = {
    redCoat: { type: 'cloth', c: ['#ff6a5a', '#c0282c', '#4e0a0c'], mottle: 0.28, grain: 0.25 },
    whiteFur: { type: 'fur', c: ['#ffffff', '#eceff4', '#a8b0bc'], mottle: 0.15, grain: 0.15 },
    blackBoot: { type: 'leather', c: ['#5a5a66', '#22222a', '#050508'], mottle: 0.3, grain: 0.2 },
    shako: { type: 'leather', c: ['#4a4a58', '#1a1a22', '#000000'], mottle: 0.25, grain: 0.2 },
    wood: { type: 'skin', c: ['#ffe8cc', '#e8bc90', '#9a6a40'], mottle: 0.2, grain: 0.1 },
    elfGreen: { type: 'cloth', c: ['#6ad07a', '#228a3e', '#0a3a18'], mottle: 0.3, grain: 0.25 },
    brownFur: { type: 'fur', c: ['#c89a6a', '#8a5a34', '#3a220c'], mottle: 0.3, grain: 0.2 },
    antler: { type: 'skin', c: ['#f6e6c8', '#c8a878', '#6a4a24'], mottle: 0.3, grain: 0.2 },
    holly: { type: 'leather', c: ['#5ab060', '#226a2e', '#0a2a10'], mottle: 0.3, grain: 0.2 },
    iceGown: { type: 'cloth', c: ['#ffffff', '#cfe8f8', '#6a9ac0'], mottle: 0.18, grain: 0.18 },
    ice: { type: 'metal', c: ['#ffffff', '#a8e6ff', '#3a8ac0'], mottle: 0.05, grain: 0.05 },
    candle: { type: 'skin', c: ['#fff8e0', '#f0dcb0', '#a08a5a'], mottle: 0.1, grain: 0.05 },
  };
  // red & white candy stripes over a shape
  function stripes(x, path, bb, col = '#d8282c', w = 2.2, ang = 0.7) {
    x.save(); path(x); x.clip();
    x.translate((bb[0] + bb[2]) / 2, (bb[1] + bb[3]) / 2); x.rotate(ang);
    const r = Math.max(bb[2] - bb[0], bb[3] - bb[1]);
    x.fillStyle = col;
    for (let k = -r; k < r; k += w * 2) x.fillRect(k, -r, w, r * 2);
    x.restore();
  }
  const cane = (x, ax, ay, bx, by, w) => {
    C(x, ax, ay, bx, by, w, w, MAT.whiteCloth, { ao: 0.4 });
    stripes(x, P.capsule(ax, ay, bx, by, w, w), [Math.min(ax, bx) - w, Math.min(ay, by) - w, Math.max(ax, bx) + w, Math.max(ay, by) + w], '#d8282c', w * 0.9, 0.9);
  };
  const furTrim = (x, ax, ay, bx, by, w) => C(x, ax, ay, bx, by, w, w, X.whiteFur, { dir: Math.atan2(by - ay, bx - ax) + Math.PI / 2, ao: 0.6 });

  HeroAngled.addSet('xmas', {
    warden() { // Nutcracker Captain
      const body = part(-15, -70, 16, -12, x => {
        S(x, [[-11, -34], [11, -34], [12, -24], [10, -13], [-10, -13], [-12, -24]], X.redCoat, { dir: 1.4, folds: [[-6, -30, -7, -22, -6, -14]] });
        line(x, -9, -33, 8, -15, '#ffffff', 1.8); line(x, 9, -33, -8, -15, '#ffffff', 1.8);
        for (let i = 0; i < 4; i++) E(x, 2, -31 + i * 4.5, 1.1, 1.1, MAT.gold, { ao: 0.3 });
        C(x, -11, -15, 11, -15, 1.8, 1.8, X.blackBoot, { ao: 0.5 });
        Q(x, [[0, -17], [4, -17], [4, -13], [0, -13]], MAT.gold, { ao: 0.3 });
        E(x, -10, -32, 6, 4.6, X.redCoat, { seed: 3 });
        for (let i = 0; i < 4; i++) line(x, -15 + i * 3, -30, -15.5 + i * 3, -27, '#e2b33c', 1);       // epaulette fringe
        S(x, [[-12, -33], [-6, -35], [-7, -30], [-13, -30]], MAT.gold, { ao: 0.4 });
        // wooden head with square jaw, beard & painted face
        Q(x, [[-7, -52], [9, -52], [11, -42], [10, -35], [-6, -35], [-8, -42]], X.wood, { ao: 1.2 });
        S(x, [[-5, -40], [9, -40], [11, -35], [6, -32], [-3, -32]], MAT.whiteCloth, { ao: 0.5 });        // beard
        line(x, 2, -41, 10, -41, '#1a1010', 1.4);                                                         // moustache
        x.fillStyle = 'rgba(220,60,60,0.55)'; x.beginPath(); x.ellipse(7, -44, 1.8, 1.2, 0, 0, 7); x.fill();
        for (const ex of [3, 8]) { x.fillStyle = '#1a1010'; x.beginPath(); x.ellipse(ex, -47, 0.9, 1.3, 0, 0, 7); x.fill(); }
        line(x, 1.5, -49.5, 4.5, -50, '#1a1010', 0.8); line(x, 6.5, -50, 9.5, -49.5, '#1a1010', 0.8);
        // tall shako
        Q(x, [[-8, -52], [10, -52], [9, -67], [-7, -67]], X.shako, { dir: Math.PI / 2 });
        line(x, -8, -53.5, 10, -53.5, '#e2b33c', 1.6);
        S(x, [[1, -62], [3, -64.5], [5, -62], [3, -59]], MAT.gold, { ao: 0.4 });
        S(x, [[-6, -67], [-4, -72], [-1, -70], [-3, -66]], X.redCoat, { ao: 0.3 });                      // plume
      });
      const armF = part(-7, -7, 8, 44, x => {
        E(x, 0, 0, 6.5, 5.5, X.redCoat, { seed: 5 });
        C(x, 0, 4, 0.5, 14, 3.4, 3.1, X.redCoat);
        cane(x, 0.5, 14, 0.5, 31, 1.5);
        Q(x, [[-7, 29], [8, 29], [8, 40], [-7, 40]], X.redCoat, { dir: Math.PI / 2 });                    // mallet head
        stripes(x, P.poly([[-7, 29], [8, 29], [8, 40], [-7, 40]]), [-7, 29, 8, 40], '#ffffff', 1.6, 0);
        E(x, 0.5, 16, 3.3, 3.1, MAT.whiteCloth);
      });
      const armB = part(-14, -4, 16, 28, x => {
        E(x, 0.5, 12, 11, 11, X.redCoat, { seed: 22 });
        x.beginPath(); x.arc(0.5, 12, 9.5, 0, 7); x.strokeStyle = '#e2b33c'; x.lineWidth = 1.8; x.stroke();
        const st = []; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 3 : 7; st.push([0.5 + Math.cos(a) * r, 12 + Math.sin(a) * r]); }
        Q(x, st, MAT.gold, { ao: 0.4 });
      });
      return { cape: null, body, armF, armB, legF: leg(MAT.whiteCloth, X.blackBoot), legB: leg(MAT.whiteCloth, X.blackBoot),
        neck: [-1, -35], shF: [6, -32], shB: [-6, -26], style: 'smash', shield: true, height: 70 };
    },

    shade() { // Rogue Elf
      const cape = part(-22, -4, 4, 14, x => S(x, [[-2, 0], [-10, 2], [-20, 6], [-22, 11], [-16, 8], [-8, 6], [-1, 4]], X.redCoat, { dir: Math.PI }));
      const stocking = Object.assign({}, MAT.whiteCloth);
      const body = part(-14, -64, 16, -12, x => {
        S(x, [[-9, -33], [9, -33], [11, -22], [12, -12], [-12, -12], [-10, -22]], X.elfGreen, { dir: 1.4, folds: [[-5, -28, -6, -20, -7, -13], [5, -28, 6, -20, 7, -13]] });
        for (let i = -12; i < 12; i += 4) S(x, [[i, -12.5], [i + 4, -12.5], [i + 2, -9.5]], X.redCoat, { ao: 0.3 });   // zig-zag hem
        C(x, -9, -20, 9, -20, 1.4, 1.4, X.blackBoot, { ao: 0.4 });
        Q(x, [[0, -21.5], [3, -21.5], [3, -18.5], [0, -18.5]], MAT.gold, { ao: 0.3 });
        face(x, 1.5, -43, 9.2, MAT.skin, { brow: 'rgba(120,60,20,0.9)' });
        S(x, [[-6, -45], [-14, -50], [-7, -40]], MAT.skin, { ao: 0.4 });                                        // pointy ear
        S(x, [[-9, -46], [-6, -53], [2, -55], [10, -50], [11, -47], [-9, -45]], X.elfGreen, { dir: -Math.PI / 2 }); // cap
        furTrim(x, -9, -46.5, 11, -47.5, 1.8);
        S(x, [[-6, -53], [-12, -58], [-20, -57], [-14, -54], [-6, -51]], X.elfGreen, { dir: Math.PI });       // floppy tip
        E(x, -20, -57, 2.4, 2.4, MAT.gold, { ao: 0.3 });                                                        // bell
      });
      const dagger = () => part(-6, -4, 24, 22, x => {
        C(x, 0, 4, 0.5, 14, 3, 2.7, X.elfGreen);
        E(x, 0.5, 15.5, 2.5, 2.5, MAT.skin);
        glowAt(x, 10, 15, 6, 'rgba(255,120,120,0.35)');
        const bl = [[2, 14], [11, 12.8], [20, 15], [11, 16.6], [2, 16.4]];
        S(x, bl, MAT.whiteCloth, { ao: 0.4 });
        stripes(x, P.smooth(bl), [2, 12, 20, 17], '#d8282c', 1.3, 0.8);
      });
      const legM = Object.assign({}, stocking);
      const elfLeg = part(-5, -2, 11, 16, x => {
        C(x, 0, 0, 0.5, 10, 3.2, 2.8, legM);
        stripes(x, P.capsule(0, 0, 0.5, 10, 3.2, 2.8), [-4, -3, 4, 13], '#d8282c', 1.4, 0);
        S(x, [[-3.2, 8.5], [3.5, 8.5], [8, 11], [10.5, 8.5], [10, 12.5], [6.5, 14.6], [-3.4, 14.6]], X.elfGreen);
      });
      return { cape, body, armF: dagger(), armB: dagger(), legF: elfLeg, legB: elfLeg,
        neck: [-1, -34], shF: [6, -30], shB: [-6, -30], style: 'slash', height: 62 };
    },

    ranger() { // Reindeer Ranger
      const cape = part(-18, -2, 6, 30, x => S(x, [[-4, 0], [4, 0], [2, 16], [-2, 29], [-14, 27], [-17, 12], [-11, 2]], X.brownFur, { dir: Math.PI / 2 }));
      const body = part(-22, -72, 14, -12, x => {
        C(x, -12, -40, -6, -18, 3, 3, MAT.leather);
        for (let i = 0; i < 3; i++) { const qx = -13 + i * 1.5; S(x, [[qx - 0.8, -40], [qx + 0.8, -40], [qx + 0.8, -46], [qx - 0.8, -46]], MAT.whiteCloth, { ao: 0.2 }); stripes(x, P.poly([[qx - 0.8, -40], [qx + 0.8, -40], [qx + 0.8, -46], [qx - 0.8, -46]]), [qx - 1, -46, qx + 1, -40], '#d8282c', 0.6, 0.6); }
        S(x, [[-9, -33], [9, -33], [10, -24], [9, -10], [-9, -10], [-10, -24]], MAT.greenCloth, { dir: 1.4, folds: [[0, -30, 1, -22, 0, -12]] });
        C(x, -9.5, -16, 9.5, -16, 1.7, 1.7, MAT.leather, { ao: 0.5 });
        S(x, [[-10, -35], [0, -37], [10, -34], [6, -30], [-2, -31], [-10, -30]], X.redCoat, { folds: [[-6, -33, 0, -32, 6, -32]] }); // scarf
        S(x, [[4, -32], [8, -32], [7, -22], [4, -23]], X.redCoat, { ao: 0.4 });
        face(x, 1.5, -44, 9.4, MAT.skin);
        // fur hood with antlers
        S(x, [[-10, -40], [-9, -51], [0, -56], [9, -52], [12, -45], [9, -47], [3, -50], [-3, -47], [-5, -37], [-3, -32], [-10, -33]], X.brownFur, { dir: -Math.PI / 2 });
        furTrim(x, 9, -47, 3, -50.5, 1.2);
        for (const [bx, s] of [[-3, -1], [4, 1]]) {
          C(x, bx, -55, bx + s * 4, -64, 1.1, 0.9, X.antler);
          C(x, bx + s * 2, -59, bx + s * 7, -61, 0.8, 0.6, X.antler);
          C(x, bx + s * 3.5, -62, bx + s * 2, -69, 0.8, 0.6, X.antler);
        }
        E(x, 10.5, -42, 1.6, 1.5, X.redCoat, { ao: 0.3 });                                                    // rosy nose
      });
      const armF = part(-5, -4, 6, 20, x => { C(x, 0, 2, 0.5, 13, 3.2, 2.8, MAT.greenCloth); E(x, 0.5, 14.5, 2.4, 2.4, X.brownFur); });
      const armB = part(-26, -4, 26, 22, x => {
        C(x, 0, 2, 0, 13, 3, 2.7, MAT.greenCloth);
        S(x, [[-24, 14], [-12, 12], [0, 11.5], [12, 12], [24, 14], [24, 15.6], [12, 14.2], [0, 14], [-12, 14.2], [-24, 15.6]], X.holly, { dir: 0 });
        for (const lx of [-16, -8, 8, 16]) { S(x, [[lx - 3, 13], [lx, 10.5], [lx + 3, 13], [lx, 15.5]], X.holly, { ao: 0.3 }); E(x, lx + 1.5, 12.5, 1, 1, X.redCoat, { ao: 0.2 }); }
        Q(x, [[-2, 11], [2, 11], [2, 17], [-2, 17]], MAT.leather, { ao: 0.5 });
        E(x, 0, 14.5, 2.4, 2.4, X.brownFur);
      });
      return { cape, body, armF, armB, legF: leg(MAT.leather, X.brownFur), legB: leg(MAT.leather, X.brownFur),
        neck: [-1, -34], shF: [6, -30], shB: [-5, -30], style: 'bow', bow: true, bowTips: [[-24, 14.8], [24, 14.8]], height: 66 };
    },

    pyro() { return robedX(true); },
    oracle() { return robedX(false); },

    berserker() { // Kringle
      const body = part(-17, -66, 18, -6, x => {
        S(x, [[-13, -36], [13, -36], [16, -26], [14, -15], [-13, -15], [-15, -26]], X.redCoat, { dir: 1.4, folds: [[-6, -32, -7, -24, -6, -16]] });
        E(x, 3, -23, 10, 8, X.redCoat, { seed: 6 });                                                         // belly
        furTrim(x, 3, -36, 3, -15, 2.2);
        furTrim(x, -14, -15, 15, -15, 2.4);
        C(x, -14, -20, 16, -20, 2, 2, X.blackBoot, { ao: 0.5 });
        Q(x, [[1, -22.5], [7, -22.5], [7, -17.5], [1, -17.5]], MAT.gold, { ao: 0.3 });
        Q(x, [[2.5, -21], [5.5, -21], [5.5, -19], [2.5, -19]], X.blackBoot, { ao: 0.1 });
        E(x, -12, -32, 6.5, 5.8, X.redCoat, { seed: 4 });
        face(x, 2, -45, 9.4, MAT.skin, { brow: 'rgba(240,240,240,0.95)' });
        x.fillStyle = 'rgba(230,60,60,0.35)'; x.beginPath(); x.ellipse(8, -42, 2.2, 1.6, 0, 0, 7); x.fill();
        S(x, [[-4, -42], [4, -41], [11, -42], [13, -36], [10, -28], [3, -26], [-3, -32]], X.whiteFur, { dir: Math.PI / 2 });   // big beard
        S(x, [[2, -41.5], [7, -43], [12, -41], [7, -40]], X.whiteFur, { dir: 0, ao: 0.3 });                                  // moustache
        E(x, 10, -43.5, 1.6, 1.4, { type: 'skin', c: ['#ffb0a0', '#e07a6a', '#8a3a2a'], mottle: 0.1, grain: 0.05 }, { ao: 0.2 }); // nose
        S(x, [[-8, -50], [-2, -58], [6, -56], [10, -50], [-8, -48]], X.redCoat, { dir: -Math.PI / 2 });                       // hat
        S(x, [[-2, -58], [-10, -60], [-15, -54], [-9, -55], [-4, -55]], X.redCoat, { dir: Math.PI });
        furTrim(x, -9, -49.5, 11, -50.5, 2.2);
        E(x, -15, -54, 2.6, 2.6, X.whiteFur);
      });
      const axeArm = () => part(-10, -6, 13, 38, x => {
        E(x, 0, 0, 6.5, 6, X.redCoat);
        C(x, 0, 3, 0.5, 13, 4.2, 3.6, X.redCoat);
        furTrim(x, -3.6, 12.5, 4.4, 12.5, 1.6);
        cane(x, 0.5, 14, 0.5, 31, 1.4);
        Q(x, [[0, 22], [9, 16.5], [12.5, 22], [13, 28.5], [10, 36], [0, 30]], MAT.steel);
        E(x, 0.5, 16, 3.3, 3.3, X.blackBoot);
      });
      return { cape: null, body, armF: axeArm(), armB: axeArm(), legF: leg(X.redCoat, X.blackBoot), legB: leg(X.redCoat, X.blackBoot),
        neck: [-1, -36], shF: [8, -32], shB: [-8, -32], style: 'axes', height: 66 };
    },
  });

  function robedX(fire) {
    const robe = fire ? X.redCoat : X.iceGown;
    const cape = fire ? null : part(-16, -6, 6, 30, x => S(x, [[-4, -2], [4, -2], [3, 12], [-1, 28], [-12, 26], [-15, 10], [-10, 0]], MAT.silverHair, { dir: Math.PI / 2 }));
    const body = part(-16, -68, 16, 3, x => {
      const gown = [[-9, -33], [9, -33], [11, -22], [14, -6], [16, 0], [6, 1], [-4, 1], [-15, 0], [-13, -8], [-11, -22]];
      S(x, gown, robe, { dir: Math.PI / 2, folds: [[-4, -20, -6, -10, -8, -1], [3, -20, 4, -10, 6, -1], [8, -18, 11, -8, 13, -1]] });
      if (fire) furTrim(x, -15, -0.5, 16, -0.5, 2.4);
      else for (let i = 0; i < 9; i++) { const sx = -10 + (i % 3) * 8 + (i > 2 ? 2 : 0), sy = -26 + Math.floor(i / 3) * 8; for (let k = 0; k < 3; k++) { const a = k * Math.PI / 3; line(x, sx - Math.cos(a) * 1.8, sy - Math.sin(a) * 1.8, sx + Math.cos(a) * 1.8, sy + Math.sin(a) * 1.8, 'rgba(120,180,230,0.8)', 0.5); } }
      furTrim(x, 3, -32, 4, 0, fire ? 1.8 : 1.2);
      C(x, -10, -20, 11, -20, 1.6, 1.6, fire ? MAT.leather : X.ice, { ao: 0.4 });
      if (fire) {
        face(x, 1.5, -43, 9.5, MAT.tanSkin, { brow: 'rgba(80,30,10,0.9)' });
        S(x, [[-11, -38], [-9, -51], [0, -56], [10, -52], [13, -43], [11, -35], [9, -45], [3, -49.5], [-3, -47], [-5, -37], [-3, -31], [-10, -32]], X.redCoat, { dir: -Math.PI / 2 });
        furTrim(x, 11, -35, 3, -49.5, 1.4);
        S(x, [[0, -56], [-6, -61], [-12, -58], [-6, -56]], X.redCoat, { ao: 0.4 });
        E(x, -12, -58, 2.8, 2.8, X.whiteFur);
      } else {
        S(x, [[-12, -36], [-6, -38], [6, -38], [12, -35], [6, -31], [-6, -31]], X.whiteFur, { dir: Math.PI / 2 });         // fur collar
        face(x, 1.5, -44, 9.3, MAT.paleSkin, { brow: 'rgba(160,190,220,0.9)' });
        S(x, [[-10, -44], [-8, -52], [0, -55.5], [8, -52.5], [11, -46], [7, -49], [0, -49], [-5, -46], [-8, -34], [-11, -36]], MAT.silverHair, { dir: Math.PI * 0.7 });
        for (const [cx, h] of [[-5, 6], [-1, 9], [3, 11], [7, 8], [10, 5]]) Q(x, [[cx - 1.6, -52], [cx + 1.6, -52], [cx, -52 - h]], X.ice, { ao: 0.2 });   // ice crown
        glowAt(x, 3, -58, 5, 'rgba(160,230,255,0.6)');
      }
    });
    const armF = part(-7, -48, 8, 34, x => {
      C(x, 0, 2, 0.5, 12, 3.2, 4.2, robe);
      furTrim(x, -3.6, 12.5, 4.6, 12.5, 1.3);
      C(x, 0.5, -32, 0.5, 30, 1.2, 1.4, fire ? MAT.wood : MAT.silver, { dir: Math.PI / 2 });
      if (fire) {
        Q(x, [[-3.5, -40], [4.5, -40], [4, -32], [-3, -32]], MAT.gold, { ao: 0.4 });                    // lantern
        Q(x, [[-2.5, -39], [3.5, -39], [3, -33], [-2, -33]], X.candle, { ao: 0.2 });
        S(x, [[-4, -41], [5, -41], [0.5, -46]], MAT.gold, { ao: 0.3 });
      } else {
        for (let k = 0; k < 3; k++) { const a = k * Math.PI / 3; C(x, 0.5 - Math.cos(a) * 6, -38 - Math.sin(a) * 6, 0.5 + Math.cos(a) * 6, -38 + Math.sin(a) * 6, 0.9, 0.9, X.ice, { ao: 0.3 }); }
        E(x, 0.5, -38, 1.8, 1.8, X.ice, { ao: 0.3 });
      }
      E(x, 0.5, 14, 2.4, 2.4, fire ? MAT.tanSkin : MAT.paleSkin);
    });
    const armB = part(-6, -4, 6, 18, x => {
      C(x, 0, 2, 0, 12, 3.2, 4.2, robe);
      furTrim(x, -4.2, 12.5, 4.2, 12.5, 1.3);
      E(x, 0, 14, 2.4, 2.4, fire ? MAT.tanSkin : MAT.paleSkin);
    });
    return { cape, body, armF, armB, legF: null, legB: null, neck: [-1, -34], shF: [6, -30], shB: [-6, -30],
      style: 'staff', fire, robe: true, staffTip: [0.5, fire ? -36 : -38], height: 66,
      foot: part(-4, -2, 5, 3, x => S(x, [[-3.4, -1.5], [3, -1.5], [4.6, 0.8], [3, 2.6], [-3.4, 2.2]], fire ? X.blackBoot : MAT.silver)) };
  }
})();

// ============================================================================
//  Holiday creeps (angled view)
// ============================================================================
(() => {
  const K = HeroArt.kit;
  const { MAT, E, S, Q, C, glowAt, line, P } = K;
  const { M, eye, horn, biped, quad } = CreepAngled.helpers;
  const X = {
    snow: { type: 'skin', c: ['#ffffff', '#eef4fb', '#a8bcd4'], mottle: 0.12, grain: 0.08 },
    coal: { type: 'leather', c: ['#4a4a52', '#1a1a20', '#000000'], mottle: 0.3, grain: 0.2 },
    carrot: { type: 'skin', c: ['#ffb060', '#f07a1a', '#8a3a04'], mottle: 0.2, grain: 0.1 },
    ginger: { type: 'leather', c: ['#e8a866', '#b8702e', '#5a300c'], mottle: 0.45, grain: 0.35 },
    icing: { type: 'skin', c: ['#ffffff', '#f6f6f6', '#c8c8d0'], mottle: 0.05, grain: 0.05 },
    elfGreen: { type: 'cloth', c: ['#6ad07a', '#228a3e', '#0a3a18'], mottle: 0.3, grain: 0.25 },
    red: { type: 'cloth', c: ['#ff6a5a', '#c0282c', '#4e0a0c'], mottle: 0.28, grain: 0.25 },
    whiteFur: { type: 'fur', c: ['#ffffff', '#e6ecf4', '#9aa6b8'], mottle: 0.2, grain: 0.2 },
    yetiFace: { type: 'skin', c: ['#c8dcf0', '#7a9ac0', '#2a3e5a'], mottle: 0.2, grain: 0.1 },
    impSkin: { type: 'skin', c: ['#b8e0ff', '#5a9ad0', '#1a3a6a'], mottle: 0.2, grain: 0.1 },
    owl: { type: 'fur', c: ['#ffffff', '#dfe6ee', '#8a96a8'], mottle: 0.2, grain: 0.2 },
    iceScale: { type: 'leather', c: ['#e8f8ff', '#7ac0e8', '#1a4a78'], mottle: 0.5, grain: 0.35 },
    iceWing: { type: 'cloth', c: ['#d8f2ff', '#6aa8d8', '#1a3a6a'], mottle: 0.35, grain: 0.3 },
    ghost: { type: 'cloth', c: ['#fffef0', '#f6e6a8', '#a08a4a'], mottle: 0.2, grain: 0.2 },
    krampus: { type: 'fur', c: ['#6a4a3a', '#3a2218', '#0e0604'], mottle: 0.35, grain: 0.3 },
    goatSkin: { type: 'skin', c: ['#c86a5a', '#8a2a22', '#3a0a08'], mottle: 0.3, grain: 0.15 },
    shako: { type: 'leather', c: ['#4a4a58', '#1a1a22', '#000000'], mottle: 0.25, grain: 0.2 },
    wood: { type: 'skin', c: ['#ffe8cc', '#e8bc90', '#9a6a40'], mottle: 0.2, grain: 0.1 },
    cocoa: { type: 'leather', c: ['#a8785a', '#6a3a1a', '#2a1404'], mottle: 0.3, grain: 0.2 },
    mug: { type: 'metal', c: ['#ffffff', '#e8e0d0', '#9a8a6a'], mottle: 0.1, grain: 0.05 },
    ice: { type: 'metal', c: ['#ffffff', '#a8e6ff', '#3a8ac0'], mottle: 0.05, grain: 0.05 },
  };
  const stripes = (x, path, bb, col = '#d8282c', w = 1.6, ang = 0.8) => {
    x.save(); path(x); x.clip(); x.translate((bb[0] + bb[2]) / 2, (bb[1] + bb[3]) / 2); x.rotate(ang);
    const r = Math.max(bb[2] - bb[0], bb[3] - bb[1]); x.fillStyle = col;
    for (let k = -r; k < r; k += w * 2) x.fillRect(k, -r, w, r * 2);
    x.restore();
  };
  const cane = (x, ax, ay, bx, by, w) => { C(x, ax, ay, bx, by, w, w, X.icing, { ao: 0.3 }); stripes(x, P.capsule(ax, ay, bx, by, w, w), [Math.min(ax, bx) - w, Math.min(ay, by) - w, Math.max(ax, bx) + w, Math.max(ay, by) + w], '#d8282c', w * 0.9); };
  const snowball = (x, cx, cy, r) => E(x, cx, cy, r, r, X.snow, { ao: 0.6 });
  const gumdrop = (x, cx, cy, col) => E(x, cx, cy, 1.3, 1.2, { type: 'skin', c: ['#ffffff', col, '#300'], mottle: 0.05, grain: 0.05 }, { ao: 0.2 });
  const iceWingShape = (dx, up) => up
    ? [[-2 + dx, -26], [-8 + dx, -44], [-18 + dx, -46], [-26 + dx, -38], [-16 + dx, -32], [-8 + dx, -24]]
    : [[-2 + dx, -26], [-14 + dx, -28], [-28 + dx, -20], [-22 + dx, -14], [-12 + dx, -18], [-4 + dx, -20]];

  function wyvern(x, f, boss) {
    const sc = boss ? Object.assign({}, X.iceScale, { c: ['#ffffff', '#b8dcf0', '#3a5a80'] }) : X.iceScale;
    const up = f ? 1 : 0;
    S(x, iceWingShape(6, up), Object.assign({}, X.iceWing, { c: [X.iceWing.c[1], X.iceWing.c[2], '#000'] }), { dir: -2 });
    S(x, [[-12, -20], [-20, -18], [-30, -12], [-22, -16], [-12, -15]], sc, { dir: Math.PI });
    S(x, [[-14, -20], [-4, -27], [8, -26], [14, -20], [10, -13], [-10, -13]], sc, { dir: 0 });
    for (const lx of [-6, 6]) C(x, lx, -14, lx + 2, -8, 1.8, 1.4, sc);
    C(x, 8, -22, 16, -32, 3.4, 2.8, sc);
    S(x, [[13, -34], [20, -38], [27, -34], [33, -31], [28, -28], [18, -28]], sc, { dir: 0 });
    horn(x, 16, -36, 11, -43, 1.3, boss ? MAT.gold : X.icing); horn(x, 19, -37, 17, -45, 1.2, boss ? MAT.gold : X.icing);
    eye(x, 22, -33.5, 1, 'rgba(160,240,255,0.95)');
    for (let i = 0; i < 4; i++) Q(x, [[-10 + i * 5, -26], [-7 + i * 5, -26.5], [-8.5 + i * 5, -31]], X.icing, { ao: 0.2 });
    S(x, iceWingShape(0, up), X.iceWing, { dir: -2 });
  }
  function yeti(x, f, big) {
    biped(x, f, -12, [-4, 3], 3.4, 10, X.whiteFur, X.yetiFace, 2.5);
    E(x, -10, -26, 4.8, 6.5, X.whiteFur, { seed: 2, dir: Math.PI / 2 });
    S(x, [[-12, -32], [0, -37], [11, -31], [13, -18], [8, -10], [-8, -10], [-13, -18]], X.whiteFur, { dir: Math.PI / 2 });
    E(x, 4, -36, 5.6, 5.2, X.whiteFur, { seed: 9, dir: -Math.PI / 2 });
    S(x, [[4, -38], [10, -37.5], [10.5, -32], [5, -31.5]], X.yetiFace, { ao: 0.4 });
    eye(x, 7.5, -36, 0.8, 'rgba(120,220,255,0.95)');
    horn(x, 1, -40, -2, -45, 1, X.icing); horn(x, 5, -41, 6, -46, 1, X.icing);
    line(x, 6, -33, 9.5, -33, '#1a2a4a', 0.8);
    C(x, 7, -28, 13, -18, 3.8, 3.4, X.whiteFur);
    if (big) { C(x, 13, -18, 22, -40, 2.2, 4, { type: 'metal', c: ['#ffffff', '#a8e6ff', '#3a8ac0'], mottle: 0.05, grain: 0.05 }); for (let i = 0; i < 6; i++) Q(x, [[-12 + i * 4, -31], [-10 + i * 4, -31], [-11 + i * 4, -27]], X.icing, { ao: 0.1 }); }
    E(x, 13, -17, 3.2, 3, X.yetiFace);
  }

  CreepAngled.addSet('xmas', {
    gnoll: { n: 16, b: [-14, -46, 30, 2], draw(x, f) {         // Mischief Elf
      biped(x, f, -13, [-3, 2], 2.2, 11, Object.assign({}, X.red), X.elfGreen, 2.5);
      S(x, [[-8, -27], [7, -27], [9, -16], [10, -11], [-9, -11], [-9, -16]], X.elfGreen, { dir: Math.PI / 2 });
      for (let i = -9; i < 10; i += 3.5) Q(x, [[i, -11.5], [i + 3.5, -11.5], [i + 1.75, -8.5]], X.red, { ao: 0.2 });
      C(x, -8, -17, 8, -17, 1.2, 1.2, X.coal, { ao: 0.3 });
      E(x, 2, -35, 7, 7.3, MAT.skin);
      S(x, [[-3, -37], [-11, -42], [-4, -32]], MAT.skin, { ao: 0.3 });
      eye(x, 5, -35.5, 0.85, 'rgba(255,120,60,0.95)');
      x.strokeStyle = 'rgba(110,30,20,0.9)'; x.lineWidth = 0.8; x.beginPath(); x.moveTo(3, -31); x.quadraticCurveTo(6, -29.5, 9, -32); x.stroke();
      S(x, [[-6, -38], [-2, -46], [6, -45], [10, -38]], X.red, { dir: -Math.PI / 2 });
      S(x, [[-2, -46], [-8, -50], [-11, -47], [-5, -44]], X.red, { ao: 0.3 });
      E(x, -11, -47, 1.8, 1.8, MAT.gold, { ao: 0.2 });
      C(x, -6.5, -38.5, 10.5, -38, 1.3, 1.3, X.whiteFur, { ao: 0.3 });
      C(x, 4, -24, 10, -19, 2, 1.8, X.elfGreen);
      cane(x, -4, -10, 24, -28, 1);
      E(x, 10.5, -19, 1.8, 1.8, MAT.skin);
    } },
    wolf: { n: 15, b: [-26, -32, 30, 2], draw(x, f) {         // Frost Wolf
      S(x, [[-13, -20], [-20, -24], [-26, -22], [-22, -18], [-15, -16]], X.whiteFur, { dir: Math.PI });
      quad(x, f, [10, -8], -13, 2.4, X.whiteFur, X.yetiFace);
      S(x, [[-15, -19], [-6, -24], [8, -24], [15, -19], [12, -12], [-12, -11]], X.whiteFur, { dir: Math.PI });
      S(x, [[8, -23], [14, -28], [21, -27], [28, -22], [27, -19], [20, -18], [13, -17]], X.whiteFur, { dir: 0 });
      for (const ex of [13, 16]) S(x, [[ex - 1.6, -27], [ex + 1.6, -27.5], [ex - 0.5, -32]], X.whiteFur, { ao: 0.3 });
      E(x, 27.5, -21, 1.3, 1.1, X.coal, { ao: 0.1 });
      eye(x, 20, -24.5, 1, 'rgba(120,220,255,0.95)');
      for (let i = 0; i < 4; i++) Q(x, [[-10 + i * 4, -11.5], [-8.5 + i * 4, -11.5], [-9.2 + i * 4, -8]], X.icing, { ao: 0.1 });
    } },
    spider: { n: 11, b: [-12, -26, 14, 2], draw(x, f) {        // Gingerbread Man
      const s = f ? 2 : -2;
      C(x, -2, -9, -3 - s, -1.5, 2.3, 2.1, X.ginger); C(x, 2.5, -9, 3.5 + s, -1.5, 2.3, 2.1, X.ginger);
      E(x, 0, -12, 5.5, 5, X.ginger);
      C(x, -4, -14, -9, -10 + s, 2, 1.8, X.ginger); C(x, 4, -14, 9, -10 - s, 2, 1.8, X.ginger);
      E(x, 1, -21, 5.5, 5.3, X.ginger, { seed: 4 });
      x.strokeStyle = '#ffffff'; x.lineWidth = 0.7; x.lineCap = 'round';
      for (const [ax, ay] of [[-9, -11], [9, -11]]) { x.beginPath(); x.moveTo(ax - 0.5, ay - 1.5); x.quadraticCurveTo(ax + 1, ay, ax - 0.5, ay + 1.5); x.stroke(); }
      x.beginPath(); x.moveTo(-1, -18.5); x.quadraticCurveTo(2, -16.5, 4.5, -18.5); x.stroke();
      for (const ex of [-0.5, 3.5]) { x.fillStyle = '#2a1408'; x.beginPath(); x.arc(ex, -22, 0.8, 0, 7); x.fill(); }
      gumdrop(x, 0.5, -13.5, '#e0383a'); gumdrop(x, 0.5, -10, '#2e8a4a');
    } },
    archer: { n: 15, b: [-14, -46, 22, 2], draw(x, f) {        // Snowball Imp
      biped(x, f, -13, [-2, 2.5], 2.3, 11, X.impSkin, X.red);
      S(x, [[-7, -27], [6, -28], [7, -19], [5, -12], [-5, -12], [-8, -19]], X.red, { dir: Math.PI / 2 });
      C(x, -6, -13, 6, -13, 1.3, 1.3, X.whiteFur, { ao: 0.4 });
      E(x, 2, -35, 6.5, 6.6, X.impSkin);
      S(x, [[-4, -39], [-9, -45], [-5, -36]], X.impSkin, { ao: 0.3 });
      eye(x, 5.5, -35.5, 0.9, 'rgba(255,230,120,0.95)');
      x.strokeStyle = 'rgba(20,30,60,0.9)'; x.lineWidth = 0.8; x.beginPath(); x.moveTo(3.5, -31); x.lineTo(5.5, -30); x.lineTo(7.5, -31); x.lineTo(9, -30); x.stroke();
      S(x, [[-5, -40], [1, -46], [8, -42], [8, -39]], X.elfGreen, { dir: -Math.PI / 2 });
      C(x, -5, -39.5, 9, -39.5, 1.3, 1.3, X.whiteFur, { ao: 0.3 });
      E(x, 1, -46.5, 1.8, 1.8, X.whiteFur);
      C(x, 4, -26, 12, -33, 2, 1.8, X.impSkin);
      snowball(x, 14, -36, 3.6);
    } },
    golem: { n: 22, b: [-22, -58, 24, 2], draw(x, f) {         // Snow Golem (snowman)
      const hop = f ? 1 : 0;
      snowball(x, 0, -11 - hop, 12);
      snowball(x, 1, -29 - hop, 9.5);
      C(x, -8, -30 - hop, -20, -38 - hop, 0.9, 0.7, MAT.wood); C(x, -16, -35 - hop, -19, -31 - hop, 0.6, 0.5, MAT.wood);
      C(x, 9, -30 - hop, 21, -24 - hop, 0.9, 0.7, MAT.wood); C(x, 17, -26 - hop, 20, -30 - hop, 0.6, 0.5, MAT.wood);
      for (const by of [-34, -29, -24]) E(x, 6, by - hop, 1.1, 1.1, X.coal, { ao: 0.1 });
      snowball(x, 2, -43 - hop, 7);
      S(x, [[-7, -38 - hop], [9, -38 - hop], [10, -35 - hop], [-8, -35 - hop]], X.red, { ao: 0.3 });
      S(x, [[-6, -36 - hop], [-12, -26 - hop], [-9, -26 - hop], [-4, -35 - hop]], X.red, { ao: 0.3 });
      eye(x, 3, -45 - hop, 0.9, 'rgba(255,90,60,0.9)'); eye(x, 6.8, -44.6 - hop, 0.8, 'rgba(255,90,60,0.9)');
      Q(x, [[7, -43 - hop], [15, -42 - hop], [7, -41 - hop]], X.carrot, { ao: 0.2 });
      Q(x, [[-5, -49 - hop], [8, -49 - hop], [7, -57 - hop], [-4, -57 - hop]], X.shako, { dir: Math.PI / 2 });
      C(x, -7, -49 - hop, 10, -49 - hop, 1.2, 1.2, X.shako);
      line(x, -4.5, -51 - hop, 7.5, -51 - hop, '#c0282c', 1.4);
    } },
    harpy: { n: 17, b: [-26, -46, 24, 2], draw(x, f) {         // Frost Owl
      const up = f ? 1 : 0;
      const wing = (dx, m) => S(x, up
        ? [[-2 + dx, -26], [-14 + dx, -42], [-24 + dx, -42], [-20 + dx, -34], [-12 + dx, -24]]
        : [[-2 + dx, -26], [-16 + dx, -26], [-26 + dx, -18], [-18 + dx, -16], [-8 + dx, -20]], m, { dir: up ? -2.4 : Math.PI });
      wing(4, Object.assign({}, X.owl, { c: [X.owl.c[1], X.owl.c[2], '#4a5260'] }));
      for (const [tx, o] of [[-2, -1], [2, 1]]) { C(x, tx, -14, tx + o, -4, 1.3, 1, MAT.gold); }
      E(x, 0, -22, 8, 10, X.owl, { dir: Math.PI / 2 });
      for (let i = 0; i < 7; i++) line(x, -4 + (i % 3) * 3, -24 + Math.floor(i / 3) * 4, -3 + (i % 3) * 3, -23 + Math.floor(i / 3) * 4, 'rgba(90,100,120,0.6)', 0.6);
      E(x, 2, -34, 7, 6.5, X.owl, { seed: 7 });
      S(x, [[-3, -39], [-5, -44], [-1, -40]], X.owl, { ao: 0.3 }); S(x, [[6, -39], [8, -44], [4, -40]], X.owl, { ao: 0.3 });
      for (const ex of [0, 5.5]) { E(x, ex, -34.5, 2.4, 2.4, MAT.gold, { ao: 0.2 }); E(x, ex + 0.3, -34.5, 1.1, 1.1, X.coal, { ao: 0.1 }); }
      Q(x, [[2, -32.5], [4, -32.5], [3, -29.5]], MAT.gold, { ao: 0.2 });
      wing(-2, X.owl);
    } },
    shaman: { n: 16, b: [-14, -54, 22, 2], draw(x, f) {         // Cocoa Gnome
      const s = f ? 1.5 : -1.5;
      E(x, 2 + s, -1, 3, 1.6, X.coal); E(x, -3 - s, -1, 3, 1.6, X.coal);
      S(x, [[-8, -24], [6, -25], [9, -12], [10, -1], [-9, -1], [-9, -12]], X.elfGreen, { dir: Math.PI / 2 });
      C(x, -9, -13, 10, -13, 1.4, 1.4, X.coal, { ao: 0.3 });
      E(x, 2, -30, 5.8, 5.8, MAT.skin);
      S(x, [[-3, -28], [6, -27], [10, -24], [8, -14], [2, -11], [-3, -18]], X.whiteFur, { dir: Math.PI / 2 });
      E(x, 7.5, -29, 2, 1.8, { type: 'skin', c: ['#ffb0a0', '#e07a6a', '#8a3a2a'], mottle: 0.1, grain: 0.05 }, { ao: 0.2 });
      eye(x, 5, -31.5, 0.8, 'rgba(120,255,160,0.9)');
      S(x, [[-6, -33], [10, -33], [4, -44], [-2, -54]], X.red, { dir: -Math.PI / 2 });
      C(x, 3, -22, 10, -18, 2.2, 2, X.elfGreen);
      Q(x, [[9, -24], [16, -24], [15.5, -15], [9.5, -15]], X.mug, { ao: 0.4 });
      x.beginPath(); x.arc(16.5, -19.5, 2.4, -1.4, 1.4); x.strokeStyle = '#d8d0c0'; x.lineWidth = 1; x.stroke();
      E(x, 12.5, -23.5, 3, 0.9, X.cocoa, { ao: 0.1 });
      glowAt(x, 12.5, -28, 6, 'rgba(255,240,220,0.4)');
    } },
    ogre: { n: 16, b: [-16, -46, 24, 2], draw: (x, f) => yeti(x, f, false) },
    wraith: { n: 17, b: [-18, -50, 22, 2], ghost: true, draw(x, f) { // Ghost of Christmas Past
      const w = f ? 2 : -2;
      glowAt(x, 0, -24, 22, 'rgba(255,240,180,0.35)');
      S(x, [[-8, -30], [6, -32], [10, -20], [8, -8], [4 + w, 0], [-1, -5], [-5 - w, 0], [-9, -6], [-14 + w, -2], [-12, -14]], X.ghost, { dir: Math.PI / 2, folds: [[-4, -26, -6, -14, -8, -4], [3, -26, 4, -14, 5, -6]] });
      E(x, 2, -36, 6, 6.2, { type: 'skin', c: ['#ffffff', '#fff6d8', '#c0a870'], mottle: 0.1, grain: 0.05 });
      eye(x, 4.5, -36.5, 0.8, 'rgba(255,220,120,0.95)'); eye(x, 7.5, -36.3, 0.7, 'rgba(255,220,120,0.95)');
      for (const cx of [-3, 1, 5]) { C(x, cx, -42, cx, -46, 0.8, 0.8, X.icing, { ao: 0.2 }); glowAt(x, cx, -48, 2.4, 'rgba(255,200,80,0.95)'); }
      C(x, 3, -24, 11, -20, 2, 1.8, X.ghost);
      C(x, 12, -21, 12, -15, 0.5, 0.5, X.coal);
      Q(x, [[9.5, -15], [14.5, -15], [14, -8], [10, -8]], MAT.gold, { ao: 0.3 });
      glowAt(x, 12, -11.5, 5, 'rgba(255,200,90,0.9)');
    } },
    drake: { n: 24, b: [-30, -48, 34, 2], draw: (x, f) => wyvern(x, f, false) },
    titan: { n: 16, b: [-18, -58, 22, 2], draw(x, f) {          // Toy Soldier Colossus
      biped(x, f, -13, [-4, 3.5], 3.2, 10, X.icing, X.coal, 2.2);
      C(x, -16, -25, -20, -25, 1.2, 1.2, MAT.gold); E(x, -21, -27, 2.4, 1.4, MAT.gold, { ao: 0.2 }); E(x, -21, -23, 2.4, 1.4, MAT.gold, { ao: 0.2 }); // wind-up key
      E(x, -11, -27, 5.5, 6, X.red, { seed: 3 });
      S(x, [[-12, -32], [0, -35], [12, -32], [13, -18], [9, -11], [-9, -11], [-13, -18]], X.red, { dir: 0.4 });
      line(x, -10, -31, 9, -13, '#ffffff', 1.8); line(x, 10, -31, -9, -13, '#ffffff', 1.8);
      for (let i = 0; i < 4; i++) E(x, 1, -30 + i * 4.5, 1.1, 1.1, MAT.gold, { ao: 0.2 });
      Q(x, [[-6, -45], [9, -45], [10, -36], [-5, -35]], X.wood, { ao: 0.8 });
      line(x, 2, -38, 9, -38, '#1a1010', 1.2);
      eye(x, 3.5, -41, 0.8, 'rgba(255,90,60,0.9)'); eye(x, 7.5, -41, 0.7, 'rgba(255,90,60,0.9)');
      Q(x, [[-7, -45], [10, -45], [9, -57], [-6, -57]], X.shako, { dir: Math.PI / 2 });
      line(x, -7, -46.5, 10, -46.5, '#e2b33c', 1.4);
      E(x, 11, -27, 6, 6.5, X.red, { seed: 13 });
      C(x, 12, -24, 15, -12, 3.4, 3.6, X.red);
      E(x, 15, -11, 3.4, 3.4, X.icing);
    } },
    abomination: { n: 16, b: [-16, -48, 26, 2], draw: (x, f) => yeti(x, f, true) },
  });
  // bosses that need their own art
  const krampus = { n: 16, b: [-18, -52, 30, 2], draw(x, f) {
    S(x, [[-8, -18], [-13, -16], [-18, -11], [-14, -14]], X.krampus, { dir: Math.PI });
    biped(x, f, -15, [-3, 2], 2.8, 13, X.krampus, X.coal);
    S(x, [[-10, -27], [-2, -33], [8, -29], [10, -18], [3, -14], [-6, -14], [-11, -20]], X.krampus, { dir: Math.PI / 2 });
    for (let i = 0; i < 5; i++) E(x, -8 + i * 3.6, -16, 1.4, 1.2, MAT.steel, { ao: 0.2 });               // chain
    S(x, [[2, -38], [9, -40], [14, -36], [15, -31], [10, -29], [3, -31]], X.goatSkin, { dir: 0 });
    E(x, 5, -34, 4, 4.5, X.krampus);
    S(x, [[9, -30], [11, -25], [13, -21], [12, -27]], { type: 'skin', c: ['#ff8a8a', '#c02a2a', '#500'], mottle: 0.1, grain: 0.05 }, { ao: 0.3 }); // tongue
    horn(x, 3, -39, -4, -50, 1.8, X.krampus); horn(x, 7, -40, 9, -51, 1.7, X.krampus);
    eye(x, 10, -35.5, 1.1, 'rgba(255,200,40,0.95)');
    C(x, 4, -26, 12, -19, 2.4, 2.2, X.krampus);
    for (let i = 0; i < 6; i++) C(x, 12, -19, 26 + (i % 3) * 2, -30 + i * 2.5, 0.5, 0.3, MAT.wood);           // birch switch
  } };
  const witch = { n: 11, b: [-14, -38, 18, 2], draw(x, f) {
    const s = f ? 1.5 : -1.5;
    E(x, -2 - s, -1, 2.6, 1.4, X.coal); E(x, 3 + s, -1, 2.6, 1.4, X.coal);
    S(x, [[-6, -16], [6, -16], [9, -1], [-9, -1]], X.ginger, { dir: Math.PI / 2 });
    for (let i = -8; i < 9; i += 2.5) E(x, i, -2, 1, 0.8, X.icing, { ao: 0.1 });
    gumdrop(x, 0, -12, '#e0383a'); gumdrop(x, 0, -8, '#2e8a4a'); gumdrop(x, 0, -4, '#e8b030');
    E(x, 1, -21, 5.2, 5, X.ginger, { seed: 4 });
    x.strokeStyle = '#ffffff'; x.lineWidth = 0.6; x.beginPath(); x.moveTo(-0.5, -18.8); x.quadraticCurveTo(2, -17.2, 4.5, -18.8); x.stroke();
    eye(x, 3.5, -22, 0.7, 'rgba(160,255,90,0.95)');
    S(x, [[-8, -25], [9, -25], [6, -26.5], [3, -36], [-1, -27]], X.coal, { dir: -Math.PI / 2 });
    line(x, -5, -26, 7, -26, '#7a3aa0', 1.2);
    cane(x, 9, -26, 10, -1, 0.8);
  } };
  const tyrant = { n: 16, b: [-26, -64, 30, 2], draw(x, f) {
    const s = f ? 1.2 : -1.2;
    glowAt(x, 0, -30, 34, 'rgba(150,215,255,0.35)');
    // sack of coal slung behind
    S(x, [[-22, -40], [-12, -46], [-8, -30], [-14, -20], [-24, -24]], { type: 'leather', c: ['#a8785a', '#6a4426', '#2a1608'], mottle: 0.5, grain: 0.35 });
    for (const [cx, cy] of [[-18, -44], [-14, -46], [-20, -41]]) E(x, cx, cy, 2.2, 1.8, X.coal, { ao: 0.2 });
    // lower body + legs of packed snow
    E(x, -5 + s, -2, 5, 2.6, X.snow, { ao: 0.4 }); E(x, 6 - s, -2, 5, 2.6, X.snow, { ao: 0.4 });
    E(x, 0, -14, 15, 13, X.snow, { seed: 3 });
    E(x, 1, -33, 12.5, 11, X.snow, { seed: 5 });
    // icy armour: belt and jagged shoulder plates
    C(x, -13, -21, 14, -21, 2, 2, X.ice, { ao: 0.4 });
    for (const [bx, dir] of [[-11, -1], [12, 1]]) {
      Q(x, [[bx - 5, -38], [bx + 5, -38], [bx + 6 * dir, -47], [bx + 2 * dir, -42], [bx - 1 * dir, -49], [bx - 3 * dir, -42]], X.ice, { ao: 0.5 });
    }
    for (const by of [-36, -31, -26]) E(x, 7, by, 1.3, 1.3, X.coal, { ao: 0.1 });
    // head with icicle teeth and burning coal eyes
    E(x, 3, -50, 9, 8.2, X.snow, { seed: 9 });
    eye(x, 4, -51.5, 1.3, 'rgba(255,90,40,0.95)'); eye(x, 9.5, -51, 1.1, 'rgba(255,90,40,0.95)');
    for (let i = 0; i < 5; i++) Q(x, [[2 + i * 2, -46], [4 + i * 2, -46], [3 + i * 2, -42.5 + (i % 2)]], X.icing, { ao: 0.2 });
    Q(x, [[9, -49], [17, -48], [9, -47]], X.carrot, { ao: 0.2 });
    // ice crown with gems
    const crown = [[-6, -56], [-4, -63], [-1, -57.5], [2, -66], [5, -57.5], [8, -63], [11, -56]];
    Q(x, crown.concat([[11, -55], [-6, -55]]), X.ice, { ao: 0.4 });
    for (const [gx, gy, col] of [[-1, -57.5, '#ff5a5a'], [2, -60, '#5ad8ff'], [5, -57.5, '#6dff8a']]) { glowAt(x, gx, gy, 3, col); E(x, gx, gy, 1.1, 1.1, X.ice, { ao: 0.1 }); }
    // arm with a frozen candy-cane sceptre
    C(x, 10, -36, 20, -26, 4, 3.4, X.ice);
    cane(x, 21, -12, 24, -48, 1.4);
    glowAt(x, 24, -50, 6, 'rgba(160,230,255,0.8)');
    E(x, 24, -50, 2.6, 2.6, X.ice, { ao: 0.2 });
    E(x, 20, -26, 3.6, 3.4, X.ice);
  } };
  const set = {
    tyrant,
    warlord: krampus,
    broodmother: witch,
    dragon: { n: 24, b: [-30, -48, 34, 2], draw: (x, f) => wyvern(x, f, true) },
  };
  CreepAngled.extendSet('xmas', set);
})();
