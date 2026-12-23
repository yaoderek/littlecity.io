// Facts joined from districts (./joined.ts): on a real Empire world (the prepared town, seed 7), the whole
// world's land uses, orchards, roofs, berths and meadow asked of the district resolver's joined plan are the same as those worked out
// over the whole world at once.
import { afterAll, describe, expect, test } from 'vitest';
import { keyX, keyZ, setMapSize, withScanBox } from '@/core/grid';
import { readyBoot } from '@/app/lights-ready';
import { landUse } from '@/rules/urban/land-use.fact';
import { orchards } from '@/rules/urban/orchards.fact';
import { findBerths } from '@/rules/life/berths.fact';
import { meadowOf } from '@/rules/life/L34.grazers.rule';
import { roofRegions } from './facts/roofs.fact';
import { setBuildGate } from '@/world/world';
import { createDistrictResolver } from './districts';
import { createFacts } from './facts/api';
import { islandOf } from '@/terrain/land';

afterAll(() => {
  setBuildGate(null);
  setMapSize(48);
});

describe('facts joined from districts', () => {
  test('land uses, orchards, roofs, berths and the meadow: the districts joined are the whole world’s', () => {
    const boot = readyBoot(new URLSearchParams('empire=new&ready=town'), 1_800_000_000_000, []);
    const r = createDistrictResolver(boot.terrain);
    const shape = r.update(boot.world);
    const joined = landUse(shape.facts);
    // The same plan's facts, worked out over the whole world (no join).
    const whole = createFacts({ ...shape, world: boot.world, terrain: islandOf(boot.world, boot.terrain) });
    whole.attachShape(shape);
    const all = withScanBox(0, 0, 9999, 9999, () => landUse(whole));
    const sig = (u: typeof joined): string[] =>
      [...u.byCell].map(([c, x]) => `${keyX(c)},${keyZ(c)}:${x.use}`).sort();
    expect(sig(joined)).toEqual(sig(all));
    expect(joined.fields.map((f) => `${f.kind}:${[...f.cells].sort().join(',')}`).sort()).toEqual(all.fields.map((f) => `${f.kind}:${[...f.cells].sort().join(',')}`).sort());
    expect(sig(joined).length).toBeGreaterThan(10);
    const oj = orchards(shape.facts), ow = withScanBox(0, 0, 9999, 9999, () => orchards(whole));
    expect(oj.list.map((o) => [...o.trees].sort().join(',')).sort()).toEqual(ow.list.map((o) => [...o.trees].sort().join(',')).sort());
    const roofs = (r: ReturnType<typeof roofRegions>): string[] => r.list.map((x) => `${x.structure}/${x.index}:${x.cells.join(',')}`);
    const rj = roofRegions(shape.facts);
    expect(roofs(rj)).toEqual(roofs(withScanBox(0, 0, 9999, 9999, () => roofRegions(whole))));
    expect(rj.list.length).toBeGreaterThan(20);
    // (Read through the districts' own maps: each roof by its house and by its cells.)
    for (const x of rj.list) {
      expect(rj.byStructure.get(x.structure)).toContain(x);
      for (const c of x.cells) expect(rj.byCell.get(c)).toBe(x);
    }
    for (const o of oj.list) for (const t of o.trees) expect(oj.byTree.get(t)).toBe(o);
    const berths = (b: ReturnType<typeof findBerths>): string[] => b.map((x) => `${x.key}/${x.cells}/${x.level}`);
    expect(berths(findBerths(shape.facts))).toEqual(berths(withScanBox(0, 0, 9999, 9999, () => findBerths(whole))));
    expect(findBerths(shape.facts).length).toBeGreaterThan(0);
    expect(meadowOf(shape.facts)).toEqual(withScanBox(0, 0, 9999, 9999, () => meadowOf(whole)));
    expect(meadowOf(shape.facts).length).toBeGreaterThan(30);
  });
});
