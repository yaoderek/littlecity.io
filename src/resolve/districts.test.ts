// One world's district resolve (docs/empire/requests/oneworld.md): after random edits on a big world,
// what the district resolver hands back equals a fresh district resolve of the same world (a district
// that kept its plans kept the right ones), ids and hashes do not depend on which districts were
// resolved again, and the joined walking graph is whole.
import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import { setMapSize } from '@/core/grid';
import type { World } from '@/core/world';
import { randomEdit } from '@/scenario/edits';
import { generateOneWorld, type OneWorld } from '@/townmaker/oneworld';
import { applyEdit } from '@/world/world';
import { createDistrictResolver, districtsOf, joinNavs } from './districts';
import { EMPTY_NAV, type DressingPlan, type NavGraph, type NavLink, type ShapePlan } from './plan';

let ow: OneWorld;
beforeAll(() => {
  setMapSize(128);
  ow = generateOneWorld(3, 128, 2);
});
afterAll(() => setMapSize(48));

const summary = (s: ShapePlan, d: DressingPlan): unknown => ({
  hash: s.hash,
  structures: [...s.structures].map(([id, x]) => [id, x.hash]).sort((a, b) => (a[0] as number) - (b[0] as number)),
  kinds: s.kinds.size,
  dressing: d.hash,
  props: d.props.map((p) => p.id).sort(),
  actors: d.actors.map((a) => a.id).sort(),
  nav: d.nav.nodes.length,
});

function navWhole(g: NavGraph): void {
  for (const l of g.links) {
    expect(l.a).toBeLessThan(g.nodes.length);
    expect(l.b).toBeLessThan(g.nodes.length);
  }
  for (const [c, i] of g.nodeAt) expect(g.nodes[i]!.cell).toBe(c);
  for (let i = 0; i < g.nodes.length; i++) {
    expect(g.linkStart[i]!).toBeLessThanOrEqual(g.linkStart[i + 1]!);
    for (let k = g.linkStart[i]!; k < g.linkStart[i + 1]!; k++) {
      const l = g.links[g.linkOf[k]!]!;
      expect(l.a === i || l.b === i).toBe(true);
    }
  }
  for (const d of g.doors) if (d.node >= 0) expect(d.node).toBeLessThan(g.nodes.length);
}

describe('district resolve', () => {
  test('the big world splits into one district per landmass', () => {
    expect(districtsOf(ow.world, ow.terrain).list.length).toBe(ow.lands.length);
  });
  test('after random edits it equals a fresh resolve of the same world, and its walking graph is whole', () => {
    const r = createDistrictResolver(ow.terrain);
    let w: World = ow.world;
    r.update(w);
    r.poll();
    for (let i = 0; i < 24; i++) {
      const e = randomEdit(w, ow.terrain, 1000, i);
      if (e) w = applyEdit(w, ow.terrain, e);
      if (i % 3 === 0) r.preview(w);
      r.update(w);
      if (i % 2 === 0) r.poll();
    }
    const shape = r.update(w);
    const got = r.poll() ?? { shape, dressing: null };
    const fresh = createDistrictResolver(ow.terrain);
    const fs = fresh.update(w);
    const fd = fresh.poll()!;
    expect(got.dressing).not.toBeNull();
    expect(summary(shape, got.dressing!)).toEqual(summary(fs, fd.dressing));
    navWhole(got.dressing!.nav);
  });
});

describe('joined walking graphs (Platform 21)', () => {
  // A line of n nodes with a door at its first, an interior link from the door's node to the last.
  const line = (n: number, at: number): NavGraph => {
    const nodes = Array.from({ length: n }, (_, i) => ({ cell: at + i }) as unknown as NavGraph['nodes'][number]);
    const links: NavLink[] = [];
    for (let i = 0; i + 1 < n; i++) links.push({ a: i, b: i + 1, via: 'walk', cost: 0 });
    links.push({ a: 0, b: n - 1, via: 'interior', cost: 2, structure: at, seconds: 1, doorA: 0, doorB: 0 });
    const linkStart = new Int32Array(n + 1), linkOf = new Int32Array(links.length * 2);
    const byNode = Array.from({ length: n }, () => [] as number[]);
    links.forEach((l, i) => {
      byNode[l.a]!.push(i);
      byNode[l.b]!.push(i);
    });
    let k = 0;
    for (let i = 0; i < n; i++) {
      linkStart[i] = k;
      for (const j of byNode[i]!) linkOf[k++] = j;
    }
    linkStart[n] = k;
    return {
      ...EMPTY_NAV,
      nodes,
      links,
      nodeAt: new Map(nodes.map((x, i) => [x.cell, i])),
      linkStart,
      linkOf,
      doors: [{ structure: at, cell: at, node: 0, feature: 'd', main: true, hatch: false, drop: 0 }],
      doorsOf: new Map([[at, [0]]]),
      part: new Int32Array(n),
      partFloors: new Int32Array(1),
      runOf: new Int32Array(links.length).fill(-1),
    } as NavGraph;
  };
  const plain = (g: NavGraph): unknown => ({ links: g.links.map((l) => ({ ...l })), doors: g.doors, nodeAt: [...g.nodeAt], linkOf: [...g.linkOf], linkStart: [...g.linkStart] });

  test('a graph at the same place in the next join brings the same links; one moved is moved again; the joins are as before', () => {
    const a = line(3, 100), b = line(4, 200), c = line(2, 300);
    const ab = joinNavs([a, b]);
    navWhole(ab);
    // The first is not moved: its own links. The second moved past the first.
    expect(ab.links[0]).toBe(a.links[0]);
    expect(ab.links[a.links.length]).toEqual({ a: 3, b: 4, via: 'walk', cost: 0 });
    expect(ab.links.at(-1)).toEqual({ a: 3, b: 6, via: 'interior', cost: 2, structure: 200, seconds: 1, doorA: 1, doorB: 1 });
    // c comes after: a's and b's links are the same objects as in the last join.
    const abc = joinNavs([a, b, c]);
    navWhole(abc);
    for (let i = 0; i < ab.links.length; i++) expect(abc.links[i]).toBe(ab.links[i]);
    // c comes first: b is moved again, to its new place.
    const cab = joinNavs([c, a, b]);
    navWhole(cab);
    expect(cab.links.at(-1)).toEqual({ a: 5, b: 8, via: 'interior', cost: 2, structure: 200, seconds: 1, doorA: 2, doorB: 2 });
    // And each join is what a join made afresh makes.
    expect(plain(joinNavs([c, a, b]))).toEqual(plain(cab));
    expect(plain(joinNavs([a, b, c]))).toEqual(plain(abc));
  });
});
