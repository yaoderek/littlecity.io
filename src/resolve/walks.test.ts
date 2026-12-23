// The districts' walking graphs read as one (walks.ts) say what the one graph joined from them says (districts.ts
// joinNavs): the same places, links, doors, parts and single-file stretches, and the same ways between them.
import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import { NO_CELL, setMapSize } from '@/core/grid';
import { createRouter } from '@/life/people/route';
import { nearestNode, nodeCentre } from '@/life/people/walk';
import { applyEdit } from '@/world/world';
import { randomEdit } from '@/scenario/edits';
import { generateOneWorld } from '@/townmaker/oneworld';
import { createDistrictResolver } from './districts';
import { dressingsOf } from './parts';
import type { DressingPlan, NavDoor, NavGraph } from './plan';
import { surfaceAt, Walks, walksOf } from './walks';

let dressing: DressingPlan, whole: NavGraph, walks: Walks;
beforeAll(() => {
  setMapSize(128);
  const ow = generateOneWorld(3, 128, 2), r = createDistrictResolver(ow.terrain);
  let w = ow.world;
  for (let i = 0; i < 40; i++) {
    const e = randomEdit(w, ow.terrain, 77, i);
    if (e) w = applyEdit(w, ow.terrain, e);
  }
  r.update(w);
  dressing = r.poll()!.dressing;
  whole = dressing.nav;
  walks = walksOf(dressing);
});
afterAll(() => setMapSize(48));

const told = (d: NavDoor, cell: number | null): unknown => ({ ...d, node: cell });
const doorsIn = (g: NavGraph, of: readonly NavDoor[]): unknown[] => of.map((d) => told(d, d.node < 0 ? null : g.nodes[d.node]!.cell));
const doorsHere = (of: readonly NavDoor[]): unknown[] => of.map((d) => told(d, d.node < 0 ? null : walks.node(d.node).cell));

describe('the districts’ walking graphs read as one', () => {
  test('hold the places of the joined graph, each found by its cell, in the same parts', () => {
    expect(dressingsOf(dressing).length).toBeGreaterThan(1);
    expect(walks.size).toBe(whole.nodes.length);
    const order: number[] = [], partOf = new Map<number, number>();
    walks.each((n, i) => {
      order.push(n.cell);
      expect(walks.nodeAt.get(n.cell)).toBe(i);
      expect(walks.node(i)).toBe(n);
      expect(walks.has(i)).toBe(true);
      const joined = whole.part[whole.nodeAt.get(n.cell)!]!;
      expect(partOf.get(walks.part(i)) ?? joined).toBe(joined);
      partOf.set(walks.part(i), joined);
      expect(surfaceAt(walks, n.cell)).toBe(n.surface);
    });
    expect(order).toEqual(whole.nodes.map((n) => n.cell));
    expect(new Set(partOf.values()).size).toBe(partOf.size);
    const one = walks.part(walks.nodeAt.get(order[order.length - 1]!)!), of: number[] = [];
    walks.eachOf(one, (n) => of.push(n.cell));
    expect(of).toEqual(whole.nodes.filter((_, i) => whole.part[i] === partOf.get(one)).map((n) => n.cell));
  });

  test('and nothing where it has nothing', () => {
    expect(walks.nodeAt.get(NO_CELL)).toBeUndefined();
    expect(walks.has(-1)).toBe(false);
    expect(walks.has(walks.graphs[0]!.nodes.length)).toBe(false);
    expect(walks.part(-1)).toBe(-1);
    expect(walks.doorsOf(-5)).toHaveLength(0);
  });

  test('the links of a place, their ends, and the stretches they lie in', () => {
    const runs = new Map<number, number>();
    whole.nodes.forEach((n, i) => {
      const here = walks.nodeAt.get(n.cell)!, from = whole.linkStart[i]!;
      expect(walks.linkCount(here)).toBe(whole.linkStart[i + 1]! - from);
      for (let k = 0; k < walks.linkCount(here); k++) {
        const li = whole.linkOf[from + k]!, l = whole.links[li]!, id = walks.linkAt(here, k), said = walks.link(id);
        expect([said.via, said.cost, said.structure, said.seconds, said.post]).toEqual([l.via, l.cost, l.structure, l.seconds, l.post]);
        const far = walks.far(id, here);
        expect(walks.node(far).cell).toBe(whole.nodes[l.a === i ? l.b : l.a]!.cell);
        expect(walks.far(id, far)).toBe(here);
        expect(walks.lower(id, here)).toBe(l.a === i);
        const run = walks.run(id), joined = whole.runOf[li]!;
        expect(run < 0).toBe(joined < 0);
        if (run >= 0) expect(runs.get(run) ?? joined).toBe(joined);
        if (run >= 0) runs.set(run, joined);
        if (l.via === 'interior') expect(doorsHere([walks.doorAt(id, here)])).toEqual(doorsIn(whole, [whole.doors[l.a === i ? l.doorA! : l.doorB!]!]));
      }
    });
  });

  test('the doors, all of them and each building’s', () => {
    expect(doorsHere(walks.doors)).toEqual(doorsIn(whole, whole.doors));
    expect(whole.doorsOf.size).toBeGreaterThan(0);
    for (const [s, list] of whole.doorsOf) {
      expect(doorsHere(walks.doorsOf(s))).toEqual(doorsIn(whole, list.map((i) => whole.doors[i]!)));
      expect(walks.usable(s).every((d) => d.node >= 0)).toBe(true);
    }
  });

  test('a way is found inside a district, by its own numbers, and none from one to another', () => {
    const router = createRouter(walks), alone = walks.graphs.map((g) => createRouter(new Walks([g])));
    const cells = (w: Walks, nodes: readonly number[]): number[] => nodes.map((n) => w.node(n).cell);
    let found = 0;
    walks.graphs.forEach((g, d) => {
      for (let i = 0; i + 7 < g.nodes.length; i += 97) {
        const a = g.nodes[i]!.cell, b = g.nodes[(i * 31 + 7) % g.nodes.length]!.cell;
        const way = router.find(walks.nodeAt.get(a)!, walks.nodeAt.get(b)!), own = alone[d]!;
        const same = own.find(own.nav.nodeAt.get(a)!, own.nav.nodeAt.get(b)!);
        expect(way?.cost).toBe(same?.cost);
        if (!way || !same) continue;
        found++;
        expect(cells(walks, way.nodes)).toEqual(cells(own.nav, same.nodes));
        way.links.forEach((l, k) => expect(walks.far(l, way.nodes[k]!)).toBe(way.nodes[k + 1]!));
      }
    });
    expect(found).toBeGreaterThan(5);
    const land = walks.graphs.map((g, d) => (g.nodes.length > 0 ? d : -1)).filter((d) => d >= 0);
    const at = (d: number): number => walks.nodeAt.get(walks.graphs[d]!.nodes[0]!.cell)!;
    expect(router.find(at(land[0]!), at(land[1]!))).toBeNull();
  });

  test('the nearest place to a point is the joined graph’s', () => {
    const joined = new Walks([whole]);
    for (let i = 0; i < 60; i++) {
      const x = (i * 37.3) % 128, z = (i * 71.9) % 128;
      const a = nearestNode(walks, x, 1, z), b = nearestNode(joined, x, 1, z);
      expect(nodeCentre(walks, a)).toEqual(nodeCentre(joined, b));
      expect(walks.node(a).cell).toBe(joined.node(b).cell);
    }
  });
});
