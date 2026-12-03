// The title screen's promo button (T47). Its message and link come from a small JSON
// file on the game's website, so they can change without an app update.

export const PROMO = {
  /** Served by GitHub Pages from `public/promo.json`; pushing to main updates it. */
  url: 'https://kaiserleib.github.io/captain-blastroid/promo.json',
  /** Longer messages are cut: the button is one line of the UI font. */
  maxText: 34,
  /** The title screen never waits on this; a slow answer just arrives later. */
  timeoutMs: 6000,
} as const;
