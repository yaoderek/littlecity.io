// The Grey Court navy sized by test (Fighting 15). A patrol (a ship of the line and three frigates) meets:
//   - her first boat alone, which stands and fights (she is sunk) or turns and runs (she gets away);
//   - her fleet of three upgraded ships (a galleon and two frigates, Hull 2 and Guns 2 each), her at the helm of the
//     first boat behind them marking the nearest of its ships: in one sortie (till a ship of hers is down to a third
//     of her hull, when she breaks off) her ships drive off or sink a frigate or two but not the whole patrol;
//     fought on regardless, the patrol wins as often as not: it takes more than one fight.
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

interface Sortie {
  frigatesOut: number;
  sunk: number;
  lineHits: number;
  lost: number;
  seconds: number;
  dealt: number;
}

/** Her fleet against a fresh patrol: `whole`: fought to the end; else she breaks off when one of hers is at a third. */
function fleetFight(seed: number, whole: boolean, taken: number[] = []): Sortie {
  const ships = [{ id: 1, kind: 'galleon' }, { id: 2, kind: 'frigate' }, { id: 3, kind: 'frigate' }];
  const up = { 'ship-1': { hull: 2, guns: 2, sails: 1 }, 'ship-2': { hull: 2, guns: 2, sails: 1 }, 'ship-3': { hull: 2, guns: 2, sails: 1 } };
  const w = fleetSea({ ships, seed, more: [navy], dt: DT, saved: { content: { gun: { fitted: true } }, sea: { up } } as never });
  w.f.moor(10.5, 100.5);
  ships.forEach((s, i) => w.f.lay(s.id, 70.5, 92.5 + i * 8, 270));
  patrolAt(w, 120.5, 100.5, 90, taken);
  const ctx = w.ctx(), d = contentOf(w.e, duel)!, n = contentOf(w.e, navy)!;
  const her = { x: 58.5, z: 100.5, heading: 270, craft: { kind: 'first' as const, ship: null } };
  const before = n.ships().reduce((a, s) => a + s.taken, 0);
  let end = 120;
  for (let step = 0; step < 120 / DT; step++) {
    const mine = w.f.ships().filter((s) => s.ship !== 'first');
    const theirs = n.ships().filter((s) => !s.sunk && s.mode === 'line');
    if (!mine.length || !theirs.length) {
      end = w.now();
      break;
    }
    if (!whole && mine.some((s) => {
      const h = d.hull({ kind: s.kind, ship: s.ship as number });
      return h.of - h.hits <= h.of / 3;
    })) {
      end = w.now();
      break;
    }
    // She marks the nearest frigate (her mission), the ship of the line once none is left.
    const pick = theirs.some((s) => s.kind === 'frigate') ? theirs.filter((s) => s.kind === 'frigate') : theirs;
    const near = pick.reduce((a, b) => (Math.hypot(a.x - her.x, a.z - her.z) <= Math.hypot(b.x - her.x, b.z - her.z) ? a : b));
    w.f.mark(`grey-navy-${near.id}`);
    if (Math.hypot(near.x - her.x, near.z - her.z) > 26) her.x += 1.2 * DT;
    tellHer(ctx, her);
    w.run(DT);
  }
  const all = n.ships();
  return {
    frigatesOut: all.filter((s) => s.kind === 'frigate' && (s.sunk || s.mode !== 'line')).length,
    sunk: all.filter((s) => s.sunk).length,
    lineHits: all.find((s) => s.kind === 'line')!.taken,
    lost: 3 - w.f.ships().filter((s) => s.ship !== 'first').length,
    seconds: end,
    dealt: all.reduce((a, s) => a + s.taken, 0) - before,
  };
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

  test('her upgraded fleet: one sortie chisels some of it away, never all of it', () => {
    let some = 0, all = 0;
    for (let seed = 1; seed <= SEEDS; seed++) {
      const r = fleetFight(seed, false);
      say('sortie', seed, r);
      if (r.frigatesOut >= 1) some++;
      if (r.sunk === 4) all++;
    }
    expect(some).toBeGreaterThanOrEqual(Math.ceil(SEEDS / 2));
    expect(all).toBe(0);
  }, 240_000);

  test('fought to the end, fresh: it is a hard fight for her fleet', () => {
    let lost = 0;
    for (let seed = 1; seed <= SEEDS; seed++) {
      const r = fleetFight(seed, true);
      say('whole', seed, r);
      lost += r.lost;
    }
    expect(lost / SEEDS).toBeGreaterThanOrEqual(1);
  }, 240_000);
});
