// (Sea 22) The frigate is built to fight: one on one against a galleon-class foe (the man-o'-war, ./warship.rules.ts)
// she wins most fights, and more of them than a galleon of hers does (60 seeds: the frigate all 60, the galleon 36). Her ship fights by herself (the fleet's
// rules); she lies at her first boat's helm well behind, her gun not fitted, so only the two ships fight.
import { beforeAll, describe, expect, test } from 'vitest';
import { contentOf, loadContentRules } from '@/empire/lights/shared/content';
import { foesOf, tellHer } from '@/empire/lights/fighting/foes';
import { CRAFT } from '@/empire/lights/sea/tuning';
import { drawnHullOf } from '@/empire/voyage/sailing';
import { fleetSea } from '../../fleet/fleet.sea';
import duel from '../../duel/duel.rules';
import warship, { WARSHIP } from './warship.rules';
import { FULL } from '../../../../../../tests/helpers/tier';

const LONG = 240, DT = 0.2;
/** Her pace east (columns a second) and how near the foe she sails before lying to (as ../../fleet/fleet.sizing.test.ts). */
const PACE = 1.2, SAIL_TO = 20;

function fight(seed: number, kind: 'frigate' | 'galleon'): { won: boolean; seconds: number; hurt: number } {
  const w = fleetSea({ ships: [{ id: 1, kind }], seed, more: [warship], dt: DT, saved: { content: { gun: { fitted: false } } } });
  const m = contentOf(w.e, warship)!;
  w.f.moor(10.5, 100.5);
  w.f.lay(1, 60.5, 100.5, 90);
  m.lay('foe', 80.5, 100.5 + ((seed % 5) - 2), 270, { x: 70, z: 100, r: 45 });
  const ctx = w.ctx();
  const her = { x: 48.5, z: 100.5, heading: 90, craft: { kind: 'first' as const, ship: null } };
  for (let step = 0; step < LONG / DT; step++) {
    const alive = foesOf(ctx).some((f) => f.id.startsWith('warship-'));
    const mine = w.f.ships().some((s) => s.ship === 1);
    if (!alive || !mine) return { won: !alive && mine, seconds: w.now(), hurt: contentOf(w.e, duel)!.hull({ kind, ship: 1 }).hits };
    w.f.mark('warship-foe');
    // She sails on east at a cog's pace until the foe lies within SAIL_TO of her, then lies to (her ship fights).
    const f = foesOf(ctx).find((x) => x.id.startsWith('warship-'))!;
    if (Math.hypot(f.x - her.x, f.z - her.z) > SAIL_TO) her.x += PACE * DT;
    tellHer(ctx, her);
    w.run(DT);
  }
  return { won: m.beaten('foe'), seconds: LONG, hurt: contentOf(w.e, duel)!.hull({ kind, ship: 1 }).hits };
}

function tally(kind: 'frigate' | 'galleon', seeds: number): { won: number; seconds: number; hurt: number } {
  let won = 0, seconds = 0, hurt = 0;
  for (let seed = 1; seed <= seeds; seed++) {
    const r = fight(seed, kind);
    if (r.won) won++;
    seconds += r.seconds;
    hurt += r.hurt;
  }
  return { won: won / seeds, seconds: seconds / seeds, hurt: hurt / seeds };
}

beforeAll(async () => {
  await loadContentRules();
});

const SEEDS = Number(process.env.WARSHIP_SEEDS ?? 60);

describe('the frigate against a man-o\'-war', () => {
  test('a galleon-class foe: a galleon\'s pace and hull', () => {
    expect(WARSHIP.speed).toBe(CRAFT.galleon.top);
    expect([WARSHIP.long, WARSHIP.beam]).toEqual(drawnHullOf('galleon'));
  });
  test.runIf(FULL)(`a frigate beats it one on one most of the time, and more often than a galleon (${SEEDS} seeds)`, () => {
    const frigate = tally('frigate', SEEDS), galleon = tally('galleon', SEEDS);
    expect(frigate.won).toBeGreaterThan(0.8);
    expect(frigate.won).toBeGreaterThan(galleon.won);
  }, 120_000);
});
