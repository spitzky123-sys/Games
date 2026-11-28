# Publishing Lanebreakers on Google Play (with AdMob)

The game is a web app. To ship it on Google Play it gets wrapped in a native Android shell with **Capacitor**, and rewarded ads come from **Google AdMob** through the `@capacitor-community/admob` plugin. The game code is already wired for this: `js/ads.js` uses AdMob automatically when it runs inside the app and falls back to a placeholder ad in the browser.

## What you need
- A computer with **Node.js 18+** and **Android Studio** (includes the Android SDK and an emulator).
- A **Google Play Console** developer account (one-time $25).
- An **AdMob** account (free) linked to your Play Console.

## 1. Collect the web files
From the `herolines/` folder:
```bash
tools/build-www.sh          # copies the game into herolines/www/
```

## 2. Create the Android project
```bash
cd herolines
npm init -y
npm install @capacitor/core @capacitor/cli @capacitor/android @capacitor-community/admob
npx cap init Lanebreakers com.yourname.lanebreakers --web-dir www
npx cap add android
npx cap sync android
```
Choose your own package name instead of `com.yourname.lanebreakers` (it is permanent once published).

## 3. Register your AdMob app
1. In AdMob, **Apps → Add app → Android** (choose "not yet published" until it is on Play).
2. Copy the **App ID** (looks like `ca-app-pub-1234567890123456~1234567890`).
3. Add it to `android/app/src/main/AndroidManifest.xml`, inside `<application>`:
   ```xml
   <meta-data android:name="com.google.android.gms.ads.APPLICATION_ID"
              android:value="ca-app-pub-XXXXXXXXXXXXXXXX~YYYYYYYYYY"/>
   ```
4. In AdMob create a **Rewarded** ad unit and copy its **Ad unit ID** (`ca-app-pub-…/…`).

## 4. Switch from test ads to real ads (only when ready to publish)
In `js/ads.js`:
```js
const AD_UNITS = { rewarded: 'ca-app-pub-YOUR/UNIT' };  // your rewarded ad unit
const IS_TESTING = false;
```
Keep `IS_TESTING = true` and Google's test unit while developing — clicking your own live ads can get your AdMob account banned.

Then rebuild: `tools/build-www.sh && npx cap sync android`.

## 5. Build and test
```bash
npx cap open android      # opens Android Studio
```
Run on an emulator or a USB-connected phone. Watching an ad from **Free coins**, **Daily → claim ×2**, **Quests → Swap**, or **Results → double coins** should now show a real (test) AdMob video.

## 6. Play Store requirements checklist
- **Privacy policy URL** (required when showing ads). It must mention AdMob/advertising ID use.
- **Data safety form** in Play Console: declare advertising ID, app interactions, crash data as applicable.
- **Ads declaration**: "Contains ads" = Yes.
- **Content rating questionnaire** and **target audience**. If you target children under 13 (the holiday theme may appeal to them), Google's Families policy applies and you must use only family-certified ad settings — decide this before launch.
- **Consent (EU/UK)**: use Google's UMP consent form. The AdMob plugin exposes `requestConsentInfo()` / `showConsentForm()`; call them before the first ad in `Ads.init()`.
- **Release build**: in Android Studio, *Build → Generate Signed App Bundle* (`.aab`) and upload it to a testing track first.

## 7. In-app purchases (gems, Starter Pack, Remove Ads)
Purchases go through **Google Play Billing** using **RevenueCat** (free up to a revenue threshold; handles receipts and restores).
1. `npm install @revenuecat/purchases-capacitor && npx cap sync android`
2. In **Play Console → Monetize → Products → In-app products**, create these product IDs (prices are set there and shown in-game automatically):

   | Product ID | Type | Grants | Suggested price |
   |---|---|---|---|
   | `gems_100` | Consumable | 100 gems | $0.99 |
   | `gems_550` | Consumable | 550 gems | $4.99 |
   | `gems_1200` | Consumable | 1200 gems | $9.99 |
   | `starter_pack` | One-time | 300 gems + 2000 coins | $2.99 |
   | `remove_ads` | One-time | Ad rewards without watching ads | $3.99 |

3. Create a **RevenueCat** project, connect your Play app (service-account credentials), and import the products.
4. Copy RevenueCat's **Google API key** into `REVENUECAT_API_KEY` in `js/billing.js`.
5. Test with a **license tester** account (Play Console → Setup → License testing) on an internal testing track — testers are not charged.
6. The Store shows a **Restore purchases** button in the app for one-time products after a reinstall.

In the browser the Store's purchase buttons are disabled. Add `?testpurchases=1` to the URL to try the purchase flow with free test purchases.

**Security note:** gems and coins are stored on the device and purchases are granted on the device. Before a wide launch, add cloud save and server-side purchase validation (RevenueCat webhooks) so currency can't be edited or duplicated.

## Notes
- Progress is saved on the device. Before launch, consider cloud save (e.g. Firebase) so players keep progress when changing phones.
- In-app purchases (skins, "Remove Ads") on Google Play must use **Google Play Billing**; RevenueCat (`@revenuecat/purchases-capacitor`) is the easiest way to add it later.
