// The harpooners (Fighting 27): what they take is saved and won back, a merchant saved pays once, and she is never held for good.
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
  it('an escort towed off lies at a lair, saved; her captor beaten, she is won back as she was', () => {
    // (In three fights of four they take one: the first of these in which they do.)
    const fight = (seed: number) => {
      const s = harpoonSea({ kind: 'frigate', consorts: ['cog', 'cog'], up: UP, bag: {}, seed }), w = watch(s);
      // (Fighting 47: a sound ship is only broken open; these two are all but beaten.)
      s.run(0.1);
      for (const ship of [10, 11]) hurtShip(s.ctx(), { kind: 'cog', ship }, 5);
      s.run(60, w.look, () => w.has('towed'));
      return { s, w };
    };
    let { s, w } = fight(1);
    for (let seed = 2; seed <= 6 && !w.has('towed'); seed++) ({ s, w } = fight(seed));
    expect(w.has('towed')).toBe(true);
    const c = s.h.captives[0]!;
    expect(c).toMatchObject({ kind: 'cog', levels: UP, free: false });
    const snap = s.e.snapshot() as { ships: { id: number }[]; content: Record<string, { prizes: unknown[] }> };
    expect(snap.ships.map((x) => x.id)).not.toContain(c.ship);
    expect(snap.content.harpooners!.prizes).toHaveLength(1);
    // Loaded, and sailed to where she lies.
    const t = harpoonSea({ kind: 'galleon', prep: null, bag: snap.content.harpooners, played: 6000 }), v = watch(t);
    expect(t.h.captives[0]).toEqual(c);
    Object.assign(t.boat, { x: c.x, z: c.z + 30 });
    t.run(6, v.look);
    expect(t.h.hunt?.lair).toBe(true);
    const p = t.h.hunt!.pirates[0]!;
    for (let i = 0; i < 200 && p.phase !== 'sunk'; i++) strikeFoe(t.ctx(), p.id);
    t.run(0.2, v.look);
    expect(v.has('freed')).toBe(true);
    const f = t.du.prizes().find((q) => q.id.includes('captive'))!;
    Object.assign(t.boat, { x: f.x + 2.4, z: f.z, heading: f.heading });
    t.run(0.1);
    expect(t.du.take(f.id)).toBe(c.ship);
    const back = t.e.snapshot() as { ships: { id: number; kind: string }[]; sea: { up: Record<string, unknown> } };
    expect(back.ships.find((x) => x.id === c.ship)?.kind).toBe('cog');
    expect(back.sea.up[String(c.ship)]).toEqual(UP);
    expect(t.h.captives).toHaveLength(0);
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
    s.run(60, w.look, () => !s.h.hunt || s.h.hold > 0);
    // Hauled in and robbed, or cut free and fighting on, or won: never broken off by her leaving the helm.
    expect(s.h.hold > 0 || s.h.won > 0 || w.has('cut') || w.has('snap') || w.has('parted') || w.has('winch')).toBe(true);
    expect(s.hull().of - s.hull().hits).toBeGreaterThanOrEqual(1);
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
