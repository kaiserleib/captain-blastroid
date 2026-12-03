// The title screen's promo: one message and one link, read from the game's website so
// it can point players at another game without an app update. The last good answer is
// kept on the device, so the button also shows offline. Nothing is sent: it is a plain
// GET of a public file.
import { PROMO } from '../content/promo';
import type { StorageAdapter } from '../platform/platform';

export const PROMO_KEY = 'captain-blastroid.promo';

export type PromoOs = 'ios' | 'android' | 'web';

export interface Promo {
  /** The campaign's name as the file gives it. */
  id: string;
  /** `id` reduced to what a count's name may hold (a-z, 0-9, 16 at most); '' is not counted. */
  key: string;
  text: string;
  url: string;
}

/** Resolves the file's text, or rejects. */
export type PromoFetcher = () => Promise<string>;

/** Any https address. The file is ours, so where it points is our choice. */
function httpsUrl(v: unknown): string | null {
  if (typeof v !== 'string') return null;
  try {
    const u = new URL(v);
    return u.protocol === 'https:' ? u.href : null;
  } catch {
    return null;
  }
}

/** Printable ASCII only (what the UI font draws), single-spaced, cut to one line. */
function cleanText(v: unknown): string {
  if (typeof v !== 'string') return '';
  return v
    .replace(/[^\x20-\x7e]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, PROMO.maxText)
    .trim();
}

/**
 * The promo in `raw` for this platform, or null: no promo, not for this platform, past
 * its `until` date, a link that isn't https, or a file this build can't read.
 *
 *   { "v": 1, "promo": { "id": "…", "text": "…", "until": "2027-03-01",
 *       "url": { "ios": "https://apps.apple.com/…", "android": "…", "web": "…" } } }
 *
 * `url` may also be one string for every platform. `"promo": null` shows nothing.
 */
export function parsePromo(raw: string, os: PromoOs, nowMs: number): Promo | null {
  let doc: unknown;
  try {
    doc = JSON.parse(raw);
  } catch {
    return null;
  }
  const file = doc as { v?: unknown; promo?: unknown } | null;
  // A later format is for later builds; this one shows nothing rather than guess.
  if (!file || file.v !== 1 || typeof file.promo !== 'object' || file.promo === null) return null;
  const p = file.promo as { id?: unknown; text?: unknown; url?: unknown; until?: unknown };
  const text = cleanText(p.text);
  const link =
    typeof p.url === 'object' && p.url !== null ? (p.url as Record<string, unknown>)[os] : p.url;
  const url = httpsUrl(link);
  if (text === '' || url === null) return null;
  if (p.until !== undefined) {
    const until = typeof p.until === 'string' ? Date.parse(p.until) : NaN;
    if (!Number.isFinite(until) || nowMs > until) return null;
  }
  const id = typeof p.id === 'string' ? p.id : '';
  return { id, key: promoKey(id), text, url };
}

/** `Plasmabricks-Launch!` → `plasmabrickslaun`: the form the milestone counter accepts. */
export function promoKey(id: string): string {
  return id
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '')
    .slice(0, 16);
}

let promo: Promo | null = null;
let revision = 0;

function show(next: Promo | null): void {
  if (next?.text === promo?.text && next?.url === promo?.url && next?.key === promo?.key) return;
  promo = next;
  revision++;
}

/** What the title screen should offer right now, if anything. */
export function currentPromo(): Promo | null {
  return promo;
}

/** Changes whenever `currentPromo()` does, so a screen can tell when to lay out again. */
export function promoRevision(): number {
  return revision;
}

/**
 * Shows the remembered promo at once, then asks the website and resolves when it has
 * answered (callers don't wait). A failed request keeps what is remembered; a good
 * answer replaces it, including "no promo". A null fetcher turns the feature off.
 */
export async function initPromo(
  storage: StorageAdapter,
  fetcher: PromoFetcher | null,
  os: PromoOs,
  now: () => number = Date.now,
): Promise<void> {
  show(null);
  if (!fetcher) return;
  try {
    const cached = await storage.get(PROMO_KEY);
    if (cached !== null) show(parsePromo(cached, os, now()));
  } catch {
    // Nothing remembered.
  }
  let raw: string;
  try {
    raw = await fetcher();
    // Not JSON at all (a captive portal's login page): treat it as no answer.
    JSON.parse(raw);
  } catch {
    return;
  }
  show(parsePromo(raw, os, now()));
  void storage.set(PROMO_KEY, raw).catch(() => {});
}

type FetchLike = (
  url: string,
  init: { cache: 'no-store'; signal?: AbortSignal },
) => Promise<{ ok: boolean; text(): Promise<string> }>;

/** GETs the promo file, giving up after `PROMO.timeoutMs`. */
export function httpPromoFetcher(
  url: string = PROMO.url,
  fetchFn: FetchLike = (u, init) => fetch(u, init),
): PromoFetcher {
  return async () => {
    const abort = typeof AbortController === 'undefined' ? null : new AbortController();
    const timer = abort ? setTimeout(() => abort.abort(), PROMO.timeoutMs) : null;
    try {
      const res = await fetchFn(url, { cache: 'no-store', ...(abort && { signal: abort.signal }) });
      if (!res.ok) throw new Error('promo: bad status');
      return await res.text();
    } finally {
      if (timer !== null) clearTimeout(timer);
    }
  };
}

/** Dev `?promo` and tests: show this promo (or none) without touching the network. */
export function setPromo(next: Promo | null): void {
  show(next);
}
