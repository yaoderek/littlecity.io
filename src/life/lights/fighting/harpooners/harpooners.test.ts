// The harpooners (Fighting 27): the ship they take is saved and won back, a merchant saved pays once, and she is never held for good.
import { describe, expect, it } from 'vitest';
import { PAY } from '@/empire/lights/sea/pay';
import { strikeFoe } from '@/empire/lights/fighting/foes';
import { SOLID_TOL } from '@/empire/voyage/solid';
import { hurtShip } from '../duel/duel.rules';
import { harpoonSea, SEA, type HarpoonSea } from './harpooners.sea';
import harpooners from './harpooners.rules';

/** Everything told, in order, while `run` runs. */
const watch = (s: HarpoonSea) => {
  const seen = new Set<object>(), all: { what: string; her?: boolean; n?: number; id?: string }[] = [];
  return { all, look: () => s.h.told.forEach((t) => !seen.has(t) && (seen.add(t), all.push(t))), has: (what: string) => all.some((t) => t.what === what) };
};
const UP = { hull: 1, guns: 1, sails: 1 };

describe('gold and the rope', () => {
  it('a merchant run down is as solid, and saved it pays', () => {
    const s = harpoonSea({ prep: 'merchant', bag: {}, seed: 4 }), w = watch(s);
    s.run(40, w.look, () => w.has('bite'));
    expect(w.has('horn')).toBe(false);
    expect(w.has('bite')).toBe(true);
    const gold = s.e.gold, p = s.h.hunt!.pirates[0]!;
    for (let i = 0; i < 60 && p.phase !== 'sunk'; i++) strikeFoe(s.ctx(), p.id);
    s.run(1, w.look);
    expect(w.has('horn')).toBe(true);
    expect(w.has('saved')).toBe(true);
    expect(s.e.gold).toBeGreaterThanOrEqual(gold + PAY.saved[0]);
    expect(s.deep).toMatchObject({ hulls: 0, land: 0 });
  });
  it('held, she is stopped by the land between them, and the rope parts', () => {
    const wall = (x: number, z: number): boolean => Math.abs(x - SEA.x) < 30 && z <= SEA.z - 6 && z >= SEA.z - 7;
    const s = harpoonSea({ prep: 'drag', bag: {}, land: wall }), w = watch(s);
    // (Laid past the wall, by hand.)
    s.run(0.1);
    Object.assign(s.h.hunt!.pirates[0]!, { x: SEA.x, z: SEA.z - 12 });
    s.run(12, w.look, () => w.has('parted'));
    expect(w.has('parted')).toBe(true);
    expect(s.deep.land).toBeLessThan(SOLID_TOL + 0.02);
    expect(s.boat.z).toBeGreaterThan(SEA.z - 6);
  });
});

describe('what they take', () => {
  /** Their men a second from her deck, a cog of hers beside her. */
  const boarded = (seed = 3) => {
    const s = harpoonSea({ kind: 'frigate', consorts: ['cog'], prep: 'boards', up: UP, bag: {}, seed }), w = watch(s);
    s.run(3, w.look, () => w.has('count'));
    expect(s.h.count).toMatchObject({ her: true });
    return { s, w };
  };
  it('(Sea 56) fired on at once and again, whatever she aims at, a hunter goes down inside the count, and no ship is lost', () => {
    for (const kind of ['first', 'cog', 'galleon'] as const) {
      const s = harpoonSea({ kind, prep: 'boards', bag: {} }), w = watch(s);
      s.run(3, w.look, () => w.has('count'));
      const p = s.h.hunt!.pirates[s.h.hunt!.pirates.length - 1]!;
      s.run(5.4, () => (w.look(), void s.g.fireAt({ x: s.boat.x, z: s.boat.z - 12 })), () => p.phase === 'sunk' || w.has('cut'));
      expect(p.kind === 'hunter' ? p.phase === 'sunk' : w.has('cut'), kind).toBe(true);
      expect(s.h.captives, kind).toHaveLength(0);
    }
  });
  it('(Sea 56) the count out, her ship is theirs and command passes; beaten down it is hers again on the spot, as it was', () => {
    const { s, w } = boarded();
    s.run(8, w.look, () => w.has('taken'));
    expect(s.du.pass).toMatchObject({ from: 'frigate-9', to: 'cog-10' });
    // (As the shell does: the cog's helm is hers.)
    s.du.passDone();
    s.takes('cog', 10);
    s.run(3.2, w.look);
    expect(s.e.ships().map((x) => x.id)).not.toContain(9);
    // Saved in the middle of it, it lies at their lair, with all that was fitted to it.
    const snap = s.e.snapshot() as { content: Record<string, { prizes: { ship: number; levels: unknown }[] }> };
    expect(snap.content.harpooners!.prizes).toMatchObject([{ ship: 9, kind: 'frigate', levels: UP, free: false }]);
    const t = s.h.hunt!.turned[0]!;
    for (let i = 0; i < 400 && !w.has('back'); i++) {
      strikeFoe(s.ctx(), t.id);
      w.look();
    }
    expect(s.h.hunt?.turned ?? []).toHaveLength(0);
    expect(s.h.captives).toHaveLength(0);
    const back = s.e.snapshot() as { ships: { id: number; kind: string }[]; sea: { up: Record<string, unknown> } };
    expect(back.ships.find((x) => x.id === 9)?.kind).toBe('frigate');
    expect(back.sea.up['9']).toEqual(UP);
    const hull = s.du.hull({ kind: 'frigate', ship: 9 });
    expect(hull.sunk).toBe(false);
    expect(hull.hits).toBeGreaterThan(hull.of / 2);
    expect(s.fl.where(9)).toMatchObject({ x: expect.closeTo(t.x, 1), z: expect.closeTo(t.z, 1) });
    // Nor is it lost again to the fight it was won back in.
    hurtShip(s.ctx(), { kind: 'frigate', ship: 9 }, 99);
    expect(s.du.hull({ kind: 'frigate', ship: 9 }).sunk).toBe(false);
    // The save of the middle of it: won back at the lair, once and for all.
    const l = harpoonSea({ kind: 'galleon', prep: null, bag: snap.content.harpooners, played: 6000 }), v = watch(l), c = l.h.captives[0]!;
    Object.assign(l.boat, { x: c.x, z: c.z + 30 });
    l.run(6, v.look);
    expect(l.h.hunt?.lair).toBe(true);
    const p = l.h.hunt!.pirates[0]!;
    for (let i = 0; i < 200 && p.phase !== 'sunk'; i++) strikeFoe(l.ctx(), p.id);
    l.run(0.2, v.look);
    const f = l.du.prizes().find((q) => q.id.includes('captive'))!;
    Object.assign(l.boat, { x: f.x + 2.4, z: f.z, heading: f.heading });
    l.run(0.1);
    expect(l.du.take(f.id)).toBe(9);
    expect((l.e.snapshot() as { sea: { up: Record<string, unknown> } }).sea.up['9']).toEqual(UP);
    expect(l.h.captives).toHaveLength(0);
  }, 30000);
  it('(Fighting 32) the helm left while they have her: the fight goes on, their rope still on her, and it is they or she', () => {
    const s = harpoonSea({ prep: 'drag', bag: {} }), w = watch(s);
    s.run(1);
    const n = s.h.hunt!.n, line = s.h.hunt!.pirates[0]!.lances[0]!;
    expect(line.phase).toBe('held');
    s.her.helm = false;
    s.run(3, w.look);
    expect(s.h.hunt?.n).toBe(n);
    expect(line.phase).toBe('held');
    s.run(60, w.look, () => !s.h.hunt || w.has('taken'));
    // Hauled in and taken, or cut free and fighting on, or won: never broken off by her leaving the helm.
    expect(w.has('taken') || s.h.won > 0 || w.has('cut') || w.has('snap') || w.has('parted') || w.has('winch')).toBe(true);
    expect(s.deep).toMatchObject({ hulls: 0, land: 0 });
  });
  it('reads any save, whole or broken', () => {
    for (const x of [undefined, null, 3, 'x', [], { met: 'a', prizes: 4 }, { prizes: [null, { ship: 1 }, { ship: 2, kind: 'raft', x: 1, z: 1 }], known: 3, hold: -4 }]) {
      const b = harpooners.read(x);
      expect(b).toMatchObject({ met: 0, won: 0, hold: 0, harpoon: false, prizes: [] });
    }
  });
});

describe('the winch and the rope', () => {
  it('she is known to be held from the bite till the rope parts, and in their hooks (no mooring then: sea/start.ts)', () => {
    const s = harpoonSea({ prep: 'near', bag: {} }), saw: boolean[] = [];
    let wrong = 0;
    s.run(60, () => {
      const p = s.h.hunt?.pirates[0];
      const has = !!p && (!!p.hook || p.lances.some((l) => l.phase === 'held'));
      if (has !== s.h.holdsHer) wrong++;
      if (saw[saw.length - 1] !== has) saw.push(has);
    }, () => !!s.h.hunt?.pirates[0]?.hook?.fired);
    expect(saw).toEqual([false, true]);
    expect(wrong).toBe(0);
    s.run(30, undefined, () => !s.h.holdsHer);
    expect(s.h.holdsHer).toBe(false);
  });
});
