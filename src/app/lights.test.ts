// The Empire shell's keeping (plan Review Focus 4): storage blocked, a broken or newer save, a save
// that comes back, two tabs. Nothing is ever written over that could not be read.
import { afterAll, describe, expect, test } from 'vitest';
import { key, keyX, keyZ, setMapSize } from '@/core/grid';
import type { Block, World } from '@/core/world';
import { resolveShape } from '@/resolve/index';
import { LANDING } from '@/world/big/empire-world';
import { RECORD_VERSION, toRecord } from '@/world/big/save';
import { setBuildGate } from '@/world/world';
import type { ShapePlan } from '@/resolve/plan';
import { UNREAD } from './shelf';
import { bootLights, runLights, skyNow, skyStart, type LightsBoot, type Shelf } from './lights';

afterAll(() => {
  setBuildGate(null);
  setMapSize(48);
});

function memoryShelf(): Shelf & { rows: Map<string, unknown> } {
  const rows = new Map<string, unknown>();
  return {
    rows,
    get: async (id) => structuredClone(rows.get(id) ?? null),
    put: async (rec) => (rows.set(rec.id, structuredClone(rec)), true),
  };
}
const settle = (): Promise<void> => new Promise((r) => setTimeout(r, 30));
/** What stands in it, worked out once a seed: that is most of the time this takes. */
const shapes = new Map<number, ShapePlan>();
const seen = (b: LightsBoot): ShapePlan => shapes.get(b.world.seed) ?? shapes.set(b.world.seed, resolveShape(b.world, b.terrain)).get(b.world.seed)!;
const params = (q: string): URLSearchParams => new URLSearchParams(q);

describe('the Empire shell', () => {
  test('without ?empire there is no shell', async () => {
    expect(await bootLights(params('seed=3'), 1)).toBeNull();
  });
  test('a new empire is written, and comes back as it was; a second tab on it takes it over: the first stops writing and says so', async () => {
    const shelf = memoryShelf();
    const b = (await bootLights(params('empire=1&seed=7'), 1, async () => shelf))!;
    expect(b.keeps).toBe(true);
    const shape = seen(b);
    const told: string[] = [];
    const run = runLights(b, b.world, shape, (l) => told.push(l), () => 5);
    await settle();
    expect(run.field.clear(b.plan.landing.fire.x, b.plan.landing.fire.z)).toBe(true);
    const again = (await bootLights(params('empire=1'), 2, async () => shelf))!;
    expect(again.world.seed).toBe(b.world.seed);
    expect([...again.world.blocks.keys()]).toEqual([...b.world.blocks.keys()]);
    expect(again.seen.some((v) => v !== 0)).toBe(true);
    expect(run.takenOver).toBe(false);
    runLights(b, b.world, shape, () => {}, () => 12);
    await settle();
    expect(run.takenOver).toBe(true);
    expect(told.length).toBe(1);
  });
  test('(Platform 39) the new record is handed over only once the older copy stands; the page closing meanwhile writes at once, and is not written over', async () => {
    const rows = memoryShelf(), did: string[] = [];
    let copied: (ok: boolean) => void = () => {};
    const shelf: Shelf = {
      get: rows.get,
      put: (rec, before) => (did.push(`put${before ? ` keeping ${before}` : ''}`), rows.put(rec)),
      copy: (from, to) => (did.push(`copy ${from} to ${to}`), new Promise((r) => (copied = r))),
    };
    const b = (await bootLights(params('empire=1&seed=7'), 1, async () => shelf))!;
    const run = runLights(b, b.world, seen(b), () => {}, () => 5);
    expect(did.splice(0)).toEqual(['copy main to main.prev']);
    copied(true);
    await settle();
    expect(did.splice(0)).toEqual(['put']);
    // Closed in the middle of the next one.
    const again = async (): Promise<void> => {
      run.update(b.world, seen(b));
      await new Promise((r) => setTimeout(r, 1100));
    };
    await again();
    run.flush();
    copied(true);
    await settle();
    expect(did.splice(0)).toEqual(['copy main to main.prev', 'put']);
    // No worker, or no room for one: the page does both, as ever.
    await again();
    copied(false);
    await settle();
    expect(did).toEqual(['copy main to main.prev', 'put keeping main.prev']);
  });
  test('storage blocked: the empire plays and the player is told it will not be kept', async () => {
    const b = (await bootLights(params('empire=1'), 1, async () => null))!;
    expect(b.keeps).toBe(false);
    expect(b.say.length).toBe(1);
  });
  test('a broken save is put aside untouched and a new empire begun; a newer one is never written', async () => {
    const shelf = memoryShelf();
    shelf.rows.set('main', { id: 'main', v: 1, seed: 'not a seed' });
    const b = (await bootLights(params('empire=1'), 7, async () => shelf))!;
    expect(shelf.rows.get('main.kept.7')).toEqual({ id: 'main.kept.7', v: 1, seed: 'not a seed' });
    expect(b.say.length).toBe(1);
    const newer = memoryShelf();
    newer.rows.set('main', { id: 'main', v: RECORD_VERSION + 1 });
    const n = (await bootLights(params('empire=1&seed=7'), 8, async () => newer))!;
    expect(n.keeps).toBe(false);
    runLights(n, n.world, seen(n), () => {}, () => 9);
    await settle();
    expect(newer.rows.get('main')).toEqual({ id: 'main', v: RECORD_VERSION + 1 });
  });
  test('(Platform 37) an Empire of a landing this build does not know is a newer one: never laid on another world and saved so', async () => {
    const shelf = memoryShelf(), b = (await bootLights(params('empire=1&seed=7'), 1, async () => memoryShelf()))!;
    const rec = toRecord('main', b.world, b.plan.size, b.seen, { ...b.state, landing: LANDING + 1 }, 1);
    shelf.rows.set('main', { ...rec, v: 2 });
    const n = (await bootLights(params('empire=1'), 2, async () => shelf))!;
    expect([n.keeps, n.shelf]).toEqual([false, null]);
    expect(shelf.rows.get('main')).toEqual({ ...rec, v: 2 });
  });
});

describe('a save is never written over by a stumble of the browser (Platform 37)', () => {
  const kept = { id: 'main', v: 1, seed: 'not a seed' };
  test('one that could not be read just now is left alone, and the player told', async () => {
    const shelf = memoryShelf();
    shelf.rows.set('main', kept);
    const b = (await bootLights(params('empire=1&seed=7'), 1, async () => ({ ...shelf, get: async () => UNREAD })))!;
    expect(b.keeps).toBe(false);
    expect(b.say.length).toBe(1);
    runLights(b, b.world, seen(b), () => {}, () => 9).flush();
    await settle();
    expect([...shelf.rows]).toEqual([['main', kept]]);
  });
  test('a damaged one that cannot be put aside is not written over; with a sound one before it, that one opens', async () => {
    const shelf = memoryShelf();
    shelf.rows.set('main', kept);
    expect((await bootLights(params('empire=1&seed=7'), 1, async () => ({ ...shelf, put: async () => false })))!.keeps).toBe(false);
    const other = memoryShelf();
    const b = (await bootLights(params('empire=1&seed=7'), 1, async () => other))!;
    runLights(b, b.world, seen(b), () => {}, () => 9);
    await settle();
    shelf.rows.set('main.prev', { ...(other.rows.get('main') as object), id: 'main.prev' });
    const back = (await bootLights(params('empire=1&seed=8'), 3, async () => shelf))!;
    expect([back.fresh, back.keeps, back.world.seed]).toEqual([false, true, 7]);
    expect(shelf.rows.get('main.kept.3')).toEqual({ ...kept, id: 'main.kept.3' });
  });
});

describe('the sky runs by itself (Derek 2026-12-09)', () => {
  test('a new empire opens at dawn, its first dusk 315 s in, late in summer; a saved one where its sky was; an old save in mid-morning', () => {
    const loop = 270 + 60 + 105 + 45;
    const fresh = skyStart({ fresh: true, state: {} });
    const at = skyNow(fresh.phase);
    expect(at.part).toBe('dawn');
    expect(skyNow((fresh.phase + 314.5 / loop) % 1).part).toBe('day');
    expect(skyNow((fresh.phase + 315.5 / loop) % 1).part).toBe('dusk');
    expect(fresh.year).toBeCloseTo(0.4);
    expect(skyStart({ fresh: false, state: { sky: { phase: 0.7, year: 0.9 } } })).toEqual({ phase: 0.7, year: 0.9 });
    const old = skyStart({ fresh: false, state: {} });
    expect(skyNow(old.phase).part).toBe('day');
    expect(skyStart({ fresh: false, state: { sky: { phase: 'x' } } })).toEqual(old);
  });
});

describe('her first Dock lights the harbour (World 24)', () => {
  test('all the bay is shown lit and may be built on, from the Dock on and in the save; the rules own no more land for it', async () => {
    const shelf = memoryShelf(), b = (await bootLights(params('empire=1&seed=7'), 1, async () => shelf))!, shape = seen(b);
    const { bay } = b.plan.landing, size = b.plan.size;
    // (Out past the bay's mouth, beyond the fire's own light.)
    const far = [bay!.x + bay!.out.x * 25, bay!.z + bay!.out.z * 25] as const, i = far[0] + far[1] * size;
    const run = runLights(b, b.world, shape, () => {}, () => 5), bytes = run.field.bytes.slice();
    expect(run.field.shown[i]).not.toBe(2);
    const water = [...Array(400).keys()].map((k) => key(bay!.x - 10 + (k % 20), 0, bay!.z - 10 + Math.floor(k / 20))).find((c) => b.terrain.height[keyX(c) + keyZ(c) * size] === 0)!;
    const w: World = { ...b.world, nextSeq: b.world.nextSeq + 1, blocks: new Map([...b.world.blocks, [water, { kind: 'dock', color: 0, seq: b.world.nextSeq } as Block]]) };
    run.update(w, shape);
    expect(run.field.shown[i]).toBe(2);
    // (Away from the Dock it is not the rules' land, and nothing that reads the field itself sees more.)
    expect([run.field.inWash(...far), run.landMask.clear(...far)]).toEqual([true, false]);
    expect(run.landMask.clear(keyX(water), keyZ(water))).toBe(true);
    expect(run.field.bytes.every((v, k) => v === bytes[k])).toBe(true);
    run.flush();
    await settle();
    const again = (await bootLights(params('empire=1'), 2, async () => shelf))!;
    expect(runLights(again, again.world, shape, () => {}, () => 9).field.shown[i]).toBe(2);
  });
});
