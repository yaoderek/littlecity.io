// The squads' three prepared scenes (order 09a), opened as the shell opens them.
import { beforeAll, describe, expect, test } from 'vitest';
import { readyScene } from '@/app/lights-ready';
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

const open = (scene: typeof fort) => {
  const r = readyScene(scene.from, 7, NOW, [], scene);
  return createEmpire(7, JSON.parse(JSON.stringify(r.boot.state.empire)), NOW);
};

describe("the squads' scenes", () => {
  test('squads-fort: two cogs picked off the fort, spears aboard each and ladders aboard one; 16 men behind timber and a gate', { timeout: 120_000 }, () => {
    const e = open(fort);
    const f = contentOf(e, fleet)!;
    const cogs = f.ships().filter((s) => s.picked);
    expect(cogs).toHaveLength(2);
    expect(cogs.every((c) => c.out)).toBe(true);
    expect(cogs.map((c) => c.squads).sort()).toEqual([1, 2]);
    const g = contentOf(e, ground)!;
    expect(e.squads().map((q) => g.kindOf(q.id))).toEqual(['spears', 'spears', 'ladders']);
    expect(g.garrisons()).toEqual([expect.objectContaining({ id: 'red-fort', men: 16, wall: 'timber', standing: 16, open: false, beaten: false })]);
  });

  test('squads-bridge: three squads ashore, picked; 20 men behind iron, open on their side, 12 columns on', { timeout: 120_000 }, () => {
    const e = open(bridge);
    const g = contentOf(e, ground)!;
    const troops = g.troops();
    expect(troops.map((t) => t.kind)).toEqual(['spears', 'spears', 'archers']);
    expect(troops.every((t) => t.picked)).toBe(true);
    const [w] = g.garrisons();
    expect(w).toMatchObject({ id: 'iron-wall', men: 20, wall: 'iron', open: true });
    expect(Math.hypot(w!.gate!.x - troops[1]!.x, w!.gate!.z - troops[1]!.z)).toBeCloseTo(SQUADS_SCENE.wall, 0);
    expect(g.storm('iron-wall')).toBe(3);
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
