// The door pools (doorlight.system.ts) and the empire's windows (window-light.behaviour.ts empireLight):
// in an empire every home is lit from nightfall, with a warm pool at its door; nothing in Free build.

import { describe, expect, test } from 'vitest';
import { resolveDressing, resolveShape } from '@/resolve/index';
import { flatTerrain, TownBuilder } from '@/scenario';
import { emptyWorld } from '@/world/world';
import { createSignals, timeAt, partPhases } from '@/life/signals';
import { empireLight } from '../dusk/window-light.behaviour';
import { recordingStage } from '../testing/stage';
import doorlight, { doorLightOn, homeDoors } from './doorlight.system';
import { useEmpire } from './empire';
import { fakeEmpire } from './testing/fake';

function town() {
  const terrain = flatTerrain(3);
  const b = new TownBuilder(emptyWorld(3), terrain);
  b.house(20, 20);
  b.house(26, 20);
  const shape = resolveShape(b.world, terrain);
  return { shape, dressing: resolveDressing(shape) };
}

describe('door pools', () => {
  test('every home has a door pool at night in an empire, none by day, none in Free build', () => {
    const t = town();
    expect(homeDoors(t.shape, t.dressing).length).toBe(2);
    for (const empire of [false, true]) {
      const rec = recordingStage(t);
      const signals = createSignals(1);
      const ctx = { stage: rec.stage, signals, seed: 1 };
      if (empire) useEmpire(rec.stage, fakeEmpire({ chapter: 1 }) as never);
      const st = doorlight.create(ctx);
      doorlight.sync!(st, t, null, ctx);
      signals.hold('day');
      doorlight.update(st, signals.advance(0.1), signals, ctx);
      expect(doorLightOn(rec.stage)).toBe(0);
      signals.hold('night');
      doorlight.update(st, signals.advance(0.1), signals, ctx);
      expect(doorLightOn(rec.stage)).toBe(empire ? 2 : 0);
    }
  });

  test("an empire's homes are lit from the first moment of night to well into dawn", () => {
    const p = partPhases();
    expect(empireLight(timeAt(p.day.mid, 0)).on).toBe(0);
    expect(empireLight(timeAt(p.night.start + 1e-4, 0)).on).toBe(1);
    expect(empireLight(timeAt(p.night.end - 1e-4, 0)).on).toBe(1);
    expect(empireLight(timeAt(p.dawn.start + (p.dawn.end - p.dawn.start) * 0.3, 0)).on).toBe(1);
  });
});
