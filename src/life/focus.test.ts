// Life follows the view (src/life/focus.ts; Towns, Stage 3): in Empire what stands far from the view sleeps,
// keeping its pose, and takes up where it was when the view comes near; without a reach (the island) nothing sleeps.
import { afterEach, describe, expect, test } from 'vitest';
import { flatTerrain, TownBuilder } from '@/scenario';
import { defineRule } from '@/resolve/engine/api';
import { socketsOfType } from '@/resolve/facts/plan-index.fact';
import { resolveTown } from '@/resolve/index';
import { emptyWorld } from '@/world/world';
import { demoRules } from '../../tests/fixtures/demo';
import { defineBehaviour } from './api';
import { asleepAt, setLifeFocus } from './focus';
import { createLife } from './runtime';
import { createSignals } from './signals';
import { recordingStage, step } from './testing/stage';

afterEach(() => setLifeFocus(0, 0, Infinity));

describe('life follows the view', () => {
  test('beyond the reach asleep; without one, nothing sleeps', () => {
    setLifeFocus(10, 10);
    expect(asleepAt(500, 500)).toBe(false);
    setLifeFocus(10, 10, 20);
    expect(asleepAt(25, 10)).toBe(false);
    expect(asleepAt(31, 10)).toBe(true);
    expect(asleepAt(NaN, NaN)).toBe(false);
  });

  test('a behaviour far from the view is not stepped; near again, it goes on from where it was', () => {
    const terrain = flatTerrain(9);
    const rule = defineRule<{ socket: string }>({
      id: 'L-F.smoke', part: 'life', tier: 1, priority: 40,
      find: ({ facts }) => socketsOfType(facts, 'chimney-top').map((s) => ({ anchor: s.cell, structure: s.structure, data: { socket: s.id } })),
      apply: (c, out) => void out.actor({ type: 'smoke', at: { socket: c.data.socket }, home: c.structure }),
    });
    const b = new TownBuilder(emptyWorld(9), terrain);
    b.house(10, 10).house(40, 10);
    const t = resolveTown(b.world, terrain, { rules: [...demoRules.filter((r) => r.id !== 'L-X01.demo-smoke'), rule] });
    const steps = new Map<string, number>();
    const smoke = defineBehaviour({ actor: 'smoke', create: () => ({ n: 0 }), update: (s, _dt, _sig, ctx) => void steps.set(ctx.item.id, ++s.n) });
    const rec = recordingStage(t);
    const signals = createSignals(9);
    const life = createLife(rec.stage, signals, { behaviours: [smoke], systems: [] });
    life.sync(t);
    setLifeFocus(10, 10, 12);
    for (let i = 0; i < 5; i++) step(life, signals, 0.1);
    const ids = [...steps.keys()];
    expect(ids.length).toBe(1);
    const near = steps.get(ids[0]!)!;
    expect(near).toBeGreaterThan(0);
    // The view moves to the other house: the first sleeps, the second wakes from nothing.
    setLifeFocus(40, 10, 12);
    for (let i = 0; i < 3; i++) step(life, signals, 0.1);
    expect(steps.get(ids[0]!)).toBe(near);
    expect(steps.size).toBe(2);
    life.dispose();
  });

  test('(Platform 33) awake at every frame are just those within the reach, however the view moves and its reach changes', () => {
    const terrain = flatTerrain(9);
    const rule = defineRule<{ socket: string }>({
      id: 'L-F.smoke', part: 'life', tier: 1, priority: 40,
      find: ({ facts }) => socketsOfType(facts, 'chimney-top').map((s) => ({ anchor: s.cell, structure: s.structure, data: { socket: s.id } })),
      apply: (c, out) => void out.actor({ type: 'smoke', at: { socket: c.data.socket }, home: c.structure }),
    });
    const b = new TownBuilder(emptyWorld(9), terrain);
    for (let x = 4; x < 44; x += 5) for (let z = 4; z < 44; z += 5) b.house(x, z);
    const t = resolveTown(b.world, terrain, { rules: [...demoRules.filter((r) => r.id !== 'L-X01.demo-smoke'), rule] });
    const stepped = new Set<string>(), all = new Map<string, readonly [number, number]>();
    const smoke = defineBehaviour({
      actor: 'smoke',
      create: (item, ctx) => void all.set(item.id, [ctx.instance.base[12]!, ctx.instance.base[14]!]),
      update: (_s, _dt, _sig, ctx) => void stepped.add(ctx.item.id),
    });
    const rec = recordingStage(t);
    const signals = createSignals(9);
    const life = createLife(rec.stage, signals, { behaviours: [smoke], systems: [] });
    life.sync(t);
    expect(all.size).toBeGreaterThan(50);
    let seed = 5, seen = 0;
    const r = (): number => ((seed = (seed * 1103515245 + 12345) >>> 0) / 4294967296);
    let x = 30, z = 30, reach = 14;
    for (let i = 0; i < 400; i++) {
      // (A drift, now and then a jump, a reach that breathes and sometimes there is none.)
      [x, z] = r() < 0.03 ? [r() * 48, r() * 48] : [x + r() * 2 - 1, z + r() * 2 - 1];
      reach = r() < 0.02 ? Infinity : reach === Infinity || r() < 0.03 ? 6 + r() * 25 : Math.max(2, reach + r() - 0.5);
      setLifeFocus(x, z, reach);
      stepped.clear();
      step(life, signals, 1 / 60);
      const want = [...all].filter(([, [px, pz]]) => !asleepAt(px, pz)).map(([id]) => id);
      expect([...stepped].sort()).toEqual(want.sort());
      seen += want.length;
    }
    expect(seen).toBeGreaterThan(400);
    life.dispose();
  });

  test('(Sea 25) a free-roaming actor (a gull: its item stands nowhere) sleeps by where it flies, never by the origin', () => {
    const terrain = flatTerrain(9);
    // Two gulls, each circling its own spot: one by (30, 40), one by (200, 200), far from the origin and each other.
    const rule = defineRule<{ n: number }>({
      id: 'L-F.gulls', part: 'life', tier: 1, priority: 40,
      find: () => [{ anchor: 0, data: { n: 0 } }, { anchor: 1, data: { n: 1 } }],
      apply: (c, out) => void out.actor({ type: 'gull', at: null, params: { home: c.data.n } }),
    });
    const t = resolveTown(emptyWorld(9), terrain, { rules: [rule] });
    const steps = new Map<number, number>();
    const gull = defineBehaviour({
      actor: 'gull',
      create: (item) => ({ spot: Number(item.params?.home ?? 0), n: 0 }),
      update: (s, _dt, _sig, ctx) => {
        steps.set(s.spot, ++s.n);
        const [x, z] = s.spot === 0 ? [30, 40] : [200, 200];
        ctx.instance.setMatrix([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x + Math.sin(s.n), 5, z, 1]);
      },
    });
    const rec = recordingStage(t);
    const signals = createSignals(9);
    const life = createLife(rec.stage, signals, { behaviours: [gull], systems: [] });
    life.sync(t);
    const now = (): [number, number] => [steps.get(0) ?? 0, steps.get(1) ?? 0];
    // Nothing posed yet: both fly their first steps wherever the view is.
    setLifeFocus(200, 200, 30);
    step(life, signals, 0.1);
    const a = now();
    expect(a[0]).toBeGreaterThan(0);
    expect(a[1]).toBeGreaterThan(0);
    // The view by the far one: it flies on; the one by (30, 40) sleeps where it is.
    for (let i = 0; i < 4; i++) step(life, signals, 0.1);
    const b = now();
    expect(b[0]).toBe(a[0]);
    expect(b[1]).toBeGreaterThan(a[1]);
    // The view by the first: it wakes; the far one sleeps. (By its item's place, the origin, both slept out here.)
    setLifeFocus(30, 40, 30);
    for (let i = 0; i < 3; i++) step(life, signals, 0.1);
    const c = now();
    expect(c[0]).toBeGreaterThan(b[0]);
    expect(c[1]).toBe(b[1]);
    life.dispose();
  });
});
