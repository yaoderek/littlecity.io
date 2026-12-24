// What the attacks do to a small, a middle and a great town, weakly and strongly guarded, left to itself (Fighting 30).
// LC_ATTACKS=<file> writes the table for the order's Result.
import { writeFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import { ATTACK, type AttackKind } from './town-attack.rules';
import { GUARDS, SIZES, townBySea } from './harness';

const SEEDS = 6;
interface Row { size: string; guard: string; kind: AttackKind; ships: number; broken: number; none: number; rate: number; share: number; seconds: number; sunk: number; spared: number }

function row(size: keyof typeof SIZES, guard: keyof typeof GUARDS, kind: AttackKind): Row {
  const r: Row = { size, guard, kind, ships: 0, broken: 0, none: 0, rate: 0, share: 0, seconds: 0, sunk: 0, spared: 0 };
  for (let seed = 1; seed <= SEEDS; seed++) {
    const t = townBySea({ ...SIZES[size], ...GUARDS[guard][size] }, seed, [], { 'town-attack': { n: 4 } });
    const all = SIZES[size].earners.reduce((n, b) => n + b.rate, 0);
    expect(t.api.come(kind)).toBe(true);
    const lead = t.api.now!.lead;
    r.seconds += t.run(ATTACK.most + 60, () => t.api.now === null, 0.2) - lead;
    const a = t.api.last!, lost = a.broken.reduce((n, b) => n + b.rate, 0);
    expect(lost).toBeLessThanOrEqual(all * ATTACK.broken.rate + 1e-9);
    r.ships += a.ships.length;
    r.broken += a.broken.length;
    r.none += a.broken.length === 0 ? 1 : 0;
    r.rate += lost;
    r.share += lost / all;
    r.sunk += a.sunk;
    r.spared += a.spared;
  }
  for (const k of ['ships', 'broken', 'none', 'rate', 'share', 'seconds', 'sunk', 'spared'] as const) r[k] /= SEEDS;
  return r;
}

describe('attacks from the sea, by town and guard', () => {
  const rows: Row[] = [];
  for (const kind of ['shelling', 'night', 'siege'] as const) for (const size of ['small', 'middle', 'great'] as const) {
    if (kind === 'siege' && size === 'small') continue;
    for (const guard of ['weak', 'fair', 'strong'] as const) rows.push(row(size, guard, kind));
  }
  if (process.env.LC_ATTACKS)
    writeFileSync(process.env.LC_ATTACKS, ['| attack | town | guard | ships | sunk | broken | nothing broken | gold/s lost | of its income | walls took | seconds |', '|---|---|---|---|---|---|---|---|---|---|---|', ...rows.map((r) => `| ${r.kind} | ${r.size} | ${r.guard} | ${r.ships.toFixed(1)} | ${r.sunk.toFixed(1)} | ${r.broken.toFixed(1)} | ${Math.round(r.none * 100)}% | ${r.rate.toFixed(2)} | ${Math.round(r.share * 100)}% | ${r.spared.toFixed(1)} | ${Math.round(r.seconds)} |`)].join('\n'));
  const of = (kind: string, size: string, guard: string): Row => rows.find((r) => r.kind === kind && r.size === size && r.guard === guard)!;
  test('a careless town is hurt, a guarded one less, a well built one hardly', () => {
    for (const kind of ['shelling', 'night', 'siege']) for (const size of ['small', 'middle', 'great']) {
      if (kind === 'siege' && size === 'small') continue;
      const [weak, fair, strong] = [of(kind, size, 'weak'), of(kind, size, 'fair'), of(kind, size, 'strong')];
      expect(weak.broken, `${kind} ${size} weak`).toBeGreaterThanOrEqual(2);
      expect(fair.broken, `${kind} ${size} fair`).toBeLessThan(weak.broken + 0.01);
      expect(strong.broken, `${kind} ${size} strong`).toBeLessThanOrEqual(kind === 'siege' ? 3 : 1);
    }
  });
  test('none drags on: under two and a half minutes from the first ship coming in, a siege under five', () => {
    for (const r of rows) expect(r.seconds, `${r.kind} ${r.size} ${r.guard}`).toBeLessThan(r.kind === 'siege' ? 300 : 150);
  });
});
