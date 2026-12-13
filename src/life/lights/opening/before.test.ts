// A saved Empire's landing, fire and town never move (Home 04). The lines below were printed by the code
// as it stood before Home 04 (the trunk at b88545bc: `fingerprint` of `generateEmpireWorld(seed, { nations:
// false })` and of its beach's wreck): every height and material of the land, the fire, the cove, the wreck
// and everything standing in the world.
import '@/life/lights/towns/grow';
import { afterAll, describe, expect, test } from 'vitest';
import { setMapSize } from '@/core/grid';
import { bootLights, type Shelf } from '@/app/lights';
import { generateEmpireWorld, LANDING } from '@/world/big/empire-world';
import { toRecord } from '@/world/big/save';
import { layBeach } from '../beach';
import { fingerprint } from './print';

afterAll(() => setMapSize(48));

const BEFORE: Record<number, string> = {
  7: '1725878236 1007912156 72,93 71,90 69.500,88.000,3.1416 530 1293441645',
  23: '2751304485 4210491603 78,80 78,77 78.500,80.200,0.0000 534 2060580597',
  12: '1804121217 691565205 84,67 87,67 84.550,67.500,-1.5708 456 633465801',
};

// (Platform 06.) Landing 2 as Home 04 shaped it, printed on lights/main at b3da472e (`fingerprint` of
// `generateEmpireWorld(seed, { nations: false, landing: 2 })`): an Empire saved on landing 2 opens on exactly this.
const LANDING_2: Record<number, string> = {
  7: '4170084308 3251573436 72,93 71,90 68.500,94.500,5.1051 530 1293441645',
  23: '1376486797 4254209937 77,80 78,77 71.500,76.500,0.0000 534 123605087',
  12: '3307572101 1198384390 75,75 76,72 71.500,72.500,0.7854 540 1881670103',
};

function memoryShelf(): Shelf & { rows: Map<string, unknown> } {
  const rows = new Map<string, unknown>();
  return { rows, get: async (id) => structuredClone(rows.get(id) ?? null), put: async (rec) => (rows.set(rec.id, structuredClone(rec)), true) };
}

describe('a saved Empire never moves (Home 04)', () => {
  test.each(Object.keys(BEFORE).map(Number))('seed %i, shaped as before Home 04, is what it was to the last column', (seed) => {
    const g = generateEmpireWorld(seed, { nations: false, landing: 1 });
    expect(fingerprint(g, layBeach(g.terrain, g.plan.landing, seed).wreck)).toBe(BEFORE[seed]);
  }, 120_000);

  test.each(Object.keys(LANDING_2).map(Number))('seed %i, shaped as landing 2 (Home 04), is what it was to the last column', (seed) => {
    const g = generateEmpireWorld(seed, { nations: false, landing: 2 });
    expect(fingerprint(g, layBeach(g.terrain, g.plan.landing, seed).wreck)).toBe(LANDING_2[seed]);
  }, 120_000);

  test('a save made before Home 04 (no `state.landing`) opens on its old land, fire and wreck; a new one says how it was shaped and opens the same', async () => {
    // Seed 23: one whose landing Home 04 moves for a new Empire.
    const old = generateEmpireWorld(23, { landing: 1 });
    const shelf = memoryShelf();
    await shelf.put(toRecord('main', old.world, old.plan.size, new Uint8Array(old.plan.size ** 2), { play: 300 }, 1) as never);
    const back = (await bootLights(new URLSearchParams('empire=1'), 2, async () => shelf))!;
    expect(back.fresh).toBe(false);
    expect(back.plan.landing.fire).toEqual({ x: 78, z: 80 });
    expect(back.plan.landing.cove).toEqual({ x: 78, z: 77 });
    expect(Buffer.from(back.terrain.height).equals(Buffer.from(old.terrain.height))).toBe(true);
    expect(Buffer.from(back.terrain.material).equals(Buffer.from(old.terrain.material))).toBe(true);
    const w = layBeach(back.terrain, back.plan.landing, 23).wreck;
    expect(`${w.x.toFixed(3)},${w.z.toFixed(3)},${w.yaw.toFixed(4)}`).toBe(BEFORE[23]!.split(' ')[4]);
    // And the same seed begun today lands elsewhere, on sound ground, and says so in its save.
    const now = (await bootLights(new URLSearchParams('empire=new&seed=23'), 3))!;
    expect(now.fresh).toBe(true);
    expect(now.state.landing).toBe(LANDING);
    expect(now.plan.landing.fire).not.toEqual({ x: 78, z: 80 });
    const kept = memoryShelf();
    await kept.put(toRecord('main', now.world, now.plan.size, now.seen, now.state, 4) as never);
    const again = (await bootLights(new URLSearchParams('empire=1'), 5, async () => kept))!;
    expect(again.plan.landing.fire).toEqual(now.plan.landing.fire);
    expect(Buffer.from(again.terrain.height).equals(Buffer.from(now.terrain.height))).toBe(true);
    expect(Buffer.from(again.terrain.material).equals(Buffer.from(now.terrain.material))).toBe(true);
  }, 240_000);
});
