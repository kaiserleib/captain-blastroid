# Mobile: PWA, devices, Capacitor

The same `dist/` runs in three places: a browser tab, an installed PWA, and the Capacitor shell for iOS and Android. Platform services (storage, haptics, lifecycle, orientation) sit behind `src/platform/platform.ts`.

- **Web/PWA:** `createWebPlatform()` uses localStorage, `navigator.vibrate`, `visibilitychange`/`pagehide`, and the Screen Orientation API.
- **Native:** `createCapacitorPlatform()` in `src/platform/capacitor/` uses Preferences, Haptics, `App.pause`/`resume`, ScreenOrientation and SystemBars.
- **Selection:** `main.ts` awaits `selectPlatform()` (`src/platform/select.ts`) before anything subscribes to the platform. It checks `window.Capacitor?.isNativePlatform()`, which the native shell injects before any page script runs, and only then `import()`s the Capacitor code. The web entry chunk never contains Capacitor; it lives in a ~15 kB lazy chunk set (`capacitor-*.js`, `dist-*.js`, `web-*.js`) that is not precached.

## Testing on a phone over the LAN (fastest loop)

```sh
npm run dev            # vite --host: prints a http://192.168.x.y:5173 "Network" URL
```

1. Open the Network URL on the phone (same Wi-Fi). All dev flags work: `?mute`, `?debug` (FPS/tick/render overlay), `?god`, `?t=150` (start at the storm), `?sandbox`.
2. Debugging:
   - **iOS:** Settings → Safari → Advanced → Web Inspector, then on the Mac use Safari → Develop → *your iPhone*.
   - **Android:** enable USB debugging and open `chrome://inspect` on the desktop. This also gives you DevTools' Performance panel *on the real device*.
3. The dev server has no service worker (on purpose: HMR). To test the PWA, use a production build:

```sh
npm run build && npm run preview   # vite preview --host, port 4173
```

**Gotcha:** service workers and "Add to Home Screen" need a secure context. `localhost` counts; `http://192.168.x.y` does **not**. For a real install test on a phone, use one of:
- an HTTPS tunnel (`npx cloudflared tunnel --url http://localhost:4173` or `npx localtunnel --port 4173`), or
- any static host (`dist/` is fully relative, `base: './'`, so it works from a sub-path such as GitHub Pages).
- **Android only:** USB port-forwarding in `chrome://inspect` → Port forwarding `4173 → localhost:4173`, then open `http://localhost:4173` on the phone.

## PWA

- **Manifest:** `public/manifest.webmanifest`. Display is `fullscreen` (falling back to `standalone`), orientation `portrait`, and the background and theme colors are black.
- **iOS meta** in `index.html`:
  - `apple-mobile-web-app-capable` and `apple-mobile-web-app-status-bar-style=black-translucent`
  - `apple-touch-icon` (180 px, opaque)
  - `viewport-fit=cover` with zoom disabled
  - The game sits inside `env(safe-area-inset-*)` (`engine/display.ts` measures them with a probe element and letterboxes inside them).
- **Icons are rendered from the Kestrel sprite in code** (`tools/pwa/icons.ts`, the PNG encoder in `tools/pwa/png.ts`). No image files are committed for the web.
  - Web set: 192 and 512 "any", 512 maskable (ship inside the 80% safe zone), the 180 apple-touch-icon and a 32 px favicon.
  - The dev server serves them from memory, and the build emits them.
- **Service worker:** hand-written, about 50 lines (`tools/pwa/sw.js`). I picked it over vite-plugin-pwa/Workbox: one cache-first worker didn't justify the dependency. The build plugin (`tools/pwa/plugin.ts`) prepends the precache list.
  - **Precache list:** the `main` entry chunk, its static imports and CSS, `index.html`, the manifest and the icons, about 300 kB in total. The dev tool pages and the lazy Capacitor chunks are left out.
  - **Versioning:** the cache name is a hash of the file list plus the worker source. A new deploy installs a new worker, which calls `skipWaiting` and `clients.claim`, then deletes the old caches. The *next* launch runs the new version.
  - **Navigations** with any query string (`?seed=…`) are served from the cached `index.html`.
  - Lookups use `ignoreVary`. Module scripts are CORS requests carrying an `Origin` header, so a server that sends `Vary: Origin` (vite preview does) would otherwise never match and the game would boot to a black screen offline.
  - Registration is skipped in dev and inside the native shell (`registerServiceWorker()` in `select.ts`).

### Save durability on the web
The browser build keeps the save in `localStorage` (`captain-blastroid.save`, JSON, versioned by `SAVE_VERSION` with migrations in `src/meta/schema.ts`). It survives reloads, new tabs and new deploys. Things that can still lose it:
- **Safari / iOS (ITP):** script-writable storage, `localStorage` included, is deleted after **7 days of Safari use without a visit** to the site. **Home-screen installs are exempt:** a web app added to the Home Screen has its own storage that the 7-day cap doesn't touch. Tell iPhone players to install it.
- **Eviction under storage pressure** (all browsers). At boot the web build calls `navigator.storage.persist()` (`src/platform/web/persist.ts`, guarded, failures ignored). Chrome grants it silently to engaged or installed sites, Firefox may ask, and Safari mostly ignores it.
- **Clearing site data / private windows.** Private windows fall back to an in-memory save for the session.

The escape hatch is **Settings → Export / Import save** (Hangar only, not the pause menu). Export shows a `CB1.<base64url JSON>.<FNV-1a checksum>` code and copies it to the clipboard. Import validates the checksum, runs the code through the normal schema migration, shows a before/after summary, and keeps a copy of the replaced save under `captain-blastroid.save.beforeImport`. Settings (volume, stick, haptics) are per-device and are not part of the code. There are no accounts and no servers.

### Install
- **iOS Safari:** Share → Add to Home Screen. It launches without browser chrome. The status bar is translucent over the HUD band, which sits inside the safe area.
- **Android Chrome:** ⋮ → Install app (or the install prompt). It launches fullscreen in portrait.

## Capacitor (iOS + Android)

`capacitor.config.ts`:
- `appId: com.comedy302.captainblastroid` is a **placeholder**; pick the real bundle id before any store submission.
- `webDir: dist`
- SystemBars `hidden: true`, `insetsHandling: 'css'`
- iOS `contentInset: 'never'`

The native projects (`ios/`, `android/`) are committed. Both are portrait-only:
- **iOS:** `UISupportedInterfaceOrientations`, plus `UIRequiresFullScreen` and `UIStatusBarHidden` in `Info.plist`.
- **Android:** `android:screenOrientation="portrait"`.

iOS uses Swift Package Manager (Capacitor 8 default; no CocoaPods needed).

### Everyday workflow
```sh
npm run build && npx cap sync          # copy dist/ + plugin config into both projects
npx cap run ios                         # pick a simulator/device
npx cap run android                     # pick an emulator/device
npx cap open ios | android              # open Xcode / Android Studio
```

The app icons and splash screens in the native projects are also generated from the Kestrel. After `npx cap add` (or to refresh them), run:
```sh
CAP_ASSETS=1 npm run build              # re-renders every launcher icon + splash PNG in place
```
It rewrites the PNGs `cap add` created at their existing sizes:
- iOS: the 1024 AppIcon and the splash imageset.
- Android: mipmap `ic_launcher`, `_round` and `_foreground` (adaptive, on `#081830`), plus `drawable*/splash.png`.

The output is deterministic, so re-running it doesn't churn git.

### Native platform behaviour (`src/platform/capacitor/`)
| Service | Implementation |
|---|---|
| Storage | `@capacitor/preferences` (UserDefaults / SharedPreferences), because iOS can evict WKWebView localStorage. On first native launch, every `captain-blastroid.*` localStorage key is copied in once. Values already in Preferences win, localStorage is left intact, and the marker key `captain-blastroid.migratedFromLocalStorage` records that it ran. |
| Haptics | `@capacitor/haptics` `impact({style: LIGHT/MEDIUM/HEAVY})`, rejections swallowed. Callers still check `settings.haptics`. |
| Lifecycle | `App` `pause`/`resume`. `pause` opens the pause menu in a run (`main.ts` → `GameScene.pauseNow`), pauses the loop, and flushes the save (`saveNow` via `initSave`'s lifecycle binding). `resume` resumes the loop without catch-up, and the pause menu stays up. |
| Orientation | `@capacitor/screen-orientation` `lock({orientation:'portrait'})`, with the native manifests as the real guarantee. |
| System bars | `SystemBars` (core in Capacitor 8) hidden at launch by config and again on every resume. `@capacitor/status-bar` is not needed. |
| Android back | `App` `backButton` is mapped to a synthetic Esc: it pauses in a run and goes back in menus, instead of closing the app. |

### Toolchain status on the dev Mac (checked 2026-10-25)
| | Present | Result |
|---|---|---|
| Xcode | 27.1, iOS 27 simulators | **Builds and runs.** The command was `xcodebuild -project ios/App/App.xcodeproj -scheme App -sdk iphonesimulator -destination 'platform=iOS Simulator,name=iPhone 17' -derivedDataPath ios/DerivedData build`. It installed and launched on the iPhone 17 simulator with fullscreen portrait title art, the status bar hidden, and no letterbox under the Dynamic Island. |
| Android SDK | `/opt/homebrew/share/android-commandlinetools` (platform 36, build-tools 36.0.0, emulator), installed with Homebrew `sdkmanager`. `ANDROID_HOME` is not set in the shell. | **Builds** (checked 2026-11-22, T45): `ANDROID_HOME=/opt/homebrew/share/android-commandlinetools JAVA_HOME=$(brew --prefix openjdk)/libexec/openjdk.jdk/Contents/Home ./gradlew assembleDebug` in `android/`. The debug APK carries `com.android.vending.BILLING`. Not run on an emulator or device yet. |
| JDK | Homebrew `openjdk` (24) and `openjdk@17` | Capacitor 8 / AGP 8.13 need **JDK 21 or newer**; the default `java` is 17, so set `JAVA_HOME` as above. |

**Verified on the iOS simulator** (Capacitor console via `xcrun simctl launch --console-pty`):
- Boot calls `Preferences get` for the migration marker, then `SystemBars hide`, the `App` listeners and `ScreenOrientation lock`. The UserDefaults plist gets `CapacitorStorage.captain-blastroid.migratedFromLocalStorage`.
- Backgrounding the app (launching Settings) fired `App.pause`, which ran `Preferences set` for the save.
- After `terminate` and relaunch, `Preferences get` returned the saved JSON, so the save persists across app kills.

**Not verified:**
- Haptics: the simulator has no Taptic engine.
- The in-run pause menu on backgrounding: it needs a touch to start a run, and simctl can't tap. It is the same hook the web build uses, and that was verified in Chrome.

### To build Android
On the dev Mac the SDK and JDK are already installed (see the table above); steps 1–2 are for another machine.
1. Install Android Studio (bundles JDK 21 and the SDK manager), or a JDK 21 plus `sdkmanager "platform-tools" "platforms;android-36" "build-tools;36.0.0" "emulator" "system-images;android-36;google_apis;arm64-v8a"`.
2. `export ANDROID_HOME=~/Library/Android/sdk` (or put `sdk.dir=…` in `android/local.properties`, which is gitignored). If Gradle picks the wrong JDK, set `JAVA_HOME` to the JDK 21.
3. Create an emulator (Device Manager → Pixel 7, API 36), then run `npm run build && npx cap sync android && npx cap run android`.
4. Check that:
   - the icon is the Kestrel;
   - the app launches portrait, fullscreen and with no system bars;
   - a run auto-pauses when you switch apps;
   - the save survives "swipe away" from recents;
   - back pauses the game.

## Device QA checklist (needs real phones)
Desktop-emulated results are marked ✓. Everything else still needs a real device.

- ✓ No scroll/zoom/selection: `touch-action:none` on the canvas; `overscroll-behavior:none` and `user-select:none` on the body; `user-scalable=no, maximum-scale=1`. Synthetic touch input caused no scroll.
- ✓ No 300 ms delay: Pointer Events only, a `width=device-width` viewport and `touch-action:none`.
- ✓ **Stick near the edges:** the stick base is clamped at least 16 CSS px from the left and right edges (`STICK_EDGE_INSET_CSS`, `input/stick.ts`).
  - A touch at the very edge still steers outward: in Chrome, a touch at x = 0 put the base at 8.4 logical px, and a further move left gave full −1 deflection.
  - It also moves the stick away from the Android edge-swipe back zone. The OS still owns touches that *start* in its gesture area, so a player who rests a thumb on the bezel can trigger Back. Inside the app, Back now only pauses.
  - Follow-up if testers hit it: `View.setSystemGestureExclusionRects` in `MainActivity` (at most 200 dp per edge).
- ✓ Auto-pause: `pagehide`/`visibilitychange` opened the pause menu in a run (Chrome), and the Capacitor `App.pause` path was checked on the iOS simulator as above.
- ☐ Notch / Dynamic Island / home indicator: the iOS simulator title screen fits inside the safe area. Gameplay with the stick near the home indicator is not checked on a device.
- ☐ Audio unlock on first tap (iOS silent switch: Web Audio follows the ringer on iOS 17+ unless `navigator.audioSession.type = 'playback'`; a possible follow-up).
- ☐ 10-minute battery/thermal session (note thermal throttling in `?debug` FPS after 10 min).
- ☐ PWA install and offline launch on iOS Safari and Android Chrome. Offline was verified in desktop Chrome: with the server stopped, a reload with a new query string booted to the title.

## Performance

Measured in desktop Chrome on the dev Mac (Apple Silicon) at 120 Hz, using the `?debug` overlay's per-second update and render averages and maxima. "Render" is the CPU time to issue all Canvas2D calls plus the final upscale `drawImage`. GPU compositing is not included.

| Scenario | Entities | Update avg / max | Render avg / max | FPS |
|---|---|---|---|---|
| Asteroid storm (`?t=150&god`, 150–176 s) | ~20 player shots, 3–7 enemies, 24–39 asteroids, pickups | 0.09 / 1.4 ms | 0.70 / 2.4 ms | 119–120 |
| Rock Hauler boss (180 s+) | boss rig, 6–9 enemy shots | 0.08 / 0.6 ms | 0.82 / 2.8 ms | 119–120 |
| Synthetic budget stress (`?sandbox`, injected) | **300 enemy bullets, 40 gnats**, repeated big explosions | 0.10 / 0.7 ms | 1.06 / 2.1 ms | 119–120 |

**No CPU throttling was available.** The browser tooling used here has no DevTools CPU throttle.

**Extrapolation:** a 2021 mid-range Android (Snapdragon 7xx-class) is typically 4–6× slower single-threaded than the dev Mac. At 6×, the storm and boss average about 5–6 ms per frame (update + render) against the 16.7 ms budget, and the 300-bullet stress about 7 ms. Single-frame spikes (max 2.8 ms ×6 ≈ 17 ms) could drop the odd frame.

**Conclusion:** Canvas2D is not the bottleneck, so the PixiJS renderer was **not** prototyped.

### Act II under a CPU throttle (T43)

`e2e/perf.spec.ts` (opt-in: `PERF=1 PERF_CPU=4 E2E_PORT=… npx playwright test -c e2e/playwright.config.ts perf --project=pixel`) launches each Act II sector's heaviest beat with `?save=act1&god&debug&mute`, applies Chromium's CPU throttle (DevTools' "mid-tier mobile" preset is 4×, "low-end" 6×) and reads the overlay through the dev-only `window.__perf`. Headless Chromium, Pixel 7 emulation, 60 Hz. "Frame" is update × ticks per frame + render. It also fails on any console error.

| Beat | 4×: UPD avg / max | 4×: RND avg / max | 4×: frame avg | 6×: frame avg | 6×: RND max | FPS min (6×) |
|---|---|---|---|---|---|---|
| L6 CME storm (flares, gnat swarms) | 0.22 / 4.8 | 2.78 / 6.2 | 3.0 | 4.5 | 7.6 | 60 |
| L6 Heliostat, beams → furnace spiral | 0.18 / 4.4 | 3.13 / 5.1 | 3.3 | 4.9 | 11.7 | 57 |
| L7 the fork (turrets, bats, gates) | 0.25 / 2.2 | 2.61 / 4.3 | 2.9 | 4.3 | 6.4 | 60 |
| L7 Wyrm → FRENZY (carving) | 0.20 / 4.4 | 2.67 / 4.6 | 2.9 | 4.3 | 7.1 | 60 |
| L8 junction rush + feedback loop | 0.25 / 3.8 | 3.16 / 5.8 | 3.4 | 5.1 | 7.5 | 60 |
| L8 Janus phase 1 → 2 | 0.19 / 2.9 | 3.47 / 5.7 | 3.7 | 5.4 | 8.7 | 59 |
| L9 dammed gunboat + time storm (57–71 shots) | 0.22 / 2.7 | 4.07 / 5.9 | 4.3 | 6.4 | 9.6 | 60 |
| L9 Echo → PARADOX | 0.19 / 4.5 | 3.27 / 5.5 | 3.5 | 5.2 | 8.0 | 60 |
| L10 furnace (flares, portals, the line) | 0.21 / 2.3 | 3.45 / 5.4 | 3.7 | 5.4 | 8.4 | 60 |
| L10 Architect's forms → escape | 0.19 / 6.4 | 3.09 / 26.6 | 3.3 | 4.9 | 37.2 | 58 |

Every beat holds 60 fps and 60 TPS at 4× with a frame cost of 3–4.3 ms against the 16.7 ms budget; at 6× the averages stay under 6.5 ms. The one outlier is a single-frame render spike when an Architect form ends (26 ms at 4×). It lines up with the `__foundry.skip()` calls; the cause is not profiled yet. One guess is first-draw work for the hole and pulsar, which a run started at `?t=199` hasn't drawn before (a full run shows both at 40 s and 80 s). Worth a check on a real device.

**On device:** load `?debug&t=150&god` over the LAN and watch the overlay. For a real profile, use `chrome://inspect` → Performance on the device. If frame time exceeds 16 ms, apply these in order:
1. Cap the explosion/particle budget with a "reduced effects" setting. Explosions are the largest render spikes.
2. Batch the HUD band redraw: it is static between changes and could be cached to an offscreen canvas.
3. Only then try a PixiJS `Renderer` behind `gfx/renderer.ts`.

## Store release (T45)

Version 1.0.0 is free with no in-app purchases: the base game is Act I, and the **Act II expansion is free**, claimed inside the app (EXPANSION → GET FREE) with no store transaction. The purchase code (`@capgo/native-purchases`, `Platform.store`) ships dormant for the next, paid pack: give a pack a `productId` in `src/content/packs.ts` and it is sold through the store instead.

Publisher: 302 Comedy LLC (Apple team `V9498DP3CU`). Bundle id / application id: `com.comedy302.captainblastroid`, permanent once a build is uploaded.

**Builds**
- Android: `tools/release/android.sh` → `android/app/build/outputs/bundle/release/app-release.aab`, signed with the upload key at `~/keystores/captain-blastroid-upload.jks`. Its passwords are in `android/local.properties` (gitignored) as `RELEASE_*`. **Back up both**; enrol in Play App Signing so a lost upload key can be reset.
- iOS: `ASC_KEY_ID=… ASC_ISSUER_ID=… tools/release/ios.sh` archives, signs and uploads to TestFlight with the App Store Connect API key in `~/.appstoreconnect/private_keys`. The Issuer ID is on App Store Connect → Users and Access → Integrations. The app record has to exist first.
- Bump `versionCode` (Android) and `CURRENT_PROJECT_VERSION` (iOS) for every upload.

**Listing:** copy, category, rating answers and review notes are in `store/listing.md`. `node tools/release/screenshots.mjs` (against `npx vite --port 5133`) regenerates `store/screenshots/` for both stores. The privacy policy is `public/privacy.html`, served at `/privacy.html` on GitHub Pages.

**Store-side steps (need the accounts)**
- App Store Connect: New App with the bundle id above, fill the listing, App Privacy as in `store/listing.md` (anonymous usage data, not linked, no tracking), age rating, upload, add to a TestFlight group, submit.
- Play Console: create the app, Data safety as in `store/listing.md` (app interactions, not shared), content rating, target audience, upload the `.aab` to internal testing, then promote. A 1024×500 feature graphic is still needed.

**Check on a device**
- A fresh install shows Act II as EXPANSION; GET FREE opens it at once and it stays open after a relaunch and offline.
- Sector 6 still needs sector 5 cleared.

**The web build** (GitHub Pages) is the base game only: the workflow builds with `VITE_WEB_DLC=locked`, and Act II screens read "AVAILABLE IN THE IOS AND ANDROID APP".

**Milestone counts (T46):** the game reports five anonymous once-per-install milestones (`first_open`, `act1_clear`, `offer_seen_act2`, `pack_get_act2`, `pack_play_act2`) so there is a number for how many players take the free expansion.
- Backend: the `captain-blastroid` Supabase project (`kqytwkbobpsluolruqse`, its own project, apart from the 302 Comedy ones), set up by `tools/telemetry/supabase.sql`. Read the numbers with `supabase db query --linked --project-ref kqytwkbobpsluolruqse "<query>"` or in the dashboard's SQL editor. It makes one table of daily totals and one function the game may call; the file ends with the queries for reading the numbers.
- Build config: `.env.production` holds `VITE_TELEMETRY_URL` and `VITE_TELEMETRY_KEY` (the publishable key; both are public values). Without the URL nothing is sent. The Pages build and both app builds read the same file.
- Never sent from dev servers, `?save=` / `?dlc=store` sessions, or automated browsers. Milestones reached offline are queued and sent on a later launch or resume.
- A reinstall counts again, and a claim made while offline is counted when the device is next online with the game open.

**In a browser (dev):** `?dlc=0` shows the locked web build, `?dlc=store` behaves like the apps (GET FREE works).

**When a paid pack arrives:** create a non-consumable with its `productId` on both stores, sign the Paid Apps agreement, and test buy / cancel / restore / refund with sandbox accounts. The paid path is covered by `src/meta/entitlements.paid.test.ts`.

## Title-screen promo (T47)

The title screen can show one button with a message and a link, for pointing players at another game. Its content is `public/promo.json`, served at `https://kaiserleib.github.io/captain-blastroid/promo.json`. **Editing that file and pushing to `main` changes the button in the installed apps and on the web, with no store review.** GitHub Pages caches for about ten minutes, and a player sees the change the next time they open the game online.

```json
{
  "v": 1,
  "promo": {
    "id": "plasmabricks-launch",
    "text": "TRY PLASMABRICKS - FREE",
    "until": "2027-03-01",
    "url": {
      "ios": "https://apps.apple.com/app/id0000000000",
      "android": "https://play.google.com/store/apps/details?id=com.comedy302.plasmabricks",
      "web": "https://kaiserleib.github.io/plasmabricks/"
    }
  }
}
```

- `"promo": null` shows no button. That is what ships.
- `text` is one line: printable ASCII, at most 34 characters. Up to about 30 fit in the UI font; longer ones drop to the small font.
- `url` is one link per platform, or a single string for all three. A platform with no link shows no button there.
- `until` is optional. After that date the button disappears, also for players who are offline with an old copy.
- Links can go anywhere, as long as they are `https`. Whoever can push to `main` decides where players are sent.
- `id` names the campaign in the counts. Give each promo a new one: lowercase letters and digits, 16 at most (anything else is stripped, so `plasmabricks-launch` counts as `plasmabrickslaun`). With no `id` the promo isn't counted.

**Counts:** each install reports `promo_seen_<id>` the first time the button is shown and `promo_tap_<id>` the first time it is tapped, through the milestone counter below, so taps ÷ seen is the share of players who followed it. Like the other milestones they are once per install and carry no identifier. Read them with:

```sql
select event, platform, sum(n) from blastroid_events where event like 'promo_%' group by 1, 2 order by 1, 2;
```

The game remembers the last answer on the device, so the button also shows offline, and a failed request changes nothing. The request sends nothing about the player; `public/privacy.html` says so.

Dev servers, `?save=` sessions and automated browsers never read the file, so tests, screenshots and ad captures are unaffected. `?promo` (or `?promo=SOME TEXT`) shows a sample button in dev.

The button reaches players only in builds that contain T47: the web at once, the store apps from the first update after 1.0.0.

## Known issues / follow-ups
- Android builds here (`assembleDebug`) but has not been run on an emulator or device; see the checklist above.
- **iOS PWA:**
  - Safari has no Screen Orientation lock, so landscape shows the letterboxed game. The manifest `orientation` is honoured by Android only.
  - No `navigator.vibrate` on iOS web, so haptics there need the native app.
- **Android Back on the title screen does nothing** (Esc has no title action). Consider `App.exitApp()` when Back is pressed on Title.
- **`@types/node`** used by `tools/pwa/*.ts` and `vite.config.ts` is currently a transitive dev dependency (via `@capacitor/cli`). Add it explicitly if that ever changes.
- **The native `public/` folders** (`ios/App/App/public`, `android/app/src/main/assets/public`) are gitignored build output. Always `npx cap sync` after `npm run build`.

## Ad attribution

Both native apps carry Meta's SDK so Instagram and Facebook ads can see installs: `com.facebook.android:facebook-core` in `android/app/build.gradle`, and the `facebook-ios-sdk` Swift package (product FacebookCore) added to the App target in `ios/App/App.xcodeproj` (not to `CapApp-SPM`, which Capacitor regenerates). The game logs no events of its own: the SDK reports installs, app opens and session time automatically. The web build has no SDK. The privacy policy (`public/privacy.html`) and the store privacy answers (`store/listing.md`, "Privacy answers") describe it.

**What App Tracking Transparency changes on iOS.** `SceneDelegate.sceneDidBecomeActive` asks once with Apple's tracking prompt (text in `NSUserTrackingUsageDescription`, `ios/App/App/Info.plist`), and the SDK reads the answer itself. If the player allows tracking, Meta gets the advertising identifier and can match the install to the ad person by person, as on Android. If not (most players), there is no identifier and iOS blocks the SDK's tracking domains; Meta then counts iOS installs only through Apple's SKAdNetwork (the two Meta ids in `SKAdNetworkItems`) and its own aggregated measurement, which arrive as delayed, anonymous totals with less detail. Expect iOS ad results to be reported later and more coarsely than Android's.

Google App campaigns need no code: link Play Console to the Google Ads account and Play installs are counted.

**Before a release build**
1. In Meta for Developers, create an app (type Business) for the game and link it to the ad account in Business Settings. Add the Android platform with package name `com.comedy302.captainblastroid` and class name `com.comedy302.captainblastroid.MainActivity`, and the iOS platform with bundle id `com.comedy302.captainblastroid`.
2. Put the App ID (Settings → Basic) and Client Token (Settings → Advanced) in `android/app/src/main/res/values/strings.xml` and in `FacebookAppID` and `FacebookClientToken` in `ios/App/App/Info.plist`. Both are public values that ship inside the app. `tools/release/android.sh` and `tools/release/ios.sh` stop with an error while they are placeholders.
3. Bump `versionCode` and `CURRENT_PROJECT_VERSION`, build with the release scripts (Xcode fetches the Meta package on the first build), and check in Meta's Events Manager that a test install shows up on each platform.
4. Publish the updated privacy policy (merge to `main`, which deploys Pages), and in the same release update the App Store App Privacy answers, Play Data safety, the Advertising ID declaration and the review notes, as drafted in `store/listing.md`.
