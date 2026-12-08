# Store listing: Captain Blastroid 1.0.1

Copy for App Store Connect and the Play Console. Limits are in brackets.

| | |
|---|---|
| Publisher | 302 Comedy LLC |
| Bundle id / application id | `com.comedy302.captainblastroid` |
| Price | Free. No in-app purchases in 1.0.0 (the Act II expansion is free and claimed inside the app). |
| Category | Games → Action (the App Store has no Arcade subcategory; on Play: Arcade) |
| Privacy policy URL | `https://kaiserleib.github.io/captain-blastroid/privacy.html` |
| Data collected | Anonymous milestone counts (T46), plus Meta SDK on iOS and Android for ad install measurement. See "Privacy answers" below. |
| Ads | No |
| Devices | iPhone (runs on iPad in compatibility mode); Android phones, portrait |

## Name [30]
Captain Blastroid

## Subtitle (App Store) [30]
Pixel shmup, built for thumbs

## Short description (Play) [80]
A one-thumb pixel shoot-'em-up. Five sectors, five bosses, a hangar to build.

## Promotional text (App Store) [170]
Act II is here and it's free: five new sectors, the eight-boss Gauntlet, five ships, five pilots and three weapons. Clear the Armada, then claim it in Sector Select.

## Keywords (App Store) [100]
shmup,shooter,arcade,pixel,retro,bullet hell,space,roguelite,offline,spaceship,boss,16-bit

## Description [4000]
Captain Blastroid is a vertical shoot-'em-up made for a phone held in one hand. Drag anywhere to fly. Your ship fires on its own. Everything else is up to you.

EVERY RUN IS THREE MINUTES
Pick a sector, launch, and build an arsenal as you go. Capsules drop new weapons and level up the ones you carry: blasters, spread shots, piercing lances, seeker pods and orbit drones. Chain kills for score, grab the salvage, and bring down the boss at the end.

FIVE SECTORS, FIVE BOSSES
Thread the Kessler Belt. Ride out tractor beams in the Ion Shoals. Slingshot around black holes at the Event Horizon. Hide from pulsar sweeps in the Pulsar Nursery. Then take on the Armada and its flagship, the Leviathan.

A HANGAR WORTH FILLING
Salvage carries over between runs. Find schematics and build seven ships, from the armored Bulwark to the five-slot Paragon. Rescue escape pods to recruit seven pilots, each with a different edge. Buy hangar upgrades that stick.

ACT II, FREE
Clear the Armada and claim the Act II expansion at no cost: five more sectors with solar flares, cave tunnels, portals and time bubbles, five more ships and pilots, three new weapons, and the Gauntlet, an endgame run through eight bosses back to back.

NO NONSENSE
- No ads. No accounts.
- Plays offline.
- Portrait, one thumb, with haptics.
- Hand-made 16-bit style pixel art and a chiptune soundtrack.
- Export a save code to move your progress to another device.

## What's new (1.0.1)
The title screen can now tell you when we have another game out. Nothing else has changed.

## What's new (1.0.0)
First release.

## Review notes (App Store)
New in 1.0.1: the title screen can show one button with a short message and a link to another of our games (its store page or website). The message and link are read from a public file on our website, https://kaiserleib.github.io/captain-blastroid/promo.json, so we can change them between releases. The file currently says to show nothing, so the button does not appear in this build unless we publish a message. It opens the link in the system browser or the App Store and does not change how the game plays. No personal data is sent; the privacy policy describes the request.

Screen recording: attached to our reply in App Review (captain-blastroid-app-review.mp4). It was captured in the iOS Simulator (iPhone 17, iOS 27.1) because we do not have an iPhone to record on; the build has been run on physical devices by our TestFlight testers. It shows launch, the title screen, the hangar, a run in sector 1, claiming the free Act II expansion, and the settings screen.

Purpose and audience: Captain Blastroid is a single-player arcade shoot-'em-up for phones and tablets, for players who enjoy classic vertical shooters. It is entertainment only. The player flies through sectors, collects salvage, buys upgrades, and unlocks ships and pilots.

Access: No account, login or setup. Launch the app and tap to start; sectors 1-5 open one at a time. The Act II expansion is free and unlocks inside the app with no purchase: Hangar → SECTOR → swipe to ACT II → tap a card → GET FREE. Its sectors then open one at a time as the one before is cleared. The app currently sells nothing.

External services: two. The app sends anonymous milestone counts (for example "first open") to a database we host on Supabase, with no identifiers, accounts or personal data. It also includes Meta's SDK (FacebookCore), used only to measure installs from our Instagram and Facebook ads; on first launch the app shows the App Tracking Transparency prompt, and the SDK sends the advertising identifier only if the user allows it. The app has no ads, no authentication, no payment processing and no AI services.

Regions: the app works the same in every region.

Regulated or third-party material: none. All art and audio are original and generated in code.

## Age rating answers
Cartoon or fantasy violence: infrequent/mild (spaceships shooting spaceships; no blood, no people harmed on screen). Everything else: none. No user-generated content, no web access, no gambling.

## Screenshots
`node tools/release/screenshots.mjs` writes `store/screenshots/ios` (1290×2796, the 6.9" slot) and `store/screenshots/android` (1080×1920). They are a first pass from scripted runs; captures from real play would show fuller weapon loadouts.

## Play feature graphic (1024×500)
Not made. Play requires one before the listing can be published.

## Privacy answers (from the version with ad attribution)

The iOS and Android apps include Meta's SDK (FacebookCore on iOS, facebook-core on Android) for ad install measurement; the web build does not. These are drafts for the store forms; whoever submits them makes the declaration.

**App Store Connect → App Privacy** (replaces the earlier answers)
- Do you or your third-party partners collect data from this app? **Yes.**
- **Identifiers → Device ID**: collected. Used for **Third-Party Advertising** and **Analytics**. Linked to the user's identity: **No**. Used to track: **Yes** (this is the advertising identifier, sent only after the user allows tracking).
- **Usage Data → Product Interaction**: collected. Used for **Analytics** and **Third-Party Advertising** (Meta's install, app open and session events; plus our own anonymous milestone counts, Analytics only). Linked: **No**. Used to track: **Yes**, because Meta links these events to the Device ID when the user allows tracking.
- **Usage Data → Advertising Data**: collected (which Meta ad led to the install). Used for **Third-Party Advertising** and **Analytics**. Linked: **No**. Used to track: **Yes**.
- Check these against Meta's current App Store privacy guidance for the SDK before submitting; Meta updates it.
- The app now shows Apple's tracking prompt (App Tracking Transparency) once, on first launch. Apple rejects an app that tracks without it, or that shows it while the label says no tracking.

**Play Console → Data safety**
- Does the app collect or share any of the required user data types? **Yes.**
- Is all user data encrypted in transit? **Yes.**
- Way for users to request deletion: **No** (no accounts; the game itself keeps nothing about a person).
- **Device or other IDs**: collected **and shared** (with Meta). Not processed ephemerally. Collection is required. Purposes: **Analytics**, **Advertising or marketing**.
- **App activity → App interactions**: collected **and shared** (Meta's automatic install, app open and session events; plus our own anonymous milestone counts, collected and not shared). Collection is required. Purposes: **Analytics**, **Advertising or marketing**.
- Approximate location: Meta sees the IP address and may derive a rough location from it. Meta's own guidance does not map this to a Play data type; leave it unticked unless Meta's current guidance says otherwise.

**Play Console → App content**
- Advertising ID: **Yes**, the app uses it. Purposes: **Analytics**, **Advertising or marketing**.
- Ads: still **No**. The SDK shows no ads.
- Target audience: must stay **13 and over**. An audience that includes children brings the Families policy, which does not allow sending the advertising ID from children's devices.
