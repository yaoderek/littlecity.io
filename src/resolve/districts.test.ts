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
import { createDistrictResolver, districtsOf } from './districts';
import type { DressingPlan, NavGraph, ShapePlan } from './plan';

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
