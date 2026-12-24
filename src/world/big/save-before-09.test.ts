// (World 09) Never lose a town: ./fixtures/shape5-before-09.json is a real save the trunk's code wrote before the
// island chains (./fixtures/make-shape5-save.mjs): the wide chart on seed 7, her town of 40 pieces round the fire,
// six pieces on Greenhaven's island, four at Red Harbour, five on ground she raised out of open sea in the Hanging
// Crags (where an island of the Green Arc now stands), the World Tree's light lit, a skiff anchored out in the Strait
// (now land). Opened as a player opens it, the outer sea is laid anew with its islands and every piece of hers is
// where it was, on its ground, still hers.
//
// (World 15) A save of landing 5 is no longer opened (./save-put-aside.test.ts). The relay is the same for landing 7, so
// the fixture is read here as if saved on it: its near sea (her town, its fences, its land edits, what she had seen)
// moved whole to where the near sea lies now (./chart.ts NEAR_AT); her pieces beyond it lie in blocks that did not move.
import '@/life/lights/towns/grow';
import { readFileSync } from 'node:fs';
import { afterAll, describe, expect, test } from 'vitest';
import { key, keyX, keyY, keyZ, setMapSize, type CellKey } from '@/core/grid';
import type { Block } from '@/core/world';
import { bootLights, runLights, type Shelf } from '@/app/lights';
import { resolveShape } from '@/resolve/index';
import { spentIn } from '@/empire/lights/shared/blocks';
import { isWorlds } from '@/empire/lights/shared/own';
import { setBuildGate } from '@/world/world';
import { CHART_SIZE, inNear, NEAR_AT, NEAR_SIZE } from './chart';
import { geography } from './geography/geography';
import { outerHash } from './relay';

afterAll(() => {
  setMapSize(48);
  setBuildGate(null);
});

interface Fixture {
  size: number;
  blocks: [number, string, number, number, number, number, number][];
  ground: [number, number, number][];
  seen: { runs: [number, number][] };
  state: { landing: number; outer: number; empire: { baseSeq: number; naturalEdges: number[]; relit: { id: string }[] } };
}
interface Moved extends Fixture {
  floors: [number, string][];
  edges: [number, string][];
  land: [number, number][];
}
const asSaved = JSON.parse(readFileSync(new URL('./fixtures/shape5-before-09.json', import.meta.url), 'utf8')) as Moved;
/** (World 15) The fixture as if saved on landing 7: its near sea where the near sea lies now. */
const wasNear = (x: number, z: number): boolean => x < NEAR_SIZE && z < NEAR_SIZE;
const moveCell = (c: number): number => (wasNear(keyX(c), keyZ(c)) ? key(keyX(c) + NEAR_AT.x, keyY(c), keyZ(c) + NEAR_AT.z) : c);
const moveEdge = (e: number): number => moveCell(e >> 1) * 2 + (e & 1);
const moveCol = (i: number): number => (wasNear(i % CHART_SIZE, Math.floor(i / CHART_SIZE)) ? i + NEAR_AT.x + NEAR_AT.z * CHART_SIZE : i);
const fixture: Moved = {
  ...asSaved,
  blocks: asSaved.blocks.map(([c, ...rest]) => [moveCell(c), ...rest]),
  floors: asSaved.floors.map(([c, f]) => [moveCell(c), f]),
  edges: asSaved.edges.map(([e, k]) => [moveEdge(e), k]),
  land: asSaved.land.map(([i, h]) => [moveCol(i), h]),
  state: { ...asSaved.state, landing: 7, empire: { ...asSaved.state.empire, naturalEdges: asSaved.state.empire.naturalEdges.map(moveEdge) } },
};
function oldRecord(): unknown {
  const seen = new Uint8Array(fixture.size * fixture.size);
  for (const [from, n] of fixture.seen.runs) for (let i = from; i < from + n; i++) seen[moveCol(i)] = 1;
  return { ...structuredClone(fixture), seen };
}
function memoryShelf(rec: unknown): Shelf & { rows: Map<string, unknown> } {
  const rows = new Map<string, unknown>([['main', rec]]);
  return { rows, get: async (id) => structuredClone(rows.get(id) ?? null), put: async (r) => (rows.set(r.id, structuredClone(r)), true) };
}
const params = new URLSearchParams('empire=1');
const old = fixture.state.empire;
const kx = (c: number): number => keyX(c as CellKey), kz = (c: number): number => keyZ(c as CellKey);
const hers = fixture.blocks.filter((b) => b[4] >= old.baseSeq);
const outerHers = hers.filter((b) => !inNear(kx(b[0]), kz(b[0])));

describe('an Empire saved before the island chains opens among them', () => {
  test('the fixture is what it says', () => {
    expect(fixture.size).toBe(CHART_SIZE);
    expect(asSaved.state.landing).toBe(5);
    expect(fixture.state.landing).toBe(7);
    expect(fixture.state.outer).not.toBe(outerHash(7));
    expect(hers).toHaveLength(55);
    expect(outerHers).toHaveLength(15);
    expect(fixture.ground).toHaveLength(15);
    // Most of the five on raised ground stand where an island now is.
    const g = geography(4);
    expect(outerHers.filter(([c]) => g.height[kx(c) + kz(c) * CHART_SIZE]! > 0).length).toBeGreaterThanOrEqual(3);
  });

  test('every piece of hers is where it was, on its ground, still hers; the islands stand round them', async () => {
    const shelf = memoryShelf(oldRecord());
    const b = (await bootLights(params, 10, async () => shelf))!;
    expect(b.keeps).toBe(true);
    expect(b.fresh).toBe(false);
    expect(b.state.landing).toBe(7);
    expect(b.state.outer).toBe(outerHash(7));
    const e = b.state.empire as { baseSeq: number; laid: [number, number][]; relit: { id: string; x: number; z: number }[]; naturalEdges: number[]; ships: { id: number; kind: string }[] };
    for (const [c, kind] of hers) {
      const p = b.world.blocks.get(c as CellKey);
      expect(p?.kind, `${kx(c)},${kz(c)}`).toBe(kind);
      expect(isWorlds(p!.seq, e)).toBe(false);
    }
    // Her ground: as it was saved under every outer piece of hers (not the new island's height).
    for (const [i, h, m] of fixture.ground) {
      expect(b.terrain.height[i], `ground ${i}`).toBe(h);
      expect(b.terrain.material[i], `ground ${i}`).toBe(m);
    }
    for (const [c] of outerHers) expect(b.terrain.height[kx(c) + kz(c) * CHART_SIZE], `${kx(c)},${kz(c)}`).toBe(keyY(c as CellKey));
    // Nothing of the world's stands in a column of hers.
    const cols = new Set(outerHers.map(([c]) => kx(c) + kz(c) * CHART_SIZE));
    for (const [c, p] of b.world.blocks) if (cols.has(keyX(c) + keyZ(c) * CHART_SIZE)) expect(isWorlds(p.seq, e), `${keyX(c)},${keyZ(c)}`).toBe(false);
    // The islands are there: the new land round her raised ground in the Crags, and its trees are the world's.
    const g = geography(4);
    let land = 0;
    for (let k = 0; k < g.height.length; k++) if (g.height[k]! > 0 && b.terrain.height[k]! > 0) land++;
    expect(land).toBeGreaterThan(40_000);
    const tree = b.world.blocks.get([...b.world.blocks.keys()].find((c) => g.trees.includes(keyX(c) + keyZ(c) * CHART_SIZE) && b.world.blocks.get(c)!.kind === 'tree')!)!;
    expect(isWorlds(tree.seq, e)).toBe(true);
    // The World Tree stays lit; the skiff out in the Strait is back at her home berth.
    expect(e.relit.map((r) => r.id)).toEqual(['wonder-world-tree']);
    const light = b.plan.lighthouses!.find((l) => l.id === 'wonder-world-tree')!;
    expect(e.relit[0]).toMatchObject({ x: light.x, z: light.z });
    expect(e.ships.map((s) => s.kind)).toEqual(['cog', 'skiff']);
    expect((b.state.voyage as { ships?: Record<string, unknown> }).ships ?? {}).toEqual({});
    // What she has spent is what it was.
    const before = spentIn(
      {
        ...b.world,
        blocks: new Map(fixture.blocks.map(([c, kind, color, rot, seq]) => [c as CellKey, { kind, color, rot, seq } as Block])),
        edges: new Map([...b.world.edges].filter(([k]) => inNear(kx(k >> 1), kz(k >> 1)))),
      },
      old.baseSeq,
      new Set(old.naturalEdges),
    );
    const after = spentIn(b.world, e, new Set(e.naturalEdges));
    expect(after.blocks).toBe(before.blocks);
    expect(after.squares).toBe(before.squares);
    expect(after.specials).toEqual(before.specials);
    expect(e.laid).toHaveLength(1);

    // Saved as the game saves it, and opened again: nothing changes, and it is not laid a second time.
    runLights(b, b.world, resolveShape(b.world, b.terrain), () => {}, () => 11);
    await new Promise((r) => setTimeout(r, 30));
    const again = (await bootLights(params, 12, async () => shelf))!;
    const e2 = again.state.empire as typeof e;
    expect(e2.laid).toEqual(e.laid);
    expect(again.world.blocks.size).toBe(b.world.blocks.size);
    for (const [c, p] of b.world.blocks) expect(again.world.blocks.get(c)).toEqual(p);
    for (const [i, h] of fixture.ground) expect(again.terrain.height[i]).toBe(h);
  }, 240_000);
});
