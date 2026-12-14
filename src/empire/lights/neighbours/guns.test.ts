// A gun of hers fired near a town cools her (Neighbours 02b): the ship's gun by her hand and at a foe, the fleet's
// ships firing by themselves, each once a shot from where it was fired; a shot far off nothing; a foe's shot nothing.
import { beforeAll, describe, expect, test } from 'vitest';
import type { Town } from '../../lights-api';
import { createEmpire } from '../empire';
import type { FoeClaim } from '../fighting/foes';
import { contentOf, defineRules, loadContentRules } from '../shared/content';
import duel from '@/life/lights/fighting/duel/duel.rules';
import { fleetSea } from '@/life/lights/fighting/fleet/fleet.sea';
import gun from '@/life/lights/sea/acts/gun.rules';
import { STANDING } from '../tuning';
import { gunFiredBy } from './guns';
import { neighboursOf } from './rules';

const HER = { x: 100.5, z: 100.5 };
const place = (id: string, x: number, z: number): Town => ({ id, name: id, x, z, landmass: 1, seed: 5, makes: 'wool', wants: 'apples' });
/** A met town 4 columns behind her (in reach of her gun, and of a foe's 6 off her other side), and a met one 60 off. */
const TOWNS = [place('near', HER.x - 4, HER.z), place('off', HER.x + 60, HER.z)];

/** A foe `mark-1` lying `x`, `z`, armed (a sloop's gun) or not. */
function mark(x: number, z: number, armed: boolean) {
  return defineRules<{ taken: number }, null>({
    name: 'mark',
    read: () => ({ taken: 0 }),
    install({ ctx, bag }) {
      const claim = (): FoeClaim[] => [{ id: 'mark-1', x, z, heading: 0, hits: 99, taken: bag.taken, afloat: true, ...(armed ? { armed: { reach: 10, lay: 0.5, wait: 1, reload: 2 } } : {}), boards: false, moves: 'hold', home: null, speed: 0 }];
      ctx.claimFoes('mark', claim, () => void bag.taken++);
      return { api: null };
    },
  });
}

/** Her boat at the helm at HER, bow north, the long gun fitted; the two towns placed and met. */
function sea(foe: ReturnType<typeof mark>) {
  const content = [duel, gun, foe];
  const base = createEmpire(1, null, 0, content).snapshot() as Record<string, unknown>;
  const e = createEmpire(1, { ...base, chapter: 3, boatRepaired: true, gold: 400, content: { gun: { fitted: true } } }, 0, content);
  e.setWater(() => true);
  e.setTowns(TOWNS);
  for (const t of TOWNS) e.meet(t.id);
  const g = contentOf(e, gun)!, d = contentOf(e, duel)!;
  const her = { ...HER, heading: 0, craft: { kind: 'first' as const, ship: null } };
  let play = 0;
  e.tick(0, 0);
  g.her(her);
  const run = (seconds: number, each?: () => void): void => {
    for (let i = 0; i < Math.round(seconds * 10); i++) {
      play = Math.round((play + 0.1) * 10) / 10;
      g.her(her);
      e.tick(play * 1000, play);
      each?.();
    }
  };
  const standing = (id: string) => e.towns().find((t) => t.id === id)!.standing;
  return { e, g, d, run, standing };
}

describe('a gun of hers fired near a town', () => {
  beforeAll(async () => {
    await loadContentRules();
  });

  test('her own gun by her hand: the town in reach of where it fires from -10, once a shot; the town far off nothing', () => {
    const s = sea(mark(HER.x + 40, HER.z, false));
    expect(s.standing('near')).toBe(STANDING.start);
    expect(s.g.fireAt({ x: HER.x + 8, z: HER.z })).toBe(true);
    expect(s.standing('near')).toBe(STANDING.start + STANDING.gun);
    expect(s.standing('off')).toBe(STANDING.start);
    // (Loading again: no shot, nothing more.)
    expect(s.g.fireAt({ x: HER.x + 8, z: HER.z })).toBe(false);
    expect(s.standing('near')).toBe(STANDING.start + STANDING.gun);
  });

  test('her own gun at a foe (the act): -10 a shot', () => {
    const s = sea(mark(HER.x + 8, HER.z, false));
    s.run(0.2);
    expect(s.g.state('mark-1')).toBe('fire');
    expect(s.g.fire('mark-1')).toBe(true);
    expect(s.standing('near')).toBe(STANDING.start + STANDING.gun);
    expect(s.standing('off')).toBe(STANDING.start);
  });

  test("a foe's shot at her, in the town's reach, nothing", () => {
    const s = sea(mark(HER.x + 6, HER.z, true));
    let fired = 0;
    s.run(6, () => (fired = Math.max(fired, s.d.balls.length + s.d.falls.length)));
    expect(fired).toBeGreaterThan(0);
    expect(s.standing('near')).toBe(STANDING.start);
  });

  test('the empire answers the same as the rules; a fake empire is passed over; NaN nothing', () => {
    const s = sea(mark(HER.x + 40, HER.z, false));
    expect(neighboursOf(s.e).gunFired(HER.x, HER.z)).toEqual(['near']);
    gunFiredBy(s.e, HER.x, HER.z);
    expect(s.standing('near')).toBe(STANDING.start + 2 * STANDING.gun);
    gunFiredBy({}, HER.x, HER.z); // (a fake empire without it: passed over)
    expect(neighboursOf(s.e).gunFired(Number.NaN, HER.z)).toEqual([]);
  });

  test("the fleet's ship firing by herself: the town in reach of her -10 at her first shot, the far one nothing", () => {
    const w = fleetSea({ ships: [{ id: 1, kind: 'cog' }, { id: 2, kind: 'cog' }], more: [mark(100.5, 100.5, false)] });
    expect(w.f.lay(2, 100.5, 109.5, 90)).toBe(true);
    w.e.setTowns([place('near', 100.5, 115.5), place('off', 160.5, 109.5)]);
    w.e.meet('near');
    w.e.meet('off');
    const standing = (id: string) => w.e.towns().find((t) => t.id === id)!.standing;
    let at: number | null = null;
    w.run(12, () => {
      if (at === null && w.f.balls.length > 0) at = standing('near');
    });
    expect(at).toBe(STANDING.start + STANDING.gun);
    expect(standing('off')).toBe(STANDING.start);
  });
});
