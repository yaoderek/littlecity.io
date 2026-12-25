// (Fighting 32) A fight goes on whoever is at the helm: patrols, the serpent, the kraken and the Colossus, her helm let go in
// the middle of it for half a minute, or her ship moored; then she takes the helm again in the same fight.
import { beforeAll, describe, expect, test } from 'vitest';
import { foesOf } from '@/empire/lights/fighting/foes';
import { loadContentRules } from '@/empire/lights/shared/content';
import { captainSea, newMind, sail } from '../sizing/captain.sea';
import { FIGHTS, HERS, type FightId, type HersId } from '../sizing/fights';
import { PLACE } from '../wonder-fights/colossus/place';
import { goesOn, type GoesOn } from './goes-on.sea';

beforeAll(async () => {
  await loadContentRules();
});
const M = PLACE.middle;
type Boss = 'serpent' | 'kraken' | 'colossus';
/** The foe's hits so far, never less than before while its fight stands. */
const taken: Record<Boss, (s: GoesOn) => number> = {
  serpent: (s) => s.serpent.now?.taken ?? (s.serpent.won ? 999 : -1),
  kraken: (s) => s.kraken.now?.head.taken ?? (s.kraken.won ? 999 : -1),
  colossus: (s) => (s.colossus!.won ? 999 : s.colossus!.now.phase === 'asleep' ? -1 : Object.values(s.colossus!.now.chains).reduce((a, b) => a + b, 0)),
};
function begun(boss: Boss, seed = 3): GoesOn {
  const kinds = ['frigate', 'cog', 'cog'] as const;
  const s = boss === 'colossus' ? goesOn({ kinds, seed, slot: 'colossus', at: { x: M.x + 2, z: M.z - 26, heading: 180 } }) : goesOn({ kinds, seed, deal: boss, at: boss === 'serpent' ? { x: 400, z: 784, heading: 0 } : { x: 700, z: 354, heading: 0 } });
  s.run(8, () => (s.helm.throttle = 1));
  return s;
}

describe('a fight goes on without her at the helm', () => {
  test.each(['serpent', 'kraken', 'colossus'] as const)('the %s: 30 seconds away, everything moves, both sides are hit, nothing starts again', (boss) => {
    const s = begun(boss), at0 = s.fl.ships().map((q) => ({ ...q })), hits0 = taken[boss](s);
    s.leave();
    let last = hits0, hurt = s.hits().reduce((a, b) => a + b, 0);
    s.run(30, () => {
      const now = taken[boss](s);
      expect(now).toBeGreaterThanOrEqual(last);
      last = now;
      // (No mending meanwhile.)
      const h = s.hits().reduce((a, b) => a + b, 0);
      expect(h).toBeGreaterThanOrEqual(hurt);
      hurt = h;
    });
    expect(s.atHelm()).toBe(false);
    expect(last).toBeGreaterThan(hits0);
    expect(s.fl.lead).toBe(9);
    for (const q of s.fl.ships()) {
      const p = at0.find((o) => o.ship === q.ship)!;
      if (q.ship !== null && q.out && p.out) expect(Math.hypot(q.x - p.x, q.z - p.z)).toBeGreaterThan(1);
    }
    // Her helm again: the same fight, from where her crew has her.
    const was = s.fl.where(9)!;
    s.take();
    s.run(0.5);
    expect(s.atHelm()).toBe(true);
    expect(taken[boss](s)).toBeGreaterThanOrEqual(last);
    expect(Math.hypot(s.boat.x - was.x, s.boat.z - was.z)).toBeLessThan(4);
  });

  test.each(['serpent', 'kraken', 'colossus'] as const)('the %s hurts her ships too, and is beaten by them: a middling hand’s fight', (boss) => {
    let hurt = 0;
    for (const seed of [3, 5]) {
      const s = begun(boss, seed);
      s.leave();
      s.run(400, undefined, () => taken[boss](s) === 999 || s.left() === 0);
      expect(taken[boss](s)).toBe(999);
      expect(s.left()).toBeGreaterThanOrEqual(1);
      hurt += s.hits().reduce((a, b) => a + b, 0);
    }
    expect(hurt).toBeGreaterThan(0);
  }, 60_000);

  test.each(['serpent', 'kraken', 'colossus'] as const)('the %s: her ship moored, the others fight on', (boss) => {
    const s = begun(boss), hits0 = taken[boss](s);
    s.tie();
    let last = hits0;
    s.run(30, () => {
      const now = taken[boss](s);
      expect(now).toBeGreaterThanOrEqual(last);
      last = now;
    });
    expect(last).toBeGreaterThan(hits0);
    const f = s.fl.ships().find((q) => q.ship === 9)!;
    expect(f.lies).toMatch(/moored|home/);
    expect(s.fl.lead).not.toBe(9);
  });

  const patrols: [FightId, HersId][] = [['sloop', 'boat'], ['pair', 'frigate'], ['court', 'three']];
  const cases: [FightId, HersId, 'left' | 'moored'][] = [...patrols.map(([f, h]): [FightId, HersId, 'left'] => [f, h, 'left']), ['pair', 'frigate', 'moored'], ['court', 'three', 'moored']];
  test.each(cases)('%s against %s, her helm %s', (f, h, how) => {
    const def = FIGHTS[f], s = captainSea(def, HERS[h], 3), m = newMind(3);
    const foes = () => foesOf(s.ctx).filter((q) => def.left(s.e, s.ctx).includes(q.id));
    const hits = (): number => foesOf(s.ctx).reduce((a, q) => a + q.taken, 0);
    const mine = (): number => s.fl.ships().reduce((a, q) => a + s.du.hull({ kind: q.kind, ship: q.ship === 'first' ? null : q.ship } as never).hits, 0);
    for (let i = 0; i < 5000 && !hits(); i++) s.steps(() => sail(s, 'plain', m, foes()));
    const at0 = new Map(foesOf(s.ctx).map((q) => [q.id, { x: q.x, z: q.z }])), hits0 = hits(), mine0 = mine();
    if (how === 'moored') {
      s.leave();
      const ship = s.craft().ship ?? 'first';
      s.fl.pier(s.boat.x, s.boat.z);
      s.fl.tie(ship, s.boat.x, s.boat.z, s.boat.heading);
    } else s.leave();
    const t0 = s.played();
    let given = hits0, got = mine0, far = 0;
    while (s.played() - t0 < 30) {
      s.steps(() => {});
      given = Math.max(given, hits());
      got = Math.max(got, mine());
      for (const q of foesOf(s.ctx)) {
        const p = at0.get(q.id);
        if (p) far = Math.max(far, Math.hypot(q.x - p.x, q.z - p.z));
      }
    }
    expect(given).toBeGreaterThan(hits0);
    expect(got).toBeGreaterThan(mine0);
    expect(far).toBeGreaterThan(2);
  }, 60_000);
});
