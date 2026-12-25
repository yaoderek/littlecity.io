// (World 15) An Empire saved on landing 4, 5 or 6 lies on the chart as it was before its blocks were rearranged round a
// near sea in the middle: it is not opened. It is put aside on the shelf untouched (under its own id, as a record that
// cannot be read is) and a new Empire begun, on today's landing, with the line that says so. Old saves of the chart need
// not be kept (Derek's order, 2026-12-18); one before the chart (landing 1 to 3) still opens as it was
// (src/life/lights/opening/before.test.ts). The records are real old saves: ./fixtures/shape4-save.json (landing 4, the
// 512 chart) and ./fixtures/shape5-before-09.json (landing 5, the wide chart), and one of landing 6 made here.
import '@/life/lights/towns/grow';
import { readFileSync } from 'node:fs';
import { afterAll, describe, expect, test } from 'vitest';
import { setMapSize } from '@/core/grid';
import { bootLights, type Shelf } from '@/app/lights';
import { setBuildGate } from '@/world/world';
import { t } from '@/i18n';
import { CHART_SIZE } from './chart';
import { LANDING } from './empire-world';
import { outerHash } from './relay';
import { sized } from '../../../tests/helpers/tier';

afterAll(() => {
  setMapSize(48);
  setBuildGate(null);
});

interface Fixture {
  size: number;
  seed: number;
  seen: { runs: [number, number][] };
  state: Record<string, unknown> & { landing: number };
}
const read = (name: string): Fixture => JSON.parse(readFileSync(new URL(`./fixtures/${name}`, import.meta.url), 'utf8')) as Fixture;
function recordOf(f: Fixture): Record<string, unknown> {
  const seen = new Uint8Array(f.size * f.size);
  for (const [from, n] of f.seen.runs) seen.fill(1, from, from + n);
  return { ...structuredClone(f), seen };
}
function memoryShelf(rec: unknown): Shelf & { rows: Map<string, unknown> } {
  const rows = new Map<string, unknown>([['main', rec]]);
  return { rows, get: async (id) => structuredClone(rows.get(id) ?? null), put: async (r) => (rows.set(r.id, structuredClone(r)), true) };
}

describe('an Empire saved on the chart before World 15 is put aside, and a new one begun', () => {
  const shape6 = (): Record<string, unknown> => {
    const f = read('shape5-before-09.json');
    return { ...recordOf(f), state: { ...f.state, landing: 6 } };
  };
  // (They are told apart by one number: the gate opens the newest, the full run all three.)
  test.each(([
    ['landing 4', () => recordOf(read('shape4-save.json')), 4],
    ['landing 5', () => recordOf(read('shape5-before-09.json')), 5],
    ['landing 6', shape6, 6],
  ] as const).slice(sized(2, 0)))('%s: kept untouched on the shelf; a new Empire on today’s landing, saved over the old place', async (_name, make, shape) => {
    const rec = make();
    expect((rec.state as { landing: number }).landing).toBe(shape);
    const shelf = memoryShelf(rec);
    const b = (await bootLights(new URLSearchParams('empire=1&seed=12'), 1_800_000_000_000, async () => shelf))!;
    expect(b.fresh).toBe(true);
    expect(b.keeps).toBe(true);
    expect(b.save).toBe('main');
    expect(b.plan.size).toBe(CHART_SIZE);
    expect(b.state.landing).toBe(LANDING);
    expect(b.state.outer).toBe(outerHash(LANDING));
    expect(b.say).toContain(t('Your empire could not be opened. It is kept safe, and a new one has begun.'));
    // The old record, as it was, under its own id.
    const kept = [...shelf.rows.keys()].filter((id) => id.startsWith('main.kept.'));
    expect(kept).toHaveLength(1);
    expect(JSON.stringify(shelf.rows.get(kept[0]!))).toBe(JSON.stringify({ ...rec, id: kept[0] }));
  }, 240_000);
});
