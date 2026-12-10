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
});
