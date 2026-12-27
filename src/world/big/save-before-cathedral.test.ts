// (Fighting 25) Never lose a town: ./fixtures/before-cathedral-2.json.gz is a real save lights/main's code wrote before the Drowned
// Cathedral's apse was opened (./fixtures/make-before-cathedral-save.mjs). Opened as a player opens it, all that is hers is as she
// left it, what she had seen beyond the near sea too: only the Cathedral (and since World 18 the Colossus) is built anew.
import '@/life/lights/towns/grow';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { afterAll, describe, expect, test } from 'vitest';
import { bootLights, type Shelf } from '@/app/lights';
import { key, keyX, keyY, keyZ, setMapSize, type CellKey } from '@/core/grid';
import { isWorlds } from '@/empire/lights/shared/own';
import { setBuildGate } from '@/world/world';
import { inNear, slotBox, slotOf } from './chart';
import { onlyRecipes, outerHash } from './relay';

afterAll(() => {
  setMapSize(48);
  setBuildGate(null);
});

type Saved = {
  size: number; blocks: [number, string, number, number, number, number, number][]; seen: { runs: [number, number][] };
  state: { outer: number; voyage: { ships: Record<string, { x: number; z: number }> }; empire: { baseSeq: number; gold: number; ships: unknown[]; relit: { id: string; x: number; z: number }[]; content: { conquest: { won: string[] }; places: { taken: string[] } } } };
};
const saved = JSON.parse(gunzipSync(readFileSync(new URL('./fixtures/before-cathedral-2.json.gz', import.meta.url))).toString()) as Saved;
const old = saved.state.empire;
const oldSeen = new Uint8Array(saved.size * saved.size);
for (const [from, n] of saved.seen.runs) oldSeen.fill(1, from, from + n);
const at = (c: number): [number, number] => [keyX(c as CellKey), keyZ(c as CellKey)];

describe('an Empire saved before the Cathedral was opened', () => {
  test('opens with all that is hers, and the way into the Cathedral', async () => {
    expect(saved.state.outer).not.toBe(outerHash(7));
    expect(onlyRecipes(saved.state.outer, 7)).toEqual(['cathedral', 'colossus', 'great-lighthouse', 'world-tree']);
    const rows = new Map<string, unknown>([['main', { ...structuredClone(saved), seen: oldSeen.slice() }]]);
    const shelf: Shelf = { get: async (id) => structuredClone(rows.get(id) ?? null), put: async (r) => (rows.set(r.id, structuredClone(r)), true) };
    const boot = (await bootLights(new URLSearchParams('empire=1'), 1_800_000_000_000, async () => shelf))!;
    expect(boot.fresh).toBe(false);
    expect(boot.say).toEqual([]);

    // Her town and her pieces abroad, each on its ground.
    const hers = saved.blocks.filter((b) => b[4] >= old.baseSeq);
    expect(hers).toHaveLength(47);
    expect(hers.filter((b) => !inNear(...at(b[0])))).toHaveLength(7);
    const empire = boot.state.empire as Saved['state']['empire'] & { laid: [number, number][] };
    for (const [c, kind, color, , seq] of hers) {
      expect(boot.world.blocks.get(c as CellKey)).toMatchObject({ kind, color, seq });
      const [x, z] = at(c);
      expect(boot.terrain.height[x + z * saved.size]).toBe(keyY(c as CellKey));
      expect(isWorlds(empire as never, seq)).toBe(false);
    }
    // Her gold, ships, lights and won places.
    expect(empire.gold).toBe(old.gold);
    expect(empire.ships).toEqual(old.ships);
    expect(empire.relit).toEqual(old.relit);
    expect(empire.relit).toHaveLength(2);
    expect(empire.content.conquest.won).toEqual(old.content.conquest.won);
    expect(empire.content.places.taken).toEqual(old.content.places.taken);
    expect(empire.content.places.taken).toHaveLength(1);
    // What she had seen; the cog out at sea where it lay, the skiff in the Cathedral's water at home.
    expect(boot.seen).toEqual(oldSeen);
    const ships = (boot.state.voyage as Saved['state']['voyage']).ships;
    expect(ships['1']).toEqual(saved.state.voyage.ships['1']);
    expect(ships['2']).toBeUndefined();

    // The three pillars are gone from the way in, and nothing stands between them.
    const [x0, z0] = slotBox(slotOf('cathedral')!);
    for (let z = 28; z <= 35; z++) for (let x = 42; x <= 63; x++) {
      expect(boot.terrain.height[x0 + x + (z0 + z) * saved.size]).toBe(0);
      expect(boot.world.blocks.has(key(x0 + x, 1, z0 + z))).toBe(false);
    }
    expect(boot.state.outer).toBe(outerHash(7));
  }, 60_000);
});
