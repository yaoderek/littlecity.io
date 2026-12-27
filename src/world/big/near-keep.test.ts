// (Platform 17b) The near sea kept between loads: a kept copy (as the page's database hands it back: a structured
// clone) makes the very world a fresh one does, and a broken or wrong one is made again.
import '@/life/lights/towns/grow';
import { afterAll, describe, expect, test } from 'vitest';
import { setMapSize } from '@/core/grid';
import { generateEmpireWorld, generateEmpireWorldSoon, keptNear, LANDING, type EmpireWorld, type NearKeep } from './empire-world';
import { FULL } from '../../../tests/helpers/tier';

afterAll(() => setMapSize(48));

/** A keeper in memory, as IndexedDB is: copies in, copies out. */
function memoryKeep(): NearKeep & { rows: Map<string, unknown>; puts: number } {
  const rows = new Map<string, unknown>();
  const k = {
    rows,
    puts: 0,
    get: async (key: string) => (rows.has(key) ? structuredClone(rows.get(key)) : null),
    put: (key: string, near: EmpireWorld) => {
      k.puts++;
      rows.set(key, structuredClone(near));
    },
  };
  return k;
}

describe('the near sea kept between loads', () => {
  const seed = 7;
  const fresh = generateEmpireWorld(seed, { landing: LANDING });

  test('made once and kept; taken from the keep the second time; the same world both times', async () => {
    const keep = memoryKeep();
    const a = await generateEmpireWorldSoon(seed, { landing: LANDING }, Promise.resolve(), keep);
    expect(keep.puts).toBe(1);
    expect([...keep.rows.keys()]).toEqual([`${seed}:1:${LANDING}`]);
    const b = await generateEmpireWorldSoon(seed, { landing: LANDING }, Promise.resolve(), keep);
    expect(keep.puts).toBe(1);
    for (const g of [a, b]) {
      expect(g.plan).toEqual(fresh.plan);
      expect(g.terrain).toEqual(fresh.terrain);
      expect(g.world.nextSeq).toBe(fresh.world.nextSeq);
      expect([...g.world.blocks]).toEqual([...fresh.world.blocks]);
      expect([...g.world.floors]).toEqual([...fresh.world.floors]);
      expect([...g.world.edges]).toEqual([...fresh.world.edges]);
    }
  });

  test.runIf(FULL)('a broken, partial or other seed’s copy is not taken: the sea is made again', async () => {
    const keep = memoryKeep();
    await generateEmpireWorldSoon(seed, { landing: LANDING }, Promise.resolve(), keep);
    const good = keep.rows.get(`${seed}:1:${LANDING}`) as EmpireWorld;
    expect(keptNear(structuredClone(good))).not.toBeNull();
    const broken: unknown[] = [null, 'x', {}, { ...good, world: { ...good.world, blocks: [] } }, { ...good, terrain: { ...good.terrain, height: new Uint8Array(3) } }, { ...good, plan: { ...good.plan, towns: undefined } }];
    for (const b of broken) expect(keptNear(b)).toBeNull();
    keep.rows.set(`${seed}:1:${LANDING}`, { ...good, world: { ...good.world, seed: seed + 1 } });
    const g = await generateEmpireWorldSoon(seed, { landing: LANDING }, Promise.resolve(), keep);
    expect(keep.puts).toBe(2);
    expect(g.plan).toEqual(fresh.plan);
    // A keep that fails is no keep.
    const failing: NearKeep = { get: () => Promise.reject(new Error('no')), put: () => undefined };
    expect((await generateEmpireWorldSoon(seed, { landing: LANDING }, Promise.resolve(), failing)).plan).toEqual(fresh.plan);
  });
});
