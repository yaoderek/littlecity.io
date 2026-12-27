// Line 3 of Platform 10: a debug session never writes the player's empire (src/app/debug.ts, src/app/lights.ts).
// The real save, its `.prev` and every other record are left byte for byte; the debug town is kept under its own key.
import { afterAll, describe, expect, test } from 'vitest';
import { setMapSize } from '@/core/grid';
import { resolveShape } from '@/resolve/index';
import { setBuildGate } from '@/world/world';
import { DEBUG_SAVE, debugAsked, keepTopped, saveKeyOf } from './debug';
import { bootLights, runLights, type LightsBoot, type Shelf } from './lights';
import { FULL } from '../../tests/helpers/tier';

afterAll(() => {
  setBuildGate(null);
  setMapSize(48);
});

function memoryShelf(): Shelf & { rows: Map<string, unknown> } {
  const rows = new Map<string, unknown>();
  return {
    rows,
    get: async (id) => structuredClone(rows.get(id) ?? null),
    put: async (rec, before) => {
      if (before && rows.has(rec.id)) rows.set(before, { ...(rows.get(rec.id) as object), id: before });
      rows.set(rec.id, structuredClone(rec));
      return true;
    },
  };
}
const settle = (): Promise<void> => new Promise((r) => setTimeout(r, 30));
/** Boots as main.ts does: the switch read once, the save key from it. */
const boot = (q: string, now: number, shelf: Shelf): Promise<LightsBoot | null> => {
  const p = new URLSearchParams(q);
  return bootLights(p, now, async () => shelf, saveKeyOf(debugAsked(p)));
};
const run = (b: LightsBoot, now: number) => runLights(b, b.world, resolveShape(b.world, b.terrain), () => {}, () => now);
/** Written as she plays (the one before it kept), not as the page closes. */
const again = async (r: ReturnType<typeof runLights>, b: LightsBoot): Promise<void> => {
  r.update(b.world, resolveShape(b.world, b.terrain));
  await new Promise((done) => setTimeout(done, 1100));
};
/** Every record but the debug session's own, as bytes. */
const others = (rows: Map<string, unknown>): string =>
  JSON.stringify([...rows].filter(([k]) => k !== DEBUG_SAVE && !k.startsWith(`${DEBUG_SAVE}.`)).sort(([a], [b]) => a.localeCompare(b)));

describe('his real town is safe', () => {
  test('a debug session leaves the real save byte for byte, and a reload without it comes back to the real town', async () => {
    const shelf = memoryShelf();
    // His real empire, written twice (so its `.prev` is there too), with some gold of its own.
    const real = (await boot('empire=1&seed=41', 1, shelf))!;
    expect(real.save).toBe('main');
    const r = run(real, 10);
    await settle();
    await again(r, real);
    expect(shelf.rows.has('main')).toBe(true);
    expect(shelf.rows.has('main.prev')).toBe(true);
    const goldBefore = r.empire.gold;
    const bytes = others(shelf.rows);

    // A debug session on the same device: a new town (an empty debug key), never short, the almanac full, written.
    const d = (await boot('empire=1&seed=42&debug=1', 20, shelf))!;
    expect(d.save).toBe(DEBUG_SAVE);
    expect(d.world.seed).toBe(42);
    const dr = run(d, 30);
    keepTopped(dr.empire);
    dr.empire.debug!.openAll();
    dr.flush();
    await settle();
    await again(dr, d);
    expect(shelf.rows.has(DEBUG_SAVE)).toBe(true);
    expect(shelf.rows.has(`${DEBUG_SAVE}.prev`)).toBe(true);
    expect(others(shelf.rows)).toBe(bytes);
    // Its own tab channel: the real tab is not taken over by the debug one.
    expect(r.takenOver).toBe(false);

    // A reload without it comes back to the real one, untouched.
    const back = (await boot('empire=1', 60, shelf))!;
    expect(back.save).toBe('main');
    expect(back.world.seed).toBe(41);
    expect(others(shelf.rows)).toBe(bytes);
    const kept = back.state.empire as { gold: number };
    expect(kept.gold).toBe(goldBefore);
    dr.dispose();
    r.dispose();
  }, 180_000);

  test.runIf(FULL)('a debug session on a throwaway or a prepared scene writes nothing at all', async () => {
    const shelf = memoryShelf();
    shelf.rows.set('main', { id: 'main', v: 1, seed: 'kept as it is' });
    const before = JSON.stringify([...shelf.rows]);
    const t = (await boot('empire=new&seed=5&debug=1', 1, shelf))!;
    expect(t.keeps).toBe(false);
    const tr = run(t, 2);
    keepTopped(tr.empire);
    tr.flush();
    await settle();
    expect(JSON.stringify([...shelf.rows])).toBe(before);
    tr.dispose();
  });

  test('a broken debug record is put aside under the debug key, never the real one', async () => {
    const shelf = memoryShelf();
    shelf.rows.set('main', { id: 'main', v: 1, seed: 'the real one' });
    shelf.rows.set(DEBUG_SAVE, { id: DEBUG_SAVE, v: 1, seed: 'not a seed' });
    await boot('empire=1&debug=1', 9, shelf);
    expect(shelf.rows.get(`${DEBUG_SAVE}.kept.9`)).toEqual({ id: `${DEBUG_SAVE}.kept.9`, v: 1, seed: 'not a seed' });
    expect(shelf.rows.get('main')).toEqual({ id: 'main', v: 1, seed: 'the real one' });
    expect([...shelf.rows.keys()].some((k) => k.startsWith('main.kept'))).toBe(false);
  });
});
