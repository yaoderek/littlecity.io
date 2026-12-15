// The fleet that follows her (order 11): her ships cast off with her and keep a loose line round her, hulls never
// overlapping; they fire by themselves at what is in reach, at hers first; let go near home they go home; the E
// landing; beaten ships sink and are lost (order 12); old saves and broken bags.
import { beforeAll, describe, expect, test } from 'vitest';
import { tellHer, type FoeArms, type FoeClaim, type FoeMoves } from '@/empire/lights/fighting/foes';
import { contentOf, defineRules, loadContentRules } from '@/empire/lights/shared/content';
import duel from '../duel/duel.rules';
import { GUN, own } from '@/life/lights/sea/acts/gun.rules';
import { FLEET, FLEET_FIGHT, FLEET_GUN, landed, type Landed } from './fleet.rules';
import { addLines } from '@/i18n';
import type { ShipKind } from '@/empire/lights-api';
import { directionOf, hullOf, overlapOf } from '@/empire/voyage/sailing';
import lines from './fleet.lines';
import fleet from './fleet.rules';
import { fleetSea, HOME, type FleetSea } from './fleet.sea';

addLines(lines.byLang);

beforeAll(async () => {
  await loadContentRules();
});

/** Her first boat at the helm from (x, z), sailing `heading` at `pace` columns a second (0: lying still); told each tick. */
function helm(w: FleetSea, x: number, z: number, heading: number, pace = 2): { x: number; z: number; tell: (t: number) => void; set: (h: number, p: number) => void } {
  const her = { x, z, heading, pace, last: w.now() };
  const ctx = w.ctx();
  const tell = (t: number): void => {
    const [dx, dz] = directionOf(her.heading);
    her.x += dx * her.pace * (t - her.last);
    her.z += dz * her.pace * (t - her.last);
    her.last = t;
    tellHer(ctx, { x: her.x, z: her.z, heading: her.heading, craft: { kind: 'first', ship: null } });
  };
  tell(w.now());
  return {
    get x() { return her.x; },
    get z() { return her.z; },
    tell,
    set: (h, p) => void Object.assign(her, { heading: h, pace: p }),
  };
}

const box = (s: { kind: string; x: number; z: number; heading: number }) => {
  const [long, beam] = hullOf(s.kind as ShipKind);
  return { x: s.x, z: s.z, heading: s.heading, long, beam };
};

describe('her ships follow her (order 11)', () => {
  test('moored at the home pier 3 columns apart, and with her not at the helm they stay there', () => {
    const w = fleetSea();
    const at = w.f.ships();
    expect(at.map((s) => s.ship)).toEqual(['first', 1, 2, 3]);
    for (const a of at) for (const b of at) if (a !== b) expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeGreaterThanOrEqual(FLEET.moor - 1e-9);
    w.run(5);
    expect(w.f.ships().map((s) => [s.x, s.z])).toEqual(at.map((s) => [s.x, s.z]));
    expect(at.every((s) => !s.out)).toBe(true);
    expect(w.f.leading()).toBe(false);
  });

  test('cast off: every ship of hers goes with her, a loose line FLEET.apart apart, never hull in hull, never over land', () => {
    const islet = (x: number, z: number): boolean => x >= 70 && x < 76 && z >= 112 && z < 120;
    const w = fleetSea({ land: islet });
    // She leaves the pier eastward (heading 270).
    const her = helm(w, HOME.x + 1, HOME.z - 4, 270, 1.8);
    expect(w.f.leading()).toBe(false);
    w.run(3, her.tell);
    expect(w.f.leading()).toBe(true);
    let worst = 0, far = 0;
    const was = new Map<string, number>();
    w.run(50, (t) => {
      her.tell(t);
      const at = w.f.ships();
      for (const s of at) expect(islet(Math.floor(s.x), Math.floor(s.z)), `${s.key} at ${s.x},${s.z}`).toBe(false);
      for (const a of at) for (const b of at) if (a !== b) {
        const o = overlapOf(box(a), box(b)), k = `${a.key}/${b.key}`;
        if (!was.has(k)) was.set(k, o);
        worst = Math.max(worst, o - was.get(k)!);
      }
      if (t > 30) for (const s of at) if (!s.helm) far = Math.max(far, Math.hypot(s.x - her.x, s.z - her.z));
    });
    expect(worst, 'deepest two of her hulls went into each other').toBeLessThanOrEqual(1e-9);
    const at = w.f.ships();
    expect(at.filter((s) => !s.helm).every((s) => s.out && s.following)).toBe(true);
    // Abreast and astern of her, within three hull lengths and a gap or two.
    expect(far).toBeLessThan(16);
    for (const a of at) for (const b of at) if (a !== b) expect(Math.hypot(a.x - b.x, a.z - b.z), `${a.key}/${b.key}`).toBeGreaterThan(FLEET.apart);
    // At her pace (she makes 1.8 a second; a cog's top is above it): none fell behind.
    expect(Math.max(...at.filter((s) => !s.helm).map((s) => s.x))).toBeGreaterThan(her.x - 14);
  });

  test('she lets go far out: they lie round her; back near home and let go, they go home', () => {
    const w = fleetSea();
    const her = helm(w, HOME.x + 1, HOME.z - 4, 270, 1.8);
    w.run(40, her.tell);
    // She stops and leaves the helm (told no more): far from home they lie where they are.
    her.set(270, 0);
    w.run(1, her.tell);
    w.run(10);
    const lying = w.f.ships().filter((s) => s.ship !== 'first');
    expect(w.f.leading()).toBe(false);
    expect(lying.every((s) => s.out && s.order === null)).toBe(true);
    w.run(10);
    for (const s of w.f.ships().filter((x) => x.ship !== 'first')) {
      const b = lying.find((x) => x.key === s.key)!;
      expect(Math.hypot(s.x - b.x, s.z - b.z), s.key).toBeLessThan(1.5);
    }
    // She takes the helm again: they follow her home, and let go there, they go to their berths.
    const back = helm(w, her.x, her.z, 90, 1.8);
    w.run(Math.max(1, (her.x - HOME.x - 4) / 1.8), back.tell);
    w.run(1);
    expect(w.f.ships().filter((s) => s.ship !== 'first' && s.out).every((s) => s.order?.kind === 'home')).toBe(true);
    w.run(80);
    expect(w.f.ships().filter((s) => s.ship !== 'first').every((s) => !s.out)).toBe(true);
  });

  test("(Lighthouses 08b) a won fort's jetty is a pier of hers: let go there, they moor round it and stay; she casts off from it and they come", () => {
    const w = fleetSea();
    const JETTY = { x: HOME.x + 60.5, z: HOME.z + 0.5 };
    w.f.pier(JETTY.x, JETTY.z);
    w.f.pier(JETTY.x + 1, JETTY.z);
    expect(w.f.piers).toEqual([JETTY]);
    const her = helm(w, HOME.x + 1, HOME.z - 4, 270, 1.8);
    w.run((JETTY.x - HOME.x - 1) / 1.8, her.tell);
    her.set(270, 0);
    w.run(1, her.tell);
    w.run(1);
    const cogs = () => w.f.ships().filter((s) => s.ship !== 'first');
    expect(cogs().every((s) => s.order?.kind === 'home')).toBe(true);
    w.run(60);
    for (const s of cogs()) {
      expect(s.out && s.order === null, s.key).toBe(true);
      expect(Math.hypot(s.x - JETTY.x, s.z - JETTY.z), s.key).toBeLessThan(FLEET.mooring);
      expect(Math.hypot(s.x - HOME.x, s.z - HOME.z), s.key).toBeGreaterThan(40);
    }
    const lie = cogs();
    for (const a of lie) for (const b of lie) if (a !== b) expect(overlapOf(box(a), box(b))).toBe(0);
    const moored = cogs().map((s) => [s.x, s.z]);
    w.run(20);
    expect(cogs().map((s) => [s.x, s.z])).toEqual(moored);
    expect(w.f.leading()).toBe(false);
    // Saved and loaded, they lie there still.
    const saved = w.e.snapshot() as { content: Record<string, unknown> };
    const again = fleetSea({ saved: { content: JSON.parse(JSON.stringify(saved.content)) } });
    expect(again.f.piers).toEqual([JETTY]);
    again.run(5);
    expect(again.f.ships().filter((s) => s.ship !== 'first').map((s) => [s.x, s.z])).toEqual(moored);
    // At the helm by the jetty she has not cast off; out past it, they come with her.
    const off = helm(w, JETTY.x, JETTY.z - 1, 0, 1.8);
    w.run(0.5, off.tell);
    expect(w.f.leading()).toBe(false);
    w.run(8, off.tell);
    expect(w.f.leading()).toBe(true);
    w.run(10, off.tell);
    expect(cogs().every((s) => s.out && s.order?.kind !== 'home')).toBe(true);
    expect(cogs().some((s) => Math.hypot(s.x - moored[0]![0]!, s.z - moored[0]![1]!) > 3)).toBe(true);
  });

  test('a ship in her hand is not one of the line: she steers it, and the others follow', () => {
    const w = fleetSea();
    const ctx = w.ctx();
    let x = HOME.x + 1;
    const tell = (t: number): void => tellHer(ctx, { x: (x = HOME.x + 1 + t * 1.5), z: HOME.z - 4, heading: 270, craft: { kind: 'cog', ship: 2 } });
    w.run(30, tell);
    const two = w.f.ships().find((s) => s.ship === 2)!;
    expect([two.helm, two.following]).toEqual([true, false]);
    expect(two.x).toBeCloseTo(x, 5);
    const one = w.f.ships().find((s) => s.ship === 1)!;
    expect([one.out, one.following]).toEqual([true, true]);
    expect(Math.hypot(one.x - x, one.z - (HOME.z - 4))).toBeLessThan(16);
  });
});

interface MarkBag {
  x: number;
  z: number;
  heading: number;
  taken: number;
}

/** A test foe (`mark-1`, or as named): `hits` to beat, then gone; armed as given, holding its water round where it lies. */
function mark(o: { x: number; z: number; hits?: number; armed?: FoeArms | null; moves?: FoeMoves; id?: string }) {
  return defineRules<MarkBag, MarkBag>({
    name: o.id ?? 'mark',
    read: (saved) => ({ x: o.x, z: o.z, heading: 0, taken: 0, ...((saved ?? {}) as Partial<MarkBag>) }),
    install({ ctx, bag }) {
      const hits = o.hits ?? 3;
      const claim = (): FoeClaim[] =>
        bag.taken >= hits
          ? []
          : [{ id: `${o.id ?? 'mark'}-1`, x: bag.x, z: bag.z, heading: bag.heading, hits, taken: bag.taken, afloat: true, armed: o.armed === undefined ? { reach: 8, lay: 3, wait: 6, reload: 5 } : (o.armed ?? undefined), boards: false, moves: o.moves ?? 'hold', home: { x: o.x, z: o.z, r: 30 }, speed: 1.5 }];
      ctx.claimFoes(o.id ?? 'mark', claim, () => void bag.taken++, { moved: (_id, x, z, heading) => Object.assign(bag, { x, z, heading }) });
      return { api: bag };
    },
  });
}

describe('they fire by themselves, hers first (order 11)', () => {
  test("her gun as 02a sets it: the fleet's copy is the same", () => {
    expect([FLEET_GUN.reach, FLEET_GUN.arc, FLEET_GUN.flight, FLEET_GUN.reload]).toEqual([GUN.reach, GUN.arc, GUN.flight, GUN.reload]);
    expect(FLEET_GUN.own).toBeCloseTo(own, 9);
  });

  test('a foe in reach of her line: they leave the line, close inside their reach and fire until it is beaten, then come back', () => {
    // (Armed, as a foe they go out to is: a short reach and a slow gun.)
    const m = mark({ x: 90.5, z: 98.5, hits: 6, armed: { reach: 3, lay: 3, wait: 6, reload: 60 } });
    const w = fleetSea({ ships: [{ id: 1, kind: 'cog' }, { id: 2, kind: 'cog' }], more: [m] });
    const foe = contentOf(w.e, m)!;
    const her = helm(w, HOME.x + 1, HOME.z - 4, 270, 1.2);
    let nearest = Infinity, inReach = 0, done = false;
    w.run(90, (t) => {
      done ||= w.f.told.some((x) => x.what === 'done');
      // She heaves to by it.
      if (her.x > 76) her.set(270, 0);
      her.tell(t);
      if (foe.taken < 6) for (const s of w.f.ships()) if (!s.helm) nearest = Math.min(nearest, Math.hypot(s.x - foe.x, s.z - foe.z));
      inReach = Math.max(inReach, w.f.inReach().length);
    });
    expect(foe.taken).toBe(6);
    expect(inReach).toBe(1);
    expect(nearest).toBeLessThan(FLEET_GUN.reach);
    expect(nearest).toBeGreaterThan(FLEET_GUN.reach - FLEET_FIGHT.inside - 1.5);
    expect(done).toBe(true);
    // Back in her line.
    expect(w.f.ships().filter((s) => !s.helm).every((s) => s.following && s.order === null)).toBe(true);
    for (const s of w.f.ships()) if (!s.helm) expect(Math.hypot(s.x - her.x, s.z - her.z)).toBeLessThan(16);
  });

  test("the foe she fires at is theirs first; one she hits becomes hers", () => {
    const a = mark({ id: 'a', x: 84.5, z: 92.5, hits: 40, armed: null });
    const b = mark({ id: 'b', x: 84.5, z: 106.5, hits: 40, armed: null });
    const w = fleetSea({ ships: [{ id: 1, kind: 'cog' }, { id: 2, kind: 'cog' }], more: [a, b] });
    const her = helm(w, 80.5, 99.5, 270, 0);
    w.f.mark('b-1');
    expect(w.f.target).toBe('b-1');
    w.run(25, her.tell);
    const at = (foe: string): number => w.f.falls.filter((f) => f.foe === foe).length;
    expect(at('b-1')).toBeGreaterThan(0);
    expect(at('a-1')).toBe(0);
    expect(w.f.inReach().find((r) => r.foe === 'b-1')?.hers).toBe(true);
    // She hits `a` herself (as her gun strikes a foe): `a` is hers now.
    contentOf(w.e, a)!.taken++;
    w.run(0.2, her.tell);
    expect(w.f.target).toBe('a-1');
    const before = at('a-1');
    w.run(20, her.tell);
    expect(at('a-1')).toBeGreaterThan(before);
  });

  test('a ship laid out with no order fires by herself at what comes in reach', () => {
    const m = mark({ x: 100.5, z: 100.5, hits: 50, armed: null });
    const w = fleetSea({ ships: [{ id: 1, kind: 'cog' }, { id: 2, kind: 'cog' }], more: [m] });
    expect(w.f.lay(2, 100.5, 109.5, 90)).toBe(true);
    w.run(12);
    expect(w.f.falls.length).toBeGreaterThan(0);
    expect(w.f.falls.every((f) => f.ship === 'cog-2')).toBe(true);
    expect(contentOf(w.e, m)!.taken).toBeGreaterThan(0);
  });

  test("a ship with no gun keeps out of the nearest foe's reach", () => {
    const m = mark({ x: 100.5, z: 100.5, hits: 50, armed: { reach: 8, lay: 3, wait: 6, reload: 5 } });
    const w = fleetSea({ ships: [{ id: 1, kind: 'skiff' }], more: [m] });
    w.f.lay(1, 100.5, 106.5, 0);
    w.run(20);
    const s = w.f.ships().find((x) => x.ship === 1)!;
    expect(Math.hypot(s.x - 100.5, s.z - 100.5)).toBeGreaterThan(8);
    expect(s.guns).toBe(0);
  });

  test('foes fire back at the nearest of her ships; beaten, she sinks and is lost for good; then the foe holds', () => {
    const m = mark({ x: 82.5, z: 96.5, hits: 99, armed: { reach: 12, lay: 0.5, wait: 1, reload: 1.5 } });
    const w = fleetSea({ ships: [{ id: 1, kind: 'cog' }], more: [m] });
    const her = helm(w, 70.5, 96.5, 270, 0);
    const d = contentOf(w.e, duel)!;
    let sunkAt = 0, down: { x: number; z: number } | null = null;
    w.run(150, (t) => {
      // She keeps off its reach herself (her own hull is the duel's).
      her.tell(t);
      down ??= d.told.find((x) => x.what === 'fleet-sunk' && x.sunk?.key === 'cog-1')?.sunk ?? null;
      if (!sunkAt && !w.f.ships().some((x) => x.ship === 1)) sunkAt = t;
    });
    expect(sunkAt).toBeGreaterThan(0);
    expect(down).not.toBeNull();
    expect((w.e.snapshot() as { ships: unknown[] }).ships).toEqual([]);
    // Nothing fires at her ship any more: no ball of the foe's lands where it went down for 10 s.
    let flying = 0;
    w.run(10, (t) => {
      her.tell(t);
      flying += d.balls.filter((b) => Math.hypot(b.x - down!.x, b.z - down!.z) < 3).length;
    });
    expect(flying).toBe(0);
  });
});

describe('the landing, by E (order 11)', () => {
  const shore = (x: number): boolean => x >= 120;
  test('a landing point is ashore within 3 columns of water; a beach is found by a fort inland', () => {
    const w = fleetSea({ land: shore });
    expect(w.f.canLand(121.5, 100.5)).toBe(true);
    expect(w.f.canLand(122.9, 100.5)).toBe(true);
    expect(w.f.canLand(126.5, 100.5)).toBe(false);
    expect(w.f.canLand(110.5, 100.5)).toBe(false);
    expect(w.f.beach(135.5, 100.5)).toEqual({ x: 122.5, z: 100.5 });
    expect(w.f.beach(190.5, 100.5)).toBeNull();
    // Nobody with her: nobody sent.
    expect(w.f.landAt(121.5, 100.5)).toBe(0);
  });

  test('never by a pond or a stream her ships cannot reach (06b)', () => {
    const pond = (x: number, z: number): boolean => x >= 126 && x < 129 && z >= 99 && z < 102;
    const w = fleetSea({ land: (x, z) => x >= 120 && !pond(x, z) });
    expect(w.f.canLand(124.5, 100.5)).toBe(false);
    expect(w.f.canLand(121.5, 100.5)).toBe(true);
  });

  test('the ships with her carrying squads run in and set each down once, 4 s a squad; empty, they rejoin her', () => {
    const w = fleetSea({ land: shore, squads: [{ id: 1, ship: 1 }, { id: 2, ship: 1 }, { id: 3, ship: 2 }] });
    const heard: Landed[] = [];
    landed(w.ctx(), (l) => heard.push(l));
    const her = helm(w, HOME.x + 1, HOME.z - 4, 270, 2);
    w.run(40, (t) => {
      if (her.x > 104) her.set(270, 0);
      her.tell(t);
    });
    expect(w.f.carrying()).toBe(3);
    expect(w.f.landAt(121.5, 100.5)).toBe(2);
    expect(w.f.ships().find((s) => s.ship === 1)!.order).toMatchObject({ kind: 'land', x: 121.5, z: 100.5 });
    expect(w.f.carrying()).toBe(0);
    w.run(90, her.tell);
    expect(heard.map((l) => l.squad).sort()).toEqual([1, 2, 3]);
    const [a, b] = heard.filter((l) => l.ship === 1);
    expect(b!.at - a!.at).toBeCloseTo(FLEET.setDown, 1);
    expect(heard.every((l) => l.x === 121.5 && l.z === 100.5)).toBe(true);
    const snap = w.e.snapshot() as { squads: { id: number; state: string; ship: number | null }[] };
    expect(snap.squads.map((q) => [q.id, q.state, q.ship])).toEqual([[1, 'ashore', null], [2, 'ashore', null], [3, 'ashore', null]]);
    for (const k of [1, 2] as const) {
      const s = w.f.ships().find((x) => x.ship === k)!;
      expect([s.order, s.following], `ship ${k}`).toEqual([null, true]);
      expect(shore(Math.floor(s.x))).toBe(false);
    }
  });
});

describe('saved, old saves, broken bags, lines (order 11)', () => {
  test('a save of before order 11 loads: its picked ships and clicked sail and fire orders are let go, the ships lie where they were', () => {
    const w = fleetSea();
    const old = { home: HOME, picked: ['cog-1', 'cog-2'], out: { 'cog-1': { x: 70.5, z: 100.5, heading: 90, order: { kind: 'sail', x: 90.5, z: 100.5 } }, 'cog-2': { x: 70.5, z: 106.5, heading: 90, order: { kind: 'fire', foe: 'mark-1' } } }, ashore: {}, shots: 4 };
    const saved = w.e.snapshot() as { content: Record<string, unknown> };
    const again = fleetSea({ saved: { content: { ...saved.content, fleet: old } } });
    const view = again.f.ships();
    for (const k of [1, 2]) expect(view.find((s) => s.ship === k)).toMatchObject({ out: true, order: null, following: false });
    again.run(10);
    expect(again.f.ships().find((s) => s.ship === 1)).toMatchObject({ x: 70.5, z: 100.5 });
    const bag = (again.e.snapshot() as { content: { fleet: Record<string, unknown> } }).content.fleet;
    expect(bag.picked).toBeUndefined();
    expect(bag.shots).toBe(4);
  });

  test('the bag survives a save while following: where each ship is, the one line said', () => {
    const w = fleetSea();
    const her = helm(w, HOME.x + 1, HOME.z - 4, 270, 1.8);
    w.run(20, her.tell);
    w.f.say();
    const mid = w.f.ships().filter((s) => s.out);
    expect(mid.length).toBe(3);
    const saved = w.e.snapshot() as { content: Record<string, unknown> };
    const again = fleetSea({ saved: { content: JSON.parse(JSON.stringify(saved.content)) } });
    expect(again.f.said).toBe(true);
    for (const s of mid) {
      const b = again.f.ships().find((x) => x.key === s.key)!;
      expect([b.x, b.z, b.heading]).toEqual([s.x, s.z, s.heading]);
    }
  });

  test('a broken or missing bag never throws, and reads as nothing', () => {
    const empty = { home: null, piers: [], out: {}, ashore: {}, shots: 0, said: false };
    expect(fleet.read(undefined)).toEqual(empty);
    for (const bad of [null, 7, 'fleet', [], { home: 'x', picked: 5, out: [], ashore: 3, shots: -2, said: 'yes' }, { picked: [1, 'nope', 'cog-x'], out: { 'cog-1': { x: 'a' }, zz: { x: 1, z: 1 } }, ashore: { a: {} } }])
      expect(fleet.read(bad)).toEqual(empty);
    const r = fleet.read({ picked: ['cog-1', 'cog-1', 'first'], out: { 'cog-1': { x: 3, z: 4, order: { kind: 'fire' } } }, ashore: { 2: { x: 1, z: 2 } } });
    expect(r.out['cog-1']).toEqual({ x: 3, z: 4, heading: 0, order: null });
    expect(r.ashore['2']).toEqual({ x: 1, z: 2, at: 0 });
    for (const bag of [null, 'x', { out: { 'cog-9': { x: 5, z: 5, order: { kind: 'land', x: 1, z: 1, wx: 'no' } } }, picked: ['cog-9'] }])
      expect(() => fleetSea({ saved: { content: { fleet: bag, gun: { fitted: true } } } }).run(2)).not.toThrow();
  });

  test('her lines', () => {
    expect([lines.line('fleet.follow'), lines.line('fleet.landE')]).toEqual(['Your ships follow you and fire on their own at any enemy in reach, first at the one you fire at', 'Land the squads']);
    for (const l of Object.values(lines.byLang)) expect(Object.keys(l).sort()).toEqual(['fleet.ashore', 'fleet.follow', 'fleet.landE']);
    // (Lighthouses 08c) As each squad lands, how many are ashore, in all nine languages.
    expect(lines.line('fleet.ashore', { n: 2 })).toBe('2 squads ashore');
    expect(lines.line('fleet.ashore', { n: 1 })).toBe('1 squad ashore');
    for (const l of Object.values(lines.byLang)) {
      const v = (l as Record<string, string | { other: string }>)['fleet.ashore']!;
      expect(typeof v === 'string' ? v : v.other).toContain('{n}');
    }
  });
});
