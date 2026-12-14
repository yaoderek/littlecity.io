// Somebody at work (workers.system.ts): a figure for each staffed producer of the kinds the base town has
// nobody at, coming from her own door and going home when it shuts; none at a shut one; per town, each
// producer's own worker (never another town's); nothing in Free build. (Home 12) Every place of the rules has
// a worker now, so every place of these kinds has its figure: she comes from the nearest lived-in home of its
// town, else she is at the place itself.
import { describe, expect, test } from 'vitest';
import { key } from '@/core/grid';
import { createSignals } from '@/life/signals';
import { createEmpire } from '@/empire/lights-api';
import { resolveDressing, resolveShape } from '@/resolve/index';
import { flatTerrain, TownBuilder } from '@/scenario';
import { emptyWorld } from '@/world/world';
import { recordingStage } from '../../testing/stage';
import { useEmpire, type Producer } from '../empire';
import { fakeEmpire } from '../testing/fake';
import workers, { FIGURE, figured, workersOn } from './workers.system';

const prod = (kind: Producer['kind'], x: number, worker: number | null): Producer => ({ key: `${kind}@${x}`, kind, at: key(x, 1, 10), rate: 0.1, staffed: worker !== null, worker });

function run(list: Producer[] | null) {
  const rec = recordingStage();
  const signals = createSignals(1);
  const ctx = { stage: rec.stage, signals, seed: 1 };
  const st = workers.create(ctx);
  const e = list ? fakeEmpire({ producers: list }) : null;
  if (e) useEmpire(rec.stage, e);
  const step = (s: number): void => {
    for (let i = 0; i < Math.round(s * 20); i++) workers.update(st, signals.advance(1 / 20), signals, ctx);
  };
  return { rec, e, step };
}

describe('somebody at work', () => {
  test('the kinds without a figure of the base town have one; the base town\'s own do not get a second', () => {
    for (const k of ['paddock', 'herb-garden', 'hives', 'barn', 'watermill', 'greenhouse', 'quay', 'port', 'inn'] as const) expect(FIGURE[k]).toBeTruthy();
    for (const k of ['stall', 'shop', 'bakery', 'windmill', 'wheat-field', 'orchard', 'pier', 'smithy', 'bandstand', 'theatre'] as const) expect(FIGURE[k]).toBeUndefined();
  });

  test('staffed only, nearest the view first, within the cap', () => {
    const list = [prod('hives', 10, key(1, 1, 1)), prod('paddock', 40, key(1, 1, 1)), prod('barn', 12, null), prod('stall', 11, key(1, 1, 1))];
    expect(figured(list, { x: 10, z: 10 }, 12).map((p) => p.kind)).toEqual(['hives', 'paddock']);
    expect(figured(list, { x: 10, z: 10 }, 1).map((p) => p.kind)).toEqual(['hives']);
  });

  test('Free build: nobody', () => {
    const { rec, step } = run(null);
    step(1);
    expect(rec.spawned.length).toBe(0);
  });

  test('she walks from her door, works in her two poses, and goes home when it shuts', () => {
    const p = prod('herb-garden', 14, key(10, 1, 10));
    const { rec, e, step } = run([p]);
    step(12);
    const at = workersOn(rec.stage);
    expect(at.length).toBe(1);
    expect(at[0]!.phase).toBe('work');
    const poses = new Set<string>();
    for (let i = 0; i < 15; i++) {
      step(1);
      poses.add(workersOn(rec.stage)[0]!.pose);
    }
    expect(poses).toEqual(new Set(['tend', 'stand']));
    e!.list.producers = [{ ...p, worker: null, staffed: false }];
    step(1);
    expect(workersOn(rec.stage)[0]!.phase).toBe('home');
    step(15);
    expect(workersOn(rec.stage).length).toBe(0);
  });

  test("Home 12: the rules' hives, with one small house, each have their figure, from the house's door", () => {
    const terrain = flatTerrain(3);
    const see = (build: (b: TownBuilder) => void) => {
      const b = new TownBuilder(emptyWorld(3), terrain);
      build(b);
      const shape = resolveShape(b.world, terrain);
      e.see(b.world, shape, resolveDressing(shape), null);
    };
    const e = createEmpire(1, null, 0);
    see(() => {});
    see((b) => {
      for (let x = 14; x <= 18; x += 2) for (let z = 14; z <= 16; z += 2) b.put('tree', x, z);
      b.house(24, 14, { w: 2, d: 1 });
    });
    e.tick(1000, 1);
    const hives = e.producers().filter((p) => p.kind === 'hives');
    expect(hives.length).toBeGreaterThanOrEqual(1);
    const shown = figured(e.producers(), null, 12);
    for (const h of hives) {
      expect(h.worker).not.toBeNull();
      expect(h.worker).not.toBe(h.at); // from the house, not standing at the hives
      expect(shown.some((p) => p.key === h.key)).toBe(true);
    }
  });
});
