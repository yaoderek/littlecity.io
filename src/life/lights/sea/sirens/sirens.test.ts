// The Sirens (Sea 55): every place they may have is open water clear of all else; a save gets them only in water it has not
// seen, once and for good; and they and the Angler never come together.
import { expect, test } from 'vitest';
import '@/life/lights/towns/grow';
import type { Ctx } from '@/empire/lights/shared/context';
import { lureFree, lureOut, lureOver, LURES } from '@/empire/lights/shared/lures';
import { CHART_SIZE } from '@/world/big/chart';
import { generateEmpireWorld, LANDING } from '@/world/big/empire-world';
import { WHIRLPOOLS } from '../hostile/whirlpool/whirlpool.rules';
import { ROOM } from './place';
import sirens, { sirensAt, SPOTS } from './sirens.rules';

test('each place is open water, clear of land, places, lights, wonders and whirlpools, far from home', () => {
  const { plan, terrain } = generateEmpireWorld(7, { landing: LANDING }), n = plan.size;
  const marks = [...plan.lighthouses, ...(plan.places ?? [])].map((m) => ({ x: m.x, z: m.z, r: 0 }))
    .concat(plan.wonders.map((w) => ({ x: w.x, z: w.z, r: ((w as { across?: number }).across ?? 0) / 2 })), WHIRLPOOLS.map((p) => ({ x: p.x, z: p.z, r: p.r })));
  for (const s of SPOTS) {
    let land = 0;
    for (let dz = -ROOM; dz <= ROOM; dz++) for (let dx = -ROOM; dx <= ROOM; dx++) if (dx * dx + dz * dz <= ROOM * ROOM && terrain.height[s.x + dx + (s.z + dz) * n]! > 0) land++;
    expect(land, `land by ${s.id}`).toBe(0);
    for (const m of marks) expect(Math.hypot(m.x - s.x, m.z - s.z) - m.r, s.id).toBeGreaterThan(ROOM);
    expect(Math.hypot(plan.landing.x - s.x, plan.landing.z - s.z), s.id).toBeGreaterThan(230);
  }
}, 60_000);

/** Their rules on a chart of which she has seen `seen`. */
function on(seen: (x: number, z: number) => boolean, saved: unknown = undefined) {
  const mask = { size: CHART_SIZE, version: 1, seen }, ctx = { lastMask: mask } as unknown as Ctx, bag = sirens.read(saved);
  const r = sirens.install({ ctx, bag, seed: 7 } as unknown as Parameters<typeof sirens.install>[0]);
  return { ctx, bag, mask, tick: () => r.tick!(0.1) };
}

test('a save gets them only where it has seen nothing, and there they stay', () => {
  const first = SPOTS[0]!, a = on((x, z) => Math.hypot(x - first.x - ROOM + 3, z - first.z) < 4);
  expect(sirensAt(a.ctx)).toBeNull();
  a.tick();
  expect(sirensAt(a.ctx)).toMatchObject({ x: SPOTS[1]!.x, z: SPOTS[1]!.z });
  // (All seen since: they do not move.)
  const b = on(() => true, JSON.parse(JSON.stringify(a.bag)));
  b.tick();
  expect(sirensAt(b.ctx)).toMatchObject({ x: SPOTS[1]!.x });
  const none = on(() => true);
  none.tick();
  expect(sirensAt(none.ctx)).toBeNull();
  for (const broken of [null, 5, 'x', [], { spot: 3 }, { spot: 'nowhere' }]) expect(sirens.read(broken)).toEqual({ spot: null });
});

test('the deceivers take turns, but the rocks she turned back from may sing to her again', () => {
  const ctx = { s: { played: 100, content: {} } } as unknown as Ctx;
  lureOut(ctx, 'sirens');
  expect(lureFree(ctx, 'angler', { again: true })).toBe(false);
  lureOver(ctx, 'sirens');
  ctx.s.played += 60;
  expect(lureFree(ctx, 'angler')).toBe(false);
  expect(lureFree(ctx, 'sirens')).toBe(false);
  expect(lureFree(ctx, 'sirens', { again: true })).toBe(true);
  ctx.s.played += LURES.apart;
  expect(lureFree(ctx, 'angler')).toBe(true);
});
