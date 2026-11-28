'use strict';
// ============================================================================
//  Boot + main loop
// ============================================================================
(() => {
  const STEP = 1 / 60;
  const canvas = document.getElementById('game');
  let game = null;          // the real match
  let demo = null;          // attract-mode match behind the menu
  const pauseReasons = new Set();
  let acc = 0, last = performance.now();

  function newDemo() {
    const ids = HEROES.map(h => h.id);
    const a = U.pick(ids);
    let b = U.pick(ids); while (b === a) b = U.pick(ids);
    demo = new Game({ heroes: [a, b], ai: [true, true], difficulty: ['hard', 'hard'], holiday: Theme.id === 'xmas' });
    // fast-forward a little so there is action on screen
    for (let i = 0; i < 60 * 25; i++) demo.update(STEP);
    demo.events.length = 0;
  }

  let lastStart = null, themeBeforeStage = null;
  // AI talents: hard opponents bring a random set to match a levelled-up player
  const aiTalents = diff => diff === 'hard' ? [0, 1, 2].map(() => U.randInt(0, 1)) : null;
  function start(heroId, diff, stage) {
    lastStart = [heroId, diff, stage];
    const st = stage !== undefined && stage !== null ? Profile.CAMPAIGN[stage] : null;
    if (st) diff = st.diff;
    // campaign stages can force a map
    if (st && st.map && st.map !== Theme.id) { themeBeforeStage = Theme.id; Theme.set(st.map); Render.setTheme(st.map); }
    const others = HEROES.map(h => h.id).filter(id => id !== heroId);
    const foe = U.pick(others);
    game = new Game({
      heroes: [heroId, foe], ai: [false, true], difficulty: [null, diff], holiday: Theme.id === 'xmas',
      talents: [Profile.talentsFor(heroId), aiTalents(diff)], relics: [Profile.relic, null], itemUnlocks: [Profile.items, null],
      mods: st ? st.mods : null, stage: st ? stage : null,
    });
    demo = null;
    pauseReasons.clear();
    game.players[0].hero.skin = Profile.skinFor(heroId);
    game.players[0].hero.trail = Profile.trail;
    UI.buildHud(game);
    window.__game = game; // debug handle
    UI.toast(st ? `⚔ Stage ${stage + 1}: ${st.name}` : `You: ${HERO_BY_ID[heroId].name} vs ${HERO_BY_ID[foe].name} (${diff})`, 'big');
    if (st) UI.toast(st.desc, 'good');
    if (Theme.id === 'xmas') UI.toast('❄ Winter Holiday map — happy holidays!', 'good');
    UI.toast('First wave in ' + WAVE_FIRST + 's — learn a skill and send some creeps!', 'good');
  }
  function quit() {
    game = null;
    pauseReasons.clear();
    if (themeBeforeStage) { Theme.set(themeBeforeStage); Render.setTheme(themeBeforeStage); themeBeforeStage = null; }
    newDemo();
    UI.showMenu();
    Meta.refreshBar();
    setTimeout(() => Meta.maybeShowDaily(), 600);
  }
  // switch map theme: rebuild the terrain behind a loading screen, then refresh the menu
  function setMap(id) {
    const ld = document.getElementById('loading');
    document.getElementById('loadMsg').textContent = id === 'xmas' ? 'Dusting the battlefield with snow…' : 'Thawing the battlefield…';
    ld.classList.remove('hidden');
    requestAnimationFrame(() => setTimeout(() => {
      Theme.set(id);
      Render.setTheme(id);
      newDemo();
      UI.showMenu();
      ld.classList.add('hidden');
    }, 30));
  }
  function setPaused(on, reason) {
    if (on) pauseReasons.add(reason); else pauseReasons.delete(reason);
    document.getElementById('pause').classList.toggle('hidden', !pauseReasons.has('menu'));
  }
  function togglePause() {
    if (!game || game.over) return;
    if (!document.getElementById('modal').classList.contains('hidden')) { UI.closeModal(); return; }
    setPaused(!pauseReasons.has('menu'), 'menu');
  }

  // Heavy setup runs after the loading screen has painted, so phones never sit on a blank screen.
  function boot() {
    try {
      Render.init(canvas);
      UI.initMenu({ start, again: () => lastStart && start(...lastStart), quit, resume: () => setPaused(false, 'menu'), togglePause, setPaused, setMap });
      UI.initHudButtons();
      UI.initInput(canvas);
      newDemo();
      CreepAngled.prewarm();
      document.getElementById('loading').classList.add('hidden');
      requestAnimationFrame(frame);
      setTimeout(() => Meta.maybeShowDaily(), 900);
    } catch (e) {
      window.__showBootError(e);
    }
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && game && !game.over) setPaused(true, 'menu');
  });

  function frame(now) {
    let dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    const g = game || demo;
    const running = g && !(game && pauseReasons.size) && !g.over;
    if (running) {
      acc += dt;
      let n = 0;
      while (acc >= STEP && n < 5) { g.update(STEP); acc -= STEP; n++; }
      if (n >= 5) acc = 0;
    }
    if (g) {
      if (game) UI.processEvents(game); else { demo.events.length = 0; if (demo.over) newDemo(); }
      Render.draw(g, game ? UI.state.viewLane : 0, running ? dt : 0, game ? UI.state : { myLane: 0 });
      if (game) UI.update(game, dt);
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(() => setTimeout(boot, 30));

  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
    navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then(reg => reg.update()).catch(() => {});
    // when a new version takes over, reload once so the player gets it straight away
    let reloaded = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (reloaded || game) return; // never interrupt a match
      reloaded = true; location.reload();
    });
  }
})();
