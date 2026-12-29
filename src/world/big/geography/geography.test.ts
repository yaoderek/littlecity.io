// (World 09, 10) The outer sea's geography keeps its promises: the same every time, nothing in the near sea (World 15:
// in block (1,1)), the lanes,
// the chart's edge and each wonder's water left open, land in every outer block but never most of it, shallows and
// deep water, no channel one column wide, real mountains, every named peak a summit and every pass a saddle, and
// every place of the regions' tables on the coast its anchor says.
import { describe, expect, test } from 'vitest';
import { arranged, BLOCK, CHART_SIZE, EDGE, inNear, NEAR_AT, NEAR_SIZE, onSlot, SLOTS, slotBox } from '../chart';
import { ANCHORS, PASSES, PEAKS } from './chains';
import { geography, LANE, make, WONDER_CLEAR } from './geography';
import { RIDGE_TOP } from './ridges';
import { REGIONS } from '../regions';

describe('the outer sea’s geography', () => {
  const g = geography();
  const S = g.size;
  const at = (x: number, z: number) => g.height[x + z * S]!;

  test('is the chart’s size and the same every time it is made', () => {
    expect(S).toBe(CHART_SIZE);
    const again = make();
    expect(Buffer.from(again.height).equals(Buffer.from(g.height))).toBe(true);
    expect(Buffer.from(again.material).equals(Buffer.from(g.material))).toBe(true);
    expect(Buffer.from(again.shelf).equals(Buffer.from(g.shelf))).toBe(true);
    expect(Array.from(again.trees)).toEqual(Array.from(g.trees));
  });

  test('leaves the near sea alone', () => {
    for (let z = NEAR_AT.z; z < NEAR_AT.z + NEAR_SIZE; z++) {
      for (let x = NEAR_AT.x; x < NEAR_AT.x + NEAR_SIZE; x++) {
        if (at(x, z) || g.shelf[x + z * S]) throw new Error(`geography in the near sea at ${x},${z}`);
      }
    }
  });

  test('keeps the lanes, the chart’s edge and each wonder’s water open', () => {
    for (let z = 0; z < S; z++) {
      for (let x = 0; x < S; x++) {
        if (!at(x, z)) continue;
        const lx = Math.abs(((x + BLOCK / 2) % BLOCK) - BLOCK / 2),
          lz = Math.abs(((z + BLOCK / 2) % BLOCK) - BLOCK / 2);
        const inner = x >= BLOCK && x < S - BLOCK ? lx : BLOCK,
          innerZ = z >= BLOCK && z < S - BLOCK ? lz : BLOCK;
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
          if (at(x, z) && (!s.round || onSlot(s, x, z, WONDER_CLEAR))) throw new Error(`land in ${s.id}'s water at ${x},${z}`);
        }
      }
    }
  });

  test('every outer block has land, none is mostly land, and the sea has shallows and deep water', () => {
    let shallow = 0,
      deep = 0,
      sea = 0;
    for (let bz = 0; bz < S / BLOCK; bz++) {
      for (let bx = 0; bx < S / BLOCK; bx++) {
        if (inNear(bx * BLOCK, bz * BLOCK)) continue;
        let land = 0;
        for (let z = bz * BLOCK; z < (bz + 1) * BLOCK; z++) {
          for (let x = bx * BLOCK; x < (bx + 1) * BLOCK; x++) {
            if (at(x, z)) land++;
            else {
              sea++;
              const v = g.shelf[x + z * S]!;
              if (v > 200) shallow++;
              else if (v < 40) deep++;
            }
          }
        }
        const share = land / (BLOCK * BLOCK);
        expect(share, `block ${bx},${bz}`).toBeGreaterThan(0.01);
        expect(share, `block ${bx},${bz}`).toBeLessThan(0.5);
      }
    }
    expect(shallow / sea).toBeGreaterThan(0.08);
    expect(deep / sea).toBeGreaterThan(0.3);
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

  test('has mountains: high ground in every high range, and the named peaks are summits, the passes saddles', () => {
    let high = 0;
    for (let k = 0; k < S * S; k++) if (g.height[k]! >= 12) high++;
    expect(high).toBeGreaterThan(2000);
    const top = (x: number, z: number, r: number): number => {
      let m = 0;
      for (let dz = -r; dz <= r; dz++) for (let dx = -r; dx <= r; dx++) m = Math.max(m, at(x + dx, z + dz));
      return m;
    };
    // (World 15: the design's names, where their blocks now lie.)
    const lies = (p: { x: number; z: number }): [number, number] => arranged(p.x, p.z);
    for (const p of PEAKS) expect(top(...lies(p), 8), p.id).toBeGreaterThanOrEqual(11);
    for (const p of PEAKS) expect(top(...lies(p), 8), p.id).toBeLessThanOrEqual(RIDGE_TOP);
    for (const p of PASSES) {
      const h = top(...lies(p), 3);
      expect(h, `${p.id} is land`).toBeGreaterThan(0);
      expect(h, `${p.id} lies under the range round it`).toBeLessThan(top(...lies(p), 40));
    }
  });

  // (World 17) A mountain is a ridge, not a dome: its high ground is narrow. A column that is part of a flat table is one
  // no lower column stands beside, two columns round.
  test('the high ground is knife-edged, not tables; the old land’s was', () => {
    const tables = (h: Uint8Array): number => {
      let high = 0, flat = 0;
      for (let z = 2; z < S - 2; z++) {
        for (let x = 2; x < S - 2; x++) {
          const k = x + z * S, y = h[k]!;
          if (y < 12) continue;
          high++;
          let low = false;
          for (let dz = -2; dz <= 2 && !low; dz++) for (let dx = -2; dx <= 2 && !low; dx++) low = h[k + dx + dz * S]! < y;
          if (!low) flat++;
        }
      }
      return flat / high;
    };
    expect(tables(g.height)).toBeLessThan(0.02);
    expect(tables(geography(4).height)).toBeGreaterThan(0.05);
    expect(g.height.reduce((a, b) => Math.max(a, b), 0)).toBeGreaterThan(20); // the old land stopped at 16
  });

  test('every place of the regions stands where its anchor says, on a coast or in the shallows', () => {
    const places = REGIONS.flatMap((r) => r.places);
    expect(ANCHORS.map((a) => a.id).sort()).toEqual(places.map((p) => p.id).sort());
    for (const a of ANCHORS) {
      const p = places.find((q) => q.id === a.id)!;
      // (World 15) An anchor is written on the design; its place on the chart as it lies.
      expect([p.x, p.z], a.id).toEqual(arranged(a.x, a.z));
      expect(a.face === 'afloat', a.id).toBe(!!p.afloat);
    }
  });
});
