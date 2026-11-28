'use strict';
// ============================================================================
//  Ads layer. The game only ever calls Ads.showRewarded(placement) and gets
//  back true (reward earned) or false.
//
//  Providers:
//   - 'admob': inside the Android app (Capacitor + @capacitor-community/admob).
//     Uses Google's official TEST rewarded ad unit until AD_UNITS is replaced
//     with your real AdMob unit ID.
//   - 'mock':  everywhere else (browser). Shows a short placeholder "ad" so all
//     reward flows can be tested before AdMob is connected.
// ============================================================================
const Ads = (() => {
  // Google's public test unit for rewarded ads on Android. Replace with your own
  // "ca-app-pub-XXXXXXXX/YYYYYYYY" before publishing.
  const AD_UNITS = { rewarded: 'ca-app-pub-3940256099942544/5224354917' };
  const IS_TESTING = true;

  const admob = () => window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.AdMob;
  let initPromise = null;
  function init() {
    if (initPromise) return initPromise;
    const A = admob();
    initPromise = A ? A.initialize({ initializeForTesting: IS_TESTING }).catch(() => {}) : Promise.resolve();
    return initPromise;
  }
  const provider = () => (admob() ? 'admob' : 'mock');

  // ---------------------------------------------------------------- AdMob
  async function showAdmob() {
    const A = admob();
    await init();
    let rewarded = false;
    const sub = await A.addListener('onRewardedVideoAdReward', () => { rewarded = true; }).catch(() => null);
    try {
      await A.prepareRewardVideoAd({ adId: AD_UNITS.rewarded, isTesting: IS_TESTING });
      const item = await A.showRewardVideoAd();
      if (item) rewarded = true;
    } catch (e) {
      rewarded = false;
    } finally {
      if (sub && sub.remove) sub.remove();
    }
    return rewarded;
  }

  // ---------------------------------------------------------------- placeholder
  function showMock(placement) {
    return new Promise(resolve => {
      const el = document.getElementById('adOverlay');
      const t = document.getElementById('adTimer'), close = document.getElementById('adClose'), skip = document.getElementById('adSkip');
      document.getElementById('adWhat').textContent = placement;
      el.classList.remove('hidden');
      let left = 5;
      close.disabled = true; close.textContent = 'Reward in 5…';
      t.style.width = '0%';
      const iv = setInterval(() => {
        left--;
        t.style.width = ((5 - left) / 5 * 100) + '%';
        if (left > 0) close.textContent = `Reward in ${left}…`;
        else { clearInterval(iv); close.disabled = false; close.textContent = 'Collect reward ✓'; }
      }, 1000);
      const done = ok => { clearInterval(iv); el.classList.add('hidden'); close.onclick = skip.onclick = null; resolve(ok); };
      close.onclick = () => { if (!close.disabled) done(true); };
      skip.onclick = () => done(false); // closing early forfeits the reward, like a real rewarded ad
    });
  }

  let busy = false;
  async function showRewarded(placement) {
    if (Profile.noAds) return true; // "Remove Ads" purchase: rewards are granted instantly
    if (busy) return false;
    busy = true;
    try {
      const ok = provider() === 'admob' ? await showAdmob() : await showMock(placement);
      if (ok) Profile.noteAdWatched();
      return ok;
    } finally { busy = false; }
  }
  return { init, showRewarded, provider, AD_UNITS };
})();
