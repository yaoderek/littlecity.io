// The rules that number columns, on the Empire's chart: a little harbour with a street, a ford and an orchard stands the
// same at the far end of a 1024 map as on the island (their columns were numbered x + z * 64, which there ran them
// together: no cobbles along a quay, a ford's stones laid somewhere else, no braces under a dock).

import { afterAll, describe, expect, test } from 'vitest';
import { COLUMNS, columnIndex, columnKey, columnKeyX, columnKeyZ, keyX, keyZ, MAP_DEFAULT, setMapSize, withScanBox } from '@/core/grid';
import { drawDock } from '@/gen/dock/dock.gen';
import { MeshBuilder, triangleCount } from '@/gen/mesh';
import { resolveTown } from '@/resolve/index';
import RD01 from '@/rules/roles/R-D01.quay.rule';
import { flatTerrain, TownBuilder } from '@/scenario';
import { emptyWorld } from '@/world/world';
import { orchards } from './orchards.fact';
import U20 from './U20.quay-apron.rule';
import U22 from './U22.ford.rule';

afterAll(() => setMapSize(MAP_DEFAULT));

/** The same little harbour with its corner at (ox, oz) of a map `size` a side, told in its own columns. */
function harbour(size: number, ox: number, oz: number) {
  setMapSize(size);
  const height = new Uint8Array(COLUMNS).fill(1), material = new Uint8Array(COLUMNS).fill(2);
  const sea = (x0: number, z0: number, x1: number, z1: number): void => {
    for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) height[columnIndex(ox + x, oz + z)] = 0;
  };
  sea(0, 24, 30, 30); // the sea south of the town
  sea(0, 4, 20, 5); // a stream two wide
  const terrain = { ...flatTerrain(3), height, material };
  const b = new TownBuilder(emptyWorld(3), terrain);
  for (let x = 4; x <= 14; x++) b.block('dock', ox + x, 0, oz + 24);
  b.path(ox + 2, oz + 22, ox + 18, oz + 22);
  b.path(ox + 8, oz + 1, ox + 8, oz + 3);
  b.path(ox + 8, oz + 6, ox + 8, oz + 8);
  for (let x = 0; x < 3; x++) for (let z = 0; z < 3; z++) b.block('tree', ox + 22 + x * 2, 1, oz + 8 + z * 2);
  return withScanBox(ox - 4, oz - 4, ox + 36, oz + 36, () => {
    const { shape, dressing } = resolveTown(b.world, terrain, { rules: [RD01, U20, U22] });
    const own = (c: number): string => `${keyX(c) - ox},${keyZ(c) - oz}`;
    const props = (type: string): string[] => dressing.props.flatMap((p) => (p.type === type && 'cell' in p.at ? [own(p.at.cell)] : [])).sort();
    const dock = [...shape.structures.values()].find((s) => s.kind === 'dock')!;
    const timber = new MeshBuilder({ ink: dock.id });
    drawDock(timber, dock, shape);
    return { cobbles: props('paving'), stones: props('stepping-stones'), orchards: orchards(shape.facts).list.map((o) => o.trees.map(own).sort()), timber: triangleCount(timber.build()) };
  });
}

describe('a harbour on the Empire’s chart', () => {
  const here = harbour(48, 5, 5);
  test('it has all it is asked for on the island', () => {
    expect(here.cobbles.length).toBeGreaterThan(8);
    expect(here.stones).toEqual(['8,4', '8,5']);
    expect(here.orchards.map((o) => o.length)).toEqual([9]);
  });
  // (Across a 64-column line both ways, and across the middle of the chart.)
  test.each([[48, 50], [501, 503], [901, 700]])('at %i, %i it is the same', (x, z) => {
    expect(harbour(1024, x, z)).toEqual(here);
  });
  test('a column’s own number is read back as it was, and a step past the edge is no other column', () => {
    for (const [x, z] of [[0, 0], [63, 1], [64, 0], [1023, 1023], [500, 777]] as const) expect([columnKeyX(columnKey(x, z)), columnKeyZ(columnKey(x, z))]).toEqual([x, z]);
    expect(new Set([columnKey(-1, 5), columnKey(1023, 4), columnKey(1024, 4), columnKey(0, 5), columnKey(63, 4)]).size).toBe(5);
  });
});
