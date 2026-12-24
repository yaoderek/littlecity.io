// The Grey Court navy sized by test (Fighting 15). A patrol (a ship of the line and three frigates) meets:
//   - her first boat alone, which stands and fights (she is sunk) or turns and runs (she gets away);
// Her fleet against it: ../../sizing/fair.test.ts (Fighting 29).
// SIZING=<file> writes each fight there.
import { appendFileSync } from 'node:fs';
import { beforeAll, describe, expect, test } from 'vitest';
import { contentOf, loadContentRules } from '@/empire/lights/shared/content';
import { foesOf, tellHer } from '@/empire/lights/fighting/foes';
import duel from '../../duel/duel.rules';
import { fleetSea } from '../../fleet/fleet.sea';
import navy, { isNavy } from './grey-navy.rules';

const DT = 0.2;
const say = (...a: unknown[]): void => void (process.env.SIZING && appendFileSync(process.env.SIZING, a.map((x) => JSON.stringify(x)).join(' ') + '\n'));

function patrolAt(w: ReturnType<typeof fleetSea>, x: number, z: number, heading: number, taken: number[] = []): void {
  contentOf(w.e, navy)!.lay('p', {
    route: [{ x, z }, { x: x + 30, z }],
    harbour: { x: 190, z: 20 },
    water: { x: 100, z: 100, r: 140 },
    ships: [
      { kind: 'line', x, z, heading, taken: taken[0] },
      { kind: 'frigate', x: x - 8, z: z - 6, heading, taken: taken[1] },
      { kind: 'frigate', x: x - 8, z: z + 6, heading, taken: taken[2] },
      { kind: 'frigate', x: x - 12, z, heading, taken: taken[3] },
    ],
  });
}

/** Her first boat alone, at (60, 100) heading east toward a patrol 40 east of her; `run`: she turns west at once when seen. */
function lone(seed: number, run: boolean): { sunk: boolean; seconds: number } {
  const w = fleetSea({ ships: [], seed, more: [navy], dt: DT, saved: { content: { gun: { fitted: true } } } });
  patrolAt(w, 120.5, 100.5, 90);
  const ctx = w.ctx(), d = contentOf(w.e, duel)!;
  // (Headings: 0 north, 90 west, 270 east.)
  const her = { x: 75.5, z: 100.5, heading: 270, craft: { kind: 'first' as const, ship: null } };
  let seen = false;
  for (let step = 0; step < 120 / DT; step++) {
    if (d.hull().sunk || d.sinking) return { sunk: true, seconds: w.now() };
    const near = foesOf(ctx).filter((f) => isNavy(f.id)).some((f) => Math.hypot(f.x - her.x, f.z - her.z) < 32);
    seen ||= near;
    // She sails east (toward them) until seen; then runs west if `run`, else lies to and fights.
    const pace = 2.6;
    if (!seen) her.x += pace * DT;
    else if (run) {
      her.x -= pace * DT;
      her.heading = 90;
    }
    tellHer(ctx, her);
    w.run(DT);
  }
  return { sunk: d.hull().sunk || !!d.sinking, seconds: 120 };
}

beforeAll(async () => {
  await loadContentRules();
});

const SEEDS = Number(process.env.NAVY_SEEDS ?? 6);

describe('the Grey Court navy, sized', () => {
  test('her first boat alone: standing to fight she is sunk; running she gets away', () => {
    let sunkStanding = 0, sunkRunning = 0;
    for (let seed = 1; seed <= SEEDS; seed++) {
      const a = lone(seed, false), b = lone(seed, true);
      say('lone', seed, a, b);
      if (a.sunk) sunkStanding++;
      if (b.sunk) sunkRunning++;
    }
    expect(sunkStanding).toBe(SEEDS);
    expect(sunkRunning).toBeLessThanOrEqual(Math.floor(SEEDS / 3));
  }, 120_000);
});
