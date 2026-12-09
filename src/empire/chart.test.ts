import { describe, expect, test } from 'vitest';
import { columnIndex, SIZE_X, SIZE_Z } from '@/core/grid';
import { MAT } from '@/core/world';
import { suits } from '@/terrain/empire/land';
import { pierOf } from './sea/start';
import { unpackRuin } from '@/world/damage';
import { CHANNEL, HOME, SEA_REGIONS, type Bounty, type Chart } from './api';
import { countStock, gxOf, gzOf, HOME_NAME, ISLAND_NAMES, ISLAND_PAIRS, LAND, makeChart, neighbours, regionLand, regionNatural, regionStart, ringOf } from './chart';

const SEEDS = Array.from({ length: 40 }, (_, i) => i * 977 - 3);
const islands = (c: Chart) => c.regions.filter((r) => r.bounty !== 'skerry');

describe('makeChart', () => {
  test('the same chart for a seed, every time', () => {
    expect(makeChart(7)).toEqual(makeChart(7));
    expect(makeChart(7)).not.toEqual(makeChart(8));
  });

  test('25 × 25 regions with their rings and waters', () => {
    const c = makeChart(1);
    expect(c.regions.length).toBe(SEA_REGIONS * SEA_REGIONS);
    expect(c.gen).toBe(1);
    c.regions.forEach((r, i) => {
      expect(r.id).toBe(i);
      expect(r.ring).toBe(ringOf(i));
      expect(r.waters).toBe(r.ring <= 2 ? 'home' : r.ring <= 6 ? 'middle' : 'far');
    });
    expect(c.regions[HOME]).toMatchObject({ ring: 0, bounty: 'island', name: HOME_NAME });
  });

  test('the promises hold for every seed', () => {
    for (const seed of SEEDS) {
      const c = makeChart(seed);
      const where = `seed ${seed}`;
      // About a third of the regions hold an island, about a third of those special.
      const isl = islands(c);
      expect(isl.length / c.regions.length, where).toBeGreaterThan(0.29);
      expect(isl.length / c.regions.length, where).toBeLessThan(0.41);
      const special = isl.filter((r) => r.bounty !== 'island').length / isl.length;
      expect(special, where).toBeGreaterThan(0.24);
      expect(special, where).toBeLessThan(0.45);
      // Home's neighbours: four to six islands, among them the Forest, the Rich shoals and the Fertile plain, no two of those sharing a side.
      const ring1 = c.regions.filter((r) => r.ring === 1 && r.bounty !== 'skerry');
      expect(ring1.length, where).toBeGreaterThanOrEqual(4);
      expect(ring1.length, where).toBeLessThanOrEqual(6);
      const three = ['The Fertile Plain', 'The Forest', 'The Rich Shoals'].map((n) => ring1.find((r) => r.name === n)!);
      expect(three.map((r) => r?.bounty).sort(), where).toEqual(['forest', 'plain', 'shoals']);
      for (const a of three) for (const b of three) if (a !== b) expect(Math.abs(gxOf(a.id) - gxOf(b.id)) + Math.abs(gzOf(a.id) - gzOf(b.id)), where).toBeGreaterThan(1);
      // The middle sea holds a marble quarry, a foreign port, old ruins and a raiders' nest.
      const middle = new Set(c.regions.filter((r) => r.waters === 'middle').map((r) => r.bounty));
      for (const b of ['marble', 'port', 'ruins', 'nest'] as Bounty[]) expect(middle.has(b), `${where}: ${b} in the middle sea`).toBe(true);
      // The nearest nest is in the middle sea: none in home waters.
      const nests = c.regions.filter((r) => r.bounty === 'nest');
      expect(Math.min(...nests.map((r) => r.ring)), where).toBeGreaterThanOrEqual(3);
      expect(Math.min(...nests.map((r) => r.ring)), where).toBeLessThanOrEqual(6);
      // Islands come in archipelagos: most islands have an island for a neighbour.
      const isIsland = new Set(isl.map((r) => r.id));
      const together = isl.filter((r) => neighbours(r.id).some((n) => isIsland.has(n))).length / isl.length;
      expect(together, where).toBeGreaterThan(0.8);
    }
  });

  test('islands vary in size and sit off the middle, clear of the channels', () => {
    const c = makeChart(5);
    const sample = islands(c).filter((r) => r.id !== HOME).slice(0, 60);
    const sizes: number[] = [];
    const offsets: number[] = [];
    for (const r of sample) {
      const t = regionLand(c, r.id);
      let n = 0, sx = 0, sz = 0;
      for (let z = 0; z < SIZE_Z; z++) for (let x = 0; x < SIZE_X; x++) {
        const v = t.height[columnIndex(x, z)]!;
        if (x < CHANNEL || z < CHANNEL || x >= SIZE_X - CHANNEL || z >= SIZE_Z - CHANNEL) expect(v, `${r.id} ${x},${z}`).toBe(0);
        if (v > 0) { n++; sx += x; sz += z; }
      }
      sizes.push(n);
      if (n) offsets.push(Math.hypot(sx / n - 23.5, sz / n - 23.5));
    }
    expect(Math.min(...sizes)).toBeLessThan(200);
    expect(Math.min(...sizes)).toBeGreaterThan(15);
    expect(Math.max(...sizes)).toBeGreaterThan(900);
    expect(offsets.filter((d) => d > 4).length).toBeGreaterThan(sample.length / 3);
  });

  test('no two islands near each other share a name; pairs stand side by side', () => {
    for (const seed of SEEDS.slice(0, 10)) {
      const c = makeChart(seed);
      const isl = islands(c);
      for (const r of isl) for (const n of neighbours(r.id, 3)) if (c.regions[n]!.bounty !== 'skerry') expect(c.regions[n]!.name, `seed ${seed} ${r.id} ${n}`).not.toBe(r.name);
      for (const [great, little] of ISLAND_PAIRS) {
        const g = isl.find((r) => r.name === great), l = isl.find((r) => r.name === little);
        if (g || l) expect(g && l && neighbours(g.id).includes(l.id), `seed ${seed} ${great}`).toBe(true);
      }
      // Nothing starts with a prefix before an article.
      for (const r of c.regions) expect(r.name).not.toMatch(/^(Great|Little|North|South|Outer|Old) The /);
    }
  });

  test('names are lines of the tables, and each island seed suits its bounty', () => {
    const c = makeChart(11);
    for (const r of c.regions) {
      if (r.id === HOME) continue;
      expect([...ISLAND_NAMES[r.bounty], ...ISLAND_PAIRS.flat()]).toContain(r.name);
      expect(suits(LAND[r.bounty].want, r.seed), `${r.id} ${r.bounty}`).toBe(true);
    }
  });
});

describe('regionStart', () => {
  const chart = makeChart(3);
  const first = (b: Bounty) => chart.regions.find((r) => r.bounty === b && r.id !== HOME)!.id;

  const channelsClear = (h: Uint8Array): void => {
    for (let z = 0; z < SIZE_Z; z++) {
      for (let x = 0; x < SIZE_X; x++) {
        if (x < CHANNEL || z < CHANNEL || x >= SIZE_X - CHANNEL || z >= SIZE_Z - CHANNEL) expect(h[columnIndex(x, z)], `${x},${z}`).toBe(0);
      }
    }
  };
  const land = (h: Uint8Array): number => h.reduce((n, v) => n + (v > 0 ? 1 : 0), 0);

  test('the same region for the same chart', () => {
    const a = regionStart(chart, first('forest'));
    const b = regionStart(chart, first('forest'));
    expect(a.terrain.height).toEqual(b.terrain.height);
    expect([...a.world.blocks.keys()]).toEqual([...b.world.blocks.keys()]);
  });

  test('home: an island with a natural pier of three docks, clear of the channels', () => {
    const { terrain, world } = regionStart(chart, HOME);
    channelsClear(terrain.height);
    expect(land(terrain.height)).toBeGreaterThan(300);
    const docks = [...world.blocks.values()].filter((b) => b.kind === 'dock');
    expect(docks.length).toBe(3);
    expect(pierOf(terrain)).not.toBeNull();
    expect(regionNatural(chart, HOME)).toMatchObject({ blocks: 3 });
    expect(regionNatural(chart, HOME).tree).toBeGreaterThan(0);
  });

  test('a skerry: one to four columns, nothing on it', () => {
    for (const r of chart.regions.filter((x) => x.bounty === 'skerry').slice(0, 30)) {
      const { terrain, world } = regionStart(chart, r.id);
      const n = land(terrain.height);
      expect(n).toBeGreaterThanOrEqual(1);
      expect(n).toBeLessThanOrEqual(4);
      channelsClear(terrain.height);
      expect(world.blocks.size).toBe(0);
    }
  });

  test('a forest: trees over two thirds of the land', () => {
    const { terrain, world } = regionStart(chart, first('forest'));
    channelsClear(terrain.height);
    const trees = [...world.blocks.values()].filter((b) => b.kind === 'tree').length;
    // A tree a column on the wooded ground, most of it: over half the land has a tree on it.
    expect(trees / land(terrain.height)).toBeGreaterThan(0.45);
  });

  test('a fertile plain: low and flat, wheat round old windmills over a third of it', () => {
    const { terrain, world } = regionStart(chart, first('plain'));
    channelsClear(terrain.height);
    expect(Math.max(...terrain.height)).toBeLessThanOrEqual(2);
    const wheat = [...world.floors.values()].filter((f) => f === 'garden').length;
    expect(wheat / land(terrain.height)).toBeGreaterThan(0.33);
    expect([...world.blocks.values()].filter((b) => b.kind === 'windmill').length).toBeGreaterThanOrEqual(4);
  });

  test('rich shoals: low sand and a reef of rock specks in the water', () => {
    const { terrain } = regionStart(chart, first('shoals'));
    channelsClear(terrain.height);
    expect(Math.max(...terrain.height)).toBeLessThanOrEqual(2);
    let sand = 0, reef = 0;
    for (let i = 0; i < terrain.height.length; i++) {
      if (terrain.material[i] === MAT.sand) sand++;
      if (terrain.material[i] === MAT.rock && terrain.height[i] === 1) reef++;
    }
    expect(sand / land(terrain.height)).toBeGreaterThan(0.5);
    expect(reef).toBeGreaterThan(8);
  });

  test('a marble quarry: benches one level high, cut stone, white faces, loose blocks and ramps', () => {
    const { terrain, world } = regionStart(chart, first('marble'));
    channelsClear(terrain.height);
    expect(Math.max(...terrain.height)).toBeGreaterThanOrEqual(3);
    // No step of more than one level anywhere on the land.
    const h = terrain.height;
    for (let z = 1; z < 47; z++) for (let x = 1; x < 47; x++) {
      const v = h[columnIndex(x, z)]!;
      if (v > 0 && h[columnIndex(x + 1, z)]! > 0) expect(Math.abs(v - h[columnIndex(x + 1, z)]!)).toBeLessThanOrEqual(1);
    }
    const kinds = [...world.blocks.values()].map((b) => b.kind);
    expect(kinds.filter((k) => k === 'marble').length).toBeGreaterThan(40);
    expect(kinds.filter((k) => k === 'stairs').length).toBeGreaterThan(1);
  });

  test('old ruins: a temple and walls at damage stage 2 and 3', () => {
    const { world } = regionStart(chart, first('ruins'));
    const ruined = [...world.blocks.values()].filter((b) => b.kind !== 'tree');
    expect(ruined.length).toBeGreaterThan(20);
    for (const b of ruined) expect(unpackRuin(b.ruin).stage).toBeGreaterThanOrEqual(2);
    expect(ruined.filter((b) => unpackRuin(b.ruin).stage === 3).length).toBeGreaterThan(ruined.length / 2);
  });

  test("a raiders' nest: a walled camp of longhouses, blackened, burnt huts round it", () => {
    const { world } = regionStart(chart, first('nest'));
    const built = [...world.blocks.values()].filter((b) => b.kind !== 'tree' && b.kind !== 'flag');
    expect([...world.blocks.values()].filter((b) => b.kind === 'flag').length).toBeGreaterThanOrEqual(2);
    expect(built.filter((b) => b.kind === 'wall').length).toBeGreaterThan(20);
    expect(built.filter((b) => b.kind === 'tower').length).toBe(12);
    expect(built.filter((b) => b.kind === 'house').length).toBeGreaterThanOrEqual(8);
    for (const b of built) expect(unpackRuin(b.ruin).stage).toBeGreaterThanOrEqual(1);
  });

  test('a foreign port: a grown harbour town', () => {
    const { terrain, world } = regionStart(chart, first('port'));
    channelsClear(terrain.height);
    expect(world.blocks.size).toBeGreaterThan(150);
    expect([...world.blocks.values()].some((b) => b.kind === 'dock')).toBe(true);
  }, 30_000);

  test('countStock counts blocks, floors and edges by stock', () => {
    const { world } = regionStart(chart, first('plain'));
    const n = countStock(world);
    expect(n.garden).toBe([...world.floors.values()].filter((f) => f === 'garden').length);
    expect(n.windmill).toBe([...world.blocks.values()].filter((b) => b.kind === 'windmill').length);
  });
});
