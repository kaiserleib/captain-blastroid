import { beforeEach, describe, expect, it } from 'vitest';
import { PROMO } from '../content/promo';
import { MemoryStorage } from '../platform';
import {
  currentPromo,
  httpPromoFetcher,
  initPromo,
  parsePromo,
  PROMO_KEY,
  promoKey,
  promoRevision,
  setPromo,
} from './promo';

const NOW = Date.parse('2027-01-15T12:00:00Z');
const IOS = 'https://apps.apple.com/app/id1';
const PLAY = 'https://play.google.com/store/apps/details?id=x';
const WEB = 'https://kaiserleib.github.io/plasmabricks/';
const file = (promo: unknown, v: unknown = 1): string => JSON.stringify({ v, promo });
const good = file({
  id: 'pb',
  text: 'TRY PLASMABRICKS',
  url: { ios: IOS, android: PLAY, web: WEB },
});

describe('parsePromo', () => {
  it('picks the link for the platform', () => {
    expect(parsePromo(good, 'ios', NOW)).toEqual({
      id: 'pb',
      key: 'pb',
      text: 'TRY PLASMABRICKS',
      url: IOS,
    });
    expect(parsePromo(good, 'android', NOW)?.url).toBe(PLAY);
    expect(parsePromo(good, 'web', NOW)?.url).toBe(WEB);
  });

  it('takes one link for every platform', () => {
    expect(parsePromo(file({ text: 'HI', url: WEB }), 'ios', NOW)?.url).toBe(WEB);
  });

  it('shows nothing on a platform with no link', () => {
    expect(parsePromo(file({ text: 'HI', url: { ios: IOS } }), 'android', NOW)).toBeNull();
  });

  it('shows nothing for no promo, a later format, or junk', () => {
    expect(parsePromo(file(null), 'ios', NOW)).toBeNull();
    expect(parsePromo(file({ text: 'HI', url: WEB }, 2), 'ios', NOW)).toBeNull();
    expect(parsePromo('<html>', 'ios', NOW)).toBeNull();
    expect(parsePromo('null', 'ios', NOW)).toBeNull();
    expect(parsePromo(file({ text: '', url: WEB }), 'ios', NOW)).toBeNull();
  });

  it('opens any https address', () => {
    const p = parsePromo(file({ text: 'HI', url: 'https://example.com/a?b=1' }), 'ios', NOW);
    expect(p?.url).toBe('https://example.com/a?b=1');
  });

  it('reduces the id to a key the counter accepts', () => {
    expect(promoKey('Plasmabricks-Launch!')).toBe('plasmabrickslaun');
    expect(promoKey('--')).toBe('');
    const p = parsePromo(file({ id: 'PB 2027', text: 'HI', url: WEB }), 'web', NOW);
    expect(p?.key).toBe('pb2027');
    expect(parsePromo(file({ text: 'HI', url: WEB }), 'web', NOW)?.key).toBe('');
  });

  it('refuses links that are not https', () => {
    for (const url of ['http://apps.apple.com/app/id1', 'javascript:alert(1)', 'not a url', 42]) {
      expect(parsePromo(file({ text: 'HI', url }), 'ios', NOW)).toBeNull();
    }
  });

  it('keeps the message to one line of printable ASCII', () => {
    const p = parsePromo(
      file({ text: `  NEW\n\tGAME \u{1f680} ${'X'.repeat(80)}`, url: WEB }),
      'web',
      NOW,
    );
    expect(p?.text.startsWith('NEW GAME X')).toBe(true);
    expect(p?.text.length).toBeLessThanOrEqual(PROMO.maxText);
  });

  it('expires after `until`', () => {
    const until = (d: unknown): string => file({ text: 'HI', url: WEB, until: d });
    expect(parsePromo(until('2027-02-01'), 'web', NOW)).not.toBeNull();
    expect(parsePromo(until('2027-01-01'), 'web', NOW)).toBeNull();
    expect(parsePromo(until('soon'), 'web', NOW)).toBeNull();
  });
});

describe('initPromo', () => {
  beforeEach(() => setPromo(null));
  const now = (): number => NOW;

  it('is off without a fetcher, even with a remembered promo', async () => {
    const s = new MemoryStorage();
    await s.set(PROMO_KEY, good);
    await initPromo(s, null, 'ios', now);
    expect(currentPromo()).toBeNull();
  });

  it('shows the answer and remembers it', async () => {
    const s = new MemoryStorage();
    const before = promoRevision();
    await initPromo(s, () => Promise.resolve(good), 'ios', now);
    expect(currentPromo()?.url).toBe(IOS);
    expect(promoRevision()).toBeGreaterThan(before);
    expect(await s.get(PROMO_KEY)).toBe(good);
  });

  it('shows the remembered promo while the request is out, and keeps it when it fails', async () => {
    const s = new MemoryStorage();
    await s.set(PROMO_KEY, good);
    let fail: (e: Error) => void = () => {};
    const pending = initPromo(s, () => new Promise<string>((_, rej) => (fail = rej)), 'web', now);
    await new Promise((r) => setTimeout(r, 0));
    expect(currentPromo()?.url).toBe(WEB);
    fail(new Error('offline'));
    await pending;
    expect(currentPromo()?.url).toBe(WEB);
    expect(await s.get(PROMO_KEY)).toBe(good);
  });

  it('a "no promo" answer clears a remembered one', async () => {
    const s = new MemoryStorage();
    await s.set(PROMO_KEY, good);
    await initPromo(s, () => Promise.resolve(file(null)), 'ios', now);
    expect(currentPromo()).toBeNull();
    expect(await s.get(PROMO_KEY)).toBe(file(null));
  });

  it('an answer that is not JSON changes nothing', async () => {
    const s = new MemoryStorage();
    await s.set(PROMO_KEY, good);
    await initPromo(s, () => Promise.resolve('<html>Sign in to Wi-Fi</html>'), 'ios', now);
    expect(currentPromo()?.url).toBe(IOS);
    expect(await s.get(PROMO_KEY)).toBe(good);
  });

  it('a remembered promo past its date is not shown', async () => {
    const s = new MemoryStorage();
    await s.set(PROMO_KEY, file({ text: 'HI', url: WEB, until: '2027-01-01' }));
    await initPromo(s, () => Promise.reject(new Error('offline')), 'web', now);
    expect(currentPromo()).toBeNull();
  });
});

describe('httpPromoFetcher', () => {
  it('GETs the file uncached and rejects a bad status', async () => {
    const calls: string[] = [];
    const ok = httpPromoFetcher('https://x.test/promo.json', (u, init) => {
      calls.push(`${u} ${init.cache}`);
      return Promise.resolve({ ok: true, text: () => Promise.resolve(good) });
    });
    expect(await ok()).toBe(good);
    expect(calls).toEqual(['https://x.test/promo.json no-store']);
    const bad = httpPromoFetcher('https://x.test/promo.json', () =>
      Promise.resolve({ ok: false, text: () => Promise.resolve('') }),
    );
    await expect(bad()).rejects.toThrow();
  });
});
