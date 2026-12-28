// The Sirens (Sea 55): every place they may have is open water clear of all else; a save gets them only in water it has not
// seen, once and for good; and they and the Angler never come together.
import { expect, test } from 'vitest';
import { foesOf, strikeFoe, tellHer } from '@/empire/lights/fighting/foes';
import { shotHeard } from '@/empire/lights/fighting/shaken';
import '@/life/lights/towns/grow';
import type { Ctx } from '@/empire/lights/shared/context';
import { lureFree, lureOut, lureOver, LURES } from '@/empire/lights/shared/lures';
import { CHART_SIZE } from '@/world/big/chart';
import { generateEmpireWorld, LANDING } from '@/world/big/empire-world';
import { contentOf } from '@/empire/lights/shared/content';
import { fleetSea } from '../../fighting/fleet/fleet.sea';
import deck from '../met/deck/deck.rules';
import { WHIRLPOOLS } from '../hostile/whirlpool/whirlpool.rules';
import { ROOM } from './place';
import sirens, { sirensAt, SPOTS } from './sirens.rules';
import { sirensSea } from './sirens.sea';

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
  const mask = { size: CHART_SIZE, version: 1, seen }, ctx = { lastMask: mask, s: { played: 0, content: {} }, claimFoes: () => undefined } as unknown as Ctx, bag = sirens.read(saved);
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
  for (const broken of [null, 5, 'x', [], { spot: 3 }, { spot: 'nowhere' }]) expect(sirens.read(broken)).toEqual({ spot: null, turn: null, won: 0, last: null, heard: false, clock: 0 });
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

test('the song takes her ships one by one, a shot beside one wakes it, and a ship too weak hears nothing', () => {
  const s = sirensSea({ prep: 'call', off: [0, -50] });
  s.helm.throttle = 0;
  for (let i = 0; i < 400 && !s.a.now?.dreams.length; i++) s.step();
  const d = s.a.now!.dreams[0]!, at = () => s.fleet.get(d.key)!, z = at().z;
  for (let i = 0; i < 80; i++) s.step();
  expect(at().z).toBeLessThan(z - 2);
  shotHeard(s.ctx(), at().x + 3, at().z);
  s.step();
  expect(s.a.now!.dreams.some((q) => q.key === d.key)).toBe(false);
  const weak = sirensSea({ kinds: ['cog'], bag: { spot: 'south' } });
  Object.assign(weak.boat, { x: SPOTS[0]!.x + 60, z: SPOTS[0]!.z });
  for (let i = 0; i < 100; i++) weak.step();
  expect([weak.a.sings, weak.a.now]).toEqual([false, null]);
});

test('beaten, they pay once, let every ship go, and the rocks are quiet after', () => {
  const s = sirensSea({ prep: 'fight' });
  let won = 0, pieces = 0;
  for (let i = 0; i < 4000 && s.a.won === 0; i++) {
    s.step();
    const f = foesOf(s.ctx()).find((q) => q.owner === 'sirens');
    if (f) for (let n = 0; n < 4; n++) strikeFoe(s.ctx(), f.id);
  }
  for (let i = 0; i < 400; i++) {
    s.step();
    won = Math.max(won, s.a.told.filter((t) => t.what === 'won').length);
    pieces = Math.max(pieces, (s.ctx().s.content.wreckage as { afloat?: unknown[] } | undefined)?.afloat?.length ?? 0);
  }
  expect([s.a.won, won, s.a.now, s.a.sings]).toEqual([1, 1, null, false]);
  expect(pieces).toBeGreaterThan(0);
  expect((s.ctx().s.content.sirens as { last: number }).last).toBeGreaterThan(0);
});

test('her ships come round the rocks to a Siren on the far one, never in among them', () => {
  const w = fleetSea({ ships: ['frigate', 'galleon', 'frigate'].map((kind, i) => ({ id: i + 1, kind })), more: [deck as never, sirens as never], saved: { gold: 9 } });
  w.f.moor(20.5, 20.5);
  const a = contentOf(w.e, sirens)!, d = contentOf(w.e, deck)!, her = { x: 100, z: 76, heading: 90, craft: { kind: 'frigate', ship: 1 as number | null } };
  a.prepare('last', 100, 100);
  w.f.lay(2, 108, 76, 90);
  w.f.lay(3, 92, 76, 90);
  let nearest = Infinity, was = Infinity;
  w.run(45, (t) => {
    tellHer(w.ctx(), her);
    d.step(0.1, { x: her.x, z: her.z, heading: her.heading, kind: 'frigate', helm: true, home: { x: 40, z: 40 }, docked: false, wind: { x: 1, z: 0 }, dark: () => 40 } as never);
    const foe = foesOf(w.ctx()).find((f) => f.owner === 'sirens');
    if (foe && was === Infinity && t > 4) {
      w.f.focus(foe.id);
      was = foe.taken;
    }
    for (const id of [2, 3]) nearest = Math.min(nearest, Math.hypot(w.f.where(id)!.x - 100, w.f.where(id)!.z - 100));
  });
  expect(a.won > 0 || foesOf(w.ctx()).find((f) => f.owner === 'sirens')!.taken > was + 20).toBe(true);
  expect(nearest).toBeGreaterThan(15);
});
