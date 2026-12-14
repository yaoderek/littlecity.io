// The raiders' longship (order 06a): placed by band on the open water nearest its home (waiting till the water is
// known), an armed foe the duel runs that hunts the nearest of her ships, never boards, sinks when beaten; saved.
import { beforeAll, describe, expect, test } from 'vitest';
import { createEmpire } from '@/empire/lights/empire';
import { foesOf, strikeFoe } from '@/empire/lights/fighting/foes';
import { contentOf, defineRules, loadContentRules } from '@/empire/lights/shared/content';
import type { Ctx } from '@/empire/lights/shared/context';
import { addLines, t } from '@/i18n';
import duel from '@/life/lights/fighting/duel/duel.rules';
import fleet from '@/life/lights/fighting/fleet/fleet.rules';
import gun from '@/life/lights/sea/acts/gun.rules';
import lines from './longship.lines';
import longship, { beaten, LONGSHIP, longshipId, placeLongships } from './longship.rules';

addLines(lines.byLang);

const SEA = 200;

function sea(saved: Record<string, unknown> = {}, water = true) {
  let kept: Ctx | null = null;
  const asker = defineRules({ name: 'asker', read: () => ({}), install: ({ ctx }) => ((kept = ctx), {}) });
  const content = [duel, fleet, gun, longship, asker];
  const base = createEmpire(1, null, 0, content).snapshot() as Record<string, unknown>;
  const ships = [{ id: 1, kind: 'cog', state: 'idle', startedAt: 0, yard: 'y', route: null }];
  const e = createEmpire(1, { ...base, chapter: 3, boatRepaired: true, ships, content: { gun: { fitted: true } }, ...saved }, 0, content);
  if (water) e.setWater((x, z) => x >= 0 && z >= 0 && x < SEA && z < SEA);
  e.tick(0, 0);
  let play = 0;
  return {
    e,
    l: contentOf(e, longship)!,
    f: contentOf(e, fleet)!,
    ctx: () => kept!,
    run(seconds: number) {
      for (let i = 0; i < Math.round(seconds * 10); i++) {
        play = Math.round((play + 0.1) * 10) / 10;
        e.tick(play * 1000, play);
      }
    },
  };
}

beforeAll(async () => {
  await loadContentRules();
});

describe('the longship', () => {
  test('a band placed by name: n on open water 3 apart near its home; waits for the water; once only', () => {
    const w = sea({}, false);
    placeLongships(w.ctx(), 'fort', 5, { x: 100, z: 100 }, 30);
    expect(w.l.bands.fort).toBeUndefined();
    w.e.setWater((x, z) => x >= 0 && z >= 0 && x < SEA && z < SEA);
    w.run(0.1);
    const ships = w.l.bands.fort!.ships;
    expect(ships).toHaveLength(5);
    for (const a of ships) for (const b of ships) if (a !== b) expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeGreaterThanOrEqual(LONGSHIP.apart);
    placeLongships(w.ctx(), 'fort', 9, { x: 10, z: 10 }, 30);
    expect(w.l.bands.fort!.ships).toHaveLength(5);
    const foes = foesOf(w.ctx()).filter((f) => f.id.startsWith('longship-fort-'));
    expect(foes).toHaveLength(5);
    expect(foes[0]).toMatchObject({ hits: 3, armed: { reach: 8.5 }, boards: false, moves: 'hunt' });
    expect(t('longship.name')).toBe('Longship');
  });

  test('three hits sink one; beaten when every one is sunk; saved and loaded', () => {
    const w = sea();
    w.l.lay('two', [{ x: 150.5, z: 150.5, heading: 0 }, { x: 160.5, z: 150.5, heading: 0 }], { x: 155, z: 150, r: 20 });
    const ctx = w.ctx();
    for (let i = 0; i < 3; i++) strikeFoe(ctx, longshipId('two', 0));
    expect(w.l.afloat('two')).toBe(1);
    expect(foesOf(ctx).map((f) => f.id)).not.toContain(longshipId('two', 0));
    expect(beaten(ctx, 'two')).toBe(false);
    strikeFoe(ctx, longshipId('two', 1));
    const again = sea({ content: (w.e.snapshot() as { content: unknown }).content as Record<string, unknown> });
    expect(again.l.bands.two!.ships.map((s) => [s.sunk, s.taken])).toEqual([[true, 3], [false, 1]]);
    for (let i = 0; i < 2; i++) strikeFoe(again.ctx(), longshipId('two', 1));
    expect(beaten(again.ctx(), 'two')).toBe(true);
    expect(beaten(again.ctx(), 'none')).toBe(false);
    // A broken bag never throws.
    for (const bad of [null, 7, 'x', { bands: 5 }, { bands: { a: { home: 1, ships: 'no' } } }, { waiting: { a: { x: 1 } } }])
      expect(() => sea({ content: { longship: bad, gun: { fitted: true } } })).not.toThrow();
  });

  test('it hunts the nearest of her ships at sea and fires on her; a ship moored far off is left alone', () => {
    const w = sea();
    w.f.moor(20.5, 20.5);
    w.l.lay('one', [{ x: 100.5, z: 100.5, heading: 0 }], { x: 100, z: 100, r: 40 });
    w.run(10);
    const still = w.l.bands.one!.ships[0]!;
    expect([still.x, still.z]).toEqual([100.5, 100.5]);
    w.f.lay(1, 100.5, 118.5, 90);
    // Its nearest in those 15 s (after a shot it wears off to 13 columns, so where it lies at the end is no measure).
    let nearest = Infinity;
    for (let i = 0; i < 15; i++) {
      w.run(1);
      const s = w.l.bands.one!.ships[0]!;
      nearest = Math.min(nearest, Math.hypot(s.x - 100.5, s.z - 118.5));
    }
    expect(nearest).toBeLessThan(10);
    expect(contentOf(w.e, duel)!.falls.length + contentOf(w.e, duel)!.balls.length).toBeGreaterThan(0);
  });
});
