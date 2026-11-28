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
    const big = L % 5 === 0;
    return { coins: (big ? 300 : 50 + 10 * L), heroes };
  }

  // ------------------------------------------------------------- state
  const fresh = () => ({
    v: 1, level: 1, xp: 0, coins: 0,
    heroes: Object.keys(HERO_UNLOCK).filter(id => HERO_UNLOCK[id].free),
    login: { last: null, streak: 0 },
    quests: { date: null, list: [], rerolled: false },
    ads: { date: null, freeChest: 0, watched: 0 },
    stats: { matches: 0, wins: 0, bestWave: 0 },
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
      const r = levelReward(S.level), got = { level: S.level, coins: r.coins, heroes: [] };
      S.coins += r.coins;
      for (const h of r.heroes) {
        if (isUnlocked(h)) { S.coins += 300; got.coins += 300; got.refund = true; } // already bought it: compensate
        else { S.heroes.push(h); got.heroes.push(h); }
      }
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
    const levels = addXp(xp);
    save();
    return { xp, coins, before, after: { level: S.level, xp: S.xp, need: xpForLevel(S.level) }, levels, completed };
  }

  return {
    HERO_UNLOCK, LOGIN_REWARDS, FREE_CHEST, MAX_LEVEL_TRACK,
    get level() { return S.level; }, get xp() { return S.xp; }, get coins() { return S.coins; },
    get xpNeed() { return xpForLevel(S.level); }, get stats() { return S.stats; }, get loginStreak() { return S.login.streak; },
    get rerolled() { return S.quests.rerolled; },
    xpForLevel, levelReward, isUnlocked, unlockHero, addCoins, addXp,
    canClaimLogin, loginDay, claimLogin, quests, claimQuest, rerollQuest, claimableQuests,
    freeChestLeft, claimFreeChest, noteAdWatched, matchEnd, save,
  };
})();
