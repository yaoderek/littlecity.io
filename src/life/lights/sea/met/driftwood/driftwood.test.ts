// Driftwood's rules: a log comes once the boat is mended, sailing within reach once pays a block and it is
// gone, another comes elsewhere after five minutes of play; its bag saves and loads.
import { describe, expect, test } from 'vitest';
import { contentOf } from '@/empire/lights/shared/content';
import { createEmpire } from '@/empire/lights/empire';
import driftwood, { DRIFT } from './driftwood.rules';

const SEA = 120;
function sea(saved: Record<string, unknown> = {}) {
  const base = createEmpire(1, null, 0, [driftwood]).snapshot() as Record<string, unknown>;
  const e = createEmpire(1, { ...base, chapter: 3, boatRepaired: true, ...saved }, 0, [driftwood]);
  e.setFire(60, 60);
  e.setWater((x, z) => x >= 0 && z >= 0 && x < SEA && z < SEA && !(Math.abs(x - 60) < 4 && Math.abs(z - 60) < 4));
  let play = 0;
  const run = (seconds: number) => {
    for (let i = 0; i < seconds; i++) e.tick(play * 1000, play++);
    e.tick(play * 1000, play);
  };
  return { e, d: contentOf(e, driftwood)!, run, blocks: () => (e.snapshot() as { blocksIn: number }).blocksIn };
}

describe('driftwood', () => {
  test('no log before the boat is mended', () => {
    const { d, run } = sea({ boatRepaired: false });
    run(5);
    expect(d.at).toBeNull();
  });

  test('a log on open water near; within reach once: one block, gone; another elsewhere after five minutes of play', () => {
    const { d, run, blocks } = sea();
    run(2);
    const at = d.at!;
    expect(at).not.toBeNull();
    expect(Math.hypot(at.x - 60, at.z - 60)).toBeGreaterThanOrEqual(DRIFT.near - 1);
    expect(Math.hypot(at.x - 60, at.z - 60)).toBeLessThanOrEqual(DRIFT.far + 1);
    const before = blocks();
    expect(d.sail(at.x + DRIFT.reach + 1, at.z)).toBe(false);
    expect(d.sail(at.x + 2, at.z + 2)).toBe(true);
    expect(blocks()).toBe(before + DRIFT.blocks);
    expect(d.at).toBeNull();
    expect(d.sail(at.x, at.z)).toBe(false);
    expect(blocks()).toBe(before + DRIFT.blocks);
    run(DRIFT.again - 5);
    expect(d.at).toBeNull();
    run(10);
    expect(d.at).not.toBeNull();
    expect(Math.hypot(d.at!.x - at.x, d.at!.z - at.z)).toBeGreaterThanOrEqual(DRIFT.apart);
  });

  test('a log lying beside her where she is first seen is not picked up: it drifts elsewhere', () => {
    const { d, run, blocks } = sea();
    run(2);
    const at = d.at!;
    const before = blocks();
    expect(d.sail(at.x + 1, at.z)).toBe(false);
    expect(blocks()).toBe(before);
    expect(d.at).not.toBeNull();
    expect(Math.hypot(d.at!.x - (at.x + 1), d.at!.z - at.z)).toBeGreaterThanOrEqual(DRIFT.near - 1);
  });

  test('saved and read back; a save from before driftwood loads with none yet', () => {
    const { e, d, run } = sea();
    run(2);
    const at = d.at;
    const back = createEmpire(1, JSON.parse(JSON.stringify(e.snapshot())), 0, [driftwood]);
    expect(contentOf(back, driftwood)!.at).toEqual(at);
    expect(driftwood.read(undefined)).toEqual({ at: null, next: 0, n: 0 });
    expect(driftwood.read({ at: 'x', next: -4, n: 'y' })).toEqual({ at: null, next: 0, n: 0 });
  });
});
