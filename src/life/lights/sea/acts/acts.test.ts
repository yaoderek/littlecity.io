// The acts' registry (Sea, order 04): every act file is found by its name, and one thing wears the ring at a time.
import { readdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { addLines } from '@/i18n';
import lines from './acts.lines';
import { allActs, collectActs, defineAct, fromHer, inReach, ringed, type ActWorld } from './index';

addLines(lines.byLang);

const here = dirname(fileURLToPath(import.meta.url));

/** A world of the given finds, all found, her bow to the north at (x, z). */
function world(finds: { id: string; kind: string; x: number; z: number }[], at: { x: number; z: number }, over: Partial<ActWorld> = {}): ActWorld {
  return {
    empire: { salvageWhy: () => null, salvage: () => ({ gold: 0, blocks: 0 }), lighthouses: () => [], gold: 0, content: () => null, deeds: () => [], sorryPrice: () => null } as unknown as ActWorld['empire'],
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
    expect(files).toEqual(['angler', 'cargo', 'cast-off', 'castaways', 'deed', 'gun', 'hail', 'join', 'mend', 'moor', 'place', 'race', 'raise', 'read', 'relight', 'salvage', 'sorry', 'take', 'talk', 'trade', 'treasure']);
  });

  it('refuses an act not named as its file is, and two of one name', () => {
    const a = defineAct({ name: 'gun', targets: () => [], word: () => '', can: () => true, do: () => true });
    expect(() => collectActs({ './sword.act.ts': { default: a } })).toThrow(/named 'gun'/);
    expect(() => collectActs({ './gun.act.ts': { default: a, other: a } })).toThrow(/two acts/);
    expect(() => defineAct({ ...a, name: 'The Gun' })).toThrow();
  });

  it('one thing wears the ring: the nearest in reach of her, or the one picked while it stays in reach', () => {
    const finds = [
      { id: 'stand', kind: 'timber', x: 20, z: 16 },
      { id: 'bottle', kind: 'fragment', x: 22, z: 20 },
      { id: 'far-stand', kind: 'timber', x: 60, z: 60 },
    ];
    const w = world(finds, { x: 20.5, z: 20.5 });
    const offers = inReach(allActs(), w);
    expect(offers.map((o) => o.target.id)).toEqual(['bottle', 'stand']);
    expect(ringed(offers, null)?.target.id).toBe('bottle');
    expect(ringed(offers, 'stand')?.target.id).toBe('stand');
    // (Picked, then sailed out of its reach: the ring goes back to the nearest.)
    expect(ringed(offers, 'far-stand')?.target.id).toBe('bottle');
    expect(ringed([], 'bottle')).toBeNull();
  });

  it('a dark light she may light comes before a mooring that is nearer (the Sky Village could not be lit)', () => {
    const finds = [{ id: 'light', kind: 'beacon', x: 20, z: 24 }], at = { x: 20.5, z: 20.5 };
    const by = (may: boolean): ActWorld => {
      const w = world(finds, at, { dock: () => ({ ...at, heading: 0 }) });
      Object.assign(w.empire, { relightBlock: () => null });
      Object.assign(w.voyage, { reached: finds[0], offersRelight: () => may });
      return w;
    };
    expect(ringed(inReach(allActs(), by(true)), null)?.act.name).toBe('relight');
    expect(ringed(inReach(allActs(), by(false)), null)?.act.name).toBe('moor');
  });

  it('measures reach from her bow, her middle and her stern', () => {
    expect(fromHer({ x: 10, z: 10, heading: 0 }, 10, 6)).toBeCloseTo(2.5, 5);
    expect(fromHer({ x: 10, z: 10, heading: 0 }, 10, 14)).toBeCloseTo(2.5, 5);
    expect(fromHer({ x: 10, z: 10, heading: 0 }, 13, 10)).toBeCloseTo(3, 5);
  });

  it('says what is lacking in place of the act: no light (good timber needs nothing more)', () => {
    const finds = [{ id: 'stand', kind: 'timber', x: 20, z: 18 }, { id: 'hut', kind: 'ruin', x: 22, z: 21 }];
    let rowed = 0;
    const bare = world(finds, { x: 20.5, z: 20.5 }, { mist: () => 1, town: () => (rowed++, true) });
    (bare.empire as unknown as { salvageWhy: () => string | null }).salvageWhy = () => 'done';
    const offers = inReach(allActs(), bare);
    const stand = offers.find((o) => o.target.id === 'stand')!, hut = offers.find((o) => o.target.id === 'hut')!;
    expect(stand.act.name).toBe('salvage');
    expect(stand.act.word(bare, stand.target)).toBe('Salvage');
    expect(stand.act.can(bare, stand.target)).toBe(false);
    expect(stand.act.do(bare, stand.target)).toBe(false);
    expect(hut.act.word(bare, hut.target)).toBe('Needs a light near');
    expect(hut.act.do(bare, hut.target)).toBe(false);
    expect(rowed).toBe(0);
    const fitted = world(finds, { x: 20.5, z: 20.5 }, { town: () => (rowed++, true) });
    const again = inReach(allActs(), fitted).find((o) => o.target.id === 'stand')!;
    expect(again.act.word(fitted, again.target)).toBe('Salvage');
    // (Slice 02) No boat is rowed: its Blocks are hers at once.
    let salvaged = 0;
    (fitted.empire as unknown as { salvage: () => unknown }).salvage = () => (salvaged++, { gold: 0, blocks: 0 });
    expect(again.act.do(fitted, again.target)).toBe(true);
    expect(rowed).toBe(0);
    expect(salvaged).toBe(1);
  });
});
