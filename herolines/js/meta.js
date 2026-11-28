'use strict';
// ============================================================================
//  Meta-game screens: profile bar, daily login, quests, rewards track,
//  free coins, end-of-match rewards. Uses Profile (data) and Ads (rewarded).
// ============================================================================
const Meta = (() => {
  const $ = id => document.getElementById(id);
  let onChange = () => {};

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
    $('dotDaily').classList.toggle('hidden', !Profile.canClaimLogin());
    const qn = Profile.claimableQuests();
    $('dotQuests').classList.toggle('hidden', !qn);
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
      const heroes = r.heroes.map(id => `<div class="roadHero"><canvas data-por="${id}" width="96" height="96"></canvas><b>${HERO_BY_ID[id].name}</b></div>`).join('');
      html += `<div class="roadTile ${got ? 'got' : ''} ${next ? 'next' : ''} ${r.heroes.length ? 'hero' : ''} ${L % 5 === 0 ? 'big' : ''}">
        <div class="roadLv">${got ? '✓' : ''} Lv ${L}</div>${heroes}<div class="roadCoins">🪙 ${r.coins}</div></div>`;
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
      <div id="rwLevelUps">${lv.map(l => `<div class="rwLevelUp">⭐ LEVEL ${l.level}! 🪙 +${l.coins}${l.heroes.map(h => ` · 🔓 <b>${HERO_BY_ID[h].name}</b> unlocked!`).join('')}${l.refund ? ' (bonus for already owning a hero)' : ''}</div>`).join('')}</div>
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
    $('btnDaily').onclick = () => open('daily');
    $('btnQuests').onclick = () => open('quests');
    $('btnRoad').onclick = () => open('road');
    $('btnFree').onclick = freeCoins;
    $('metaClose').onclick = close;
    Ads.init();
    refreshBar();
  }
  function maybeShowDaily() { if (Profile.canClaimLogin() && $('menu') && !$('menu').classList.contains('hidden')) open('daily'); }

  return { init, refreshBar, open, close, renderResults, maybeShowDaily, toast };
})();
