'use strict';
// ============================================================================
//  Meta-game screens: profile bar, daily login, quests, rewards track,
//  free coins, end-of-match rewards. Uses Profile (data) and Ads (rewarded).
// ============================================================================
const Meta = (() => {
  const $ = id => document.getElementById(id);
  let onChange = () => {};
  let startStage = () => {};
  let talentHero = null;
  const ATTR = { str: 'Strength', agi: 'Agility', int: 'Intelligence' };
  const stars = n => '★'.repeat(n) + '☆'.repeat(3 - n);

  // ------------------------------------------------------------- toasts on the menu
  function toast(text, cls = '') {
    const t = $('menuToasts');
    while (t.children.length > 2) t.firstChild.remove();
    const d = document.createElement('div');
    d.className = 'toast ' + cls; d.textContent = text;
    t.appendChild(d);
    setTimeout(() => d.remove(), 3100);
  }
  function coinPop(n) { toast(`🪙 +${n} coins`, 'good'); Sfx.play('income'); }

  // ------------------------------------------------------------- profile bar
  function refreshBar() {
    $('pbLv').textContent = Profile.level;
    $('pbXp').style.width = (Profile.xp / Profile.xpNeed * 100).toFixed(1) + '%';
    $('pbXpText').textContent = `${Profile.xp} / ${Profile.xpNeed} XP`;
    $('pbCoinN').textContent = Profile.coins;
    $('pbGemN').textContent = Profile.gems;
    if ($('metaGems')) $('metaGems').textContent = Profile.gems;
    $('dotDaily').classList.toggle('hidden', !Profile.canClaimLogin());
    const qn = Profile.claimableQuests();
    $('dotQuests').classList.toggle('hidden', !qn);
    if ($('dotAch')) $('dotAch').classList.toggle('hidden', !Profile.claimableAch());
    if ($('relicLbl')) { const r = RELIC_BY_ID[Profile.relic]; $('relicLbl').textContent = `${r.icon} ${r.name}`; }
    if ($('campLbl')) $('campLbl').textContent = `Campaign ${Profile.totalStars()}★`;
    const left = Profile.freeChestLeft();
    $('freeLbl').textContent = left > 0 ? `Free coins ${left}/${Profile.FREE_CHEST.perDay}` : 'Come back tomorrow';
    $('btnFree').classList.toggle('used', left <= 0);
    if (!$('meta').classList.contains('hidden')) $('metaCoins').textContent = Profile.coins;
  }

  // ------------------------------------------------------------- modal
  let current = null;
  function open(kind) {
    current = kind;
    $('meta').classList.remove('hidden');
    render();
  }
  function close() { $('meta').classList.add('hidden'); current = null; refreshBar(); onChange(); }
  function render() {
    $('metaCoins').textContent = Profile.coins;
    const body = $('metaBody');
    if (current === 'quests') renderQuests(body);
    else if (current === 'road') renderRoad(body);
    else if (current === 'daily') renderDaily(body);
    else if (current === 'campaign') renderCampaign(body);
    else if (current === 'armory') renderArmory(body);
    else if (current === 'achievements') renderAch(body);
    else if (current === 'talents') renderTalents(body);
    else if (current === 'store') renderStore(body);
    refreshBar();
  }

  function renderQuests(body) {
    $('metaTitle').textContent = '📜 Daily quests';
    const qs = Profile.quests();
    body.innerHTML = `<p class="metaHint">New quests every day. Finish them for coins and XP.</p>` + qs.map((q, i) => {
      const done = q.progress >= q.goal, pct = Math.min(100, q.progress / q.goal * 100);
      return `<div class="quest ${q.claimed ? 'claimed' : done ? 'done' : ''}">
        <div class="qMain"><div class="qText">${q.text}</div>
          <div class="qBar"><div style="width:${pct}%"></div><span>${U.fmt(q.progress)} / ${U.fmt(q.goal)}</span></div></div>
        <div class="qReward">🪙 ${q.coins}<small>+40 XP</small></div>
        ${q.claimed ? '<div class="qBtn">✓</div>'
          : done ? `<button class="big qBtn" data-claim="${i}">Claim</button>`
          : (!Profile.rerolled ? `<button class="qBtn ghost" data-reroll="${i}" title="Watch an ad to swap this quest">📺 Swap</button>` : '<div class="qBtn"></div>')}
      </div>`;
    }).join('') + `<p class="metaHint">${Profile.rerolled ? 'Quest swap used today.' : 'You can swap one quest per day by watching an ad.'}</p>`;
    body.querySelectorAll('[data-claim]').forEach(b => b.onclick = () => {
      const n = Profile.claimQuest(+b.dataset.claim);
      if (n) { coinPop(n); render(); }
    });
    body.querySelectorAll('[data-reroll]').forEach(b => b.onclick = async () => {
      if (await Ads.showRewarded('swap a daily quest')) { Profile.rerollQuest(+b.dataset.reroll); toast('Quest swapped!', 'good'); render(); }
    });
  }

  function renderRoad(body) {
    $('metaTitle').textContent = '🏆 Rewards track';
    let html = `<p class="metaHint">Earn XP in every match (more for wins, higher waves and harder difficulty). Each level pays out a reward.</p><div class="road">`;
    for (let L = 2; L <= Profile.MAX_LEVEL_TRACK; L++) {
      const r = Profile.levelReward(L), got = Profile.level >= L, next = Profile.level + 1 === L;
      const heroes = r.heroes.map(id => `<div class="roadHero"><canvas data-por="${id}" width="96" height="96"></canvas><b>${HERO_BY_ID[id].name}</b></div>`).join('')
        + r.items.map(id => `<div class="roadItem">${ITEM_BY_ID[id].icon}<b>${ITEM_BY_ID[id].name}</b></div>`).join('')
        + r.relics.map(id => `<div class="roadItem">${RELIC_BY_ID[id].icon}<b>${RELIC_BY_ID[id].name}</b></div>`).join('');
      html += `<div class="roadTile ${got ? 'got' : ''} ${next ? 'next' : ''} ${r.heroes.length || r.items.length || r.relics.length ? 'hero' : ''} ${L % 5 === 0 ? 'big' : ''}">
        <div class="roadLv">${got ? '✓' : ''} Lv ${L}</div>${heroes}<div class="roadCoins">🪙 ${r.coins}${r.gems ? `<br>💎 ${r.gems}` : ''}</div></div>`;
    }
    html += '</div>';
    body.innerHTML = html;
    body.querySelectorAll('[data-por]').forEach(c => c.getContext('2d').drawImage(Art.heroPortrait(c.dataset.por, 96), 0, 0));
    const nx = body.querySelector('.roadTile.next');
    if (nx) nx.scrollIntoView({ block: 'nearest', inline: 'center' });
  }

  function renderDaily(body) {
    $('metaTitle').textContent = '🎁 Daily login';
    const can = Profile.canClaimLogin(), day = Profile.loginDay();
    body.innerHTML = `<p class="metaHint">Log in every day for bigger rewards. Day 7 is the jackpot — missing a day resets the streak.</p>
      <div class="days">${Profile.LOGIN_REWARDS.map((c, i) => `<div class="dayTile ${i < day || (!can && i <= (Profile.loginStreak - 1) % 7) ? 'got' : ''} ${can && i === day ? 'today' : ''} ${i === 6 ? 'big' : ''}">
        <small>Day ${i + 1}</small><div>🪙</div><b>${c}</b></div>`).join('')}</div>
      <div class="metaActions">${can
        ? `<button class="big" id="dClaim">Claim ${Profile.LOGIN_REWARDS[day]}</button><button id="dClaim2">📺 Watch ad: claim ${Profile.LOGIN_REWARDS[day] * 2}</button>`
        : '<p class="metaHint">Already claimed today — come back tomorrow!</p>'}</div>`;
    if (can) {
      $('dClaim').onclick = () => { coinPop(Profile.claimLogin(1)); render(); };
      $('dClaim2').onclick = async () => {
        if (await Ads.showRewarded(`double daily reward (${Profile.LOGIN_REWARDS[day] * 2} coins)`)) { coinPop(Profile.claimLogin(2)); render(); }
      };
    }
  }

  // ------------------------------------------------------------- campaign
  let campSel = 0;
  function renderCampaign(body) {
    $('metaTitle').textContent = '⚔ Campaign';
    const C = Profile.CAMPAIGN;
    if (!Profile.stageOpen(campSel)) campSel = 0;
    const st = C[campSel], heroes = HEROES.filter(h => Profile.isUnlocked(h.id) && (!st.attr || h.primary === st.attr));
    body.innerHTML = `<div class="campDetail">
        <div><h4>Stage ${campSel + 1}: ${st.name}</h4><p>${st.desc}</p>
        <p class="metaHint">Opponent: <b>${st.diff}</b>${st.attr ? ` · Only <b>${ATTR[st.attr]}</b> heroes` : ''} · First clear 🪙${st.reward} · ★★★ bonus 🪙100<br>
        ★ win · ★★ win with 60%+ lives left · ★★★ win with 90%+ lives left</p></div>
        <div class="campPlay">${heroes.length ? heroes.map(h => `<button class="campHero" data-play="${h.id}"><canvas data-por="${h.id}" width="72" height="72"></canvas><span>Play as ${h.name}</span></button>`).join('')
          : `<p class="metaHint">You don't own a ${ATTR[st.attr]} hero yet.</p>`}</div>
      </div>
      <div class="campGrid">${C.map((c, i) => {
        const open = Profile.stageOpen(i), n = Profile.stageStars(i);
        return `<button class="campTile ${open ? '' : 'locked'} ${i === campSel ? 'on' : ''}" data-st="${i}" ${open ? '' : 'disabled'}>
          <small>${i + 1}</small><b>${c.name}</b><span class="stars">${open ? stars(n) : '🔒'}</span></button>`;
      }).join('')}</div>`;
    body.querySelectorAll('[data-por]').forEach(c => c.getContext('2d').drawImage(Art.heroPortrait(c.dataset.por, 72), 0, 0));
    body.querySelectorAll('[data-st]').forEach(b => b.onclick = () => { campSel = +b.dataset.st; render(); });
    body.querySelectorAll('[data-play]').forEach(b => b.onclick = () => { close(); startStage(campSel, b.dataset.play); });
  }

  // ------------------------------------------------------------- armory
  function renderArmory(body) {
    $('metaTitle').textContent = '🛡 Armory';
    const lockTxt = u => `Unlocks at level ${u.level}`;
    let html = `<h4 class="metaH">Starting relic <small>pick one to bring into every match</small></h4><div class="armGrid">`;
    for (const r of RELICS) {
      const u = Profile.RELIC_UNLOCK[r.id], own = Profile.hasRelic(r.id), eq = Profile.relic === r.id;
      html += `<div class="armCard ${eq ? 'eq' : ''} ${own ? '' : 'locked'}"><div class="armIcon">${r.icon}</div><div class="armTxt"><b>${r.name}</b><small>${r.desc}</small>
        ${own ? '' : `<small class="armLock">${lockTxt(u)}</small>`}</div>
        ${eq ? '<div class="armBtn">✓ Equipped</div>' : own ? `<button class="armBtn" data-eq="${r.id}">Equip</button>`
          : `<button class="armBtn big" data-br="${r.id}" ${Profile.coins >= u.coins ? '' : 'disabled'}>🪙 ${u.coins}</button>`}</div>`;
    }
    html += `</div><h4 class="metaH">Shop items <small>unlocked items appear in the in-match shop</small></h4><div class="armGrid">`;
    for (const id of Object.keys(Profile.ITEM_UNLOCK)) {
      const it = ITEM_BY_ID[id], u = Profile.ITEM_UNLOCK[id], own = Profile.hasItem(id);
      html += `<div class="armCard ${own ? 'eq' : 'locked'}"><div class="armIcon">${it.icon}</div><div class="armTxt"><b>${it.name}</b><small>${it.desc} · 🪙${it.cost} in match</small>
        ${own ? '' : `<small class="armLock">${lockTxt(u)}</small>`}</div>
        ${own ? '<div class="armBtn">✓ Unlocked</div>' : `<button class="armBtn big" data-bi="${id}" ${Profile.coins >= u.coins ? '' : 'disabled'}>🪙 ${u.coins}</button>`}</div>`;
    }
    body.innerHTML = html + '</div>';
    body.querySelectorAll('[data-eq]').forEach(b => b.onclick = () => { Profile.selectRelic(b.dataset.eq); Sfx.play('buy'); render(); });
    body.querySelectorAll('[data-br]').forEach(b => b.onclick = () => { if (Profile.buyRelic(b.dataset.br)) { Sfx.play('levelup'); toast('🔓 Relic unlocked!', 'good'); render(); } });
    body.querySelectorAll('[data-bi]').forEach(b => b.onclick = () => { if (Profile.buyItem(b.dataset.bi)) { Sfx.play('levelup'); toast('🔓 Item added to the shop!', 'good'); render(); } });
  }

  // ------------------------------------------------------------- achievements
  function renderAch(body) {
    $('metaTitle').textContent = '🏅 Achievements';
    const list = Profile.achievements().sort((a, b) => (a.claimed - b.claimed) || ((b.value >= b.goal) - (a.value >= a.goal)));
    body.innerHTML = list.map(a => {
      const done = a.value >= a.goal;
      return `<div class="quest ${a.claimed ? 'claimed' : done ? 'done' : ''}"><div class="qMain"><div class="qText">${a.name} <small class="achDesc">${a.desc}</small></div>
        <div class="qBar"><div style="width:${a.value / a.goal * 100}%"></div><span>${U.fmt(a.value)} / ${U.fmt(a.goal)}</span></div></div>
        <div class="qReward">🪙 ${a.coins}</div>
        ${a.claimed ? '<div class="qBtn">✓</div>' : done ? `<button class="big qBtn" data-ach="${a.id}">Claim</button>` : '<div class="qBtn"></div>'}</div>`;
    }).join('');
    body.querySelectorAll('[data-ach]').forEach(b => b.onclick = () => { const n = Profile.claimAch(b.dataset.ach); if (n) { coinPop(n); render(); } });
  }

  // ------------------------------------------------------------- talents
  function renderTalents(body) {
    const h = HERO_BY_ID[talentHero], mp = Profile.masteryProgress(talentHero), cur = Profile.talentsFor(talentHero);
    $('metaTitle').textContent = `✨ ${h.name} — talents`;
    let html = `<div class="mastRow"><div class="rwLv"><b>${mp.rank}</b><span>Mastery</span></div>
      <div class="rwXp"><div class="bar xp"><div style="width:${mp.max ? 100 : mp.cur / mp.need * 100}%"></div></div>
      <small>${mp.max ? 'Max mastery!' : `${mp.cur} / ${mp.need} mastery XP to rank ${mp.rank + 1}`}</small></div></div>
      <p class="metaHint">Play ${h.name} to earn mastery. Each tier lets you pick one of two small upgrades — tap to select, tap again to clear. Changes are free.</p>`;
    (TALENTS[talentHero] || []).forEach((tier, ti) => {
      const need = Profile.TALENT_RANKS[ti], open = mp.rank >= need;
      html += `<div class="talTier ${open ? '' : 'locked'}"><div class="talHead">Tier ${ti + 1}${open ? '' : ` · 🔒 mastery rank ${need}`}</div><div class="talOpts">${tier.map((t, ci) =>
        `<button class="talOpt ${cur[ti] === ci ? 'on' : ''}" data-t="${ti}" data-c="${ci}" ${open ? '' : 'disabled'}><b>${t.name}</b><small>${t.desc}</small></button>`).join('<span class="talOr">or</span>')}</div></div>`;
    });
    html += `<p class="metaHint">Mastery rewards: ${Object.entries(Profile.MASTERY_COINS).map(([r, c]) => `rank ${r} 🪙${c}`).join(' · ')}</p>`;
    body.innerHTML = html;
    body.querySelectorAll('[data-t]').forEach(b => b.onclick = () => { Profile.setTalent(talentHero, +b.dataset.t, +b.dataset.c); Sfx.play('buy'); render(); });
  }
  function openTalents(id) { talentHero = id; open('talents'); }

  // ------------------------------------------------------------- store
  let storeTab = 'skins', storeHero = null;
  const priceBtns = (def, kind, key) => {
    const b = [];
    if (def.coins) b.push(`<button class="buyBtn" data-buy="${kind}" data-key="${key}" data-cur="coins" ${Profile.coins >= def.coins ? '' : 'disabled'}>🪙 ${def.coins}</button>`);
    if (def.gems) b.push(`<button class="buyBtn gem" data-buy="${kind}" data-key="${key}" data-cur="gems" ${Profile.gems >= def.gems ? '' : 'disabled'}>💎 ${def.gems}</button>`);
    return b.join('');
  };
  function renderStore(body) {
    $('metaTitle').textContent = '🛍 Store';
    storeHero = storeHero || HEROES[0].id;
    let html = `<div class="tabs storeTabs">${[['skins', '🧥 Skins'], ['trails', '✨ Trails'], ['gems', '💎 Gems & offers']].map(([k, n]) =>
      `<button data-tab="${k}" class="${storeTab === k ? 'on' : ''}">${n}</button>`).join('')}</div>`;
    if (storeTab === 'skins') {
      html += `<div class="storeHeroes">${HEROES.map(h => `<button class="sHero ${storeHero === h.id ? 'on' : ''}" data-hero="${h.id}"><canvas data-por="${h.id}" width="72" height="72"></canvas><span>${h.name}</span></button>`).join('')}</div>`;
      html += `<div class="skinGrid">${Cosmetics.SKINS[storeHero].map(sk => {
        const own = Profile.ownsSkin(storeHero, sk.id), eq = Profile.skinFor(storeHero) === sk.id;
        return `<div class="skinCard ${eq ? 'eq' : ''}"><canvas data-skin="${sk.id}" width="180" height="220"></canvas><b>${sk.name}</b>
          ${sk.holiday ? '<small>Winter costume — on every map</small>' : sk.free ? '<small>Default look</small>' : ''}
          <div class="skinBtns">${eq ? '<span class="eqTag">✓ Equipped</span>' : own ? `<button data-equip="${sk.id}">Equip</button>` : priceBtns(sk, 'skin', sk.id)}</div></div>`;
      }).join('')}</div>`;
      if (!Profile.isUnlocked(storeHero)) html += `<p class="metaHint">${HERO_BY_ID[storeHero].name} is not unlocked yet — skins you buy now will be ready when you unlock them.</p>`;
    } else if (storeTab === 'trails') {
      html += `<p class="metaHint">A glowing aura and trail that follows your hero in every match.</p><div class="trailGrid">${Cosmetics.TRAILS.map(t => {
        const own = Profile.ownsTrail(t.id), eq = Profile.trail === t.id;
        const sw = t.color === 'rainbow' ? 'conic-gradient(red, orange, yellow, lime, cyan, blue, magenta, red)' : t.color ? `radial-gradient(circle, #fff 0%, ${t.color} 35%, transparent 70%)` : 'none';
        return `<div class="trailCard ${eq ? 'eq' : ''}"><div class="swatch" style="background:${sw}"></div><b>${t.name}</b>
          <div class="skinBtns">${eq ? '<span class="eqTag">✓ Equipped</span>' : own ? `<button data-trail="${t.id}">Equip</button>` : priceBtns(t, 'trail', t.id)}</div></div>`;
      }).join('')}</div>`;
    } else {
      const mode = Billing.mode();
      html += mode === 'off' ? `<p class="metaHint warnHint">Purchases are available in the Google Play version of the game.</p>`
        : mode === 'test' ? `<p class="metaHint warnHint">TEST MODE — purchases here are free and only for testing.</p>` : '';
      html += `<div class="gemGrid">${Billing.PRODUCTS.map(p => {
        const owned = p.oneTime && Profile.hasPurchased(p.id);
        return `<div class="gemCard ${owned ? 'eq' : ''}">${p.tag ? `<span class="gemTag">${p.tag}</span>` : ''}<div class="gemIcon">${p.icon}</div><b>${p.name}</b>
          <small>${p.desc || [p.gems ? `💎 ${p.gems} gems` : '', p.coins ? `🪙 ${p.coins} coins` : ''].filter(Boolean).join(' + ')}</small>
          ${owned ? '<span class="eqTag">✓ Owned</span>' : `<button class="big buyReal" data-product="${p.id}" ${mode === 'off' ? 'disabled' : ''}>${p.price}</button>`}</div>`;
      }).join('')}</div>
      <p class="metaHint">Gems are also earned by playing: 15 every 5 player levels and 10 for first clears of campaign stages 5, 10 and 15.</p>
      ${mode === 'play' ? '<button id="btnRestore" class="ghost">Restore purchases</button>' : ''}`;
    }
    body.innerHTML = html;
    body.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => { storeTab = b.dataset.tab; render(); });
    body.querySelectorAll('[data-hero]').forEach(b => b.onclick = () => { storeHero = b.dataset.hero; render(); });
    body.querySelectorAll('canvas[data-por]').forEach(c => c.getContext('2d').drawImage(HeroAngled.portrait(c.dataset.por, 72, Profile.skinFor(c.dataset.por)), 0, 0));
    body.querySelectorAll('canvas[data-skin]').forEach(c => c.getContext('2d').drawImage(HeroAngled.fullBody(storeHero, 180, 220, c.dataset.skin), 0, 0));
    body.querySelectorAll('[data-equip]').forEach(b => b.onclick = () => { Profile.equipSkin(storeHero, b.dataset.equip); Sfx.play('buy'); render(); });
    body.querySelectorAll('[data-trail]').forEach(b => b.onclick = () => { Profile.equipTrail(b.dataset.trail); Sfx.play('buy'); render(); });
    body.querySelectorAll('[data-buy]').forEach(b => b.onclick = () => {
      const ok = b.dataset.buy === 'skin' ? Profile.buySkin(storeHero, b.dataset.key, b.dataset.cur) : Profile.buyTrail(b.dataset.key, b.dataset.cur);
      if (ok) { Sfx.play('levelup'); toast('✨ Unlocked and equipped!', 'good'); render(); }
    });
    body.querySelectorAll('[data-product]').forEach(b => b.onclick = async () => {
      const r = await Billing.buy(b.dataset.product);
      if (r === 'ok') { Sfx.play('levelup'); toast('🎉 Purchase complete — thank you!', 'good'); }
      else if (r === 'unavailable') toast('Purchases are available in the Google Play version', 'bad');
      else if (r === 'error') toast('Purchase failed — please try again', 'bad');
      render();
    });
    if ($('btnRestore')) $('btnRestore').onclick = async () => { const n = await Billing.restore(); toast(n ? `Restored ${n} purchase(s)` : 'Nothing to restore', n ? 'good' : ''); render(); };
  }

  async function freeCoins() {
    if (Profile.freeChestLeft() <= 0) return toast('No more free coins today — come back tomorrow', 'bad');
    if (await Ads.showRewarded(`${Profile.FREE_CHEST.coins} free coins`)) { coinPop(Profile.claimFreeChest()); refreshBar(); }
  }

  // ------------------------------------------------------------- end-of-match rewards
  function renderResults(r) {
    const el = $('overRewards');
    const lv = r.levels;
    const pctBefore = r.before.xp / r.before.need * 100;
    const pctAfter = r.after.xp / r.after.need * 100;
    el.innerHTML = `
      <div class="rwRow">
        <div class="rwLv"><b id="rwLvN">${r.before.level}</b><span>Level</span></div>
        <div class="rwXp"><div class="bar xp"><div id="rwXpFill" style="width:${pctBefore}%"></div></div><small>+${r.xp} XP</small></div>
        <div class="rwCoins">🪙 +<b id="rwCoinN">${r.coins}</b></div>
      </div>
      <button id="rwDouble" class="rwDouble">📺 Watch ad: double coins (+${r.coins})</button>
      <div id="rwLevelUps">${lv.map(l => `<div class="rwLevelUp">⭐ LEVEL ${l.level}! 🪙 +${l.coins}${l.gems ? ` 💎 +${l.gems}` : ''}${l.heroes.map(h => ` · 🔓 <b>${HERO_BY_ID[h].name}</b> unlocked!`).join('')}${(l.items || []).map(i => ` · 🔓 ${ITEM_BY_ID[i].name}`).join('')}${(l.relics || []).map(i => ` · 🔓 ${RELIC_BY_ID[i].name}`).join('')}${l.refund ? ' (bonus for already owning a hero)' : ''}</div>`).join('')}</div>
      ${r.campaign ? `<div class="rwCamp">⚔ Stage ${r.campaign.stage + 1} · ${r.campaign.name}: <span class="stars">${stars(r.campaign.stars)}</span>${r.campaign.bonus ? ` · 🪙 +${r.campaign.bonus} stage reward` : ''}${r.campaign.gems ? ` 💎 +${r.campaign.gems}` : ''}${r.campaign.stars && r.campaign.stage + 1 < Profile.CAMPAIGN.length && r.campaign.prev === 0 ? ' · next stage unlocked!' : ''}</div>` : ''}
      ${r.mastery ? `<div class="rwMast">${HERO_BY_ID[r.mastery.heroId].name} mastery: rank <b>${r.mastery.after}</b> (+${r.mastery.xp})${r.mastery.ups.map(u => ` · ⭐ rank ${u.rank}${u.coins ? ` 🪙+${u.coins}` : ''}${u.talentTier >= 0 ? ' · ✨ new talent tier!' : ''}`).join('')}</div>` : ''}
      ${r.achReady ? `<div class="rwQuests">🏅 ${r.achReady} achievement reward${r.achReady > 1 ? 's' : ''} ready to claim</div>` : ''}
      ${r.completed.length ? `<div class="rwQuests">${r.completed.map(q => `📜 Quest complete: ${q.text} — claim 🪙${q.coins} in Quests`).join('<br>')}</div>` : ''}`;
    // animate XP bar (fill to 100% for each level gained, then to the final value)
    const fill = $('rwXpFill');
    let steps = lv.length;
    const go = () => {
      if (steps > 0) {
        fill.style.width = '100%';
        setTimeout(() => { steps--; fill.style.transition = 'none'; fill.style.width = '0%'; $('rwLvN').textContent = r.after.level - steps; void fill.offsetWidth; fill.style.transition = ''; go(); }, 700);
      } else fill.style.width = pctAfter + '%';
    };
    setTimeout(go, 400);
    if (lv.length) setTimeout(() => Sfx.play('levelup'), 900);
    $('rwDouble').onclick = async () => {
      const b = $('rwDouble');
      if (await Ads.showRewarded(`double match coins (+${r.coins})`)) {
        Profile.addCoins(r.coins);
        $('rwCoinN').textContent = r.coins * 2;
        b.disabled = true; b.textContent = '✓ Coins doubled!';
        Sfx.play('income');
      }
    };
  }

  function init(opts) {
    onChange = opts.onChange || onChange;
    startStage = opts.startStage || startStage;
    $('btnCampaign').onclick = () => open('campaign');
    $('btnArmory').onclick = () => open('armory');
    $('btnAch').onclick = () => open('achievements');
    $('btnStore').onclick = () => open('store');
    Billing.loadPrices();
    $('btnDaily').onclick = () => open('daily');
    $('btnQuests').onclick = () => open('quests');
    $('btnRoad').onclick = () => open('road');
    $('btnFree').onclick = freeCoins;
    $('metaClose').onclick = close;
    Ads.init();
    refreshBar();
  }
  function maybeShowDaily() { if (Profile.canClaimLogin() && $('menu') && !$('menu').classList.contains('hidden')) open('daily'); }

  return { init, refreshBar, open, close, renderResults, maybeShowDaily, toast, openTalents };
})();
