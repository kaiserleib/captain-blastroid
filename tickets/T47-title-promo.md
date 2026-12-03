# T47 — Title-screen promo button
Status: done (web); needs an app update to reach the stores
Wave: — · Depends on: T45 · Blocks: —

## Goal
The game is free, so its title screen should be able to point players at our other games. One button with a message and a link, whose content can change without a store review.

## Owns
`src/content/promo.ts`, `src/meta/promo.ts` (+ test), `public/promo.json`, the promo parts of `src/scenes/TitleScene.ts` and `src/scenes/BootScene.ts`, the `?promo` flag, `docs/mobile.md` → "Title-screen promo".

## Requirements
- The message and link come from `public/promo.json` on GitHub Pages. Pushing to `main` updates it.
- The title screen never waits for it. The last good answer is kept on the device and shown offline; a failed request changes nothing; "no promo" clears it.
- One link per platform (iOS, Android, web). Links can go to any https address.
- The message is one line of printable ASCII. An optional `until` date expires it.
- Real installs only: never read from dev servers, `?save=` sessions or automated browsers.
- The privacy policy says the game reads the file and that nothing is sent.
- Each install counts once per promo for seeing it and once for tapping it (`promo_seen_<id>`, `promo_tap_<id>`), through T46's milestone counter. `tools/telemetry/supabase.sql` accepts the two new events.

## Acceptance criteria
- [x] `?promo` shows the button on the title; tapping it opens the link and stays on the title; tapping elsewhere still starts the game.
- [x] No promo, no button: the title looks as before, and e2e is unchanged.
- [x] Parsing, https-only links, the count key, expiry, caching and failure cases have Vitest coverage.
- [x] build / test / lint / e2e pass.
- [ ] The updated `blastroid_count()` is applied to the live Supabase project (until then the server drops the two new events quietly).
- [ ] On a device with a store build that contains this ticket: publish a promo, see it appear, tap through to the store.

## Out of scope
- Images, more than one promo, or promos anywhere but the title.

## Contract changes
None. `DebugFlags` gains `promo`.

## Notes
- Shipping file is `{ "v": 1, "promo": null }`.
- A file with a `v` this build doesn't know shows nothing, so the format can change later without confusing old installs.
