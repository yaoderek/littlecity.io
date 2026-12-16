// (World 09) The outer sea's geography keeps its promises: the same every time, nothing in the near sea, the lanes,
// the chart's edge and each wonder's water left open, land in every outer block but never most of it, shallows to
// draw, and no channel one column wide.
import { describe, expect, test } from 'vitest';
import { BLOCK, CHART_SIZE, EDGE, NEAR_SIZE, SLOTS, slotBox } from '../chart';
import { CHAINS } from './chains';
import { geography, LANE, make, WONDER_CLEAR } from './geography';

describe('the outer sea’s geography', () => {
  const g = geography();
  const S = g.size;
  const at = (x: number, z: number) => g.height[x + z * S]!;

  test('is the chart’s size and the same every time it is made', () => {
    expect(S).toBe(CHART_SIZE);
    const again = make(CHAINS);
    expect(Buffer.from(again.height).equals(Buffer.from(g.height))).toBe(true);
    expect(Buffer.from(again.material).equals(Buffer.from(g.material))).toBe(true);
    expect(Buffer.from(again.shelf).equals(Buffer.from(g.shelf))).toBe(true);
    expect(Array.from(again.trees)).toEqual(Array.from(g.trees));
  });

  test('leaves the near sea alone', () => {
    for (let z = 0; z < NEAR_SIZE; z++) {
      for (let x = 0; x < NEAR_SIZE; x++) {
        if (at(x, z) || g.shelf[x + z * S]) throw new Error(`geography in the near sea at ${x},${z}`);
      }
    }
  });

  test('keeps the lanes, the chart’s edge and each wonder’s water open', () => {
    for (let z = 0; z < S; z++) {
      for (let x = 0; x < S; x++) {
        if (!at(x, z)) continue;
        const lx = Math.abs(((x + BLOCK / 2) % BLOCK) - BLOCK / 2), lz = Math.abs(((z + BLOCK / 2) % BLOCK) - BLOCK / 2);
        const inner = x >= BLOCK && x < S - BLOCK ? lx : BLOCK, innerZ = z >= BLOCK && z < S - BLOCK ? lz : BLOCK;
        // A lane runs along every block line inside the chart; its middle stays water.
        if ((x % BLOCK === 0 && x > 0) || (z % BLOCK === 0 && z > 0)) throw new Error(`land on a block line at ${x},${z}`);
        if (Math.min(lx, lz) < LANE - 2 && x > LANE && z > LANE && x < S - LANE && z < S - LANE) {
          throw new Error(`land in a lane at ${x},${z} (${inner},${innerZ})`);
        }
        if (x < EDGE || z < EDGE || x >= S - EDGE || z >= S - EDGE) throw new Error(`land at the edge at ${x},${z}`);
      }
    }
    for (const s of SLOTS) {
      const [x0, z0, x1, z1] = slotBox(s);
      for (let z = z0 - WONDER_CLEAR; z < z1 + WONDER_CLEAR; z++) {
        for (let x = x0 - WONDER_CLEAR; x < x1 + WONDER_CLEAR; x++) {
          if (at(x, z)) throw new Error(`land in ${s.id}'s water at ${x},${z}`);
        }
      }
    }
  });

  test('every outer block has land, none is mostly land, and the sea has shallows and deep water', () => {
    let shallow = 0, deep = 0, sea = 0;
    for (let bz = 0; bz < S / BLOCK; bz++) {
      for (let bx = 0; bx < S / BLOCK; bx++) {
        if (!bx && !bz) continue;
        let land = 0;
        for (let z = bz * BLOCK; z < (bz + 1) * BLOCK; z++) {
          for (let x = bx * BLOCK; x < (bx + 1) * BLOCK; x++) {
            if (at(x, z)) land++;
            else {
              sea++;
              const v = g.shelf[x + z * S]!;
              if (v > 60) shallow++;
              else if (v < 8) deep++;
            }
          }
        }
        const share = land / (BLOCK * BLOCK);
        expect(share, `block ${bx},${bz}`).toBeGreaterThan(0.01);
        expect(share, `block ${bx},${bz}`).toBeLessThan(0.3);
      }
    }
    expect(shallow / sea).toBeGreaterThan(0.01);
    expect(deep / sea).toBeGreaterThan(0.4);
  });

  test('no channel is one column wide, and trees stand on land', () => {
    for (let z = 1; z < S - 1; z++) {
      for (let x = 1; x < S - 1; x++) {
        if (at(x, z)) continue;
        if ((at(x - 1, z) && at(x + 1, z)) || (at(x, z - 1) && at(x, z + 1))) throw new Error(`a one-column channel at ${x},${z}`);
      }
    }
    for (const k of g.trees) if (!g.height[k]) throw new Error(`a tree in the sea at ${k}`);
  });
});
