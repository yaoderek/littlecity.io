// The tide gives back, and the visits' deck it is dealt from: through createEmpire with the tide alone (and with
// a second entry, and with none), the sky told as the shell tells it.
import { describe, expect, test } from 'vitest';
import { createEmpire } from '@/empire/lights/empire';
import type { Empire } from '@/empire/lights-api';
import { joinVisits } from '@/empire/lights/home/visits';
import { contentOf, defineRules, type ContentRules } from '@/empire/lights/shared/content';
import tide, { PIECES, TIDE } from './tide.rules';

/** Every first reached: the night passed, people, gold, a loaf's chain, a wish answered, the Flag, 30 people. */
const ALL = { people: 30, gold: 10, content: { '@home': { once: ['chain', 'wish', 'flag'], sold: true } } };

function empire(saved: Record<string, unknown> = {}, rules: ContentRules[] = [tide]) {
  const base = createEmpire(1, null, 0, rules).snapshot() as Record<string, unknown>;
  const night = { ...(base.night as object), first: 'done' };
  const e = createEmpire(1, { ...base, chapter: 2, houseAt: 'x', night, ...saved, content: { ...(base.content as object), ...((saved.content as object) ?? {}) } }, 0, rules);
  e.setFire(60, 60);
  let play = 0;
  e.sky('day', 0.5);
  e.tick(0, 0);
  /** One sky day: dusk, night, dawn (the deck's hour), day. */
  const day = (): void => {
    for (const part of ['dusk', 'night', 'dawn', 'day'] as const) {
      e.sky(part, 0.1);
      play += 1;
      e.tick(play * 1000, play);
    }
  };
  return { e, t: contentOf(e, tide)!, day };
}
const gold = (e: Empire) => (e.snapshot() as { gold: number }).gold;
const blocks = (e: Empire) => (e.snapshot() as { blocksIn: number }).blocksIn;

describe('tide', () => {
  test('the eight in order, one each dawn, each waiting until it is taken', () => {
    const { e, t, day } = empire(ALL);
    expect(t.reached()).toBe(8);
    const seen: string[] = [];
    for (let i = 0; i < 8; i++) {
      expect(t.lying()).toBeNull();
      day();
      const p = t.lying()!;
      expect(p).not.toBeNull();
      // Not taken: it lies there through more dawns, and nothing else comes.
      day();
      expect(t.lying()).toBe(p);
      const g = gold(e), b = blocks(e);
      expect(t.take()).toBe(true);
      expect(gold(e) - g).toBe(TIDE.gold[p] ?? 0);
      expect(blocks(e) - b).toBe(TIDE.blocks[p] ?? 0);
      expect(t.take()).toBe(false);
      seen.push(p);
    }
    expect(seen).toEqual(PIECES);
    day();
    expect(t.lying()).toBeNull();
  });

  test('the barrel is held back until gold is known: the nails pass it, the barrel comes once gold is', () => {
    const { t, day, e } = empire({ people: 3, gold: 0, chapter: 1 });
    expect(t.reached()).toBe(2);
    day();
    expect(t.lying()).toBe('nails');
    t.take();
    // Two firsts, two pieces: the bell passes the barrel too.
    day();
    expect(t.lying()).toBe('bell');
    t.take();
    day();
    expect(t.lying()).toBeNull();
    // Gold known (the first sale, a third first): the barrel comes at the next dawn.
    const back = createEmpire(1, { ...(e.snapshot() as object), gold: 5 }, 0, [tide]);
    back.setFire(60, 60);
    const t2 = contentOf(back, tide)!;
    back.sky('night', 0.5);
    back.tick(0, 0);
    back.sky('dawn', 0.1);
    back.tick(1000, 1);
    expect(t2.lying()).toBe('barrel');
  });

  test('an old save past several firsts is owed its pieces one dawn at a time; the one lying is still there after a reload', () => {
    const { e, t, day } = empire(ALL);
    day();
    expect(t.lying()).toBe('barrel');
    const back = createEmpire(1, JSON.parse(JSON.stringify(e.snapshot())), 0, [tide]);
    const t2 = contentOf(back, tide)!;
    expect(t2.lying()).toBe('barrel');
    expect(t2.visits.now).toBe('tide');
    expect(t2.take()).toBe(true);
    expect(t2.given()).toEqual(['barrel']);
    expect(tide.read(undefined)).toEqual({ given: [], lying: null, chart: null, stallAt: null });
    expect(tide.read({ given: ['bell', 'bell', 'x'], lying: 'bell', chart: 4, stallAt: -1 })).toEqual({ given: ['bell'], lying: null, chart: null, stallAt: null });
  });

  test('the cask: the next Stall is free (its price 0, nothing paid), once; the one after costs again; kept over a reload', () => {
    const { e, t, day } = empire({ ...ALL, gold: 500 });
    const stallPrice = () => e.specials().find((p) => p.piece === 'stall')!.price;
    const before = stallPrice();
    expect(before).toBeGreaterThan(0);
    for (let i = 0; i < 6; i++) {
      day();
      t.take();
    }
    expect(t.given().at(-1)).toBe('cask');
    expect(t.freeStall()).toBe(true);
    expect(stallPrice()).toBe(0);
    const back = createEmpire(1, JSON.parse(JSON.stringify(e.snapshot())), 0, [tide]);
    expect(back.specials().find((p) => p.piece === 'stall')!.price).toBe(0);
    const g = gold(e);
    expect(e.buySpecial('stall')).toBe(true);
    expect(gold(e)).toBe(g);
    expect(t.freeStall()).toBe(false);
    expect(stallPrice()).toBeGreaterThan(0);
  });

  test('none before people are known; none while a raid is on', () => {
    const { t, day } = empire({ people: 2 });
    day();
    day();
    expect(t.lying()).toBeNull();
    // (Told the sky only, no tick between: the raid's own rules end a raid that a chapter 2 town cannot have.)
    const dawnWith = (raid: unknown): string | null => {
      const base = createEmpire(1, null, 0, [tide]).snapshot() as Record<string, unknown>;
      const e = createEmpire(1, { ...base, chapter: 2, houseAt: 'x', night: { ...(base.night as object), first: 'done' }, ...ALL, content: { ...(base.content as object), ...ALL.content }, raid }, 0, [tide]);
      e.sky('night', 0.5);
      e.sky('dawn', 0.1);
      return contentOf(e, tide)!.lying();
    };
    expect(dawnWith(undefined)).toBe('barrel');
    expect(dawnWith({ nextAt: null, count: 1, nextId: 2, under: { id: 1, startedAt: 0, first: true }, owed: false, answered: false })).toBeNull();
  });
});

describe('visits deck', () => {
  test('two entries called at once: one at a time, by name, the second at its own hour once the first has gone', () => {
    const log: string[] = [];
    let owedA = 1, owedZ = 1;
    const mk = (name: string, owed: () => number, done: () => void): ContentRules =>
      defineRules<Record<string, never>, null>({
        name,
        read: () => ({}),
        install({ ctx }) {
          joinVisits(ctx, { name, comes: 'dusk', leaves: 'dawn', after: null, owed, arrive: () => log.push(`${name} comes`), act: () => (done(), true), gone: (acted) => log.push(`${name} goes${acted ? ' acted' : ''}`) });
          return { api: null };
        },
      });
    const a = mk('aa-test', () => owedA, () => (owedA = 0));
    const z = mk('zz-test', () => owedZ, () => (owedZ = 0));
    const { day } = empire(ALL, [z, a]);
    day();
    expect(log).toEqual(['aa-test comes', 'aa-test goes']);
    // Not acted on, it left at dawn but is still owed: it is called again, after the one waiting.
    day();
    expect(log.slice(2)).toEqual(['zz-test comes', 'zz-test goes']);
  });

  test('with none: the sky turns, nothing comes, nothing throws', () => {
    const { e, day } = empire(ALL, []);
    day();
    day();
    expect((e.snapshot() as { content: Record<string, unknown> }).content.tide).toBeUndefined();
  });
});
