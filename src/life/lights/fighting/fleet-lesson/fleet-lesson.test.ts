// What the fleet lesson must never do (Home 34): cost her a ship, pay twice, leave her stuck, or begin in an old save whose fleet has fought.
import { expect, test } from 'vitest';
import { contentOf } from '@/empire/lights/shared/content';
import { strikeFoe, tellHer } from '@/empire/lights/fighting/foes';
import duel from '../duel/duel.rules';
import { fleetSea } from '../fleet/fleet.sea';
import longship from '../foes/longship/longship.rules';
import lesson, { LESSON_FOE, SEA } from './fleet-lesson.rules';

const COGS = [{ id: 1, kind: 'cog' }];

/** Her boat at the helm off home, a cog by her, the mission begun and the longship laid. */
function begun(steer: () => 'first' | 'cog-1' = () => 'first') {
  const s = fleetSea({ ships: COGS, more: [longship, lesson] });
  const l = contentOf(s.e, lesson)!, d = contentOf(s.e, duel)!;
  s.run(0.2);
  if (l.joining !== null) l.join();
  s.run(6);
  expect(l.start()).not.toBeNull();
  const at = { x: 60, z: 100, on: true };
  const step = (secs: number): void =>
    s.run(secs, () => {
      if (!at.on) return;
      const key = steer(), v = s.f.ships().find((x) => x.key === key)!;
      const p = key === 'first' ? at : v;
      tellHer(s.ctx(), { x: p.x, z: p.z, heading: 90, craft: key === 'first' ? { kind: 'first', ship: null } : { kind: 'cog', ship: 1 } });
    });
  step(2);
  return { ...s, l, d, at, step };
}

test('the ship she steers is out of the fight, never sunk; the helm passes on, and she is mended at home', () => {
  let key: 'first' | 'cog-1' = 'first';
  const g = begun(() => key);
  expect(g.l.phase).toBe('target');
  expect(g.f.focus(LESSON_FOE)).toBe(true);
  for (let i = 0; i < 200 && !g.l.out; i++) {
    g.step(0.5);
  }
  if (!g.l.out) return expect(g.l.phase).toBe('won');
  expect(g.d.sinking).toBeNull();
  expect(g.d.hull({ kind: 'first', ship: null }).sunk).toBe(false);
  key = 'cog-1';
  g.l.passed();
  g.step(2);
  // (Not mended where she lies: she goes home first.)
  expect(g.l.limping).toBe('first');
  g.step(SEA.limps + 5);
  expect(g.d.hull({ kind: 'first', ship: null })).toMatchObject({ hits: 0, sunk: false });
  expect(g.l.limping).toBeNull();
  expect(g.f.ships().map((s) => s.key)).toEqual(['first', 'cog-1']);
});

test('sunk early it is won, once: never offered again, nor after a load', () => {
  const g = begun();
  for (let i = 0; i < SEA.hits; i++) strikeFoe(g.ctx(), LESSON_FOE);
  g.step(1);
  expect(g.l.state).toBe('done');
  g.step(10);
  expect(g.l.ready).toBe(false);
  expect(g.l.start()).toBeNull();
  const again = fleetSea({ ships: COGS, more: [longship, lesson], saved: g.e.snapshot() as unknown as Record<string, unknown> });
  expect(contentOf(again.e, lesson)!.state).toBe('done');
});

test.each(['helm left', 'sailed off'])('%s: it fires no more and can be begun again', (how) => {
  const g = begun();
  if (how === 'helm left') g.at.on = false;
  else g.at.x += 2 * SEA.far;
  g.step(3);
  expect(g.l.phase).toBeNull();
  expect(g.l.ready).toBe(true);
  g.step(30);
  expect(g.d.rings()).toEqual([]);
  expect(g.l.start()).not.toBeNull();
});

test('a save from before it: a fleet that has fought never sees it, a new one may', () => {
  const at = (fleet: object) => contentOf(fleetSea({ ships: COGS, more: [longship, lesson], saved: { content: { gun: { fitted: true }, fleet } } }).e, lesson)!.state;
  expect(at({ shots: 12 })).toBe('done');
  expect(at({ shots: 0 })).toBe('wanted');
});
