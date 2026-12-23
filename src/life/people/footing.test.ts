// Nobody passes through the ground (footing.ts): every kind of walker crosses a step of one level by
// hopping it and a step of three by a ladder, never with their feet below the land under them nor their
// body inside the higher column, and the walking graph counts a hop and a ladder as (dear) ways, so a
// beach and a terrace above it are one walkable place.

import { describe, expect, test } from 'vitest';
import { CELL_H, key, keyY, SIZE_X, SIZE_Z } from '@/core/grid';
import { createSignals } from '@/life/signals';
import { TerrainBuilder } from '@/scenario/builder';
import { recordingStage } from '../testing/stage';
import { Paths, straight } from '../lights/paths';
import { Walker, type Pt } from '../lights/walker';
import { footing, FACE_CLEAR, groundOf, laddersOf, setGround, stepLine, type Foot } from './footing';
import ladders from './ladders.system';
import { createRouter } from './route';
import { clock, townOf, watch, type TestTown } from './testing';
import { createCrowd } from './crowd';
import { buildWalk, pieceAt } from './walk';

/** Low ground (1), a terrace one level up (2) and a plateau three up (4), houses on each, a path between. */
function stepped(): TestTown {
  const t = new TerrainBuilder(7);
  t.rect(4, 4, SIZE_X - 5, SIZE_Z - 5, 1);
  t.rect(20, 8, 30, 18, 2);
  t.rect(20, 26, 30, 36, 4);
  return townOf(
    (b) => {
      b.house(24, 12).house(26, 30).house(12, 22);
      b.path(10, 22, 16, 22);
    },
    t.build(),
  );
}

const foot: Foot = { x: 0, y: 0, z: 0 };
/** Where (x, y, z) breaks the footing, in words, or null. */
function wrong(height: ArrayLike<number>, x: number, y: number, z: number): string | null {
  return footing(height, x, y, z, foot) ? `(${x.toFixed(3)}, ${y.toFixed(3)}, ${z.toFixed(3)}) should be (${foot.x.toFixed(3)}, ${foot.y.toFixed(3)}, ${foot.z.toFixed(3)})` : null;
}

describe('the footing invariant', () => {
  const t = new TerrainBuilder(1);
  t.rect(0, 0, 9, 9, 1);
  t.rect(5, 0, 9, 9, 4);
  const h = t.build().height;
  test('feet below the land are put on it; a body inside a higher column is put out of it', () => {
    expect(footing(h, 2.5, CELL_H, 2.5, foot)).toBe(false);
    expect(footing(h, 2.5, 0.3, 2.5, foot)).toBe(true);
    expect(foot.y).toBeCloseTo(CELL_H);
    // At the foot of the plateau's face, low down: out of it.
    expect(footing(h, 4.99, CELL_H, 2.5, foot)).toBe(true);
    expect(foot.x).toBeCloseTo(5 - FACE_CLEAR);
    // Up on the plateau, by the lip: all well.
    expect(footing(h, 5.01, 4 * CELL_H, 2.5, foot)).toBe(false);
    // Over water: no ground to stand on (a wader sinks on purpose).
    expect(footing(h, 15.5, -0.3, 2.5, foot)).toBe(false);
  });
});

describe('the walking graph', () => {
  test('a beach at height 1 and terraces at 2 and 4 are one walkable place: a hop and a ladder join them', () => {
    const town = stepped();
    const { nav } = town;
    const at = (x: number, y: number, z: number): number => nav.nodeAt.get(key(x, y, z))!;
    const low = at(15, 1, 13), terrace = at(25, 2, 16), plateau = at(25, 4, 34);
    expect(nav.part(low)).toBe(nav.part(terrace));
    expect(nav.part(low)).toBe(nav.part(plateau));
    const router = createRouter(nav);
    for (const [a, b] of [[low, terrace], [terrace, low], [low, plateau], [plateau, low]] as const) {
      const r = router.find(a, b)!;
      expect(r).not.toBeNull();
      const vias = r.links.map((l) => nav.link(l).via);
      expect(vias).toContain(b === plateau || a === plateau ? 'ladder' : 'hop');
    }
    // A hop is one level; a ladder more. The lower end is `a`.
    for (const l of nav.graphs[0]!.links) {
      if (l.via !== 'hop' && l.via !== 'ladder') continue;
      const dy = keyY(nav.node(l.b).cell) - keyY(nav.node(l.a).cell);
      expect(l.via === 'hop' ? dy === 1 : dy >= 2).toBe(true);
    }
  });

  test('a reasonable way round comes first: stairs a few cells along beat a hop', () => {
    const t = new TerrainBuilder(7);
    t.rect(4, 4, SIZE_X - 5, SIZE_Z - 5, 1);
    t.rect(20, 8, 30, 18, 2);
    const town = townOf((b) => b.block('stairs', 22, 1, 19, { rot: 0 }), t.build());
    const { nav } = town;
    const r = createRouter(nav).find(nav.nodeAt.get(key(24, 1, 20))!, nav.nodeAt.get(key(24, 2, 17))!)!;
    const vias = r.links.map((l) => nav.link(l).via);
    expect(vias).toContain('stairs');
    expect(vias).not.toContain('hop');
  });
});

/** Every point along the walk of a route, raw (before any clamp), against the footing. */
function walkProblems(town: TestTown, from: number, to: number): { problems: string[]; acts: Set<string> } {
  const { nav } = town;
  const route = createRouter(nav).find(from, to)!;
  const problems: string[] = [];
  const acts = new Set<string>();
  const s = { x: 0, y: 0, z: 0, dx: 0, dz: 0 };
  for (const piece of buildWalk(nav, route)) {
    if (piece.act) acts.add(piece.act);
    if (piece.kind === 'hide') continue;
    for (let i = 0; i <= 40; i++) {
      pieceAt(piece, i / 40, s);
      const w = wrong(town.terrain.height, s.x, s.y, s.z);
      if (w && problems.length < 5) problems.push(`${piece.act ?? piece.kind}: ${w}`);
    }
  }
  return { problems, acts };
}

describe('the residents (walk.ts)', () => {
  const town = stepped();
  const at = (x: number, y: number, z: number): number => town.nav.nodeAt.get(key(x, y, z))!;
  test('up and down a step of one level: a hop, never in the ground', () => {
    // Straight at the terrace's side, from below, and back.
    for (const [a, b] of [[at(25, 1, 20), at(25, 2, 17)], [at(25, 2, 17), at(25, 1, 20)]] as const) {
      const { problems, acts } = walkProblems(town, a, b);
      expect(problems).toEqual([]);
      expect([...acts]).toEqual(['hop']);
    }
  });
  test('up and down a step of three levels: a ladder, never in the ground', () => {
    for (const [a, b, act] of [[at(25, 1, 23), at(25, 4, 28), 'climb'], [at(25, 4, 28), at(25, 1, 23), 'down']] as const) {
      const { problems, acts } = walkProblems(town, a, b);
      expect(problems).toEqual([]);
      expect(acts.has(act)).toBe(true);
    }
  });
  test('a crowd in a stepped town: nobody in the ground, nobody stuck, the watcher happy', () => {
    const town = stepped();
    const c = clock(7, 'day');
    const crowd = createCrowd();
    crowd.sync(town.shape, town.dressing, c.time);
    const w = watch(crowd, { ground: town.terrain.height });
    const seen = new Set<string>();
    for (let i = 0; i < 150 * 30; i++) {
      crowd.step(c.tick(1 / 30), c.time);
      w.check();
      for (const p of crowd.people) {
        const act = p.mode === 'walk' ? p.walk?.[p.at]?.act : undefined;
        if (act) seen.add(act);
      }
    }
    expect(w.problems).toEqual([]);
    expect(w.arrivals).toBeGreaterThan(0);
    // They did go over the steps: hopping, and up and down the ladder.
    expect([...seen].sort()).toEqual(['climb', 'down', 'hop']);
  });
});

/** A lights walker on a stage that knows the stepped town's ground, walked along `points` and watched raw and drawn. */
function walkLights(town: TestTown, start: Pt, points: (w: Walker) => Pt[], load = false): { problems: string[]; hopped: boolean; end: Pt; stage: ReturnType<typeof recordingStage> } {
  const rec = recordingStage({ shape: town.shape, dressing: town.dressing });
  setGround(rec.stage, town.terrain.height);
  const w = new Walker(rec.stage, 3, 0);
  if (load) w.load = 'crate';
  w.at(start, 0);
  w.walk(points(w));
  const problems: string[] = [];
  let hopped = false;
  const h = groundOf(rec.stage)!;
  for (let i = 0; i < 60 * 60 && !w.arrived; i++) {
    w.update(1 / 60);
    // Where he is (the line itself), and where he is drawn (the figure's frame: its pieces' common origin).
    const raw = wrong(h, w.x, w.y, w.z);
    if (raw && problems.length < 5) problems.push(`raw ${raw}`);
    const g = h[Math.floor(w.x) + Math.floor(w.z) * SIZE_X]! * CELL_H;
    if (w.y > g + 0.3) hopped = true;
  }
  return { problems, hopped, end: { x: w.x, y: w.y, z: w.z }, stage: rec };
}

describe("the lights' walkers (walker.ts, paths.ts)", () => {
  const town = stepped();
  const g = (x: number, z: number): number => town.terrain.height[Math.floor(x) + Math.floor(z) * SIZE_X]! * CELL_H;
  const P = (x: number, z: number): Pt => ({ x, y: g(x, z), z });
  for (const load of [false, true]) {
    const who = load ? 'a carrier' : 'a settler';
    test(`${who} on a straight line up and down a step of one level hops it`, () => {
      for (const [a, b] of [[P(25.3, 21.2), P(24.6, 15.1)], [P(24.6, 15.1), P(25.3, 21.2)]] as const) {
        const r = walkLights(town, a, () => straight(town.shape, a, b), load);
        expect(r.problems).toEqual([]);
        expect(r.hopped).toBe(true);
        expect(r.end.y).toBeCloseTo(b.y, 3);
      }
    });
    test(`${who} on a straight line up and down a step of three levels climbs a ladder, which is put up`, () => {
      for (const [a, b] of [[P(25.3, 23.2), P(24.6, 29.1)], [P(24.6, 29.1), P(25.3, 23.2)]] as const) {
        const r = walkLights(town, a, () => straight(town.shape, a, b), load);
        expect(r.problems).toEqual([]);
        expect(r.end.y).toBeCloseTo(b.y, 3);
        const book = laddersOf(r.stage.stage);
        expect(book.list.size).toBe(1);
        const l = [...book.list.values()][0]!;
        // In the middle of the side the line crosses, at the foot of the face.
        expect(l).toMatchObject({ x: 24.5, z: 26, dir: 2 });
        expect(l.y1 - l.y0).toBeCloseTo(3 * CELL_H);
        // The ladders system puts it up on the stage.
        const signals = createSignals(1);
        const ctx = { stage: r.stage.stage, signals, seed: 1 };
        const st = ladders.create(ctx);
        const before = r.stage.spawned.length;
        ladders.update(st, 1 / 60, signals, ctx);
        expect(r.stage.spawned.length).toBe(before + 1);
        // Against the face: its feet out on the low ground, in the middle of the side.
        const m = r.stage.spawned.at(-1)!.matrix;
        expect([m[12], m[13], m[14]]).toEqual([l.x, l.y0, l.z]);
      }
    });
  }
  test('a settler along the walking graph (Paths.way) to the terrace and the plateau, and back', () => {
    const paths = new Paths();
    paths.sync(town.shape, town.dressing);
    for (const [a, b] of [[P(15.5, 13.5), P(25.5, 16.5)], [P(25.5, 16.5), P(15.5, 13.5)], [P(15.5, 22.5), P(25.5, 34.5)], [P(25.5, 34.5), P(15.5, 22.5)]] as const) {
      const r = walkLights(town, a, () => paths.way(a, b));
      expect(r.problems).toEqual([]);
      expect(Math.hypot(r.end.x - b.x, r.end.z - b.z)).toBeLessThan(0.01);
    }
  });
  test('a line along the graph that already hops or climbs is left as it is', () => {
    const paths = new Paths();
    paths.sync(town.shape, town.dressing);
    const a = P(15.5, 13.5), b = P(25.5, 16.5);
    const way = paths.way(a, b);
    expect(stepLine(town.terrain.height, a, way)).toEqual(way);
  });
});
