// The squads' three prepared scenes (order 09a), opened as the shell opens them.
import { beforeAll, describe, expect, test } from 'vitest';
import { readyScene, Stage } from '@/app/lights-ready';
import { EMPIRE_SIZE } from '@/world/big/empire-world';
import land, { LAND_REACH } from '@/life/lights/sea/acts/land.act';
import { createEmpire } from '@/empire/lights/empire';
import { contentOf, loadContentRules } from '@/empire/lights/shared/content';
import fleet from '../fleet/fleet.rules';
import ground from './ground.rules';
import barracks from './squads-barracks.scene';
import bridge from './squads-bridge.scene';
import fort from './squads-fort.scene';
import { SQUADS_SCENE } from './scenes';

const NOW = 1_700_000_000_000;

beforeAll(async () => {
  await loadContentRules();
});

let sea: Stage | null = null;
let voyage: { x: number; z: number; heading: number } | null = null;
const open = (scene: typeof fort) => {
  const r = readyScene(scene.from, 7, NOW, [], scene);
  voyage = (r.boot.state.voyage as typeof voyage) ?? null;
  const e = createEmpire(7, JSON.parse(JSON.stringify(r.boot.state.empire)), NOW);
  // The shell's water (the world of seed 7).
  const height = (sea ??= new Stage(7)).g.terrain.height;
  e.setWater((x, z) => x >= 0 && z >= 0 && x < EMPIRE_SIZE && z < EMPIRE_SIZE && height[x + z * EMPIRE_SIZE] === 0);
  return e;
};

describe("the squads' scenes", () => {
  test('squads-fort (order 11): she at the helm off the fort, two cogs astern, spears aboard each and ladders aboard one; 16 men behind timber and a gate; its beach in reach of E', { timeout: 120_000 }, () => {
    const e = open(fort);
    const f = contentOf(e, fleet)!;
    const cogs = f.ships().filter((s) => s.squads > 0);
    expect(voyage).toBeTruthy();
    for (const c of cogs) expect(Math.hypot(c.x - voyage!.x, c.z - voyage!.z)).toBeLessThan(12);
    expect(cogs).toHaveLength(2);
    expect(cogs.every((c) => c.out)).toBe(true);
    expect(cogs.map((c) => c.squads).sort()).toEqual([1, 2]);
    const g = contentOf(e, ground)!;
    expect(e.squads().map((q) => g.kindOf(q.id))).toEqual(['spears', 'spears', 'ladders']);
    expect(g.garrisons()).toEqual([expect.objectContaining({ id: 'red-fort', men: 16, wall: 'timber', standing: 16, open: false, beaten: false })]);
    // E: the pill's beach (the act's own target) lies within its reach, it can, and landing sends both cogs in.
    const [beach] = land.targets({ empire: e, voyage: { boat: voyage } } as never);
    expect(beach).toMatchObject({ id: 'land-red-fort' });
    expect(Math.hypot(beach!.x - voyage!.x, beach!.z - voyage!.z)).toBeLessThan(LAND_REACH);
    expect(f.canLand(beach!.x, beach!.z)).toBe(true);
    expect(f.landAt(beach!.x, beach!.z)).toBe(2);
  });

  test('squads-bridge: three squads ashore; 20 men behind iron, open on their side, 12 columns on; nothing picked, they storm it by themselves', { timeout: 120_000 }, () => {
    const e = open(bridge);
    const g = contentOf(e, ground)!;
    const troops = g.troops();
    expect(troops.map((t) => t.kind)).toEqual(['spears', 'spears', 'archers']);
    expect(troops.every((t) => !t.picked)).toBe(true);
    const [w] = g.garrisons();
    expect(w).toMatchObject({ id: 'iron-wall', men: 20, wall: 'iron', open: true });
    expect(Math.hypot(w!.gate!.x - troops[1]!.x, w!.gate!.z - troops[1]!.z)).toBeCloseTo(SQUADS_SCENE.wall, 0);
    // On their first look (GROUND.look) they go for it.
    const p0 = (e.snapshot() as { played?: number }).played ?? 0;
    for (let k = 1; k <= 5; k++) e.tick(NOW + k * 100, p0 + k * 0.1);
    expect(g.troops().map((t) => t.order?.kind ?? null), JSON.stringify(g.troops())).toEqual(['storm', 'storm', 'storm']);
    expect(g.troops().every((t) => t.order?.kind === 'storm')).toBe(true);
  });

  test('squads-barracks: 5,000 gold, nothing trained; the three kinds on offer', { timeout: 120_000 }, () => {
    const e = open(barracks);
    expect(e.squads()).toEqual([]);
    expect((e.snapshot() as { gold: number }).gold).toBe(SQUADS_SCENE.gold);
    const g = contentOf(e, ground)!;
    expect(g.kinds().map((k) => k.name)).toEqual(['spears', 'ladders', 'archers']);
    // Each costs no more than the gold there is (the barracks itself is the shell's world, seen when it opens).
    for (const k of g.kinds()) expect(k.price).toBeLessThanOrEqual(SQUADS_SCENE.gold);
  });
});
