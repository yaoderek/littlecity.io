// The sea's steady work (Home 38, ./jobs.rules.ts), only what would hurt: each job pays once and never again out of a save, a
// broken bag never throws, a cargo or a raider never leaves her with nothing to do, an old save is untouched.
import { describe, expect, test } from 'vitest';
import { createEmpire } from '@/empire/lights/empire';
import { contentOf } from '@/empire/lights/shared/content';
import { PAY } from '@/empire/lights/sea/pay';
import duel from '../../fighting/duel/duel.rules';
import warship from '../../fighting/foes/warship/warship.rules';
import wreckage from '../../fighting/wreckage/wreckage.rules';
import deck, { type Her } from '../met/deck/deck.rules';
import jobs from './jobs.rules';

const HOME = { x: 500, z: 500 };
const CONTENT = [deck, duel, warship, wreckage, jobs];
const COG = { id: 1, kind: 'cog', state: 'idle', startedAt: 0, yard: 'y', route: null };

function sea(saved: Record<string, unknown> = {}) {
  const base = createEmpire(3, null, 0, CONTENT).snapshot() as Record<string, unknown>;
  const e = createEmpire(3, { ...base, chapter: 5, boatRepaired: true, fire: { x: 500, z: 500, level: 1 }, ships: [COG], relit: [{ id: 'l1', x: 700, z: 500 }], ...saved }, 0, CONTENT);
  e.setWater(() => true);
  e.setLighthouses([{ n: 1, id: 'l1', x: 700, z: 500, kind: 'headland', off: { x: 696, z: 500 } }]);
  const d = contentOf(e, deck)!, j = contentOf(e, jobs)!;
  const her: Her = { x: 540, z: 500, heading: 90, kind: 'cog', helm: true, home: HOME, docked: false, wind: { x: 0, z: 1 }, dark: () => 0 };
  let play = 0;
  const run = (seconds: number): void => {
    for (let i = 0; i < seconds * 2; i++) {
      play += 0.5;
      if (i % 20 === 0) e.touched(play);
      e.tick(play * 1000, play);
      d.step(0.5, her);
    }
  };
  return { e, j, her, run };
}
const goldOf = (e: object): number => (e as { gold: number }).gold;

describe('the sea’s steady work', () => {
  test('a cargo is taken, carried, paid once; then one for home, paid once; then another is offered', () => {
    const s = sea();
    s.run(3);
    const c = s.j.cargo!;
    expect(c).toMatchObject({ aboard: false, to: { id: 'l1' }, gold: PAY.jobs.cargo[1] });
    expect(s.j.act()).toBe(false); // too far off
    Object.assign(s.her, s.j.merchant()!);
    s.run(1);
    expect(s.j.act()).toBe(true);
    Object.assign(s.her, s.j.merchant()!);
    s.run(1);
    const had = goldOf(s.e);
    expect(s.j.act()).toBe(true);
    expect(goldOf(s.e)).toBeCloseTo(had + c.gold, 0);
    // The load for home: taken by E, not paid by it.
    expect(s.j.cargo).toMatchObject({ aboard: false, to: { id: 'home' } });
    expect(s.j.act()).toBe(true);
    expect(goldOf(s.e)).toBeCloseTo(had + c.gold, 0);
    Object.assign(s.her, s.j.merchant()!);
    s.run(1);
    expect(s.j.act()).toBe(true);
    expect(s.j.cargo).toBeNull();
    expect(s.j.act()).toBe(false);
    s.run(90);
    expect(s.j.cargo).not.toBeNull();
  });

  test('a raider sunk pays its price once, not again out of a save, and another comes', () => {
    const s = sea();
    s.run(3);
    const b = s.j.bounty!;
    expect(b.gold).toBe(PAY.jobs.bounty[1]);
    const snap = s.e.snapshot() as { content: { warship: { ships: Record<string, { sunk: boolean; taken: number }> } } };
    const t = sea({ ...(snap as object), content: { ...snap.content, warship: { ships: { bounty: { ...snap.content.warship.ships.bounty!, sunk: true } } } } });
    const had = goldOf(t.e);
    t.run(1);
    expect(goldOf(t.e)).toBeGreaterThanOrEqual(had + b.gold);
    expect(t.j.bounty).toBeNull();
    const again = sea(JSON.parse(JSON.stringify(t.e.snapshot())));
    const kept = goldOf(again.e);
    again.run(2);
    expect(goldOf(again.e)).toBeLessThan(kept + b.gold / 2);
    again.run(300);
    expect(again.j.bounty).not.toBeNull();
  });

  test('a broken bag never throws; with nowhere to carry to, nothing is offered', () => {
    for (const bad of [null, 7, 'x', { cargo: 3, bounty: { x: 'a' }, nextCargo: 'soon' }, { cargo: { from: {}, to: null } }]) {
      const s = sea({ content: { jobs: bad } });
      expect(() => s.run(2)).not.toThrow();
    }
    const alone = sea({ relit: [], ships: [] });
    alone.run(5);
    expect([alone.j.cargo, alone.j.bounty]).toEqual([null, null]);
  });
});
