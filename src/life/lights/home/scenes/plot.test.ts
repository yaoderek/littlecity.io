// Home 06a2: the Orchard's pencilled plot (src/life/lights/shore/pencil.system.ts `plotFor`) and the squares
// the guide marks in it (src/life/lights/shore/pencil.ts `plotTrees`), on the first morning's town
// (./settlers.scene.ts), worked out as the page works it out. The plot lies on good ground, and when the last
// marked square is planted the Orchard is found. (Home 06a4) On every seed: the rules are asked before the
// plot is pencilled, it never touches a building, and it is not laid behind the bar.
import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import { columnIndex, inColumnBounds, key, keyX, keyZ, setMapSize } from '@/core/grid';
import { generateLanding, LANDING, landingOnChart } from '@/world/big/empire-world';
import { roofSpot } from '@/ui/lights/guide/spot';
import { MAT } from '@/core/world';
import { loadContentRules } from '@/empire/lights/shared/content';
import { readyBoot } from '@/app/lights-ready';
import { runLights } from '@/app/lights';
import { layBeach } from '@/life/lights/beach';
import { orchardWouldBe, plotTrees } from '@/life/lights/shore/pencil';
import { plotFor } from '@/life/lights/shore/pencil.system';
import { createDistrictResolver } from '@/resolve/districts';
import { applyEdit, setBuildGate } from '@/world/world';

beforeAll(async () => {
  await loadContentRules();
});
afterAll(() => {
  setBuildGate(null);
  setMapSize(48);
});

const NOW = 1_800_000_000_000;

/** (Home 06a6) Where seeds 7, 1 and 12 landed before the landing was mended. */
const PINNED: Record<number, unknown> = {
  // (World 12) Re-taken on the harbour home (landing 6), deliberately: the landing moved round the C-shaped bay.
  // (World 15) Re-taken, deliberately. These had already stopped holding on lights/main (c39a5518): the landing had
  // gained its `bay`, and its finds, the house and the plot had moved since World 12. What is here now is exactly
  // lights/main's landing moved 256 east and 256 south (checked against a build of c39a5518): the near sea lies in the
  // chart's block (1,1). The roof is the landing alone's, on the near sea's own map.
  7: {"landing":{"land":0,"x":351,"z":346,"fire":{"x":349,"z":340},"cove":{"x":341,"z":340},"stream":[367959,368983,368984,370008,370009,371033,371034,372058,372059,373083,374107],"finds":[{"kind":"good-timber","x":375,"z":346},{"kind":"ruined-hut","x":363,"z":369}],"wreck":{"x":344.5,"z":340,"yaw":3.141592653589793,"tide":[{"x":344.5,"z":342.1},{"x":344.09000000000003,"z":337.94},{"x":343.467,"z":337.506},{"x":344.5,"z":343},{"x":344.5,"z":343.9},{"x":343.856,"z":336.76300000000003}]},"bay":{"x":332,"z":347,"across":16.6,"deep":12.4,"out":{"x":-1,"z":0}}},"wreck":[88.5,84,3.14],"roof":{"x":95,"z":83},"house":[354,340],"plot":{"x0":352,"z0":342,"x1":357,"z1":346}},
  1: {"landing":{"land":0,"x":349,"z":349,"fire":{"x":348,"z":347},"cove":{"x":340,"z":347},"stream":[376150,377174,378198,378199,378200,379224,379225,379226,380250,380251,380252,380253,381277],"finds":[{"kind":"good-timber","x":368,"z":373},{"kind":"ruined-hut","x":319,"z":332}],"wreck":{"x":343.5,"z":346,"yaw":3.141592653589793,"tide":[{"x":343.09000000000003,"z":343.94},{"x":344.418,"z":348.217},{"x":342.467,"z":343.506},{"x":344.319,"z":350.119},{"x":344.76300000000003,"z":349.049},{"x":342.856,"z":342.76300000000003}]},"bay":{"x":331,"z":354,"across":17.6,"deep":12.8,"out":{"x":-1,"z":0}}},"wreck":[87.5,90,3.14],"roof":{"x":94,"z":92},"house":[351,347],"plot":{"x0":353,"z0":344,"x1":358,"z1":348}},
  12: {"landing":{"land":0,"x":349,"z":350,"fire":{"x":349,"z":347},"cove":{"x":341,"z":347},"stream":[374103,375127,375128,376152,376153,377177,377178,378202,378203,379227,379228,380252],"finds":[{"kind":"good-timber","x":375,"z":342},{"kind":"ruined-hut","x":346,"z":387}],"wreck":{"x":344.5,"z":346,"yaw":3.141592653589793,"tide":[{"x":344.5,"z":343.9},{"x":345.418,"z":348.217},{"x":344.5,"z":343},{"x":343.798,"z":342.469},{"x":345.319,"z":350.119},{"x":345.76300000000003,"z":349.049}]},"bay":{"x":332,"z":353,"across":17.3,"deep":12.7,"out":{"x":-1,"z":0}}},"wreck":[88.5,90,3.14],"roof":{"x":95,"z":92},"house":[353,347],"plot":{"x0":355,"z0":345,"x1":360,"z1":349}},
};

describe.each([7, 1, 12])('the Orchard\'s plot, seed %i', (seed) => {
  test('on lit grass, off the strand, clear of the wreck and the fire, on no tree or building; its six marked squares planted, the Orchard is found', () => {
    const boot = readyBoot(new URLSearchParams(`empire=new&ready=settlers&seed=${seed}`), NOW, []);
    let clock = NOW + 300;
    const resolver = createDistrictResolver(boot.terrain);
    let world = boot.world, shape = resolver.update(world);
    const run = runLights(boot, world, shape, () => {}, () => clock);
    run.dressed(world, shape, resolver.poll()!.dressing);
    const e = run.empire;
    expect(e.knows('orchard')).toBe(false);
    const told: string[] = [];
    e.on('discovered', (d) => void told.push(d.entry));

    // Beside her newest house, as the almanac's tap pencils it (pencilEntry).
    let at: number | null = null, newest = -1;
    for (const [c, b] of shape.world.blocks) {
      if (b.kind !== 'house' || b.seq <= newest) continue;
      newest = b.seq;
      at = c;
    }
    expect(at).not.toBeNull();
    const fire = boot.plan.landing.fire, wreck = layBeach(boot.terrain, boot.plan.landing, seed).wreck;
    const plot = plotFor(shape, at!, 'orchard', (x, z) => run.landClear(x, z), { fire, wreck })!;
    expect(plot).not.toBeNull();
    const why = JSON.stringify({ plot, fire, wreck: { x: wreck.x, z: wreck.z }, house: [keyX(at!), keyZ(at!)] });

    const stands = new Set<string>();
    const houses = new Set<string>();
    for (const [c, bl] of world.blocks) {
      stands.add(`${keyX(c)},${keyZ(c)}`);
      if (bl.kind !== 'tree') houses.add(`${keyX(c)},${keyZ(c)}`);
    }
    for (let z = plot.z0; z <= plot.z1; z++)
      for (let x = plot.x0; x <= plot.x1; x++) {
        expect(boot.terrain.material[columnIndex(x, z)], why).toBe(MAT.grass);
        expect(stands.has(`${x},${z}`), why).toBe(false);
        // (Home 06a4) Never touching a building.
        for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) expect(houses.has(`${x + dx},${z + dz}`), why).toBe(false);
        expect(Math.hypot(x + 0.5 - wreck.x, z + 0.5 - wreck.z), why).toBeGreaterThanOrEqual(4.5);
        expect(Math.hypot(x - fire.x, z - fire.z), why).toBeGreaterThanOrEqual(3);
      }
    // Her town can reach it: within a few squares of the house.
    expect(Math.max(plot.x0 - keyX(at!), keyX(at!) - plot.x1, plot.z0 - keyZ(at!), keyZ(at!) - plot.z1), why).toBeLessThanOrEqual(14);

    const trees = plotTrees(plot);
    expect(trees).toHaveLength(6);
    trees.forEach((q, i) => {
      expect(q.x >= plot.x0 && q.x <= plot.x1 && q.z >= plot.z0 && q.z <= plot.z1, why).toBe(true);
      // Not before the last one (or the last but one, where a wild tree stands on the plot's own grid: seed 7).
      if (i < 5) expect(e.knows('orchard'), `${why} after ${i} trees`).toBe(false);
      const y = boot.terrain.height[columnIndex(q.x, q.z)]!;
      world = applyEdit(world, boot.terrain, { type: 'placeBlock', cell: key(q.x, y, q.z), kind: 'tree', color: 'auto', from: null });
      shape = resolver.update(world);
      run.update(world, shape);
      run.dressed(world, shape, resolver.poll()!.dressing);
      clock += 250;
      run.frame(0.25);
    });
    for (let i = 0; i < 40 && !e.knows('orchard'); i++) {
      clock += 250;
      run.frame(0.25);
    }
    // The Orchard is found, in its plot, and her people work it and eat of it (the rules' `orchard` idea).
    expect(told.filter((d) => d === 'orchard')).toHaveLength(1);
    // (Home 06a4) On every seed: the rules were asked before the plot was pencilled (seed 12's lay across a step in 06a2).
    expect(e.knows('orchard'), why).toBe(true);
    // Level under its six trees, whatever the outline's size (the recipe's six by five, or the six squares' own five by three).
    expect(new Set(trees.map((q) => boot.terrain.height[columnIndex(q.x, q.z)])).size, why).toBe(1);
    expect([30, 15], why).toContain((plot.x1 - plot.x0 + 1) * (plot.z1 - plot.z0 + 1));
  });
});

// (Home 06a6) Written before the landing was mended: seeds 7, 1 and 12 land where they landed (their prepared
// scenes and pictures stand on it): the fire, the cove, the wreck, the guide's first roof square and the plot.
describe('seeds 7, 1 and 12 land where they always have (Home 06a6)', () => {
  test.each([7, 1, 12])('seed %i', (seed) => {
    const land = generateLanding(seed, { landing: LANDING });
    const wreck = layBeach(land.terrain, land.landing, seed).wreck;
    const taken = new Set<number>();
    for (const k of land.blocks.keys()) taken.add(columnIndex(keyX(k), keyZ(k)));
    const level = (x: number, z: number): number => (inColumnBounds(x, z) ? (land.terrain.height[columnIndex(x, z)] ?? 0) : 0);
    const roof = roofSpot({ fire: land.landing.fire, wreck, level, free: (x, z) => !taken.has(columnIndex(x, z)) });
    const boot = readyBoot(new URLSearchParams(`empire=new&ready=settlers&seed=${seed}`), NOW, []);
    const resolver = createDistrictResolver(boot.terrain);
    const shape = resolver.update(boot.world);
    const run = runLights(boot, boot.world, shape, () => {}, () => NOW + 300);
    let at: number | null = null, newest = -1;
    for (const [c, b] of shape.world.blocks) {
      if (b.kind !== 'house' || b.seq <= newest) continue;
      newest = b.seq;
      at = c;
    }
    const plot = plotFor(shape, at!, 'orchard', (x, z) => run.landClear(x, z), { fire: boot.plan.landing.fire, wreck });
    const r2 = (v: number): number => Math.round(v * 100) / 100;
    const got = {
      landing: boot.plan.landing,
      wreck: [r2(wreck.x), r2(wreck.z), r2(wreck.yaw)],
      roof,
      house: [keyX(at!), keyZ(at!)],
      plot,
    };
    expect(got).toEqual(PINNED[seed]);
    // (World 12) The landing alone is said on the near sea's own map; the scene's on the chart (its stream's columns).
    expect(JSON.stringify(landingOnChart(land.landing))).toBe(JSON.stringify(boot.plan.landing));
  });
});

describe('asked before pencilling (Home 06a4)', () => {
  const flat = { height: () => 1, grass: () => true, taken: () => false, tree: () => false };
  const plot = { x0: 10, z0: 10, x1: 14, z1: 12 };

  test('six squares on one level of open grass with no tree beside them would be an Orchard', () => {
    expect(orchardWouldBe(plot, flat)).toBe(true);
    expect(orchardWouldBe({ x0: 10, z0: 10, x1: 15, z1: 14 }, flat)).toBe(true);
  });

  test('a step under one square, the strand, a thing standing on one, a wild tree right beside one: no Orchard, so no plot there', () => {
    expect(orchardWouldBe(plot, { ...flat, height: (x, z) => (x === 14 && z === 12 ? 2 : 1) })).toBe(false);
    expect(orchardWouldBe(plot, { ...flat, grass: (x) => x !== 12 })).toBe(false);
    expect(orchardWouldBe(plot, { ...flat, taken: (x, z) => x === 10 && z === 10 })).toBe(false);
    expect(orchardWouldBe(plot, { ...flat, tree: (x, z) => x === 11 && z === 10 })).toBe(false);
    // A step, or a tree, between the rows is no harm: only the six squares are planted.
    expect(orchardWouldBe(plot, { ...flat, height: (x, z) => (z === 11 && x === 13 ? 2 : 1), tree: (x, z) => x === 13 && z === 13 })).toBe(true);
    // A plot too small for its six squares.
    expect(orchardWouldBe({ x0: 10, z0: 10, x1: 13, z1: 12 }, flat)).toBe(false);
  });

  test.each([7, 1, 12])('seed %i: with part of the screen behind the bar, the plot is laid on ground in sight', (seed) => {
    const boot = readyBoot(new URLSearchParams(`empire=new&ready=settlers&seed=${seed}`), NOW, []);
    const resolver = createDistrictResolver(boot.terrain);
    const shape = resolver.update(boot.world);
    const run = runLights(boot, boot.world, shape, () => {}, () => NOW + 300);
    let at: number | null = null, newest = -1;
    for (const [c, b] of shape.world.blocks) {
      if (b.kind !== 'house' || b.seq <= newest) continue;
      newest = b.seq;
      at = c;
    }
    const fire = boot.plan.landing.fire, wreck = layBeach(boot.terrain, boot.plan.landing, seed).wreck;
    const lit = (x: number, z: number): boolean => run.landClear(x, z);
    const open = plotFor(shape, at!, 'orchard', lit, { fire, wreck })!;
    // The bar hides the half of the world the first plot lay in (towards larger z, or smaller).
    const mid = (open.z0 + open.z1 + 1) / 2;
    for (const hidden of [(_x: number, _y: number, z: number) => z >= mid - 1, (_x: number, _y: number, z: number) => z <= mid + 1]) {
      const p = plotFor(shape, at!, 'orchard', lit, { fire, wreck }, hidden);
      // (Where nothing in sight will do, the plot is laid where it will be an Orchard all the same.)
      if (!p) continue;
      const seen = ![[p.x0, p.z0], [p.x1 + 1, p.z1 + 1]].some(([x, z]) => hidden(x!, 0, z!));
      const elsewhere = p.x0 !== open.x0 || p.z0 !== open.z0;
      expect(seen || !elsewhere, JSON.stringify({ open, p })).toBe(true);
    }
    // Nothing known of the screen: the same plot as before.
    expect(plotFor(shape, at!, 'orchard', lit, { fire, wreck }, null)).toEqual(open);
  });
});
