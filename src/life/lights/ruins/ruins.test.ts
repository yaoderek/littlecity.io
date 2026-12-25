// (Home 35) What a kept Empire must never lose to the ruins: her pieces, her old mended ruin, the place a ruin was given;
// and that one is paid for once.
import { beforeAll, describe, expect, test } from 'vitest';
import '@/life/lights/towns/grow';
import { key } from '@/core/grid';
import { createEmpire, type Find } from '@/empire/lights-api';
import rules, { ruinsOf } from './ruins.rules';
import { generateEmpireWorld, LANDING, type EmpireWorld } from '@/world/big/empire-world';
import { layRuins, onRuin, RUIN_FOOT, ruinGround } from '@/world/big/ruins';

let g: EmpireWorld;
beforeAll(() => {
  g = generateEmpireWorld(7, { landing: LANDING });
}, 120_000);
const opened = (finds: Find[], saved: unknown) => {
  const empire = createEmpire(7, saved, 0, [rules]);
  empire.setFinds(finds);
  return { empire, ruins: ruinsOf(empire)! };
};
const base = (): number => g.world.nextSeq;

describe('ruins worth mending', () => {
  test('a new Empire has the Observatory near home, on land, the same each time, and its ground is kept', () => {
    const state: Record<string, unknown> = {}, a = layRuins({ ...g, state }), b = layRuins({ ...g, state: {} });
    const f = a.plan.finds.find((q) => q.id === 'hut')!;
    expect(f.what).toBe('observatory');
    expect(b.plan.finds.find((q) => q.id === 'hut')).toEqual(f);
    const again = layRuins({ ...g, ...a, state });
    expect(again.plan.finds.find((q) => q.id === 'hut')).toMatchObject({ x: f.x, z: f.z, face: f.face });
    const cell = key(f.x + RUIN_FOOT, 3, f.z);
    expect(onRuin(ruinGround(a.plan.finds), { type: 'eraseBlock', cell })?.ok).toBe(false);
    expect(onRuin(ruinGround(a.plan.finds), { type: 'eraseBlock', cell: key(f.x + RUIN_FOOT + 1, 3, f.z) })).toBeNull();
  });

  test('a kept Empire: her house where it would stand is untouched, and it stands beside', () => {
    const first = layRuins({ ...g, state: {} }).plan.finds.find((q) => q.id === 'hut')!;
    const y = g.terrain.height[first.x + first.z * g.plan.size]!, cell = key(first.x, y, first.z);
    const blocks = new Map(g.world.blocks).set(cell, { kind: 'house', color: 1, rot: 0, seq: base() + 5 });
    const world = { ...g.world, blocks }, r = layRuins({ ...g, world, state: { empire: { baseSeq: base() } } });
    const f = r.plan.finds.find((q) => q.id === 'hut')!;
    expect(r.world.blocks.get(cell)).toEqual(blocks.get(cell));
    expect(Math.max(Math.abs(f.x - first.x), Math.abs(f.z - first.z))).toBeGreaterThan(RUIN_FOOT);
  });

  test('a ruin mended before these stays as it is', () => {
    const r = layRuins({ ...g, state: { empire: { baseSeq: base(), mended: [{ id: 'hut', x: 1, z: 1 }] } } });
    const old = g.plan.finds.find((q) => q.id === 'hut')!;
    expect(old.cells!.length).toBeGreaterThan(0);
    for (const c of old.cells!) expect(r.world.blocks.get(c)).toBe(g.world.blocks.get(c));
    expect(r.plan.finds.find((q) => q.id === 'hut')!.what).toBeUndefined();
  });

  test('it takes Blocks, pays once, and is hers when the save is opened again', () => {
    const { plan } = layRuins({ ...g, state: {} }), f = plan.finds.find((q) => q.id === 'hut')!;
    const { empire } = opened(plan.finds, null);
    empire.setFire(plan.landing.fire.x, plan.landing.fire.z);
    const poor = opened(plan.finds, { ...(empire.snapshot() as object), blocksIn: 0 });
    expect(poor.ruins.lack(f.id, true)).toBe('blocks');
    expect(poor.ruins.mend(f.id, true)).toBeNull();
    const rich = opened(plan.finds, { ...(empire.snapshot() as object), blocksIn: 50 });
    const gold = rich.empire.gold, blocks = rich.empire.blocks, got = rich.ruins.mend(f.id, true)!;
    expect(got.gold).toBeGreaterThan(0);
    expect(rich.empire.gold).toBe(gold + got.gold);
    expect(rich.empire.blocks).toBe(blocks - rich.ruins.cost(f.id));
    expect(rich.ruins.mend(f.id, true)).toBeNull();
    const kept = opened(plan.finds, rich.empire.snapshot());
    expect(kept.ruins.lack(f.id, true)).toBe('done');
  });

  test('all nine are laid, each on its own land and clear of the rest, and an earlier save gains the new ones', () => {
    const state: Record<string, unknown> = { ruins: { hut: [365, 369, 0] } }, laid = layRuins({ ...g, state }).plan.finds.filter((f) => f.what);
    expect(new Set(laid.map((f) => f.what)).size).toBe(9);
    for (const f of laid) expect(g.terrain.height[f.x + f.z * g.plan.size]!).toBeGreaterThan(0);
    for (const a of laid) for (const b of laid) if (a !== b) expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeGreaterThan(2 * RUIN_FOOT + 1);
    expect(Object.keys(state.ruins as object)).toHaveLength(9);
  });

  test('the Water Mill makes its Blocks and says so, once it is mended', () => {
    const { plan } = layRuins({ ...g, state: {} }), f = plan.finds.find((q) => q.what === 'watermill')!;
    const { empire } = opened(plan.finds, null);
    empire.setFire(plan.landing.fire.x, plan.landing.fire.z);
    const rich = opened(plan.finds, { ...(empire.snapshot() as object), blocksIn: 60 }), was = rich.empire.blocksAMinute!;
    rich.ruins.mend(f.id, true);
    expect(rich.empire.blocksAMinute).toBe(was + 2);
    const held = rich.empire.blocks;
    for (let t = 0; t <= 62; t++) rich.empire.tick(t * 1000, t);
    expect(rich.empire.blocks).toBeGreaterThanOrEqual(held + 2);
  });
});
