// The Empire shell's keeping (plan Review Focus 4): storage blocked, a broken or newer save, a save
// that comes back, two tabs. Nothing is ever written over that could not be read.
import { afterAll, describe, expect, test } from 'vitest';
import { setMapSize } from '@/core/grid';
import { resolveShape } from '@/resolve/index';
import { RECORD_VERSION } from '@/world/big/save';
import { setBuildGate } from '@/world/world';
import { bootLights, runLights, skyNow, skyStart, type Shelf } from './lights';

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
const params = (q: string): URLSearchParams => new URLSearchParams(q);

describe('the Empire shell', () => {
  test('without ?empire there is no shell', async () => {
    expect(await bootLights(params('seed=3'), 1)).toBeNull();
  });
  test('storage blocked: the empire plays and the player is told it will not be kept', async () => {
    const b = (await bootLights(params('empire=1'), 1, async () => null))!;
    expect(b.keeps).toBe(false);
    expect(b.say.length).toBe(1);
  });
  test('a new empire is written, and comes back as it was', async () => {
    const shelf = memoryShelf();
    const b = (await bootLights(params('empire=1'), 1, async () => shelf))!;
    expect(b.keeps).toBe(true);
    const run = runLights(b, b.world, resolveShape(b.world, b.terrain), () => {}, () => 5);
    await settle();
    expect(run.field.clear(b.plan.landing.fire.x, b.plan.landing.fire.z)).toBe(true);
    const again = (await bootLights(params('empire=1'), 2, async () => shelf))!;
    expect(again.world.seed).toBe(b.world.seed);
    expect([...again.world.blocks.keys()]).toEqual([...b.world.blocks.keys()]);
    expect(again.seen.some((v) => v !== 0)).toBe(true);
  });
  test('the fire built up (Round A): its new light takes the old one place, and the clear land widens', async () => {
    const b = (await bootLights(params('empire=new&seed=7'), 1))!;
    const run = runLights(b, b.world, resolveShape(b.world, b.terrain), () => {}, () => 5);
    const f = b.plan.landing.fire;
    const lit = (): number => {
      let n = 0;
      for (let z = f.z - 30; z <= f.z + 30; z++) for (let x = f.x - 30; x <= f.x + 30; x++) if (run.field.clear(x, z)) n++;
      return n;
    };
    const was = lit();
    // (Slice 04) The first fire lights 20 round it; its first level built up reaches 23 (FIRE_LEVELS).
    run.fireFed({ id: 'whatever', x: 0, z: 0, great: true, reach: 23 });
    expect(lit()).toBeGreaterThan(was);
    expect(run.great.filter((l) => l.id === 'fire')).toEqual([{ id: 'fire', x: f.x, z: f.z, great: true, reach: 23 }]);
  });
  test('a broken save is put aside untouched and a new empire begun; a newer one is never written', async () => {
    const shelf = memoryShelf();
    shelf.rows.set('main', { id: 'main', v: 1, seed: 'not a seed' });
    const b = (await bootLights(params('empire=1'), 7, async () => shelf))!;
    expect(shelf.rows.get('main.kept.7')).toEqual({ id: 'main.kept.7', v: 1, seed: 'not a seed' });
    expect(b.say.length).toBe(1);
    const newer = memoryShelf();
    newer.rows.set('main', { id: 'main', v: RECORD_VERSION + 1 });
    const n = (await bootLights(params('empire=1'), 8, async () => newer))!;
    expect(n.keeps).toBe(false);
    runLights(n, n.world, resolveShape(n.world, n.terrain), () => {}, () => 9);
    await settle();
    expect(newer.rows.get('main')).toEqual({ id: 'main', v: RECORD_VERSION + 1 });
  });
  test('(Home 06a6) a seed in the address: a new kept Empire is made on it; one already kept ignores it; without it, the clock', async () => {
    const shelf = memoryShelf();
    const b = (await bootLights(params('empire=1&seed=41'), 5, async () => shelf))!;
    expect(b.world.seed).toBe(41);
    expect(b.keeps).toBe(true);
    expect(b.fresh).toBe(true);
    runLights(b, b.world, resolveShape(b.world, b.terrain), () => {}, () => 6);
    await settle();
    const again = (await bootLights(params('empire=1&seed=99'), 7, async () => shelf))!;
    expect(again.world.seed).toBe(41);
    expect(again.fresh).toBe(false);
    const n = (await bootLights(params('empire=new&seed=41'), 8))!;
    expect(n.world.seed).toBe(41);
    expect(n.keeps).toBe(false);
    const clock = (await bootLights(params('empire=1'), 5, async () => memoryShelf()))!;
    expect(clock.world.seed).not.toBe(41);
  });
  test('a second tab on the same empire takes it over: the first stops writing and says so', async () => {
    const shelf = memoryShelf();
    const b = (await bootLights(params('empire=1'), 1, async () => shelf))!;
    const told: string[] = [];
    const first = runLights(b, b.world, resolveShape(b.world, b.terrain), (l) => told.push(l), () => 11);
    runLights(b, b.world, resolveShape(b.world, b.terrain), () => {}, () => 12);
    await settle();
    expect(first.takenOver).toBe(true);
    expect(told.length).toBe(1);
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
  test('the Empire is told the part of the day and how far through it', () => {
    const dusk = skyNow((skyStart({ fresh: true, state: {} }).phase + (315 + 45) / (270 + 60 + 105 + 45)) % 1);
    expect(dusk.part).toBe('dusk');
    expect(dusk.progress).toBeCloseTo(0.75, 1);
  });
});
