'use strict';
// ============================================================================
//  Cosmetics catalogue: hero skins and hero trails. Purely visual.
//  Colour skins re-paint the hero with swapped materials (so faces and skin
//  tones stay natural); the Holiday skin reuses the Winter Holiday costume.
// ============================================================================
const Cosmetics = (() => {
  const m = (type, c, mottle = 0.3, grain = 0.25) => ({ type, c, mottle, grain });
  const M = {
    goldMetal: m('metal', ['#fff6c8', '#e8c060', '#8a6010'], 0.12, 0.1),
    blackMetal: m('metal', ['#a4aab8', '#3a3e4a', '#0c0e14'], 0.15, 0.12),
    whiteCloth: m('cloth', ['#ffffff', '#e8e4dc', '#9a9488']),
    crimsonCloth: m('cloth', ['#ff6a6a', '#9a1a22', '#3a0408']),
    redPlume: m('hair', ['#ff8a8a', '#c0282c', '#4e0a0c'], 0.2, 0.2),
    crimsonLeather: m('leather', ['#a04a4a', '#5a1a1e', '#1e0406'], 0.4, 0.3),
    jadeCloth: m('cloth', ['#7ae0a8', '#2a8a5a', '#0a3a22']),
    jadeLeather: m('leather', ['#3a6a52', '#1a3a2a', '#06140c'], 0.4, 0.3),
    autumnCloth: m('cloth', ['#ffb870', '#c0622a', '#4e1e06']),
    blonde: m('hair', ['#fff0b0', '#e0b850', '#7a5a10'], 0.2, 0.2),
    frostCloth: m('cloth', ['#e8f8ff', '#8ac8f0', '#2a5a8a']),
    silverHair: m('hair', ['#ffffff', '#d8e2ee', '#8696aa'], 0.15, 0.15),
    azureCloth: m('cloth', ['#7ab8ff', '#2a5ac0', '#0a1e58']),
    silverMetal: m('metal', ['#ffffff', '#cfdbe6', '#7a8ea0'], 0.1, 0.08),
    shadowCloth: m('cloth', ['#9a7ad0', '#3a1e6a', '#0e0620']),
    darkGold: m('metal', ['#ffe08a', '#b08020', '#4a3004'], 0.15, 0.1),
    voidCloth: m('cloth', ['#8a6ac0', '#2e1a52', '#0a0418']),
    blackHair: m('hair', ['#5a4a6a', '#1e1428', '#06020a'], 0.2, 0.2),
    voidGem: m('metal', ['#ffffff', '#c08aff', '#4a1a8a'], 0.05, 0.05),
    dawnCloth: m('cloth', ['#fffbe8', '#f2dca0', '#a8884a'], 0.18, 0.18),
    frostSkin: m('skin', ['#e0f2ff', '#8ab8e0', '#2a4a78'], 0.15, 0.07),
    frostFur: m('fur', ['#ffffff', '#cfe6f8', '#6a8ab0'], 0.3, 0.2),
    whiteHair: m('hair', ['#ffffff', '#e6eef6', '#8a9aac'], 0.2, 0.2),
    ashSkin: m('skin', ['#d8d4d0', '#8a8480', '#3a3632'], 0.2, 0.08),
    blackFur: m('fur', ['#6a6470', '#2a2630', '#0a080c'], 0.3, 0.2),
    redHair: m('hair', ['#ff8a5a', '#c0321a', '#4e0a04'], 0.2, 0.2),
  };

  // per hero: default, two colour skins, holiday costume
  const SKINS = {
    warden: [
      { id: 'gilded', name: 'Gilded Paladin', coins: 1200, mats: { steel: M.goldMetal, blueCloth: M.whiteCloth, blueHair: M.redPlume } },
      { id: 'obsidian', name: 'Obsidian Knight', coins: 2500, gems: 120, mats: { steel: M.blackMetal, blueCloth: M.crimsonCloth, blueHair: M.redPlume } },
    ],
    shade: [
      { id: 'crimson', name: 'Crimson Shadow', coins: 1200, mats: { purpleCloth: M.crimsonCloth, darkLeather: M.crimsonLeather } },
      { id: 'jade', name: 'Jade Assassin', coins: 2500, gems: 120, mats: { purpleCloth: M.jadeCloth, darkLeather: M.jadeLeather } },
    ],
    ranger: [
      { id: 'autumn', name: 'Autumn Ranger', coins: 1200, mats: { greenCloth: M.autumnCloth, auburn: M.blonde } },
      { id: 'frost', name: 'Frost Scout', coins: 2500, gems: 120, mats: { greenCloth: M.frostCloth, auburn: M.silverHair } },
    ],
    pyro: [
      { id: 'azure', name: 'Azure Flame', coins: 1200, mats: { redCloth: M.azureCloth, gold: M.silverMetal } },
      { id: 'shadowflame', name: 'Shadowflame', coins: 2500, gems: 120, mats: { redCloth: M.shadowCloth, gold: M.darkGold } },
    ],
    oracle: [
      { id: 'dawn', name: 'Dawn Oracle', coins: 1200, mats: { whiteCloth: M.dawnCloth, silverHair: M.blonde } },
      { id: 'void', name: 'Void Oracle', coins: 2500, gems: 120, mats: { whiteCloth: M.voidCloth, silverHair: M.blackHair, iceGem: M.voidGem, iceMetal: M.voidGem } },
    ],
    berserker: [
      { id: 'frostgiant', name: 'Frost Giant', coins: 1200, mats: { tanSkin: M.frostSkin, fur: M.frostFur, blackHair: M.whiteHair } },
      { id: 'ashen', name: 'Ashen Warlord', coins: 2500, gems: 120, mats: { tanSkin: M.ashSkin, fur: M.blackFur, blackHair: M.redHair } },
    ],
  };
  const HOLIDAY_NAMES = { warden: 'Nutcracker Captain', shade: 'Rogue Elf', ranger: 'Reindeer Ranger', pyro: 'Yule Mage', oracle: 'Snow Queen', berserker: 'Kringle' };
  for (const id of Object.keys(SKINS)) {
    SKINS[id].unshift({ id: 'default', name: 'Classic', free: true });
    SKINS[id].push({ id: 'holiday', name: HOLIDAY_NAMES[id], gems: 250, holiday: true });
  }
  const skin = (heroId, skinId) => (SKINS[heroId] || []).find(s => s.id === skinId);

  const TRAILS = [
    { id: 'none', name: 'None', free: true, color: null },
    { id: 'gold', name: 'Golden Aura', coins: 800, color: 'rgba(255,210,90,0.85)' },
    { id: 'frost', name: 'Frost Trail', coins: 800, color: 'rgba(140,220,255,0.85)' },
    { id: 'ember', name: 'Ember Trail', coins: 800, color: 'rgba(255,120,40,0.85)' },
    { id: 'shadow', name: 'Shadow Wisps', gems: 80, color: 'rgba(170,90,255,0.85)' },
    { id: 'rainbow', name: 'Prismatic', gems: 200, color: 'rainbow' },
  ];
  const trail = id => TRAILS.find(t => t.id === id);
  return { SKINS, TRAILS, skin, trail };
})();
