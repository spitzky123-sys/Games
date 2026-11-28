'use strict';
// ============================================================================
//  In-app purchases. The store UI only calls Billing.buy(productId).
//
//  - In the Android app: Google Play Billing through RevenueCat
//    (@revenuecat/purchases-capacitor). Set REVENUECAT_API_KEY and create the
//    same product IDs in Play Console + RevenueCat (see ANDROID.md).
//  - In the browser: purchases are disabled. Add ?testpurchases=1 to the URL
//    to enable free TEST purchases for trying the flow.
//
//  Note: rewards are granted on the device. For a live game, verify purchases
//  server-side (RevenueCat webhooks) before trusting them.
// ============================================================================
const Billing = (() => {
  const REVENUECAT_API_KEY = ''; // e.g. 'goog_xxxxxxxx' from RevenueCat → Project → API keys

  const PRODUCTS = [
    { id: 'gems_100', name: 'Pouch of Gems', icon: '💎', gems: 100, price: '$0.99', consumable: true },
    { id: 'gems_550', name: 'Chest of Gems', icon: '💎', gems: 550, price: '$4.99', consumable: true, tag: '+10% bonus' },
    { id: 'gems_1200', name: 'Vault of Gems', icon: '💎', gems: 1200, price: '$9.99', consumable: true, tag: 'Best value' },
    { id: 'starter_pack', name: 'Starter Pack', icon: '🎁', gems: 300, coins: 2000, price: '$2.99', oneTime: true, tag: 'One time only' },
    { id: 'remove_ads', name: 'Remove Ads', icon: '🚫', price: '$3.99', oneTime: true, desc: 'Get every ad reward instantly, without watching ads.' },
  ];
  const product = id => PRODUCTS.find(p => p.id === id);

  const rc = () => window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.Purchases;
  const testMode = () => /[?&]testpurchases=1/.test(location.search);
  const available = () => !!(rc() && REVENUECAT_API_KEY) || testMode();
  const mode = () => (rc() && REVENUECAT_API_KEY ? 'play' : testMode() ? 'test' : 'off');

  let configured = null;
  function configure() {
    if (!configured) configured = rc() && REVENUECAT_API_KEY ? rc().configure({ apiKey: REVENUECAT_API_KEY }).catch(() => {}) : Promise.resolve();
    return configured;
  }

  // localized price strings from Google Play (falls back to the defaults above)
  async function loadPrices() {
    if (mode() !== 'play') return;
    try {
      await configure();
      const { products } = await rc().getProducts({ productIdentifiers: PRODUCTS.map(p => p.id) });
      for (const sp of products || []) { const p = product(sp.identifier); if (p) p.price = sp.priceString; }
    } catch (e) { /* keep defaults */ }
  }

  function grant(p) {
    if (p.gems) Profile.addGems(p.gems);
    if (p.coins) Profile.addCoins(p.coins);
    if (p.oneTime) Profile.markPurchased(p.id);
    if (p.id === 'remove_ads') Profile.setNoAds(true);
  }

  // returns 'ok' | 'cancelled' | 'unavailable' | 'owned' | 'error'
  async function buy(id) {
    const p = product(id);
    if (!p) return 'error';
    if (p.oneTime && Profile.hasPurchased(id)) return 'owned';
    if (mode() === 'off') return 'unavailable';
    if (mode() === 'test') {
      if (!confirm(`TEST PURCHASE (no charge)\n\n${p.name} — ${p.price}\n\nGrant it now?`)) return 'cancelled';
      grant(p); return 'ok';
    }
    try {
      await configure();
      const { products } = await rc().getProducts({ productIdentifiers: [id] });
      if (!products || !products.length) return 'error';
      await rc().purchaseStoreProduct({ product: products[0] });
      grant(p); return 'ok';
    } catch (e) {
      return e && (e.userCancelled || e.code === '1' || /cancel/i.test(e.message || '')) ? 'cancelled' : 'error';
    }
  }

  // re-grant one-time purchases (e.g. after reinstalling)
  async function restore() {
    if (mode() !== 'play') return 0;
    try {
      await configure();
      const { customerInfo } = await rc().restorePurchases();
      let n = 0;
      for (const t of (customerInfo && customerInfo.nonSubscriptionTransactions) || []) {
        const p = product(t.productIdentifier);
        if (p && p.oneTime && !Profile.hasPurchased(p.id)) { grant(p); n++; }
      }
      return n;
    } catch (e) { return 0; }
  }

  return { PRODUCTS, product, buy, restore, loadPrices, mode, available };
})();
