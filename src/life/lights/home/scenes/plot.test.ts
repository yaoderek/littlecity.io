// Home 06a2: the Orchard's pencilled plot (src/life/lights/shore/pencil.system.ts `plotFor`) and the squares
// the guide marks in it (src/life/lights/shore/pencil.ts `plotTrees`), on the first morning's town
// (./settlers.scene.ts), worked out as the page works it out. The plot lies on good ground, and when the last
// marked square is planted the Orchard is found. (Home 06a4) On every seed: the rules are asked before the
// plot is pencilled, it never touches a building, and it is not laid behind the bar.
import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import { columnIndex, inColumnBounds, key, keyX, keyZ, setMapSize } from '@/core/grid';
import { generateLanding, LANDING } from '@/world/big/empire-world';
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
  7: {"landing":{"land":0,"x":83,"z":87,"fire":{"x":72,"z":93},"cove":{"x":71,"z":90},"stream":[23113,23114,22858,22859,22860,22861,22862,22606,22607,22608,22609,22610,22611,22612,22613,22357,22358,22359],"finds":[{"kind":"good-timber","x":89,"z":80},{"kind":"ruined-hut","x":108,"z":87}],"wreck":{"x":69,"z":94.5,"yaw":0,"tide":[{"x":67.8,"z":94.5},{"x":70.497,"z":93.5},{"x":70.109,"z":94.041},{"x":67.337,"z":95.189},{"x":70.177,"z":94.734},{"x":67.727,"z":95.773}]}},"wreck":[69,94.5,0],"roof":{"x":74,"z":92},"house":[72,96],"plot":{"x0":71,"z0":98,"x1":76,"z1":102}},
  1: {"landing":{"land":0,"x":83,"z":87,"fire":{"x":74,"z":81},"cove":{"x":76,"z":79},"stream":[20557,20558,20814,20815,21071,21072,21328,21584,21585,21841,22097,22098,22099,22355,22611,22612,22868],"finds":[{"kind":"good-timber","x":70,"z":100},{"kind":"ruined-hut","x":88,"z":107}],"wreck":{"x":71,"z":77.5,"yaw":0,"tide":[{"x":72.2,"z":77.5},{"x":72.663,"z":78.189},{"x":70.59,"z":75.44},{"x":73.494,"z":78.533},{"x":69.967,"z":75.006},{"x":72.273,"z":78.773}]}},"wreck":[71,77.5,0],"roof":{"x":75,"z":83},"house":[72,85],"plot":{"x0":75,"z0":85,"x1":79,"z1":87}},
  12: {"landing":{"land":0,"x":83,"z":80,"fire":{"x":75,"z":75},"cove":{"x":76,"z":72},"stream":[19021,19022,19278,19279,19535,19536,19792,20048,20049,20050,20306,20307,20563],"finds":[{"kind":"good-timber","x":86,"z":95},{"kind":"ruined-hut","x":104,"z":65}],"wreck":{"x":71,"z":72.5,"yaw":0,"tide":[{"x":72.2,"z":72.5},{"x":73.1,"z":72.5},{"x":70.59,"z":70.44},{"x":69.967,"z":70.006},{"x":72.663,"z":73.189},{"x":69.833,"z":70.754}]}},"wreck":[71,72.5,0],"roof":{"x":77,"z":76},"house":[82,75],"plot":{"x0":79,"z0":71,"x1":83,"z1":73}},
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
    expect({
      landing: boot.plan.landing,
      wreck: [r2(wreck.x), r2(wreck.z), r2(wreck.yaw)],
      roof,
      house: [keyX(at!), keyZ(at!)],
      plot,
    }).toEqual(PINNED[seed]);
    expect(JSON.stringify(land.landing)).toBe(JSON.stringify(boot.plan.landing));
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
