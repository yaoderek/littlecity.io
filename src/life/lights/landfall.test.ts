// Landfall (landfall.system.ts) against a fake empire on a recording stage: the wreck, its pile and its
// settlers; a block spent is carried off the pile; the first house gets their bundles; the fire is lit
// as night falls and they sit round it; in the morning they go in. Nothing in Free build.

import { describe, expect, test } from 'vitest';
import { key } from '@/core/grid';
import { useEmpire } from './empire';
import { resolveDressing, resolveShape } from '@/resolve/index';
import { flatTerrain, TownBuilder } from '@/scenario';
import { emptyWorld } from '@/world/world';
import { createSignals } from '@/life/signals';
import type { TimeHold } from '@/life/api';
import { recordingStage } from '../testing/stage';
import landfall, { fireHit, firstNightSeats, landfallOn, NIGHTFALL, PILE } from './landfall.system';
import { setLanding } from './empire';
import { fakeEmpire, type FakeEmpire } from './testing/fake';

const LANDING = { fire: { x: 20, z: 10 }, cove: { x: 20, z: 3 } };

function town(build?: (b: TownBuilder) => void) {
  const terrain = flatTerrain(3);
  const b = new TownBuilder(emptyWorld(3), terrain);
  for (const [x, z] of [[10, 20], [11, 22], [12, 19], [9, 23]] as const) b.put('tree', x, z);
  build?.(b);
  const shape = resolveShape(b.world, terrain);
  return { shape, dressing: resolveDressing(shape) };
}

function run(e: FakeEmpire | null, t = town(), landing: Parameters<typeof setLanding>[1] = LANDING) {
  const rec = recordingStage(t);
  const signals = createSignals(1);
  signals.hold('dusk');
  const ctx = { stage: rec.stage, signals, seed: 1 };
  setLanding(rec.stage, landing);
  const st = landfall.create(ctx);
  landfall.sync!(st, t, null, ctx);
  if (e) useEmpire(rec.stage, e as never);
  const step = (seconds: number): void => {
    for (let i = 0; i < seconds * 20; i++) landfall.update(st, signals.advance(1 / 20), signals, ctx);
  };
  const hold = (h: TimeHold): void => signals.hold(h);
  const resync = (next: ReturnType<typeof town>): void => {
    rec.setTown(next.shape, next.dressing);
    landfall.sync!(st, next, t, ctx);
  };
  return { rec, step, hold, resync, signals, view: () => landfallOn(rec.stage)! };
}

describe('landfall', () => {
  test('Free build: nothing is drawn', () => {
    const { rec, step } = run(null);
    step(1);
    expect(rec.spawned.length).toBe(0);
  });

  test('the wreck lies on the shore by the cove, its 8 blocks beside it, settlers standing by', () => {
    const e = fakeEmpire({ blocks: 8, people: 4, chapter: 1 });
    const { step, view, hold } = run(e);
    hold('day');
    step(0.5);
    const v = view();
    expect(v.beach).not.toBeNull();
    // Aground where the cove's water meets the land, between the cove and the fire.
    expect(v.beach!.wreck.z).toBeGreaterThan(3);
    expect(v.beach!.wreck.z).toBeLessThan(6);
    expect(v.pile).toBe(PILE);
    expect(v.settlers.length).toBe(4);
    // All by the wreck but one, who lays the fire.
    const [keeper, ...rest] = [...v.settlers].reverse();
    for (const s of rest) {
      expect(s.shown).toBe(true);
      expect(Math.hypot(s.x - v.beach!.wreck.x, s.z - v.beach!.wreck.z)).toBeLessThan(4);
    }
    expect(Math.hypot(keeper!.x - v.beach!.fire.x, keeper!.z - v.beach!.fire.z)).toBeLessThan(1);
    expect(v.lit).toBe(false);
  });

  test('night falling on the first house: the fire is seen lit within the nightfall', () => {
    const e = fakeEmpire({ blocks: 8, people: 4, chapter: 1 });
    const { step, view, hold } = run(e);
    hold('dusk');
    step(2);
    expect(view().lit).toBe(false);
    e.night = 0.01;
    step(NIGHTFALL * 0.6);
    expect(view().lit).toBe(true);
    step(NIGHTFALL);
    expect(view().fire).toBeGreaterThan(0.9);
  });

  test('a block spent is carried off the pile by a settler; nothing leaves the pile otherwise', () => {
    const e = fakeEmpire({ blocks: 8, people: 4, chapter: 1 });
    const { step, view, hold, signals } = run(e);
    hold('day');
    step(1);
    e.blocks = 7;
    signals.emit('blockLanded', key(24, 1, 12));
    step(0.2);
    expect(view().pile).toBe(8);
    for (let i = 0; i < 60 && view().pile === 8; i++) step(0.5);
    expect(view().pile).toBe(7);
    // Somebody has it in their hands, on the way to where the block went.
    const carried = view().settlers.some((s) => s.load === 'plank' || s.load === 'crate');
    expect(carried).toBe(true);
    step(40);
    expect(view().pile).toBe(7);
    expect(view().settlers.every((s) => s.load === null)).toBe(true);
  });

  test('the first house: bundles carried to it; at nightfall the fire is lit and they sit round it; in the morning they go in', () => {
    const e = fakeEmpire({ blocks: 8, people: 3, chapter: 1 });
    const { step, view, hold, resync } = run(e);
    hold('day');
    step(1);
    resync(town((b) => b.house(24, 10)));
    step(2);
    expect(view().settlers.some((s) => s.load === 'sack')).toBe(true);
    step(60);
    expect(view().settlers.every((s) => s.load === null)).toBe(true);
    hold('night');
    for (let i = 0; i < 80 && !view().lit; i++) step(0.5);
    expect(view().lit).toBe(true);
    step(40);
    const v = view();
    expect(v.fire).toBeGreaterThan(0.9);
    for (const s of v.settlers) expect(Math.hypot(s.x - 20.5, s.z - 10.5)).toBeLessThan(1.4);
    expect(v.settlers.some((s) => s.pose === 'sit')).toBe(true);
    hold('day');
    step(80);
    expect(view().done).toBe(true);
    expect(view().settlers.every((s) => s.home && !s.shown)).toBe(true);
    // By day the fire burns low, but it never goes out.
    expect(view().fire).toBeGreaterThan(0.2);
  });

  test('(Home 08e) the first night: the landing\'s two sit side by side on their logs from dusk to dawn, then go in', () => {
    const e = fakeEmpire({ blocks: 6, people: 2, chapter: 1 });
    const { step, view, hold, resync, rec } = run(e, town(), { ...LANDING, wreck: { x: 23, z: 6, yaw: 0.4 } });
    hold('day');
    step(1);
    resync(town((b) => b.house(25, 12)));
    step(30);
    expect(view().settlers.length).toBe(2);
    hold('dusk');
    step(25);
    const seats = firstNightSeats(rec.stage);
    expect(seats.length).toBe(2);
    // Side by side: near each other, both by the fire, facing it on their logs.
    expect(Math.hypot(seats[0]!.x - seats[1]!.x, seats[0]!.z - seats[1]!.z)).toBeLessThan(0.9);
    const v = view();
    v.settlers.forEach((s, i) => {
      expect(Math.hypot(s.x - seats[i]!.x, s.z - seats[i]!.z), `settler ${i}`).toBeLessThan(0.2);
      expect(s.pose).toBe('sit');
    });
    hold('night');
    step(20);
    expect(view().settlers.every((s) => s.pose === 'sit')).toBe(true);
    hold('day');
    step(60);
    expect(view().settlers.every((s) => s.home && !s.shown)).toBe(true);
  });

  test('a saved empire past chapter 1: the wreck and the lit fire, nobody on the beach', () => {
    const e = fakeEmpire({ blocks: 30, chapter: 2 });
    const { step, view } = run(e);
    step(0.5);
    expect(view().settlers.length).toBe(0);
    expect(view().pile).toBe(0);
    expect(view().lit).toBe(true);
  });

  test('the fire built up (Round A): the next size stands in the hearth place, and a tap on it is told to the interface', async () => {
    const { onFireTap, firePoint } = await import('./shore/fire');
    const { tapAt } = await import('./taps');
    const e = fakeEmpire({ blocks: 30, chapter: 2 }) as FakeEmpire & { fire: { level: number; reach: number; price: number | null } };
    e.fire = { level: 0, reach: 10, price: 60 };
    const { step, rec, view } = run(e);
    step(0.5);
    const before = rec.spawned.length;
    const low = firePoint(rec.stage)!.y;
    e.fire = { level: 3, reach: 19, price: null };
    step(0.5);
    expect(rec.spawned.length).toBeGreaterThan(before);
    // The beacon basket's flames burn high on its post.
    expect(firePoint(rec.stage)!.y).toBeGreaterThan(low + 0.8);
    let tapped = 0;
    const off = onFireTap(rec.stage, () => tapped++);
    const f = view().beach!.fire;
    expect(tapAt(rec.stage, { origin: [f.x + 6, f.y + 7, f.z + 6], dir: [-6, -6.2, -6] })).toBe(true);
    expect(tapped).toBe(1);
    off();
  });

  test('keep the fire in (Round A): a spar tapped is carried to the fire and thrown on; each brings the next thing to the edge', async () => {
    const { tapAt } = await import('./taps');
    const grants = ['barrel', 'survivor', 'chest', 'far-light', 'cat'] as const;
    const e = fakeEmpire({ blocks: 0, people: 3, chapter: 1 }) as FakeEmpire & { spars: number; glow: number; fire: { level: number; reach: number; price: number | null }; feedSpar(): string | null };
    e.spars = 5;
    e.glow = 1;
    e.fire = { level: 0, reach: 10, price: null };
    let fed = 0;
    e.feedSpar = () => (e.spars > 0 ? (e.spars--, grants[fed++]!) : null);
    const { step, view, hold, rec } = run(e);
    hold('night');
    step(0.5);
    expect(view().spars.length).toBe(5);
    // Before the night (dusk, no house): the spars lie there but are not taken.
    const tap = (p: { x: number; y: number; z: number }): boolean => tapAt(rec.stage, { origin: [p.x + 5, p.y + 6, p.z + 5], dir: [-5, -6, -5] });
    expect(tap(view().spars[0]!)).toBe(false);
    e.night = 0.3;
    for (let k = 0; k < grants.length; k++) {
      const before = view().settlers.length;
      const sp = view().spars[0]!;
      expect(tap(sp)).toBe(true);
      expect(view().settlers.some((q) => q.busy)).toBe(true);
      for (let i = 0; i < 240 && fed === k; i++) step(0.25);
      expect(fed).toBe(k + 1);
      if (grants[k] === 'survivor') expect(view().settlers.length).toBe(before + 1);
      if (grants[k] === 'far-light') {
        step(1.5);
        expect(view().far!.strength).toBeGreaterThan(0.9);
        step(4);
        expect(view().far).toBeNull();
      }
      step(6);
    }
    expect(view().spars.length).toBe(0);
    for (let i = 0; i < 60 && !view().cat?.sitting; i++) step(0.5);
    expect(view().cat?.sitting).toBe(true);
    // Nobody is left carrying anything.
    step(10);
    expect(view().settlers.every((q) => !q.busy && q.load === null)).toBe(true);
  });

  test('the sky runs by itself: the survivors light the fire as dusk deepens, with no house up', async () => {
    const { partPhases } = await import('@/life/signals');
    const e = fakeEmpire({ blocks: 8, people: 4, chapter: 1 });
    const { step, view, signals } = run(e);
    const d = partPhases().dusk;
    signals.setPhase(d.start + (d.end - d.start) * 0.3);
    step(3);
    expect(view().lit).toBe(false);
    signals.setPhase(d.start + (d.end - d.start) * 0.7);
    for (let i = 0; i < 40 && !view().lit; i++) step(0.5);
    expect(view().lit).toBe(true);
  });
});

describe('the fire takes a tap anywhere on its square (Home 06b5)', () => {
  const f = { x: 20.5, y: 1, z: 10.5 };
  const down = { x: 0, y: -1, z: 0 };
  const from = (x: number, z: number) => ({ x, y: 30, z });
  test('a tap straight down on a corner of its square, well off the flames, is the fire\'s', () => {
    for (const lv of [0, 1, 2, 3]) {
      const hit = fireHit(f, lv);
      for (const [x, z] of [[20.04, 10.04], [20.96, 10.04], [20.04, 10.96], [20.96, 10.96]] as const) expect(hit(from(x, z), down)).not.toBeNull();
    }
  });
  test('a tap on the next square is not', () => {
    const hit = fireHit(f, 0);
    for (const [x, z] of [[19.2, 10.5], [21.8, 10.5], [20.5, 9.2], [20.5, 11.8]] as const) expect(hit(from(x, z), down)).toBeNull();
  });
});
