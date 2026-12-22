// The Floating Isles' fight (Fighting 25), by the game's own sailing and a plain good player who answers half a second late.
import { describe, expect, test } from 'vitest';
import { rand } from '@/core/rand';
import { foesOf, strikeFoe } from '@/empire/lights/fighting/foes';
import { hullFrom, sailOn } from '../../serpent/dodge';
import { fightSea, steerTo, type FightSea, type FightSeaOptions } from '../fight.sea';
import isles, { ISLE_FIGHT, offEnd, type Isles } from './floating-isles.rules';
import { HUNG, MIDDLE, RING } from './place';

type Sea = FightSea<Isles>;
const sea = (o: Partial<FightSeaOptions> = {}): Sea => fightSea<Isles>(isles, { slot: 'floating-isles', at: { x: MIDDLE.x - 12, z: MIDDLE.z - 38, heading: 180 }, ...o });
const clean = (s: Sea): void => void (s.helm.steer = s.helm.throttle = 0);

/** The plain order that keeps her clear of the bombs drawn, tried as anyone sees it. */
function dodge(s: Sea): void {
  const k = s.api.now, b = s.boat, kind = s.craft.kind;
  let best = [0, 1], worst = Infinity;
  for (const [steer, sail] of [[0, 1], [1, 1], [-1, 1], [0, -1], [0.5, 1], [-0.5, 1]] as const) {
    const q = { x: b.x, z: b.z, heading: b.heading, v: b.speed };
    let n = 0;
    for (let t = k.pt; t < k.ends + 0.2; t += 0.1) {
      sailOn(q, kind, { steer, sail }, 0.1);
      for (const d of k.drops) if (!d.fell && Math.abs(t - d.at) < 0.16) n += Math.max(0, d.r + 0.7 - hullFrom(kind, q.x, q.z, q.heading, d.x, d.z));
      for (const h of HUNG) n += Math.max(0, 3.4 - Math.hypot(q.x - h.x, q.z - h.z)) * 0.1;
    }
    if (n < worst - 1e-6) [best, worst] = [[steer, sail], n];
  }
  [s.helm.steer, s.helm.throttle] = best as [number, number];
}
function play(s: Sea, late = 0.5): void {
  const k = s.api.now, b = s.boat;
  const wave = k.waves[0], falls = k.phase === 'creak' || (k.phase === 'crash' && !wave) ? HUNG[k.falling!]! : null;
  const from = wave && wave.r < Math.hypot(b.x - wave.x, b.z - wave.z) + 1 ? wave : falls;
  if (from && (wave || k.pt > late)) {
    const h = (b.heading * Math.PI) / 180, ux = b.x - from.x, uz = b.z - from.z, out = -Math.sin(h) * ux - Math.cos(h) * uz >= 0 ? 1 : -1;
    steerTo(s, b.x + ux * out * 5, b.z + uz * out * 5, offEnd(from.x, from.z, b.x, b.z, b.heading) > 20 ? 1 : 0);
  } else if (k.phase === 'raid' && k.pt > late) dodge(s);
  else {
    // To the nearest chain that stands, and round it.
    const up = RING.filter((h) => k.chains[h.i]! < 1).sort((p, q) => Math.hypot(p.x - b.x, p.z - b.z) - Math.hypot(q.x - b.x, q.z - b.z))[0];
    if (!up) return clean(s);
    const a = Math.atan2(b.x - up.x, b.z - up.z) + 0.5;
    steerTo(s, up.x + Math.sin(a) * 9, up.z + Math.cos(a) * 9);
  }
}
function shoot(s: Sea, miss: () => boolean): void {
  const b = s.boat, foes = foesOf(s.ctx()).filter((f) => f.id.startsWith('fight-') && Math.hypot(f.x - b.x, f.z - b.z) < 14);
  const f = foes.find((q) => q.id.includes('glider')) ?? foes.sort((p, q) => Math.hypot(p.x - b.x, p.z - b.z) - Math.hypot(q.x - b.x, q.z - b.z))[0];
  if (!f) return;
  const a = s.g.aim(f);
  if (!a || a.loaded > 0 || !a.gun) return;
  s.g.fireAt(miss() ? { x: f.x + 3, z: f.z + 3 } : { x: f.x, z: f.z });
}
function fight(o: Partial<FightSeaOptions>, seconds = 600) {
  const s = sea(o), seen = new Set<object>(), count: Record<string, number> = {};
  let n = 0, still = 0, stuck = 0;
  s.run(seconds, (dt) => {
    play(s);
    shoot(s, () => rand(o.seed ?? 3, 'miss', n++) < 0.25);
    for (const t of s.api.told) if (!seen.has(t)) {
      seen.add(t);
      const w = t.what === 'bite' && !t.helm ? 'bite-fleet' : t.what;
      count[w] = (count[w] ?? 0) + 1;
    }
    still = Math.abs(s.boat.speed) < 0.05 && s.helm.throttle > 0 ? still + dt : 0;
    stuck = Math.max(stuck, still);
  }, () => s.api.won || s.du.hull(s.craft).sunk);
  return { s, won: s.api.won, time: s.played(), count, stuck };
}

describe('the Floating Isles', () => {
  test.each([1, 2, 3, 4, 5])('a cog and two consorts bring down three in a few minutes (seed %i)', (seed) => {
    const r = fight({ seed, consorts: ['cog', 'cog'] });
    expect(r.won).toBe(true);
    expect(r.time).toBeGreaterThan(150);
    expect(r.time).toBeLessThan(480);
    // (Answered half a second late, hardly a bomb finds her; she is never held fast.)
    expect(r.count.bite ?? 0).toBeLessThanOrEqual(3);
    expect(r.stuck).toBeLessThan(3);
    expect(r.count.crash).toBe(ISLE_FIGHT.need);
    expect(r.count.shot ?? 0).toBeGreaterThan(0);
  });

  test.each(['frigate', 'galleon'] as const)('a %s with a cog wins too', (kind) => {
    const r = fight({ seed: 2, kind, consorts: ['cog'] }, 700);
    expect(r.won).toBe(true);
    expect(r.stuck).toBeLessThan(3);
  });

  test('every bomb is drawn on the water 1.6 seconds and more before it falls, to a ship lying still as well; both raids come', () => {
    const s = sea({ seed: 7, consorts: ['cog', 'cog'], at: { x: MIDDLE.x - 12, z: MIDDLE.z - 30, heading: 180 } });
    const came = new Set<string>(), first = new Map<object, number>(), fell = new Set<object>();
    let bites = 0;
    s.run(110, () => {
      const k = s.api.now;
      bites = Math.max(bites, s.api.told.filter((t) => t.what === 'bite' && t.helm).length);
      if (k.phase !== 'raid') return;
      came.add(k.raid!);
      for (const d of k.drops) {
        if (!first.has(d)) first.set(d, k.pt);
        if (!d.fell || fell.has(d)) continue;
        fell.add(d);
        expect(k.pt - first.get(d)!).toBeGreaterThan(1.6);
        expect(Math.abs(k.pt - d.at)).toBeLessThan(0.11);
      }
    }, () => s.du.hull(s.craft).sunk);
    expect([...came].sort()).toEqual(['ring', 'row']);
    expect(fell.size).toBeGreaterThan(20);
    // (Lying still is no answer.)
    expect(bites).toBeGreaterThan(0);
  });

  test('the wave of a fallen isle met bow on harms nobody; broadside it strikes her and carries her off', () => {
    const h = RING[0]!;
    const lie = (heading: number): Sea => {
      const s = sea({ at: { x: h.x, z: h.z - 13, heading } });
      s.api.lay({ 0: 0.999 });
      s.run(0.5);
      strikeFoe(s.ctx(), s.api.foe(0));
      expect(s.api.now.falling).toBe(0);
      s.run(14, undefined, () => s.api.told.some((t) => t.what === 'rode' || t.what === 'bite'));
      s.run(1);
      return s;
    };
    const bow = lie(180), side = lie(90);
    expect(bow.api.now.down).toEqual([0]);
    expect(bow.hits()).toBe(0);
    expect(side.hits()).toBeGreaterThan(0);
    expect(side.boat.z).toBeLessThan(h.z - 14);
  });

  test('a glider is a foe only while it flies low, one ball brings it down, and the next raid is longer in coming', () => {
    const s = sea();
    const low = (): string[] => foesOf(s.ctx()).map((f) => f.id).filter((id) => id.includes('glider'));
    s.run(30, () => {
      if (s.api.now.phase !== 'low') expect(low()).toEqual([]);
    }, () => low().length > 0);
    expect(s.api.now.phase).toBe('low');
    const n = low().length;
    strikeFoe(s.ctx(), low()[0]!);
    expect(low().length).toBe(n - 1);
    expect(s.api.told.at(-1)!.what).toBe('shot');
    s.run(20, undefined, () => s.api.now.phase === 'watch');
    s.run(ISLE_FIGHT.watch[0] + ISLE_FIGHT.calm - 0.3);
    expect(s.api.now.phase).toBe('watch');
  });

  test('no ship is held in a fallen isle: its rock turns her aside', () => {
    const h = RING[0]!;
    for (const [dx, dz] of [[0, 3.4], [3.2, 1.5], [-4, 0]] as const) {
      const s = sea({ at: { x: h.x + dx, z: h.z + dz, heading: 90 } });
      s.api.lay({ 0: 1 });
      s.run(6);
      expect(Math.hypot(s.boat.x - h.x, s.boat.z - h.z)).toBeGreaterThan(5);
    }
  });

  test('sailed away from, they sleep, and what she brought down stays down', () => {
    const s = sea({ consorts: ['cog'] });
    s.run(2);
    expect(s.api.now.phase).not.toBe('asleep');
    s.api.lay({ 1: 1, 3: 0.5 });
    s.boat.z = MIDDLE.z - 75;
    s.run(5);
    expect(s.api.now.phase).toBe('asleep');
    expect(foesOf(s.ctx()).filter((f) => f.id.startsWith('fight-'))).toEqual([]);
    const content = (JSON.parse(JSON.stringify(s.e.snapshot())) as { content: Record<string, unknown> }).content;
    const again = sea({ content });
    expect(again.api.now.chains).toEqual([0, 1, 0, 0.5, 0]);
    expect(again.api.now.down).toEqual([1]);
    again.run(2);
    expect(again.api.now.phase).not.toBe('asleep');
  });

  test('left in the middle of a fall, the isle is down when she comes back', () => {
    const s = sea();
    s.api.lay({ 0: 0.999 });
    s.run(1);
    strikeFoe(s.ctx(), s.api.foe(0));
    s.boat.z = MIDDLE.z - 75;
    s.run(12);
    expect(s.api.now.phase).toBe('asleep');
    expect(s.api.now.down).toEqual([0]);
    expect(s.api.now.falling).toBe(null);
  });

  test('won, they are conquered and rise again; before, their guns of blocks are quiet', () => {
    const s = sea({ consorts: ['cog'] });
    s.run(3);
    expect(foesOf(s.ctx()).every((f) => f.id.startsWith('fight-'))).toBe(true);
    expect(s.e.placeWon('floating-isles')).toBe(false);
    s.api.lay({ 1: 1, 2: 1, 0: 0.999 });
    strikeFoe(s.ctx(), s.api.foe(0));
    s.run(30, undefined, () => s.api.won);
    expect(s.api.won).toBe(true);
    expect(s.e.placeWon('floating-isles')).toBe(true);
    s.run(9);
    expect(s.api.now.phase).toBe('won');
    expect(s.api.now.down).toEqual([]);
    expect((s.ctx().s.content.conquest as { won: string[] }).won).toContain('floating-isles');
    expect(foesOf(s.ctx())).toEqual([]);
  });

  test('an old save that had conquered them has them free; a broken bag never throws', () => {
    const old = sea({ content: { conquest: { won: ['floating-isles'] } } });
    old.run(1);
    expect(old.api.won).toBe(true);
    for (const bag of [null, 7, [], { won: 'yes', chains: ['x', -4, NaN], known: 3 }, { chains: { 0: 1 } }]) {
      const s = sea({ content: { 'floating-isles-fight': bag } });
      s.run(1);
      expect(s.api.won).toBe(false);
      expect(s.api.now.chains).toEqual([0, 0, 0, 0, 0]);
    }
  });
});
