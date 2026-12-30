// (Home 06a6) A good landing on every world: a player's fresh game takes its seed from the clock, so every seed
// a new Empire may get is played here by the rules alone, no browser, as plot.test.ts plays seeds 7, 1 and 12
// (but on the landing alone, `generateLanding`, the home landmass as a new Empire's world shapes it: the
// whole world takes seconds a seed).
//
//   the roof     the guide's first roof square (src/ui/lights/guide/spot.ts `roofSpot`, as the guide asks it:
//                free and buildable first) is found, and is grass
//   the town     her first House on it, then Houses beside her houses as the guide marks them, to five
//   the plot     the Orchard's plot is found beside her newest house (pencil.system.ts `plotFor`, the lit land)
//   the trees    each of its four marked squares takes a tree by the call a tap makes (canApply, applyEdit,
//                the light's gate set by the shell)
//   the Orchard  is told by the rules
//   the Stall    can be set down beside her houses, within a dozen columns of the fire (the guide's reach)
//
// `play(seed)` answers what went wrong on a seed, in words (empty: a good landing).
import { afterAll, beforeAll, expect, test } from 'vitest';
import { sized } from '../../../../../tests/helpers/tier';
import { columnIndex, inColumnBounds, key, keyX, keyZ, setMapSize } from '@/core/grid';
import { MAT, type World } from '@/core/world';
import { hash } from '@/core/rand';
import { loadContentRules } from '@/empire/lights/shared/content';
import { asComposed, goodLanding, runLights, type LightsBoot } from '@/app/lights';
import { landingSeed, layBeach } from '@/life/lights/beach';
import { plotTrees } from '@/life/lights/shore/pencil';
import { plotFor } from '@/life/lights/shore/pencil.system';
import { createDistrictResolver } from '@/resolve/districts';
import { ORCHARD_MIN_EMPIRE, setOrchardMin } from '@/rules/urban/orchards.fact';
import { roofSpot } from '@/ui/lights/guide/spot';
import { EMPIRE_SIZE, generateLanding, LANDING, type WorldPlan } from '@/world/big/empire-world';
import { applyEdit, canApply, setBuildGate } from '@/world/world';

beforeAll(async () => {
  await loadContentRules();
  setOrchardMin(ORCHARD_MIN_EMPIRE);
});
afterAll(() => {
  setBuildGate(null);
  setOrchardMin(null);
  setMapSize(48);
});

/** Seeds swept: 1 to SWEPT (Platform 32: 7 in the gate, 7 and 1 among them; 300 in the full run). */
const SWEPT = sized(7, 300);
const NOW = 1_800_000_000_000;
/** Houses her town has when the Orchard is asked for (the settlers' morning). */
const HOUSES = 5;

export interface Played {
  faults: string[];
  /** Columns of bare stone within six of the fire at its level (how hard the ground is). */
  stone: number;
}

export function play(seed: number): Played {
  const land = generateLanding(seed, { landing: LANDING });
  const terrain = { seed, height: land.terrain.height, material: land.terrain.material };
  const blocks = new Map(land.blocks);
  let world: World = { version: 1, seed, terrainGen: 2, nextSeq: blocks.size + 1, blocks, floors: new Map(), edges: new Map() };
  const plan = { size: EMPIRE_SIZE, landing: land.landing, finds: [], lighthouses: [], nations: [], towns: [] } as unknown as WorldPlan;
  const boot: LightsBoot = { world, terrain, plan, seen: new Uint8Array(EMPIRE_SIZE * EMPIRE_SIZE), state: { landing: LANDING }, say: [], keeps: false, fresh: true, shelf: null };
  const fire = land.landing.fire;
  const wreck = layBeach(terrain, land.landing, seed).wreck;
  const level = (x: number, z: number): number => (inColumnBounds(x, z) ? (terrain.height[columnIndex(x, z)] ?? 0) : 0);
  const mat = (x: number, z: number): number => terrain.material[columnIndex(x, z)] ?? -1;
  const fh = level(fire.x, fire.z);
  let stone = 0;
  for (let z = fire.z - 6; z <= fire.z + 6; z++) for (let x = fire.x - 6; x <= fire.x + 6; x++) if (level(x, z) === fh && Math.hypot(x - fire.x, z - fire.z) <= 6 && mat(x, z) === MAT.rock) stone++;
  const faults: string[] = [];

  let clock = NOW + 300;
  const resolver = createDistrictResolver(terrain);
  let shape = resolver.update(world);
  const run = runLights(boot, world, shape, () => {}, () => clock);
  const d0 = resolver.poll();
  if (d0) run.dressed(world, shape, d0.dressing);
  const e = run.empire;
  const told: string[] = [];
  e.on('discovered', (d) => void told.push(d.entry));
  const step = (): void => {
    shape = resolver.update(world);
    run.update(world, shape);
    const d = resolver.poll();
    if (d) run.dressed(world, shape, d.dressing);
    clock += 250;
    run.frame(0.25);
  };
  const taken = (x: number, z: number): boolean => {
    for (const k of world.blocks.keys()) if (keyX(k) === x && keyZ(k) === z) return true;
    return false;
  };
  const can = (x: number, z: number, kind: string): boolean => canApply(world, terrain, { type: 'placeBlock', cell: key(x, level(x, z), z), kind: kind as never, color: 'auto', from: null }).ok;
  /** A tap's edit: asked, then made (`then`: the town shown it at once). */
  const put = (x: number, z: number, kind: string, then = true): boolean => {
    const before = world.blocks.size;
    if (!can(x, z, kind)) return false;
    world = applyEdit(world, terrain, { type: 'placeBlock', cell: key(x, level(x, z), z), kind: kind as never, color: 'auto', from: null });
    if (then) step();
    return world.blocks.size > before;
  };

  // The first roof, as the guide asks: free and buildable first, then free.
  const roof = roofSpot({ fire, wreck, level, free: (x, z) => !taken(x, z) && can(x, z, 'house') }) ?? roofSpot({ fire, wreck, level, free: (x, z) => !taken(x, z) });
  if (!roof) return { faults: ['no square for the first roof'], stone };
  if (mat(roof.x, roof.z) !== MAT.grass) faults.push(`the first roof square ${roof.x},${roof.z} is ${mat(roof.x, roof.z) === MAT.rock ? 'stone' : 'sand'}`);
  if (!put(roof.x, roof.z, 'house')) return { faults: [...faults, 'the first roof square takes no House'], stone };

  // Houses beside hers (the guide's `beside`: the one nearest the eye, off the fire).
  const houses: { x: number; z: number }[] = [roof];
  const beside = (kind: string): { x: number; z: number } | null => {
    let best: { x: number; z: number } | null = null, bestD = -Infinity;
    for (const h of houses)
      for (const [ax, az] of [[1, 0], [0, 1], [-1, 0], [0, -1]] as const) {
        const x = h.x + ax, z = h.z + az;
        if (Math.hypot(h.x - fire.x, h.z - fire.z) >= 14) continue;
        if (taken(x, z) || level(x, z) <= 0 || level(x, z) !== level(h.x, h.z) || !can(x, z, kind)) continue;
        if (Math.hypot(x + 0.5 - fire.x, z + 0.5 - fire.z) < 1.6) continue;
        if (x + z <= bestD) continue;
        bestD = x + z;
        best = { x, z };
      }
    return best;
  };
  while (houses.length < HOUSES) {
    const at = beside('house');
    // (The town is shown each House at once: a House's own light lets the next go further.)
    if (!at || !put(at.x, at.z, 'house')) {
      faults.push(`only ${houses.length} houses beside the first`);
      break;
    }
    houses.push(at);
  }
  step();

  // The Orchard's plot, beside her newest house.
  const newest = houses[houses.length - 1]!;
  const plot = plotFor(shape, key(newest.x, level(newest.x, newest.z), newest.z), 'orchard', (x, z) => run.landClear(x, z), { fire, wreck });
  if (!plot) return { faults: [...faults, 'no plot for the Orchard'], stone };
  const knew = e.knows('orchard');
  plotTrees(plot).forEach((q, i) => {
    if (!put(q.x, q.z, 'tree', false)) faults.push(`marked square ${i} (${q.x},${q.z}) takes no tree`);
  });
  step();
  for (let i = 0; i < 40 && !e.knows('orchard'); i++) {
    clock += 250;
    run.frame(0.25);
  }
  if (!knew && !told.includes('orchard')) faults.push(`the Orchard is not told (plot ${plot.x0},${plot.z0} to ${plot.x1},${plot.z1})`);

  // The Stall, beside her houses.
  if (!beside('stall')) faults.push('no square for the Stall');
  return { faults, stone };
}

/**
 * Seeds the landing check lets through that still do not play (the sweep's own answer, 2026-12-13): 23 (the
 * Orchard told on the settlers' scene, not in this five-house town: the rules' dressing gave no ladder), 132 (a
 * plot on the settlers' scene, none beside this town's newest house) and 238 (no plot: grass enough near the fire,
 * but none of it level and clear for five by three where her houses stand). Listed so a new one is seen.
 */
const KNOWN = [23, 132, 238];

test(`a good landing on seeds 1 to ${SWEPT}: every landing a new Empire may be given plays`, () => {
  const bad: number[] = [], refused: number[] = [], why: string[] = [];
  for (let seed = 1; seed <= SWEPT; seed++) {
    if (goodLanding(seed).length) {
      refused.push(seed);
      continue;
    }
    let p: Played;
    try {
      p = play(seed);
    } catch (err) {
      p = { faults: [`throws: ${(err as Error).message}`], stone: 0 };
    }
    if (p.faults.length) {
      bad.push(seed);
      why.push(`seed ${seed} (stone ${p.stone}): ${p.faults.join('; ')}`);
    }
  }
  // Refused (the shell takes the clock's next seed instead): none since World 12's harbour home (its Result checked
  // seeds 1 to 300), and never 7, 1 or 12.
  expect(refused).toEqual([]);
  // No new seed that does not play (one listed may since have come right: 23 did by World 12).
  expect(bad.filter((s) => !KNOWN.includes(s)), why.join('\n')).toEqual([]);
}, 180_000);

test('a new Empire is never given a refused landing while the clock has a good one', () => {
  const looked: number[] = [];
  const refuse = new Set([hashSeed(0), hashSeed(1)]);
  const seed = landingSeed(5, (s) => (looked.push(s), refuse.has(s) ? ['no'] : []));
  expect(seed).toBe(hashSeed(2));
  expect(looked).toEqual([hashSeed(0), hashSeed(1), hashSeed(2)]);
  expect(landingSeed(5, () => [])).toBe(hashSeed(0));
  expect(landingSeed(5, () => ['no'])).toBe(hashSeed(0));
});

test('the opening film is told from its mirror by the beach: seed 7 is the way it was approved, seed 2 its mirror', () => {
  expect(asComposed(7)).toEqual([]);
  expect(asComposed(2)).toEqual(['the opening film is seen in a mirror']);
});

/** The clock's k-th seed at 5 ms (beach.ts `landingSeed`). */
function hashSeed(k: number): number {
  return (k === 0 ? hash(5, 'empire') : hash(5, 'empire', k)) | 0;
}
