// (World 06) The old-save move, on a real old save: ./fixtures/shape4-save.json, written by the trunk's code before
// World 06 (./fixtures/make-shape4-save.mjs): landing shape 4 on seed 7, the 512 chart, her town of 40 pieces round
// the fire, five pieces on ground she raised on the Drowned Cathedral's old island, the World Tree's light lit, a cog
// at home and a skiff anchored out at (300, 300). Opened as a player opens it (bootLights, from the shelf), it must
// come back on the wide chart with nothing of hers lost (./relay.ts).
import '@/life/lights/towns/grow';
import { readFileSync } from 'node:fs';
import { afterAll, describe, expect, test } from 'vitest';
import { keyX, keyY, keyZ, setMapSize, type CellKey } from '@/core/grid';
import type { Block } from '@/core/world';
import { bootLights, runLights, type Shelf } from '@/app/lights';
import { resolveShape } from '@/resolve/index';
import { spentIn } from '@/empire/lights/shared/blocks';
import { isWorlds } from '@/empire/lights/shared/own';
import { setBuildGate } from '@/world/world';
import { CHART_SIZE, NEAR_SIZE, SLOTS } from './chart';
import { LANDING } from './empire-world';
import { placeVersions, setPlaceMaker, type PlaceMaker } from './places';
import { outerHash } from './relay';

afterAll(() => {
  setMapSize(48);
  setBuildGate(null);
});

/** The fixture as written: its pieces [cell, kind, colour, rot, seq, style, ruin], its `seen` as runs [from, length]. */
interface Fixture {
  size: number;
  blocks: [number, string, number, number, number, number, number][];
  seen: { runs: [number, number][] };
  state: { landing: number; empire: { baseSeq: number; naturalEdges: number[]; relit: { id: string }[] } };
}
const fixture = JSON.parse(readFileSync(new URL('./fixtures/shape4-save.json', import.meta.url), 'utf8')) as Fixture;
/** The fixture as the shelf held it: its `seen` (written as runs) back as the 512 × 512 bytes it was. */
function oldRecord(): unknown {
  const seen = new Uint8Array(512 * 512);
  for (const [from, n] of fixture.seen.runs) seen.fill(1, from, from + n);
  return { ...structuredClone(fixture), seen };
}
function memoryShelf(rec: unknown): Shelf & { rows: Map<string, unknown> } {
  const rows = new Map<string, unknown>([['main', rec]]);
  return { rows, get: async (id) => structuredClone(rows.get(id) ?? null), put: async (r) => (rows.set(r.id, structuredClone(r)), true) };
}
const params = new URLSearchParams('empire=1');
const old = fixture.state.empire;
const kx = (c: number): number => keyX(c as CellKey), kz = (c: number): number => keyZ(c as CellKey);
/** Her pieces in the old record: [cell, kind, seq] (numbered from its baseSeq). */
const hers = fixture.blocks.filter((b) => b[4] >= old.baseSeq);
const nearHers = hers.filter((b) => kx(b[0]) < NEAR_SIZE && kz(b[0]) < NEAR_SIZE);
const outerHers = hers.filter((b) => !(kx(b[0]) < NEAR_SIZE && kz(b[0]) < NEAR_SIZE));

describe('an Empire saved on the 512 chart (landing shape 4) opens on the wide chart', () => {
  test('the fixture is what it says', () => {
    expect(fixture.size).toBe(512);
    expect(fixture.state.landing).toBe(4);
    expect(nearHers).toHaveLength(40);
    expect(outerHers).toHaveLength(5);
  });

  test('her town, her ground, her lights and her ships are kept, and nothing of the world is hers', async () => {
    const shelf = memoryShelf(oldRecord());
    const b = (await bootLights(params, 10, async () => shelf))!;
    expect(b.keeps).toBe(true);
    expect(b.plan.size).toBe(CHART_SIZE);
    expect(b.state.landing).toBe(LANDING);
    expect(b.state.outer).toBe(outerHash());
    const e = b.state.empire as { baseSeq: number; laid: [number, number][]; relit: { id: string; x: number; z: number }[]; naturalEdges: number[]; ships: { id: number; kind: string }[] };
    // Her 40 near pieces and her 5 on the Cathedral's old island: the same cells, the same kinds, still hers.
    for (const [c, kind] of hers) {
      const p = b.world.blocks.get(c as CellKey);
      expect(p?.kind, `${kx(c)},${kz(c)}`).toBe(kind);
      expect(isWorlds(p!.seq, e)).toBe(false);
    }
    // The 5 stand on their ground (raised one level: the land edit under each, kept).
    for (const [c] of outerHers) {
      const i = kx(c) + kz(c) * CHART_SIZE;
      expect(b.terrain.height[i], `${kx(c)},${kz(c)}`).toBe(keyY(c as CellKey));
      expect(b.terrain.material[i]).not.toBe(0);
    }
    // The World Tree is lit at its new place.
    const tree = b.plan.lighthouses!.find((l) => l.id === 'wonder-world-tree')!;
    const slot = SLOTS.find((s) => s.id === 'world-tree')!;
    expect(Math.abs(tree.x - slot.x)).toBeLessThan(slot.across / 2);
    expect(e.relit.find((r) => r.id === 'wonder-world-tree')).toMatchObject({ x: tree.x, z: tree.z });
    // The cog at home, the skiff at her home berth: the skiff's pose out at (300, 300) is forgotten.
    expect(e.ships.map((s) => s.kind)).toEqual(['cog', 'skiff']);
    expect((b.state.voyage as { ships?: Record<string, unknown> }).ships ?? {}).toEqual({});
    // What she has spent is what it was.
    const before = spentIn(
      // (World 07: the fences and walls of the near sea; the outer sea's are today's places', the world's.)
      {
        ...b.world,
        blocks: new Map(fixture.blocks.map(([c, kind, color, rot, seq]) => [c as CellKey, { kind, color, rot, seq } as Block])),
        edges: new Map([...b.world.edges].filter(([k]) => kx(k >> 1) < NEAR_SIZE && kz(k >> 1) < NEAR_SIZE)),
      },
      old.baseSeq,
      new Set(old.naturalEdges),
    );
    const after = spentIn(b.world, e, new Set(e.naturalEdges));
    expect(after.blocks).toBe(before.blocks);
    expect(after.squares).toBe(before.squares);
    expect(after.specials).toEqual(before.specials);
    // No wonder piece is hers; every built wonder stands, at its new slot.
    for (const w of b.plan.wonders ?? []) {
      expect(w.built, w.id).toBe(true);
      for (const c of w.cells ?? []) {
        const p = b.world.blocks.get(c);
        if (p) expect(isWorlds(p.seq, e), w.id).toBe(true);
      }
    }
    expect(e.laid).toHaveLength(1);

    // Saved as the game saves it, and opened again: nothing changes.
    runLights(b, b.world, resolveShape(b.world, b.terrain), () => {}, () => 11);
    await new Promise((r) => setTimeout(r, 30));
    const again = (await bootLights(params, 12, async () => shelf))!;
    const e2 = again.state.empire as typeof e;
    expect(e2.laid).toEqual(e.laid);
    expect(again.world.blocks.size).toBe(b.world.blocks.size);
    for (const [c, p] of b.world.blocks) expect(again.world.blocks.get(c)).toEqual(p);
    for (const [c] of outerHers) {
      const i = kx(c) + kz(c) * CHART_SIZE;
      expect(again.terrain.height[i]).toBe(b.terrain.height[i]);
    }
    expect(e2.relit).toEqual(e.relit);
  }, 120_000);

  // (World 07) A save on the wide chart from before the places: its outer sea had none. Opened today, its outer sea
  // is laid anew with them, and nothing of hers is lost.
  test('a save from before the places is laid anew with them, losing nothing', async () => {
    const recipes = import.meta.glob<{ make: PlaceMaker; version?: number }>('/src/life/lights/places/*/*.place.ts', { eager: true });
    const kinds = placeVersions().map(([k]) => k);
    expect(kinds.length).toBeGreaterThanOrEqual(8);
    // Before: no recipes, so no places (as the trunk before World 07 laid it).
    for (const k of kinds) setPlaceMaker(k, null);
    const before = outerHash();
    const shelf = memoryShelf(oldRecord());
    const b = (await bootLights(params, 10, async () => shelf))!;
    expect(b.plan.places ?? []).toEqual([]);
    runLights(b, b.world, resolveShape(b.world, b.terrain), () => {}, () => 11);
    await new Promise((r) => setTimeout(r, 30));
    const e = b.state.empire as { baseSeq: number; laid: [number, number][]; relit: unknown[]; naturalEdges: number[] };
    const spent = spentIn(b.world, e, new Set(e.naturalEdges));
    const mine = [...b.world.blocks].filter(([, p]) => !isWorlds(p.seq, e));
    // Today: the recipes back.
    for (const [path, r] of Object.entries(recipes)) setPlaceMaker(path.split('/').at(-2)!, r.make, r.version ?? 1);
    expect(outerHash()).not.toBe(before);
    const a = (await bootLights(params, 12, async () => shelf))!;
    const e2 = a.state.empire as typeof e;
    expect(a.state.outer).toBe(outerHash());
    // Her pieces: every one where it was, the same, still hers; what she has spent, the same.
    expect(mine.length).toBeGreaterThanOrEqual(45);
    for (const [c, p] of mine) {
      const q = a.world.blocks.get(c);
      expect(q?.kind, `${kx(c)},${kz(c)}`).toBe(p.kind);
      expect(isWorlds(q!.seq, e2)).toBe(false);
    }
    const after = spentIn(a.world, e2, new Set(e2.naturalEdges));
    expect(after.blocks).toBe(spent.blocks);
    expect(after.squares).toBe(spent.squares);
    expect(after.specials).toEqual(spent.specials);
    expect(e2.relit).toEqual(e.relit);
    // The places stand, the world's.
    const places = a.plan.places ?? [];
    expect(places.length).toBeGreaterThanOrEqual(10);
    for (const p of places) {
      for (const c of p.cells) {
        const q = a.world.blocks.get(c);
        if (q) expect(isWorlds(q.seq, e2), p.id).toBe(true);
      }
      expect(p.cells.filter((c) => a.world.blocks.has(c)).length, p.id).toBeGreaterThan(0);
    }
  }, 120_000);
  // (World 08) A save where she has taken an outpost and beaten a raider camp: laid anew (a recipe changed), the
  // outpost comes back taken and without its guns, its light kept by id, and the camp's tents lie in rubble.
  test('a taken outpost and a beaten camp stay so when the sea is laid again', async () => {
    const rec = oldRecord() as { state: { empire: Record<string, unknown> } };
    rec.state.empire.content = { places: { done: ['scorch-bay'], taken: ['cinder-point'], named: [], charts: [] } };
    const shelf = memoryShelf(rec);
    const b = (await bootLights(params, 14, async () => shelf))!;
    const box = (id: string): [number, number, number, number] => (b.plan.places ?? []).find((p) => p.id === id)!.box;
    const inBox = (c: CellKey, [x0, z0, x1, z1]: [number, number, number, number]): boolean => keyX(c) >= x0 && keyX(c) < x1 && keyZ(c) >= z0 && keyZ(c) < z1;
    const pieces = (id: string): Block[] => [...b.world.blocks].filter(([c]) => inBox(c, box(id))).map(([, p]) => p);
    expect(pieces('cinder-point').length).toBeGreaterThan(10);
    expect(pieces('cinder-point').filter((p) => p.kind === 'cannon')).toEqual([]);
    // Tallow Rock, not taken, keeps its guns.
    expect(pieces('tallow-rock').filter((p) => p.kind === 'cannon').length).toBeGreaterThanOrEqual(2);
    const tents = pieces('scorch-bay').filter((p) => p.kind === 'stall');
    expect(tents.length).toBeGreaterThan(0);
    for (const t of tents) expect(t.ruin ?? 0).toBeGreaterThan(0);
    const bag = (b.state.empire as { content: { places: { taken: string[]; done: string[] } } }).content.places;
    expect(bag.taken).toEqual(['cinder-point']);
    expect(bag.done).toEqual(['scorch-bay']);
  }, 120_000);
});
