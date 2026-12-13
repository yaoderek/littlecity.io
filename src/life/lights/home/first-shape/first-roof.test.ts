// The first roof is never a Discovery (Home 05c; ./first-shape.rules.ts holds the rules' own finds until the
// town's third Block): on fifty landings, the roof set down where the guide marks its square costs its Block
// and pays nothing; and where the rules call a lone roof a Lookout cottage (the island's highest ground), the
// second Block's shape is still the first Discovery and the cottage is found with the third Block, told.
import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import { setMapSize } from '@/core/grid';
import { Stage } from '@/app/lights-ready';
import { contentOf, loadContentRules } from '@/empire/lights/shared/content';
import { setBuildGate } from '@/world/world';
import { firstRoof, roofAt, setHouse } from '../scenes/second-block.scene';
import rules, { PAY, SHAPE_ENTRY } from './first-shape.rules';

beforeAll(async () => {
  await loadContentRules();
});
afterAll(() => {
  setBuildGate(null);
  setMapSize(48);
});

interface Told {
  entry: string;
  blocks: number;
}

function landing(seed: number) {
  const st = new Stage(seed);
  const told: Told[] = [], paid: number[] = [];
  const at = roofAt(st);
  firstRoof(st, at);
  st.e.on('discovered', (d) => told.push({ entry: d.entry, blocks: d.blocks }));
  st.e.on('blocks', (b) => paid.push(b.n));
  /**
   * The town shown to the rules as the game shows it where the first plot is on the island's highest ground:
   * the roof's house is the rules' Lookout cottage (R-H14; the game works a town out with its own island's
   * heights, this stage with the whole world's, so the name is given here).
   */
  const lookOnAHeight = (e = st.e): void => {
    const { shape, dressing } = st.look();
    const id = shape.structureAt.get(st.b.cell(at[0], st.b.onTerrain(at[0], at[1]) - 1, at[1]))!;
    const roles = new Map(shape.roles);
    roles.set(id, { ...roles.get(id)!, role: 'lookout-cottage' });
    e.see(st.b.world, { ...shape, roles }, dressing, st.field);
  };
  const set = (x: number, z: number): void => {
    setHouse(st, 'more', x, z);
    // (The shell looks again when the dressing comes: nothing new may be found by looking twice.)
    for (let i = 0; i < 2; i++) {
      lookOnAHeight();
      st.tick(1);
    }
  };
  return { st, at, told, paid, set, lookOnAHeight };
}

describe('the first roof, on fifty landings', () => {
  for (let from = 1; from <= 50; from += 10) {
    test(`seeds ${from} to ${from + 9}: by the fire, the count is 5 and nothing is found`, { timeout: 200_000 }, () => {
      for (let seed = from; seed < from + 10; seed++) {
        const { st, at } = landing(seed);
        const why = `seed ${seed}, roof at ${at.join(',')}`;
        expect(Math.hypot(at[0] - Math.floor(st.fire.x), at[1] - Math.floor(st.fire.z)), why).toBeLessThanOrEqual(3.3);
        expect(st.e.blocks, why).toBe(5);
        expect((st.e.snapshot() as { discovered: string[] }).discovered, why).toEqual([]);
        expect(contentOf(st.e, rules)!.found(), why).toEqual([]);
        expect(st.e.knows('almanac'), why).toBe(false);
      }
    });
  }
});

describe('a first roof on a height', () => {
  for (const seed of [23, 7]) {
    test(`seed ${seed}: it pays nothing; the second Block’s shape is the first Discovery; the Lookout cottage is found with the third Block, told, and the count adds up`, { timeout: 120_000 }, () => {
      const { st, at, told, paid, set, lookOnAHeight } = landing(seed);
      lookOnAHeight();
      st.tick(1);
      expect(told).toEqual([]);
      expect(st.e.blocks).toBe(5);
      // Opened again as saved (a town of one Block): still nothing found, nothing paid.
      const again = st.fresh(JSON.parse(JSON.stringify(st.e.snapshot())));
      lookOnAHeight(again);
      expect(again.blocks).toBe(5);
      expect((again.snapshot() as { discovered: string[] }).discovered).toEqual([]);
      // The second Block, on top: the Tall house and nothing else, however often the town is looked at.
      set(at[0], at[1]);
      expect(told).toEqual([{ entry: SHAPE_ENTRY.top, blocks: PAY.first }]);
      expect(st.e.blocks).toBe(5 - 1 + PAY.first);
      // The third Block, another storey: now what the rules find in the town, each told.
      set(at[0], at[1]);
      expect(told.slice(1).map((d) => d.entry)).toContain('lookout-cottage');
      for (const d of told) expect(d.blocks, d.entry).toBeGreaterThan(0);
      // Every Block that came was told: the count is the six, less the three set down, plus each telling.
      expect(st.e.blocks).toBe(6 - 3 + told.reduce((n, d) => n + d.blocks, 0));
      expect(paid.reduce((n, b) => n + b, 0)).toBe(told.reduce((n, d) => n + d.blocks, 0));
    });
  }
});
