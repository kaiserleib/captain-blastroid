// Ad clip definitions for capture.mjs. `t` is the `?t=` level-clock skip, `pre` the
// seconds played unrecorded after it, `len` the seconds recorded (a run that ends
// sooner stops the clip). `cues` run in the page at `at` seconds after the skip with
// the `__ad` handle (world, activeBoss, pin).

/** A boss fight: skips to a minute before the boss so terrain and scenery are in place. */
const boss = (level, at, extra = {}) => ({ level, t: at - 60, pre: 54, len: 150, ...extra });

export const CLIPS = {
  hauler: boss(1, 180),
  shepherd: boss(2, 183),
  perihelion: boss(3, 182),
  magnetar: boss(4, 186),
  leviathan: boss(5, 145),
  heliostat: boss(6, 178),
  wyrm: boss(7, 180),
  janus: boss(8, 179),
  echo: boss(9, 179),
  architect: boss(10, 200, { len: 240 }),
  // Wave sections (the store screenshots' moments, with room either side).
  kessler: { level: 1, t: 60, pre: 20, len: 40 },
  armada: { level: 5, t: 100, pre: 20, len: 40 },
  horizon: { level: 3, t: 90, pre: 20, len: 40 },
  pulsar: { level: 4, t: 40, pre: 15, len: 40 },
  corona: { level: 6, t: 80, pre: 20, len: 40 },
  foundry: { level: 10, t: 100, pre: 20, len: 40 },
  // The title screen from its first frame, for the end card (frames only).
  title: { scene: 'TitleScene', len: 6 },
  // Music beds: one song from its first beat, no game sounds (`audio.wav` only).
  bedBoss: { song: 'boss', len: 60 },
  bedBoss2: { song: 'boss2', len: 60 },
  bedArmada: { song: 'armada_boss', len: 60 },
  bedFoundry: { song: 'foundry_boss', len: 60 },
};
