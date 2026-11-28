'use strict';
// ============================================================================
//  Player profile: account level/XP, coins, hero unlocks, daily login streak,
//  daily quests. Saved on the device (localStorage). Versioned so it can be
//  migrated to cloud save later.
// ============================================================================
const Profile = (() => {
  const KEY = 'lb_profile_v1';

  // --- hero unlocks: free starters, others by level OR coins (whichever first)
  const HERO_UNLOCK = {
    warden: { free: true }, ranger: { free: true }, pyro: { free: true },
    berserker: { level: 3, coins: 600 },
    oracle: { level: 6, coins: 1200 },
    shade: { level: 10, coins: 2000 },
  };
  const MAX_LEVEL_TRACK = 30;
  const LOGIN_REWARDS = [50, 75, 100, 125, 150, 200, 400];
  const FREE_CHEST = { coins: 40, perDay: 3 };
  const DIFF_MULT = { easy: 0.8, normal: 1, hard: 1.35 };

  // --- armory: shop items + starting relics, unlocked by level OR coins
  const ITEM_UNLOCK = {
    goldcharm: { level: 2, coins: 300 }, windboots: { level: 4, coins: 500 }, thornmail: { level: 7, coins: 800 },
    echogem: { level: 9, coins: 1000 }, executioner: { level: 12, coins: 1400 }, starfire: { level: 15, coins: 1600 },
  };
  const RELIC_UNLOCK = {
    satchel: { free: true }, coinpurse: { free: true }, tradepact: { level: 5, coins: 600 },
    warbanner: { level: 8, coins: 900 }, scholar: { level: 11, coins: 1200 }, hourglass: { level: 14, coins: 1500 },
  };

  // --- hero mastery: cumulative XP for ranks 1..10; talents tiers open at ranks 2/4/6
  const MASTERY = [0, 300, 800, 1500, 2500, 4000, 6000, 8500, 11500, 15000];
  const TALENT_RANKS = [2, 4, 6];
  const MASTERY_COINS = { 3: 150, 5: 250, 7: 350, 8: 400, 9: 500, 10: 1000 };

  // --- campaign: 15 stages vs the AI, each with a twist; up to 3 stars
  const CAMPAIGN = [
    { name: 'First Blood', desc: 'An easy opponent to learn the ropes.', diff: 'easy', reward: 100 },
    { name: 'Wolf Pack', desc: 'Waves arrive 15% faster.', diff: 'easy', mods: { waveSpeed: 0.85 }, reward: 120 },
    { name: 'Trial of Strength', desc: 'Only Strength heroes may enter.', diff: 'normal', attr: 'str', mods: { aiGold: 0.9 }, reward: 140 },
    { name: 'Gilded Foe', desc: 'The enemy earns 12% more gold.', diff: 'normal', mods: { aiGold: 1.12 }, reward: 160 },
    { name: 'Thin Walls', desc: 'You start with only 20 lives.', diff: 'normal', mods: { lives: 20 }, reward: 180 },
    { name: 'Trial of Agility', desc: 'Only Agility heroes may enter.', diff: 'normal', attr: 'agi', mods: { aiGold: 0.9 }, reward: 200 },
    { name: 'Thick Hides', desc: 'All creeps have 20% more HP.', diff: 'normal', mods: { creepHp: 1.2 }, reward: 220 },
    { name: 'War Chest', desc: 'Both sides start with 500 extra gold. Hard opponent.', diff: 'hard', mods: { startGold: 500 }, reward: 240 },
    { name: 'Trial of Intellect', desc: 'Only Intelligence heroes may enter.', diff: 'normal', attr: 'int', mods: { aiGold: 0.95 }, reward: 260 },
    { name: 'Winter Siege', desc: 'The Winter Holiday map — the Snow Tyrant comes at wave 12.', diff: 'normal', map: 'xmas', reward: 280 },
    { name: 'Relentless', desc: 'Waves arrive 28% faster.', diff: 'normal', mods: { waveSpeed: 0.72 }, reward: 300 },
    { name: 'Last Stand', desc: 'Only 18 lives against a hard opponent.', diff: 'hard', mods: { lives: 18 }, reward: 320 },
    { name: 'Tycoon', desc: 'A hard opponent who earns 25% more gold.', diff: 'hard', mods: { aiGold: 1.25 }, reward: 350 },
    { name: 'Titans', desc: 'Creeps have 35% more HP. Hard opponent.', diff: 'hard', mods: { creepHp: 1.35 }, reward: 380 },
    { name: 'The Lanebreaker', desc: 'The final test: hard, a richer foe, and 22 lives.', diff: 'hard', mods: { aiGold: 1.15, lives: 22 }, reward: 500 },
  ];
  const starsFor = (win, lives, start) => (!win ? 0 : lives >= start * 0.9 ? 3 : lives >= start * 0.6 ? 2 : 1);

  // --- achievements (lifetime goals)
  const ACHIEVEMENTS = [
    { id: 'm10', name: 'Getting Started', desc: 'Play 10 matches', stat: 'matches', goal: 10, coins: 150 },
    { id: 'm50', name: 'Veteran', desc: 'Play 50 matches', stat: 'matches', goal: 50, coins: 500 },
    { id: 'w5', name: 'First Victories', desc: 'Win 5 matches', stat: 'wins', goal: 5, coins: 200 },
    { id: 'w25', name: 'Champion', desc: 'Win 25 matches', stat: 'wins', goal: 25, coins: 600 },
    { id: 'w100', name: 'Legend', desc: 'Win 100 matches', stat: 'wins', goal: 100, coins: 2000 },
    { id: 'k1k', name: 'Creep Slayer', desc: 'Kill 1,000 creeps', stat: 'kills', goal: 1000, coins: 200 },
    { id: 'k10k', name: 'Exterminator', desc: 'Kill 10,000 creeps', stat: 'kills', goal: 10000, coins: 800 },
    { id: 'b10', name: 'Boss Hunter', desc: 'Defeat 10 bosses', stat: 'bosses', goal: 10, coins: 250 },
    { id: 'b50', name: 'Giant Slayer', desc: 'Defeat 50 bosses', stat: 'bosses', goal: 50, coins: 800 },
    { id: 's500', name: 'Overseer', desc: 'Send 500 creeps', stat: 'sent', goal: 500, coins: 300 },
    { id: 'wave30', name: 'Endurance', desc: 'Reach wave 30 in a match', stat: 'bestWave', goal: 30, coins: 300 },
    { id: 'hard1', name: 'No Mercy', desc: 'Win a match on Hard', stat: 'hardWins', goal: 1, coins: 300 },
    { id: 'hard10', name: 'Merciless', desc: 'Win 10 matches on Hard', stat: 'hardWins', goal: 10, coins: 1000 },
    { id: 'roster', name: 'Full Roster', desc: 'Unlock every hero', stat: 'heroes', goal: 6, coins: 500 },
    { id: 'mast5', name: 'Dedicated', desc: 'Reach mastery rank 5 with any hero', stat: 'maxMastery', goal: 5, coins: 400 },
    { id: 'mast10', name: 'Grandmaster', desc: 'Reach mastery rank 10 with any hero', stat: 'maxMastery', goal: 10, coins: 1500 },
    { id: 'stars15', name: 'Campaigner', desc: 'Earn 15 campaign stars', stat: 'stars', goal: 15, coins: 400 },
    { id: 'stars45', name: 'Conqueror', desc: 'Earn all 45 campaign stars', stat: 'stars', goal: 45, coins: 2000 },
    { id: 'tyrant', name: 'Toppled the Tyrant', desc: 'Defeat the Snow Tyrant', stat: 'tyrants', goal: 1, coins: 300 },
    { id: 'streak7', name: 'Loyal', desc: 'Reach a 7-day login streak', stat: 'streak', goal: 7, coins: 500 },
  ];

  const QUEST_POOL = [
    { id: 'win', text: 'Win a match', goal: 1, coins: 80, stat: 'wins' },
    { id: 'play2', text: 'Play 2 matches', goal: 2, coins: 50, stat: 'matches' },
    { id: 'kills', text: 'Kill 400 creeps', goal: 400, coins: 60, stat: 'kills' },
    { id: 'sends', text: 'Send 40 creeps', goal: 40, coins: 60, stat: 'sent' },
    { id: 'wave15', text: 'Reach wave 15 in a match', goal: 1, coins: 70, stat: 'wave15' },
    { id: 'boss', text: 'Defeat 2 bosses', goal: 2, coins: 70, stat: 'bosses' },
    { id: 'casts', text: 'Cast 60 abilities', goal: 60, coins: 50, stat: 'casts' },
    { id: 'gold', text: 'Earn 8,000 gold in matches', goal: 8000, coins: 60, stat: 'gold' },
    { id: 'winStr', text: 'Win with a Strength hero', goal: 1, coins: 90, stat: 'winStr' },
    { id: 'winAgi', text: 'Win with an Agility hero', goal: 1, coins: 90, stat: 'winAgi' },
    { id: 'winInt', text: 'Win with an Intelligence hero', goal: 1, coins: 90, stat: 'winInt' },
    { id: 'hard', text: 'Win a match on Hard', goal: 1, coins: 120, stat: 'winHard' },
    { id: 'winter', text: 'Play on the Winter Holiday map', goal: 1, coins: 50, stat: 'winter' },
  ];

  const xpForLevel = L => 200 + 100 * (L - 1);       // XP needed to go from L to L+1
  function levelReward(L) {
    const heroes = Object.keys(HERO_UNLOCK).filter(id => HERO_UNLOCK[id].level === L);
    const items = Object.keys(ITEM_UNLOCK).filter(id => ITEM_UNLOCK[id].level === L);
    const relics = Object.keys(RELIC_UNLOCK).filter(id => RELIC_UNLOCK[id].level === L);
    const big = L % 5 === 0;
    return { coins: (big ? 300 : 50 + 10 * L), gems: big ? 15 : 0, heroes, items, relics };
  }

  // ------------------------------------------------------------- state
  const fresh = () => ({
    v: 1, level: 1, xp: 0, coins: 0,
    heroes: Object.keys(HERO_UNLOCK).filter(id => HERO_UNLOCK[id].free),
    login: { last: null, streak: 0 },
    quests: { date: null, list: [], rerolled: false },
    ads: { date: null, freeChest: 0, watched: 0 },
    stats: { matches: 0, wins: 0, bestWave: 0 },
    life: { matches: 0, wins: 0, kills: 0, bosses: 0, sent: 0, casts: 0, hardWins: 0, tyrants: 0, bestWave: 0 },
    mastery: {}, talents: {},
    items: [], relics: Object.keys(RELIC_UNLOCK).filter(id => RELIC_UNLOCK[id].free), relic: 'coinpurse',
    campaign: {}, ach: {},
    gems: 0, skins: {}, skinSel: {}, trails: ['none'], trail: 'none', noAds: false, purchases: [],
  });
  let S = fresh();
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) S = Object.assign(fresh(), JSON.parse(raw));
  } catch (e) { /* ignore */ }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* ignore */ } }

  function today(off = 0) {
    const d = new Date(Date.now() + off * 86400000);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }
  function pickQuests(n, exclude = []) {
    const pool = QUEST_POOL.filter(q => !exclude.includes(q.id));
    const out = [];
    while (out.length < n && pool.length) out.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]);
    return out.map(q => ({ id: q.id, progress: 0, claimed: false }));
  }
  function ensureDay() {
    const t = today();
    if (S.quests.date !== t) { S.quests = { date: t, list: pickQuests(3), rerolled: false }; }
    if (S.ads.date !== t) { S.ads.date = t; S.ads.freeChest = 0; }
    save();
  }
  ensureDay();

  // ------------------------------------------------------------- heroes
  const isUnlocked = id => S.heroes.includes(id);
  function unlockHero(id) {
    const u = HERO_UNLOCK[id];
    if (!u || isUnlocked(id) || S.coins < u.coins) return false;
    S.coins -= u.coins; S.heroes.push(id); save();
    return true;
  }

  // ------------------------------------------------------------- xp / coins
  function addCoins(n) { S.coins += Math.round(n); save(); }
  function addXp(n) {
    const levels = [];
    S.xp += Math.round(n);
    while (S.xp >= xpForLevel(S.level)) {
      S.xp -= xpForLevel(S.level);
      S.level++;
      const r = levelReward(S.level), got = { level: S.level, coins: r.coins, gems: r.gems, heroes: [] };
      S.coins += r.coins; S.gems += r.gems;
      for (const h of r.heroes) {
        if (isUnlocked(h)) { S.coins += 300; got.coins += 300; got.refund = true; } // already bought it: compensate
        else { S.heroes.push(h); got.heroes.push(h); }
      }
      got.items = []; got.relics = [];
      for (const it of r.items) { if (S.items.includes(it)) { S.coins += 150; got.coins += 150; } else { S.items.push(it); got.items.push(it); } }
      for (const rl of r.relics) { if (S.relics.includes(rl)) { S.coins += 150; got.coins += 150; } else { S.relics.push(rl); got.relics.push(rl); } }
      levels.push(got);
    }
    save();
    return levels;
  }

  // ------------------------------------------------------------- daily login
  const canClaimLogin = () => S.login.last !== today();
  function loginDay() { // 0..6 index of the reward that would be claimed now
    const cont = S.login.last === today(-1);
    return cont ? S.login.streak % 7 : 0;
  }
  function claimLogin(mult = 1) {
    if (!canClaimLogin()) return 0;
    const cont = S.login.last === today(-1);
    S.login.streak = cont ? S.login.streak + 1 : 1;
    S.login.last = today();
    const coins = LOGIN_REWARDS[(S.login.streak - 1) % 7] * mult;
    S.coins += coins; save();
    return coins;
  }

  // ------------------------------------------------------------- quests
  const questDef = id => QUEST_POOL.find(q => q.id === id);
  function quests() { ensureDay(); return S.quests.list.map(q => Object.assign({}, questDef(q.id), q)); }
  function claimQuest(i) {
    const q = S.quests.list[i], d = q && questDef(q.id);
    if (!q || q.claimed || q.progress < d.goal) return 0;
    q.claimed = true; S.coins += d.coins; addXp(40); save();
    return d.coins;
  }
  function rerollQuest(i) {
    const q = S.quests.list[i];
    if (!q || q.claimed || S.quests.rerolled) return false;
    const fresh1 = pickQuests(1, S.quests.list.map(x => x.id))[0];
    if (!fresh1) return false;
    S.quests.list[i] = fresh1; S.quests.rerolled = true; save();
    return true;
  }
  const claimableQuests = () => quests().filter(q => !q.claimed && q.progress >= q.goal).length;

  // ------------------------------------------------------------- free coins (ad)
  const freeChestLeft = () => { ensureDay(); return FREE_CHEST.perDay - S.ads.freeChest; };
  function claimFreeChest() {
    if (freeChestLeft() <= 0) return 0;
    S.ads.freeChest++; S.coins += FREE_CHEST.coins; save();
    return FREE_CHEST.coins;
  }
  function noteAdWatched() { S.ads.watched++; save(); }

  // ------------------------------------------------------------- armory
  const hasItem = id => S.items.includes(id);
  const hasRelic = id => S.relics.includes(id);
  function buyItem(id) {
    const u = ITEM_UNLOCK[id];
    if (!u || hasItem(id) || S.coins < u.coins) return false;
    S.coins -= u.coins; S.items.push(id); save(); return true;
  }
  function buyRelic(id) {
    const u = RELIC_UNLOCK[id];
    if (!u || hasRelic(id) || S.coins < u.coins) return false;
    S.coins -= u.coins; S.relics.push(id); save(); return true;
  }
  function selectRelic(id) { if (hasRelic(id)) { S.relic = id; save(); } }

  // ------------------------------------------------------------- mastery + talents
  const masteryXp = id => S.mastery[id] || 0;
  function masteryRank(id) { const x = masteryXp(id); let r = 1; while (r < MASTERY.length && x >= MASTERY[r]) r++; return r; }
  function masteryProgress(id) {
    const r = masteryRank(id), x = masteryXp(id);
    if (r >= MASTERY.length) return { rank: r, cur: 1, need: 1, max: true };
    return { rank: r, cur: x - MASTERY[r - 1], need: MASTERY[r] - MASTERY[r - 1], max: false };
  }
  function talentsFor(id) { return (S.talents[id] || [-1, -1, -1]).slice(); }
  function setTalent(id, tier, choice) {
    if (masteryRank(id) < TALENT_RANKS[tier]) return false;
    const t = talentsFor(id); t[tier] = t[tier] === choice ? -1 : choice; S.talents[id] = t; save(); return true;
  }
  function resetTalents(id) { S.talents[id] = [-1, -1, -1]; save(); }
  function addMastery(id, xp) {
    const before = masteryRank(id);
    S.mastery[id] = masteryXp(id) + xp;
    const after = masteryRank(id), ups = [];
    for (let r = before + 1; r <= after; r++) {
      const c = MASTERY_COINS[r] || 0;
      S.coins += c;
      ups.push({ rank: r, coins: c, talentTier: TALENT_RANKS.indexOf(r) });
    }
    return { before, after, ups };
  }

  // ------------------------------------------------------------- campaign
  const stageStars = i => S.campaign[i] || 0;
  const stageOpen = i => i === 0 || stageStars(i - 1) > 0;
  const totalStars = () => Object.values(S.campaign).reduce((a, b) => a + b, 0);

  // ------------------------------------------------------------- achievements
  function achValue(stat) {
    if (stat === 'heroes') return S.heroes.length;
    if (stat === 'maxMastery') return Math.max(1, ...HEROES.map(h => masteryRank(h.id)));
    if (stat === 'stars') return totalStars();
    if (stat === 'streak') return S.login.streak;
    return S.life[stat] || 0;
  }
  function achievements() { return ACHIEVEMENTS.map(a => Object.assign({}, a, { value: Math.min(a.goal, achValue(a.stat)), claimed: !!S.ach[a.id] })); }
  const claimableAch = () => achievements().filter(a => !a.claimed && a.value >= a.goal).length;
  function claimAch(id) {
    const a = achievements().find(x => x.id === id);
    if (!a || a.claimed || a.value < a.goal) return 0;
    S.ach[id] = true; S.coins += a.coins; save(); return a.coins;
  }

  // ------------------------------------------------------------- cosmetics + purchases
  const ownsSkin = (id, sk) => sk === 'default' || (S.skins[id] || []).includes(sk);
  const skinFor = id => (S.skinSel[id] && ownsSkin(id, S.skinSel[id]) ? S.skinSel[id] : 'default');
  function buySkin(id, sk, cur) {
    const def = Cosmetics.skin(id, sk);
    if (!def || ownsSkin(id, sk) || !def[cur]) return false;
    if (cur === 'coins' ? S.coins < def.coins : S.gems < def.gems) return false;
    if (cur === 'coins') S.coins -= def.coins; else S.gems -= def.gems;
    (S.skins[id] = S.skins[id] || []).push(sk); S.skinSel[id] = sk; save(); return true;
  }
  function equipSkin(id, sk) { if (ownsSkin(id, sk)) { S.skinSel[id] = sk; save(); } }
  const ownsTrail = id => S.trails.includes(id);
  function buyTrail(id, cur) {
    const def = Cosmetics.trail(id);
    if (!def || ownsTrail(id) || !def[cur]) return false;
    if (cur === 'coins' ? S.coins < def.coins : S.gems < def.gems) return false;
    if (cur === 'coins') S.coins -= def.coins; else S.gems -= def.gems;
    S.trails.push(id); S.trail = id; save(); return true;
  }
  function equipTrail(id) { if (ownsTrail(id)) { S.trail = id; save(); } }
  function addGems(n) { S.gems += Math.round(n); save(); }
  function setNoAds(v) { S.noAds = !!v; save(); }
  const hasPurchased = id => S.purchases.includes(id);
  function markPurchased(id) { if (!hasPurchased(id)) { S.purchases.push(id); save(); } }

  // ------------------------------------------------------------- end of match
  // m: { win, wave, kills, sent, bosses, casts, gold, primary, diff, map }
  function matchEnd(m) {
    ensureDay();
    const mult = DIFF_MULT[m.diff] || 1;
    const xp = Math.round((60 + m.wave * 5 + (m.win ? 100 : 0) + Math.min(6, m.bosses) * 15 + Math.min(60, m.sent)) * mult);
    const coins = Math.round((20 + m.wave * 2 + (m.win ? 50 : 0) + Math.min(6, m.bosses) * 5) * mult);
    const before = { level: S.level, xp: S.xp, need: xpForLevel(S.level) };
    S.stats.matches++; if (m.win) S.stats.wins++; S.stats.bestWave = Math.max(S.stats.bestWave, m.wave);
    // quest progress
    const add = {
      wins: m.win ? 1 : 0, matches: 1, kills: m.kills, sent: m.sent, wave15: m.wave >= 15 ? 1 : 0, bosses: m.bosses,
      casts: m.casts, gold: m.gold, winStr: m.win && m.primary === 'str' ? 1 : 0, winAgi: m.win && m.primary === 'agi' ? 1 : 0,
      winInt: m.win && m.primary === 'int' ? 1 : 0, winHard: m.win && m.diff === 'hard' ? 1 : 0, winter: m.map === 'xmas' ? 1 : 0,
    };
    const completed = [];
    for (const q of S.quests.list) {
      const d = questDef(q.id);
      if (q.claimed || q.progress >= d.goal) continue;
      q.progress = Math.min(d.goal, q.progress + (add[d.stat] || 0));
      if (q.progress >= d.goal) completed.push(d);
    }
    S.coins += coins;
    const L = S.life;
    L.matches++; if (m.win) L.wins++; if (m.win && m.diff === 'hard') L.hardWins++;
    L.kills += m.kills; L.bosses += m.bosses; L.sent += m.sent; L.casts += m.casts; L.tyrants += m.tyrants || 0;
    L.bestWave = Math.max(L.bestWave, m.wave);
    const mastery = m.heroId ? Object.assign({ heroId: m.heroId, xp }, addMastery(m.heroId, xp)) : null;
    let campaign = null;
    if (m.stage !== undefined && m.stage !== null) {
      const st = CAMPAIGN[m.stage], prev = stageStars(m.stage), stars = starsFor(m.win, m.lives, m.startLives);
      campaign = { stage: m.stage, name: st.name, stars, prev, bonus: 0 };
      if (stars > prev) {
        S.campaign[m.stage] = stars;
        if (prev === 0) { campaign.bonus += st.reward; if (m.stage % 5 === 4) { campaign.gems = 10; S.gems += 10; } } // first clear
        if (stars === 3) campaign.bonus += 100;                  // perfect clear (first time)
        S.coins += campaign.bonus;
      }
    }
    const levels = addXp(xp);
    save();
    return { xp, coins, before, after: { level: S.level, xp: S.xp, need: xpForLevel(S.level) }, levels, completed, mastery, campaign, achReady: claimableAch() };
  }

  return {
    HERO_UNLOCK, LOGIN_REWARDS, FREE_CHEST, MAX_LEVEL_TRACK,
    get level() { return S.level; }, get xp() { return S.xp; }, get coins() { return S.coins; },
    get xpNeed() { return xpForLevel(S.level); }, get stats() { return S.stats; }, get loginStreak() { return S.login.streak; },
    get rerolled() { return S.quests.rerolled; },
    get gems() { return S.gems; }, get noAds() { return S.noAds; }, get trail() { return ownsTrail(S.trail) ? S.trail : 'none'; },
    ownsSkin, skinFor, buySkin, equipSkin, ownsTrail, buyTrail, equipTrail, addGems, setNoAds, hasPurchased, markPurchased,
    ITEM_UNLOCK, RELIC_UNLOCK, MASTERY, TALENT_RANKS, MASTERY_COINS, CAMPAIGN,
    get relic() { return hasRelic(S.relic) ? S.relic : 'coinpurse'; }, get items() { return S.items.slice(); },
    hasItem, hasRelic, buyItem, buyRelic, selectRelic,
    masteryRank, masteryProgress, talentsFor, setTalent, resetTalents,
    stageStars, stageOpen, totalStars, starsFor,
    achievements, claimableAch, claimAch,
    xpForLevel, levelReward, isUnlocked, unlockHero, addCoins, addXp,
    canClaimLogin, loginDay, claimLogin, quests, claimQuest, rerollQuest, claimableQuests,
    freeChestLeft, claimFreeChest, noteAdWatched, matchEnd, save,
  };
})();
