// The Drowned Cathedral's fight (Fighting 25), by the game's own sailing and a plain good player who answers half a second late.
import { describe, expect, test } from 'vitest';
import { rand } from '@/core/rand';
import { foesOf, strikeFoe } from '@/empire/lights/fighting/foes';
import { fightSea, steerTo, type FightSea, type FightSeaOptions } from '../fight.sea';
import cathedral, { CHOIR_FIGHT, type Choir } from './cathedral.rules';
import { BELLS, DOOR, inNave, MIDDLE, NAVE, SINGERS, X0, Z0 } from './place';

type Sea = FightSea<Choir>;
const OUTSIDE = { x: DOOR.x + 12, z: DOOR.z, heading: 90 };
const sea = (o: Partial<FightSeaOptions> = {}): Sea => fightSea<Choir>(cathedral, { slot: 'cathedral', at: OUTSIDE, ...o });
const mine = (s: Sea) => foesOf(s.ctx()).filter((f) => f.id.startsWith('fight-'));

/** Toward a point, slowing where it lies inside her turning circle. */
function go(s: Sea, x: number, z: number): void {
  const b = s.boat, d = Math.hypot(x - b.x, z - b.z);
  const want = (Math.atan2(-(x - b.x), -(z - b.z)) * 180) / Math.PI, off = Math.abs(((((want - b.heading) % 360) + 540) % 360) - 180);
  steerTo(s, x, z, off > 45 && d < 9 && b.speed > 0.7 ? 0 : 1);
}
/** What a plain good player does: the order the light showed (`order`, as it was seen), sail off as they sing. */
function play(s: Sea, late = 0.5): void {
  const k = s.api.now, b = s.boat;
  // In past the spire, by its north side; first off any land by the way in.
  if (!inNave(b.x, b.z)) {
    if (b.x > X0 + 47) return go(s, X0 + 44, Z0 + 29.4);
    return go(s, X0 + 33, Z0 + 28.2);
  }
  switch (k.phase) {
    case 'ring': {
      const at = BELLS[k.order[k.rung]!]!;
      return go(s, at.x, at.z + (at.side < 0 ? 0.9 : -0.9));
    }
    case 'sign':
    case 'sing':
      if (k.phase === 'sign' && k.pt < late) return;
      go(s, NAVE.x1 + 3, NAVE.z + (b.z < NAVE.z ? -3 : 3));
      if (b.x > NAVE.x0 + 14 && Math.sin((b.heading * Math.PI) / 180) < -0.8) s.helm.throttle = 0;
      return;
    default:
      // Room to turn, bow to the east.
      if (b.x < NAVE.x0 + 9) return go(s, NAVE.x0 + 13, NAVE.z);
      if (b.x > NAVE.x1 - 4) return go(s, NAVE.x0 + 13, NAVE.z);
      s.helm.steer = 0;
      s.helm.throttle = 0;
  }
}
function shoot(s: Sea, miss: () => boolean): void {
  const b = s.boat, far = (q: { x: number; z: number }): number => Math.hypot(q.x - b.x, q.z - b.z);
  const near = mine(s).filter((f) => far(f) < 14), f = near.filter((q) => q.id.includes('boat')).sort((p, q) => far(p) - far(q))[0] ?? near.sort((p, q) => far(p) - far(q))[0];
  if (!f) return;
  const a = s.g.aim(f);
  if (!a || a.loaded > 0 || !a.gun) return;
  s.g.fireAt(miss() ? { x: f.x + 3, z: f.z + 3 } : { x: f.x, z: f.z });
}
function fight(o: Partial<FightSeaOptions>, seconds = 700) {
  const s = sea(o), seen = new Set<object>(), count: Record<string, number> = {};
  let n = 0, still = 0, stuck = 0;
  s.run(seconds, (dt) => {
    play(s);
    shoot(s, () => rand(o.seed ?? 3, 'miss', n++) < 0.25);
    for (const t of s.api.told) if (!seen.has(t)) {
      seen.add(t);
      count[t.what] = (count[t.what] ?? 0) + 1;
    }
    still = Math.abs(s.boat.speed) < 0.05 && s.helm.throttle > 0 ? still + dt : 0;
    stuck = Math.max(stuck, still);
  }, () => s.api.won || s.du.hull(s.craft).sunk);
  return { s, won: s.api.won, time: s.played(), count, stuck };
}
describe('the Drowned Cathedral', () => {
  test.each([1, 2, 3, 4, 5])('a cog and two consorts sing its three verses in a few minutes (seed %i)', (seed) => {
    const r = fight({ seed, consorts: ['cog', 'cog'] });
    expect(r.won).toBe(true);
    expect(r.time).toBeGreaterThan(150);
    expect(r.time).toBeLessThan(480);
    expect(r.count.bite ?? 0).toBeLessThanOrEqual(3);
    expect(r.stuck).toBeLessThan(3);
    expect(r.count.hushed).toBe(15);
  });

  test.each(['frigate', 'galleon'] as const)('a %s with a cog wins too', (kind) => {
    const r = fight({ seed: 2, kind, consorts: ['cog'] }, 800);
    expect(r.won).toBe(true);
    expect(r.stuck).toBeLessThan(3);
  });

  /** Lying in the nave, `off` its west end, her bow west. */
  const inside = (x: number, o: Partial<FightSeaOptions> = {}): Sea => sea({ at: { x: NAVE.x0 + x, z: NAVE.z, heading: 90 }, ...o });
  const to = (s: Sea, phase: string, most = 40): boolean => s.run(most, undefined, () => s.api.now.phase === phase);

  test('the light shows every bell in the order it asks for; each verse asks for more', () => {
    const s = inside(10);
    expect(to(s, 'ring')).toBe(true);
    const shown = s.api.told.filter((t) => t.what === 'shown').map((t) => t.bell);
    expect(shown).toEqual(s.api.now.order);
    expect(CHOIR_FIGHT.verses).toEqual([3, 4, 5]);
    expect(new Set(shown).size).toBe(3);
  });

  test('a wrong bell lain by clanks and the light shows the rest again; sailed across, it does not; what is rung stays rung', () => {
    const s = inside(10), k = s.api.now;
    to(s, 'ring');
    const at = (i: number): void => void Object.assign(s.boat, { x: BELLS[i]!.x, z: BELLS[i]!.z, speed: 0 });
    at(k.order[0]!);
    s.run(0.2);
    expect(k.rung).toBe(1);
    const wrong = BELLS.map((b) => b.i).find((i) => !k.order.includes(i))!;
    at(wrong);
    s.run(0.5);
    Object.assign(s.boat, { x: NAVE.x0 + 10, z: NAVE.z });
    s.run(0.5);
    expect(k.phase).toBe('ring');
    at(wrong);
    s.run(1.2);
    expect([k.phase, k.shows, k.rung]).toEqual(['show', 1, 1]);
    expect(s.hits()).toBe(0);
  });

  test('left waiting, the light rests on the bell that is next', () => {
    const s = inside(10);
    to(s, 'ring');
    s.run(CHOIR_FIGHT.hint + 0.5);
    expect(s.api.now.lit).toBe(s.api.now.order[0]);
  });

  test('a ghost boat is seen seconds before it can touch her, one ball sinks it, and unshot it fades', () => {
    const s = inside(10);
    to(s, 'ring');
    s.run(20, undefined, () => s.api.now.boats.length > 0);
    const came = s.played(), b = s.api.now.boats[0]!;
    expect(Math.hypot(b.x - s.boat.x, b.z - s.boat.z)).toBeGreaterThan(CHOIR_FIGHT.boats.from);
    s.run(15, undefined, () => s.hits() > 0 || s.api.now.boats.length === 0);
    // (She lies still: it may reach her, but never at once.)
    expect(s.played() - came).toBeGreaterThan(4);
    s.run(30, undefined, () => mine(s).length > 0);
    strikeFoe(s.ctx(), mine(s)[0]!.id);
    expect(s.api.told.at(-1)!.what).toBe('sunk');
    expect(mine(s)).toEqual([]);
  });

  test('their song: its sign stands two seconds, lying still near them she is drawn in, struck once and thrown clear; sailing off she is not', () => {
    const lie = (sails: boolean): { s: Sea; sign: number } => {
      const s = inside(9.5, { at: { x: NAVE.x0 + 9.5, z: NAVE.z, heading: 270 } });
      s.api.lay({ rung: true, verse: 2 });
      to(s, 'sign');
      const from = s.played();
      if (sails) s.helm.throttle = 1;
      to(s, 'sing');
      const sign = s.played() - from;
      expect(s.hits()).toBe(0);
      to(s, 'rest');
      return { s, sign };
    };
    const still = lie(false), off = lie(true);
    expect(still.sign).toBeGreaterThanOrEqual(CHOIR_FIGHT.sign - 0.1);
    expect(off.s.hits()).toBe(0);
    expect(still.s.hits()).toBe(1);
    still.s.run(3);
    expect(still.s.boat.x).toBeGreaterThan(CHOIR_FIGHT.reach + 1);
    expect(still.s.hits()).toBe(1);
  });

  test('risen, they never begin with her in their reach: the swell bears her out, wherever she lay', () => {
    for (const [x, z, heading] of [[2, 0, 90], [3, -4, 20], [3, 4, 160], [2.6, 0, 0], [6, -4.6, 90]] as const) {
      const s = sea({ at: { x: NAVE.x0 + x, z: NAVE.z + z, heading } });
      s.api.lay({ rung: true });
      expect(to(s, 'sign')).toBe(true);
      expect(s.boat.x).toBeGreaterThan(CHOIR_FIGHT.reach);
      expect(s.hits()).toBe(0);
    }
  });

  test('out of the nave the verse waits; far off they sleep, and what is sung stays sung, in a save as well', () => {
    const s = inside(12);
    s.api.lay({ verse: 1, rung: true, singers: [1, 0, 0, 0, 0] });
    to(s, 'sing');
    Object.assign(s.boat, { x: OUTSIDE.x, z: OUTSIDE.z });
    s.run(6);
    expect(s.api.now.phase).toBe('call');
    expect(mine(s)).toEqual([]);
    s.boat.x = MIDDLE.x + 75;
    s.run(5);
    expect(s.api.now.phase).toBe('asleep');
    const content = (JSON.parse(JSON.stringify(s.e.snapshot())) as { content: Record<string, unknown> }).content;
    const again = inside(12, { content });
    to(again, 'sign');
    expect(again.api.now.verse).toBe(1);
    expect(again.api.now.singers).toEqual([1, 0, 0, 0, 0]);
    expect(mine(again).length).toBe(4);
  });

  test('won, it is conquered, its light may be lit, and nothing more comes', () => {
    const s = inside(12);
    expect(s.e.placeWon('cathedral')).toBe(false);
    s.api.lay({ verse: 2, rung: true, singers: [1, 1, 0.99, 1, 1] });
    to(s, 'sign');
    strikeFoe(s.ctx(), s.api.foe(2));
    s.run(4, undefined, () => s.api.won);
    expect(s.api.won).toBe(true);
    expect(s.e.placeWon('cathedral')).toBe(true);
    s.run(12);
    expect(s.api.now.phase).toBe('won');
    expect(foesOf(s.ctx())).toEqual([]);
    expect((s.ctx().s.content.conquest as { won: string[] }).won).toContain('cathedral');
  });

  test('an old save that had won it has it at peace; a broken bag never throws', () => {
    const old = inside(12, { content: { conquest: { won: ['cathedral'] } } });
    old.run(1);
    expect(old.api.won).toBe(true);
    for (const bag of [null, 7, [], { won: 'yes', verse: 9.5, singers: ['x', -4, NaN], known: 3 }, { verse: -2, singers: { 0: 1 } }]) {
      const s = inside(12, { content: { 'cathedral-fight': bag } });
      s.run(2);
      expect(s.api.won).toBe(false);
      expect(s.api.now.singers).toEqual(SINGERS.map(() => 0));
      expect(s.api.now.verse).toBe(0);
    }
  });
});
