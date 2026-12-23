// Platform 33: what the look keeps from one look to the next (what is hers of each district, what the world holds) finds
// what a look with nothing kept finds, while districts come and go by distance, she builds, and her light grows.
import '@/life/lights/towns/grow';
import { afterAll, beforeAll, expect, test } from 'vitest';
import { readyScene } from '@/app/lights-ready';
import { inColumnBounds, key, keyX, keyZ, setMapSize } from '@/core/grid';
import type { DressingPlan, ShapePlan } from '@/resolve/plan';
import { createDistrictResolver, setDressFocus } from '@/resolve/districts';
import { shapeParts } from '@/resolve/parts';
import harbourFull from '@/life/lights/lands/harbour-full.scene';
import { applyEdit, setBuildGate } from '@/world/world';
import type { LightMask } from '../../light';
import { createEmpire } from '../empire';
import { playerContents } from '../home/discover';
import { defineRules, loadContentRules } from './content';
import type { Ctx } from './context';

beforeAll(async () => {
  await loadContentRules();
});
afterAll(() => {
  setDressFocus(null);
  setBuildGate(null);
  setMapSize(48);
});

/** An empire and its context. */
function open(saved: unknown): { ctx: Ctx; see: Ctx['see'] } {
  let ctx: Ctx | null = null;
  createEmpire(7, structuredClone(saved), 1_800_000_000_000, [defineRules({ name: 'probe', read: () => ({}), install: (kit) => ((ctx = kit.ctx), {}) })]);
  return { ctx: ctx!, see: ctx!.see };
}

const found = (c: Ctx, shape: ShapePlan, dressing: DressingPlan | null, mask: LightMask) => {
  const holds = playerContents(shape, dressing, mask, c.s, c.owner);
  return {
    found: c.found,
    homes: [c.homes, c.homesAll, c.homeList],
    yards: c.yardList,
    towns: [c.homeTownsAt, [...c.houseTown], [...c.producerTown]],
    bridges: [...c.bridgeSquares],
    trees: c.trees,
    halls: [c.halls, c.warehouses, c.firstHome],
    spent: c.spent,
    holds: [[...holds.roles].sort(), [...holds.autoKinds].sort(), holds.props && [...holds.props].sort()],
    s: c.s,
  };
};

test('a look that keeps what has not changed finds what a look from nothing finds', { timeout: 240_000 }, () => {
  const r = readyScene(harbourFull.from, 7, 1_800_000_000_000, [], harbourFull);
  const { terrain } = r.boot, size = Math.round(Math.sqrt(terrain.height.length));
  const height = (x: number, z: number): number => (inColumnBounds(x, z) ? terrain.height[x + z * size]! : 0);
  const home = { x: Math.round(r.look.x), z: Math.round(r.look.z) };
  const at = { ...home };
  setDressFocus({ at: () => at, keep: (_w, b) => home.x >= b[0] - 30 && home.x <= b[2] + 30 && home.z >= b[1] - 30 && home.z <= b[3] + 30 });
  const resolver = createDistrictResolver(terrain);
  let world = r.boot.world;
  let shape = resolver.update(world), dressing: DressingPlan | null = null;
  // Her light round home, and two pools of it on the way she goes, over what is the world's.
  let reach = 40, version = 1;
  const pools = [{ x: home.x + 90, z: home.z }, { x: home.x, z: home.z - 120 }];
  const mask = (): LightMask => ({
    size,
    get version() {
      return version;
    },
    clear: (x: number, z: number) => Math.hypot(x - home.x, z - home.z) <= reach || pools.some((p) => Math.hypot(p.x - x, p.z - z) <= 30),
    seen: () => true,
    mendable: () => false,
    bytes: new Uint8Array(0),
  });
  const kept = open(r.boot.state.empire), fresh = open(r.boot.state.empire);
  for (const c of [kept, fresh]) {
    c.ctx.isWater = (x, z) => height(x, z) === 0;
    c.ctx.ground = height;
  }
  const held = mask();
  let looks = 0, parts = 0, most = 0;
  /** (What is made ahead of a look, in main.ts's frames before it: all of it, half, or that of the look before.) */
  let before: { world: typeof world; shape: typeof shape; dressing: DressingPlan | null } = { world, shape, dressing };
  const ahead = (n: number): void => {
    const of = n % 5 === 3 ? before : { world, shape, dressing }, steps = kept.ctx.ahead(of.world, of.shape, of.dressing, held);
    for (let k = 0; k < (n % 5 === 0 ? 0 : n % 5 === 1 ? 3 : 99) && !steps.next().done; k++);
    before = { world, shape, dressing };
  };
  const look = (): void => {
    ahead(looks);
    kept.see(world, shape, dressing, held);
    // From nothing: plans that say nothing of their districts, a world not walked before, a light not met before.
    const bare = { ...shape, world: { ...world } }, m = mask(), d = dressing && { ...dressing };
    fresh.see(bare.world, bare, d, m);
    expect(found(kept.ctx, shape, dressing, held)).toEqual(found(fresh.ctx, bare, d, m));
    looks++;
    parts = Math.max(parts, shapeParts(shape).length);
    most = Math.max(most, kept.ctx.found.length);
  };
  const settle = (): void => {
    for (let i = 0; i < 400; i++) {
      const got = resolver.poll();
      if (!got) return;
      ({ shape, dressing } = got);
      look();
    }
  };
  look();
  settle();
  // She goes about; what is far is let go, what is near is dressed.
  for (const [dx, dz] of [[60, 0], [140, 0], [140, -140], [0, -160], [0, 0]] as const) {
    at.x = home.x + dx;
    at.z = home.z + dz;
    settle();
  }
  // She builds, a house and a stall at a time; one is mended by her; her light grows; a world's house is beside a mend.
  let built = 0;
  for (let n = 3; n < 30 && built < 6; n++) {
    const x = home.x + (n % 2 ? n : -n), z = home.z + ((n * 7) % 11) - 5, y = height(x, z);
    if (y === 0 || world.blocks.has(key(x, y, z))) continue;
    const next = applyEdit(world, terrain, { type: 'placeBlock', cell: key(x, y, z), kind: n % 3 ? 'house' : 'stall', color: 'auto', from: null } as never);
    const w = (next as { world?: typeof world }).world ?? (next as unknown as typeof world);
    if (!w || w === world) continue;
    world = w;
    built++;
    shape = resolver.update(world);
    look();
    settle();
  }
  reach = 70;
  version++;
  look();
  const theirs = [...shape.structures.values()].find((s) => s.kind === 'house' && s.cells.length > 0 && Math.hypot(keyX(s.cells[0]!) - home.x, keyZ(s.cells[0]!) - home.z) > 5 && !kept.ctx.houseTown.has(s.id));
  if (theirs) for (const c of [kept, fresh]) c.ctx.s.mended.push({ x: keyX(theirs.cells[0]!), z: keyZ(theirs.cells[0]!) } as never);
  look();
  process.stderr.write(`${looks} looks, ${parts} districts at most, ${most} producers, ${built} built, ${kept.ctx.trees.length} trees, ${kept.ctx.homeList.length} homes\n`);
  expect(looks).toBeGreaterThan(15);
  expect(parts).toBeGreaterThan(5);
  expect(built).toBeGreaterThan(3);
  expect(most).toBeGreaterThan(3);
});
