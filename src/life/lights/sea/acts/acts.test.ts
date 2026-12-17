// The acts' registry (Sea, order 04): every act file is found by its name, and one thing wears the ring at a time.
import { readdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { createEmpire } from '@/empire/lights/empire';
import { TOWN_DAY } from '@/empire/lights/home/tuning';
import { contentOf } from '@/empire/lights/shared/content';
import { addLines } from '@/i18n';
import lines from './acts.lines';
import { allActs, collectActs, defineAct, fromHer, inReach, ringed, type ActWorld } from './index';
import net, { NET } from './net.rules';
import shop from '../shop/shop.rules';
import shopLines from '../shop/shop.lines';

addLines(lines.byLang);
addLines(shopLines.byLang);

const here = dirname(fileURLToPath(import.meta.url));

/** A world of the given finds, all found, her bow to the north at (x, z). */
function world(finds: { id: string; kind: string; x: number; z: number }[], at: { x: number; z: number }, over: Partial<ActWorld> = {}): ActWorld {
  return {
    empire: { salvageWhy: () => null, salvage: () => ({ gold: 0, blocks: 0 }), lighthouses: () => [], lighthousePrice: () => ({ gold: 300 }), beaconPrice: 900, gold: 0, content: () => null } as unknown as ActWorld['empire'],
    voyage: { boat: { x: at.x, z: at.z, heading: 0, speed: 0, throttle: 0 }, reached: null, offersRelight: () => false, relight: () => 'far', relighting: null } as unknown as ActWorld['voyage'],
    finds: finds as unknown as ActWorld['finds'],
    status: () => ({ found: true, done: false }),
    mist: () => 2,
    town: () => true,
    tell: () => {},
    ...over,
  };
}

describe('the acts at sea', () => {
  it('finds every act file by its name', () => {
    const files = readdirSync(here).filter((f) => f.endsWith('.act.ts')).map((f) => f.replace(/\.act\.ts$/, '')).sort();
    expect(allActs().map((a) => a.name)).toEqual(files);
    expect(files).toEqual(['castaways', 'gun', 'hail', 'join', 'mend', 'net', 'place', 'read', 'relight', 'salvage', 'take']);
  });

  it('refuses an act not named as its file is, and two of one name', () => {
    const a = defineAct({ name: 'gun', targets: () => [], word: () => '', can: () => true, do: () => true });
    expect(() => collectActs({ './sword.act.ts': { default: a } })).toThrow(/named 'gun'/);
    expect(() => collectActs({ './gun.act.ts': { default: a, other: a } })).toThrow(/two acts/);
    expect(() => defineAct({ ...a, name: 'The Gun' })).toThrow();
  });

  it('one thing wears the ring: the nearest in reach of her, or the one picked while it stays in reach', () => {
    const finds = [
      { id: 'wreck-a', kind: 'wreck', x: 20, z: 16 },
      { id: 'bottle', kind: 'fragment', x: 22, z: 20 },
      { id: 'far-wreck', kind: 'wreck', x: 60, z: 60 },
    ];
    const w = world(finds, { x: 20.5, z: 20.5 });
    const offers = inReach(allActs(), w);
    expect(offers.map((o) => o.target.id)).toEqual(['bottle', 'wreck-a']);
    expect(ringed(offers, null)?.target.id).toBe('bottle');
    expect(ringed(offers, 'wreck-a')?.target.id).toBe('wreck-a');
    // (Picked, then sailed out of its reach: the ring goes back to the nearest.)
    expect(ringed(offers, 'far-wreck')?.target.id).toBe('bottle');
    expect(ringed([], 'bottle')).toBeNull();
  });

  it('measures reach from her bow, her middle and her stern', () => {
    expect(fromHer({ x: 10, z: 10, heading: 0 }, 10, 6)).toBeCloseTo(2.5, 5);
    expect(fromHer({ x: 10, z: 10, heading: 0 }, 10, 14)).toBeCloseTo(2.5, 5);
    expect(fromHer({ x: 10, z: 10, heading: 0 }, 13, 10)).toBeCloseTo(3, 5);
  });

  it('says what is lacking in place of the act: no light (a seen wreck needs nothing more since Slice 03)', () => {
    const finds = [{ id: 'wreck-a', kind: 'wreck', x: 20, z: 18 }, { id: 'hut', kind: 'ruin', x: 22, z: 21 }];
    let rowed = 0;
    const bare = world(finds, { x: 20.5, z: 20.5 }, { mist: () => 1, town: () => (rowed++, true) });
    (bare.empire as unknown as { salvageWhy: () => string | null }).salvageWhy = () => 'done';
    const offers = inReach(allActs(), bare);
    const wreck = offers.find((o) => o.target.id === 'wreck-a')!, hut = offers.find((o) => o.target.id === 'hut')!;
    expect(wreck.act.name).toBe('salvage');
    expect(wreck.act.word(bare, wreck.target)).toBe('Salvage');
    expect(wreck.act.can(bare, wreck.target)).toBe(false);
    expect(wreck.act.do(bare, wreck.target)).toBe(false);
    expect(hut.act.word(bare, hut.target)).toBe('Needs a light near');
    expect(hut.act.do(bare, hut.target)).toBe(false);
    expect(rowed).toBe(0);
    const fitted = world(finds, { x: 20.5, z: 20.5 }, { town: () => (rowed++, true) });
    const again = inReach(allActs(), fitted).find((o) => o.target.id === 'wreck-a')!;
    expect(again.act.word(fitted, again.target)).toBe('Salvage');
    // (Slice 02) No boat is rowed: the wreck is salvaged at once.
    let salvaged = 0;
    (fitted.empire as unknown as { salvage: () => unknown }).salvage = () => (salvaged++, { gold: 0, blocks: 0 });
    expect(again.act.do(fitted, again.target)).toBe(true);
    expect(rowed).toBe(0);
    expect(salvaged).toBe(1);
  });

  it('casts the net: 25 gold of fish once the net is aboard, once a town day for each shoal', () => {
    const base = createEmpire(1, null, 0, [net, shop]).snapshot() as Record<string, unknown>;
    const e = createEmpire(1, { ...base, chapter: 3, boatRepaired: true, gold: 200 }, 0, [net, shop]);
    let play = 0;
    const run = (seconds: number): void => {
      for (let i = 0; i < seconds; i++) e.tick(play * 1000, play++);
      e.tick(play * 1000, play);
    };
    const n = contentOf(e, net)!;
    const finds = [{ id: 'shoal-1', kind: 'shoal', x: 20, z: 18 }, { id: 'shoal-2', kind: 'shoal', x: 22, z: 20 }];
    const w = world(finds, { x: 20.5, z: 20.5 }, { empire: e });
    const offer = inReach(allActs(), w).find((o) => o.target.id === 'shoal-1')!;
    expect(offer.act.name).toBe('net');
    // (Sea 29) No net fitted: it says so, and nothing is cast. One bought from the Shop and fitted to her.
    expect(offer.act.word(w, offer.target)).toBe('Needs a fishing net');
    expect(offer.act.do(w, offer.target)).toBe(false);
    const sh = contentOf(e, shop)!;
    sh.unlock('net');
    expect(sh.buy('net', 'first').fitted).toBe(true);
    expect(offer.act.word(w, offer.target)).toBe('Cast the net');
    const gold = e.gold;
    expect(offer.act.do(w, offer.target)).toBe(true);
    expect(n.out?.id).toBe('shoal-1');
    expect(e.gold).toBe(gold);
    // (One net: the other shoal waits until it is aboard.)
    expect(n.can('shoal-2')).toBe(false);
    run(Math.ceil(NET.haul) + 1);
    expect(n.out).toBeNull();
    expect(e.gold).toBe(gold + NET.gold);
    expect(offer.act.word(w, offer.target)).toBe('Fished out for today');
    expect(offer.act.do(w, offer.target)).toBe(false);
    expect(n.can('shoal-2')).toBe(true);
    // It saves and loads; the next town day the shoal may be fished again.
    const again = createEmpire(1, e.snapshot(), 0, [net, shop]);
    expect(contentOf(again, net)!.fished('shoal-1')).toBe(true);
    run(TOWN_DAY);
    expect(n.can('shoal-1')).toBe(true);
  });
});
