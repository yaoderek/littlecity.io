import { describe, expect, it } from 'vitest';
import { PAY } from '@/empire/lights/sea/pay';
import { rand } from '@/core/rand';
import { foesOf, strikeFoe } from '@/empire/lights/fighting/foes';
import type { CraftKind } from '@/empire/lights/sea/tuning';
import { drawnHullOf } from '@/empire/voyage/sailing';
import { SOLID_TOL } from '@/empire/voyage/solid';
import { harpoonSea, playWell, SEA, steerTo, type HarpoonSea, type SeaOptions } from './harpooners.sea';
import harpooners, { HOOK, HUNT, LANCE, TAKE } from './harpooners.rules';
import { bandFor, hitsOf, hullOfKind, sizeFor } from './band';

/** Everything told, in order, while `run` runs. */
const watch = (s: HarpoonSea) => {
  const seen = new Set<object>(), all: { what: string; her?: boolean; n?: number; id?: string }[] = [];
  return { all, look: () => s.h.told.forEach((t) => !seen.has(t) && (seen.add(t), all.push(t))), has: (what: string) => all.some((t) => t.what === what) };
};
const fight = (o: SeaOptions, well: boolean, seconds = 200) => {
  const s = harpoonSea({ bag: {}, ...o }), w = watch(s), seed = o.seed ?? 3;
  let n = 0;
  s.run(seconds, () => (well && playWell(s, { miss: () => rand(seed, 'miss', n++) < 0.2 }), w.look()), () => s.h.met > 0 && !s.h.hunt);
  w.look();
  return { s, w };
};
const UP = { hull: 1, guns: 1, sails: 1 };
const FLEETS: { name: string; kind: CraftKind; consorts?: CraftKind[]; up?: typeof UP; band: number; seed?: number }[] = [
  { name: 'her first boat', kind: 'first', band: 1 },
  { name: 'a cog', kind: 'cog', band: 1 },
  { name: 'two cogs', kind: 'cog', consorts: ['cog'], band: 1 },
  { name: 'a frigate', kind: 'frigate', band: 1 },
  { name: 'a galleon and two frigates', kind: 'galleon', consorts: ['frigate', 'frigate'], up: UP, band: 3, seed: 4 },
  { name: 'a galleon, three frigates and a cog', kind: 'galleon', consorts: ['frigate', 'frigate', 'frigate', 'cog'], up: { hull: 2, guns: 2, sails: 2 }, band: 3 },
];

describe('a real threat, at every strength', () => {
  for (const f of FLEETS)
    it(`${f.name}: standing still loses, a careful captain wins, and no hull is ever in another`, () => {
      const idle = fight(f, false, 70);
      expect(idle.s.h.hunt?.pirates.length ?? f.band).toBeLessThanOrEqual(f.band);
      expect(idle.s.h.won).toBe(0);
      const h = idle.s.hull();
      // It costs gold and most of her hull, never her ship; a big fleet that screens her loses ships of its own instead.
      expect(h.of - h.hits).toBeGreaterThanOrEqual(1);
      if (idle.w.all.some((t) => t.what === 'boarded' && t.her)) {
        expect(h.hits).toBeGreaterThanOrEqual(h.of / 2);
        expect(idle.s.e.gold).toBeLessThan(500);
        expect(idle.s.e.gold).toBeGreaterThanOrEqual(500 - TAKE.gold);
      } else {
        expect(f.consorts?.length ?? 0).toBeGreaterThan(1);
        expect(idle.s.h.captives.length + (idle.s.h.hunt?.pirates.filter((p) => p.tow).length ?? 0)).toBeGreaterThan(0);
      }
      expect(idle.s.deep).toMatchObject({ hulls: 0, land: 0 });
      const good = fight({ ...f, seed: f.seed ?? 2 }, true);
      expect(good.s.h.won).toBe(1);
      expect(good.s.hull().hits).toBeGreaterThan(0);
      expect(good.s.h.harpoon).toBe(true);
      expect(good.s.h.hold).toBe(0);
      expect(good.s.deep).toMatchObject({ hulls: 0, land: 0 });
    }, 150000);
  it('grows with her fleet', () => {
    expect([1, 2].map((n) => bandFor(n).length)).toEqual([1, 1]);
    expect(bandFor(2)).toEqual(['hunter']);
    expect(bandFor(5)).toEqual(['big']);
    expect(bandFor(20)).toEqual(['flagship', 'hunter', 'hunter']);
    expect(hitsOf('big', 6)).toBeGreaterThan(hitsOf('big', 1));
  });
});

describe('what comes is bigger than her', () => {
  it('at every strength, every one of them is longer and broader than the ship she sails', () => {
    for (const kind of ['first', 'cog', 'frigate', 'galleon'] as const) {
      const [long, beam] = drawnHullOf(kind);
      for (const pirate of ['hunter', 'big', 'flagship'] as const) {
        const d = hullOfKind(pirate, sizeFor(pirate, long));
        expect(d.long, `${pirate} against ${kind}`).toBeGreaterThan(long * 1.4);
        expect(d.beam, `${pirate} against ${kind}`).toBeGreaterThan(beam);
      }
    }
  });
});

describe('solid', () => {
  // Islands, a mole one column wide, and boats lying about.
  const land = (x: number, z: number): boolean => Math.hypot(x - SEA.x - 9, z - SEA.z + 14) < 5 || Math.hypot(x - SEA.x + 14, z - SEA.z + 4) < 4 || (x === SEA.x + 9 && z > SEA.z + 3 && z < SEA.z + 18);
  const others = () => [{ x: SEA.x - 4, z: SEA.z - 12, heading: 40, long: 4.2, beam: 1.6 }, { x: SEA.x + 2, z: SEA.z - 24, heading: 90, long: 6, beam: 2 }, { x: SEA.x - 9, z: SEA.z + 9, heading: 0, long: 3, beam: 1.2 }];
  it('no hull in another, nor in the land, at any tick: among islands and moored boats, against a fleet', () => {
    for (const seed of [1, 2, 3]) {
      const { s } = fight({ kind: 'galleon', consorts: ['frigate', 'cog'], up: UP, land, others, seed }, seed !== 2, 80);
      expect(s.deep, `seed ${seed}`).toMatchObject({ hulls: 0, what: '' });
      expect(s.deep.land).toBeLessThan(SOLID_TOL + 0.02);
      expect(s.h.met).toBe(1);
    }
  }, 150000);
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
  it('held, she is stopped by a boat lying between them', () => {
    let there = false;
    const s = harpoonSea({ prep: 'drag', bag: {}, others: () => (there ? [{ x: SEA.x, z: SEA.z - 5, heading: 90, long: 12, beam: 1.4 }] : []) }), w = watch(s);
    s.run(0.1);
    there = true;
    Object.assign(s.h.hunt!.pirates[0]!, { x: SEA.x, z: SEA.z - 10 });
    s.run(12, w.look, () => w.has('parted'));
    expect(w.has('parted')).toBe(true);
    expect(s.deep).toMatchObject({ hulls: 0, what: '' });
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

describe('fair', () => {
  it('a line lies on the water LANCE.sign or more before every throw, and she can sail out of it', () => {
    const s = harpoonSea({ bag: {} });
    const from = new Map<unknown, number>();
    let throws = 0;
    s.run(60, () => {
      // (She sails on, and turns out of each line.)
      playWell(s, { miss: () => true });
      for (const p of s.h.hunt?.pirates ?? [])
        for (const l of p.lances) {
          if (l.phase === 'aim' && l.line && !from.has(l.line)) from.set(l.line, s.played());
          if (l.phase === 'fly' && l.line && from.has(l.line) && l.pt === 0) {
            throws++;
            expect(s.played() - from.get(l.line)!).toBeGreaterThanOrEqual(LANCE.sign.big - 0.06);
          }
        }
    });
    expect(throws).toBeGreaterThan(1);
  });
  it('never throws from off her screen', () => {
    const s = harpoonSea({ bag: {} }), w = watch(s);
    s.run(40, () => {
      for (const p of s.h.hunt?.pirates ?? []) s.h.seen(p.id, false);
      w.look();
    });
    expect(w.has('aim')).toBe(false);
  });
  it('sailing straight away from the horn outruns them', () => {
    const { s, w } = ((): { s: HarpoonSea; w: ReturnType<typeof watch> } => {
      const s = harpoonSea({ bag: {} }), w = watch(s);
      s.run(120, () => (steerTo(s, 180), w.look()), () => s.h.met > 0 && !s.h.hunt);
      return { s, w };
    })();
    expect(w.has('horn')).toBe(true);
    expect(w.has('bite')).toBe(false);
    expect(s.h.hunt).toBeNull();
    expect(s.hull().hits).toBe(0);
  });
  it('they break off at a friendly harbour', () => {
    const s = harpoonSea({ prep: 'drag', bag: {} });
    s.run(1);
    s.her.docked = true;
    s.run(0.2);
    expect(s.h.hunt!.ending).toBe('fled');
    expect(s.h.hunt!.pirates.every((p) => p.phase === 'run')).toBe(true);
    expect(s.d.effect.set).toEqual({ x: 0, z: 0 });
  });
  it('by its clock: about one hunt a quarter hour of open sea, never in her first hour', () => {
    const met = (played: number, clock: number): number => {
      const s = harpoonSea({ prep: null, played, bag: { met: 1, clock } });
      s.run(20);
      return s.h.met;
    };
    expect(met(5000, HUNT.every[1])).toBe(2);
    expect(met(5000, HUNT.every[0] - 60)).toBe(1);
    expect(met(2000, HUNT.every[1])).toBe(1);
  });
});

describe('what they take', () => {
  it('an escort towed off lies at a lair, saved; her captor beaten, she is won back as she was', () => {
    const s = harpoonSea({ kind: 'frigate', consorts: ['cog', 'cog'], up: UP, bag: {}, seed: 1 }), w = watch(s);
    s.run(60, w.look, () => w.has('towed'));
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
  it('shot at as it tows her ship away, it casts the prize loose and turns on her', () => {
    const s = harpoonSea({ kind: 'frigate', consorts: ['cog', 'cog'], up: UP, bag: {}, seed: 1 }), w = watch(s);
    s.run(60, w.look, () => w.has('towed'));
    s.run(1, w.look);
    const p = s.h.hunt!.pirates.find((q) => q.tow)!, id = p.tow!.ship;
    for (let i = 0; i < Math.ceil(p.of * TAKE.turns) && p.tow; i++) strikeFoe(s.ctx(), p.id);
    s.run(0.2, w.look);
    expect(p.phase).toBe('chase');
    expect(p.tow).toBeNull();
    expect(w.has('freed')).toBe(true);
    expect(s.h.captives.find((c) => c.ship === id)?.free).toBe(true);
    s.run(10, w.look);
    expect(s.deep).toMatchObject({ hulls: 0, land: 0 });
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
  const held = (): HarpoonSea => {
    const s = harpoonSea({ prep: 'drag', bag: {} });
    s.run(0.5);
    return s;
  };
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
  it('a ball on the rope parts it', () => {
    const s = held(), f = foesOf(s.ctx()).find((q) => q.id.includes('-rope'))!;
    const l = s.h.hunt!.pirates[0]!.lances[0]!;
    for (let i = 0, of = l.rope!.of; i < of; i++) strikeFoe(s.ctx(), f.id);
    expect(l.phase).toBe('load');
  });
  it('the winch broken, it never throws again: it comes for her side', () => {
    const s = held(), p = s.h.hunt!.pirates[0]!, w = watch(s);
    while (!p.winch.broken) strikeFoe(s.ctx(), `${p.id}-winch`);
    s.run(30, w.look);
    expect(w.has('aim')).toBe(false);
    expect(w.has('hook')).toBe(true);
    expect(s.deep.hulls).toBe(0);
  });
  it('from the bite to alongside: about nine seconds if she lies there, twelve to sixteen if she sails hard away', () => {
    for (const f of [{ kind: 'cog' as const }, { kind: 'frigate' as const, up: UP }]) {
      const till = (sail: boolean): number => {
        const s = harpoonSea({ ...f, prep: 'near', bag: {} });
        const mine = () => s.h.hunt?.pirates.find((p) => p.lances.some((l) => l.phase === 'held'));
        s.run(60, undefined, () => !!mine());
        const p = mine()!, from = s.played();
        s.run(40, () => sail && steerTo(s, (Math.atan2(-(s.boat.x - p.x), -(s.boat.z - p.z)) * 180) / Math.PI), () => p.phase === 'hook');
        expect(p.phase).toBe('hook');
        expect(s.deep.hulls).toBe(0);
        return s.played() - from;
      };
      const idle = till(false), fought = till(true);
      expect(idle, f.kind).toBeGreaterThan(7);
      expect(idle, f.kind).toBeLessThan(11);
      expect(fought, f.kind).toBeGreaterThan(12);
      expect(fought, f.kind).toBeLessThan(17);
    }
  });
  it('boarded, they lie alongside while they carry the gold off, then make off with it', () => {
    const s = harpoonSea({ kind: 'cog', prep: 'drag', bag: {} }), w = watch(s);
    s.run(40, w.look, () => w.has('boarded'));
    const p = s.h.hunt!.pirates.find((q) => q.hook)!, from = s.played();
    expect(p.hook!.robbed).toBe(true);
    expect(s.h.holdsHer).toBe(true);
    s.run(10, undefined, () => !p.hook);
    expect(s.played() - from).toBeGreaterThan(HOOK.back - 0.3);
    expect(s.played() - from).toBeLessThan(HOOK.back + 1);
    expect(s.h.holdsHer).toBe(false);
  });
});
