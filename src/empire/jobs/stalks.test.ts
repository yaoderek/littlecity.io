import { describe, expect, it } from 'vitest';
import { key } from '@/core/grid';
import { WHEAT_ROWS } from '@/gen/floor/gardens';
import { recordingStage } from '@/life/testing/stage';
import { mowRows, type Field } from '@/life/town/chains/harvest';
import { createNearWheat, STRIP_CAP } from './stalks';

const field = (): Field => ({ id: '1', structure: 1, cells: [], mill: undefined, cut: new Map(), from: new Map(), stooks: new Map(), going: new Set(), mowing: new Map(), hands: [null, null], lifted: null, mesh: null, drawn: '' });
/** A field of 12 × 12 squares on level 1. */
const cells = new Set(Array.from({ length: 144 }, (_, i) => key(10 + (i % 12), 1, 10 + Math.floor(i / 12))));
const eye = { x: 12.5, z: 9.8, rightX: -1, rightZ: 0 };

describe('wheat you can mow', () => {
  it('draws the squares near the eye as stalks, within the cap, and the town draws stubble there', () => {
    const rec = recordingStage();
    const f = field();
    const wheat = createNearWheat({ stage: rec.stage, cap: () => STRIP_CAP.phone, thin: () => false });
    wheat.update(1 / 60, eye, f, cells);
    expect(wheat.drawn).toBeGreaterThan(0);
    expect(wheat.drawn).toBeLessThanOrEqual(STRIP_CAP.phone);
    expect(f.drawAs?.(key(12, 1, 10))?.cut).toBe(WHEAT_ROWS);
    expect(f.drawAs?.(key(21, 1, 21))).toBeNull(); // far off: the town's own drawing
    wheat.dispose(f);
    expect(f.drawAs).toBeNull();
    expect(rec.spawned.every((s) => s.released)).toBe(true);
  });
  it('a row cut falls in an arc and lies on the stubble', () => {
    const rec = recordingStage();
    const f = field();
    const wheat = createNearWheat({ stage: rec.stage, cap: () => STRIP_CAP.desktop, thin: () => false });
    wheat.update(1 / 60, eye, f, cells);
    const before = rec.spawned.map((s) => s.matrix[5]);
    mowRows(f, key(12, 1, 10), 2, 0);
    const halfway: number[] = [];
    for (let i = 0; i < 60; i++) {
      wheat.update(1 / 60, eye, f, cells);
      if (i === 12) halfway.push(...rec.spawned.map((s) => s.matrix[5]!));
    }
    const moved = rec.spawned.map((s, i) => [before[i]!, halfway[i]!, s.matrix[5]!] as const).filter(([a, , c]) => Math.abs(a - c) > 1e-6);
    // Two rows of the square, both halves: four strips fell; partway through they lean, at the end they lie.
    expect(moved).toHaveLength(4);
    for (const [a, h, c] of moved) {
      expect(a).toBeCloseTo(1);
      expect(c).toBeLessThan(0.3);
      expect(h).toBeLessThanOrEqual(a);
    }
    wheat.dispose(f);
  });
});
