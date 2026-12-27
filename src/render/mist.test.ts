import { describe, expect, test } from 'vitest';
import { SEEN_SHARE, blendField, exploredInto, maskChange, mistCoverOf, VEIL_WATER, EDGE_MIST, EDGE_SOFT, seenPatch, VEIL_DAY, VEIL_NIGHT, SPREAD_FIRE, EDGE_WOBBLE, edgeAt, edgeClear, edgeOpen, frontAt, mistField, newShare, revealOf, SPREAD_GREAT, SPREAD_SMALL, standInMask } from './mist';

describe('the mist field', () => {
  const size = 96;
  const mask = standInMask(size, 48, 48, 20);
  const f = mistField(size, mask.bytes);
  const seen = (x: number, z: number): number => Math.min(1, f[(z * size + x) * 4 + 1]! / 255 / SEEN_SHARE);
  /** How clear the drawn mist is at a point, as the shaders draw it, with the outline's drift at `w`. */
  const clear = (x: number, z: number, w = 0): number => edgeClear(edgeAt(f, size, x, z) + w);

  test('clear land a column and a half in is fully clear; a clear column\'s middle mostly clear, whatever the drift', () => {
    for (let z = 0; z < size; z++) {
      for (let x = 0; x < size; x++) {
        if (mask.bytes[z * size + x] !== 2) continue;
        for (const w of [-EDGE_WOBBLE, EDGE_WOBBLE]) {
          expect(clear(x + 0.5, z + 0.5, w)).toBeGreaterThan(0.5);
          if (edgeAt(f, size, x + 0.5, z + 0.5) < -1.6) expect(clear(x + 0.5, z + 0.5, w)).toBe(1);
        }
      }
    }
  });

  test('past the border the mist comes on as a bank about two columns deep: fully on by two and a half out', () => {
    for (let z = 0; z < size; z++) {
      for (let x = 0; x < size; x++) {
        if (mask.bytes[z * size + x] === 2) continue;
        expect(clear(x + 0.5, z + 0.5, -EDGE_WOBBLE)).toBeLessThan(0.7);
        if (edgeAt(f, size, x + 0.5, z + 0.5) > 1.8) expect(clear(x + 0.5, z + 0.5, -EDGE_WOBBLE)).toBe(0);
      }
    }
  });

  test('seen ground shows through; far beyond it is unknown', () => {
    expect(seen(48 + 23, 48)).toBeGreaterThan(0.9);
    expect(seen(48 + 40, 48)).toBe(0);
    expect(seen(2, 2)).toBe(0);
  });
});

describe('the world never ends where it can be seen', () => {
  test('no light clears the mist at the world\'s edge, wherever it reaches', () => {
    const size = 96;
    const all = new Uint8Array(size * size).fill(2);
    const f = mistField(size, all);
    for (let i = 0; i < size; i++) {
      for (const [x, z] of [[i, 0], [0, i], [i, size - 1], [size - 1, i]] as const) expect(edgeClear(edgeAt(f, size, x + 0.5, z + 0.5))).toBe(0);
    }
    // well inside, clear as ever
    expect(edgeClear(edgeAt(f, size, 48.5, 48.5))).toBe(1);
  });

  test('the bank along the edge wanders (it is no ruled line)', () => {
    const at = [...Array(60).keys()].map((i) => edgeOpen(256, 20 + i * 3.7, 2.8));
    expect(Math.max(...at) - Math.min(...at)).toBeGreaterThan(0.2);
    expect(edgeOpen(256, 128, 128)).toBe(1);
  });
});

describe('the light spreads', () => {
  const size = 96;
  const before = standInMask(size, 40, 48, 12).bytes;
  const after = before.slice();
  for (let z = 0; z < size; z++) for (let x = 0; x < size; x++) if (Math.hypot(x + 0.5 - 52, z + 0.5 - 48) <= 22) after[z * size + x] = 2;

  test('from the lamp that was added, a great light over a second and a half', () => {
    const r = revealOf(size, before, after, [{ x: 40, z: 48, great: true, id: 'fire' }], [{ x: 40, z: 48, great: true, id: 'fire' }, { x: 52, z: 48, great: true, id: 'lh' }])!;
    expect(r).toMatchObject({ x: 52.5, z: 48.5, grow: true, seconds: SPREAD_GREAT });
    expect(r.reach).toBeGreaterThan(22);
    expect(r.reach).toBeLessThan(32);
  });

  test('a small light in half a second; told of no lights, from the middle of what changed', () => {
    const r = revealOf(size, before, after, [], [{ x: 52, z: 48, great: false, id: 'h' }])!;
    expect(r.seconds).toBe(SPREAD_SMALL);
    const guess = revealOf(size, before, after)!;
    expect(Math.abs(guess.z - 48.5)).toBeLessThan(1.5);
  });

  test('a light lost: the mist closes in toward it', () => {
    const r = revealOf(size, after, before, [{ x: 52, z: 48, great: true, id: 'lh' }], [])!;
    expect(r.grow).toBe(false);
    expect(frontAt(r, 0).radius).toBeGreaterThan(r.reach);
    expect(frontAt(r, r.seconds).radius).toBe(0);
  });

  test('the front eases out and ends; nothing changed is no reveal', () => {
    const r = revealOf(size, before, after, [], [{ x: 52, z: 48, great: true }])!;
    const a = frontAt(r, 0.25).radius, b = frontAt(r, 0.5).radius - a, c = frontAt(r, 0.75).radius - frontAt(r, 0.5).radius;
    expect(b).toBeLessThan(a);
    expect(c).toBeLessThan(b);
    expect(frontAt(r, r.seconds + 0.1).done).toBe(true);
    expect(revealOf(size, before, before)).toBeNull();
  });

  test('part-way, the field is the new one inside the front and the old one outside it', () => {
    const r = revealOf(size, before, after, [], [{ x: 52, z: 48, great: true }])!;
    const fa = mistField(size, before), fb = mistField(size, after);
    const mid = fa.slice();
    blendField(size, mid, fb, r, 10);
    const i = (x: number, z: number): number => (z * size + x) * 4;
    expect(mid[i(53, 48)]).toBe(fb[i(53, 48)]);
    expect(mid[i(70, 48)]).toBe(fa[i(70, 48)]);
    expect(newShare(r, 10, 8.5)).toBeCloseTo(0.5, 1);
  });
});

describe('the mist\'s edge is the border (Derek, 2026-12-09)', () => {
  /**
   * Walks out along rays from `from` to where the drawn mist is half on (at both ends of the outline's
   * drift) and measures how far that point is from the border of the clear columns (the cells the player
   * may build on): the worst, in columns.
   */
  const worstGap = (size: number, bytes: Uint8Array, from: [number, number], rays = 64): number => {
    const f = mistField(size, bytes);
    const isClear = (x: number, z: number): boolean => x >= 0 && z >= 0 && x < size && z < size && bytes[z * size + x] === 2;
    const toBorder = (x: number, z: number): number => {
      const here = isClear(Math.floor(x), Math.floor(z));
      let best = 9;
      for (let zz = Math.floor(z) - 2; zz <= Math.floor(z) + 2; zz++) {
        for (let xx = Math.floor(x) - 2; xx <= Math.floor(x) + 2; xx++) {
          if (isClear(xx, zz) === here) continue;
          best = Math.min(best, Math.hypot(Math.max(xx - x, x - xx - 1, 0), Math.max(zz - z, z - zz - 1, 0)));
        }
      }
      return best;
    };
    let worst = 0;
    for (let k = 0; k < rays; k++) {
      const a = (k / rays) * Math.PI * 2, dx = Math.cos(a), dz = Math.sin(a);
      for (const w of [-EDGE_WOBBLE, 0, EDGE_WOBBLE]) {
        for (let t = 0; t < size; t += 0.01) {
          const x = from[0] + dx * t, z = from[1] + dz * t;
          if (edgeClear(edgeAt(f, size, x, z) + w) < 0.5) {
            worst = Math.max(worst, toBorder(x, z));
            break;
          }
        }
      }
    }
    return worst;
  };
  const disc = (bytes: Uint8Array, size: number, cx: number, cz: number, r: number): void => {
    for (let z = 0; z < size; z++) for (let x = 0; x < size; x++) if (Math.hypot(x + 0.5 - cx, z + 0.5 - cz) <= r) bytes[z * size + x] = 2;
  };

  test('one light: the mist is half on within half a column of where building stops', () => {
    const size = 96, bytes = new Uint8Array(size * size);
    disc(bytes, size, 48, 48, 12);
    expect(worstGap(size, bytes, [48, 48])).toBeLessThan(0.75);
  });

  test('a fire and two houses whose lights overlap its edge, and the fire fed to a wider reach', () => {
    const size = 96, bytes = new Uint8Array(size * size);
    disc(bytes, size, 48, 48, 10);
    disc(bytes, size, 57, 48, 5);
    disc(bytes, size, 56, 52, 5);
    expect(worstGap(size, bytes, [48, 48])).toBeLessThan(0.75);
    expect(worstGap(size, bytes, [57, 48])).toBeLessThan(0.75);
    const fed = bytes.slice();
    disc(fed, size, 48, 48, 14);
    expect(worstGap(size, fed, [48, 48])).toBeLessThan(0.75);
  });

  test('a ragged edge (a stepped coast of columns, a notch, a lone column): checked everywhere, not along rays', () => {
    const size = 64, bytes = new Uint8Array(size * size);
    for (let z = 0; z < size; z++) for (let x = 0; x < size; x++) if (x + 0.5 * (z % 3) < 30 && x > 10 && z > 10 && z < 50) bytes[z * size + x] = 2;
    bytes[30 * size + 25] = 0;
    bytes[20 * size + 40] = 2;
    disc(bytes, size, 22, 50, 4);
    const f = mistField(size, bytes);
    const isClear = (x: number, z: number): boolean => x >= 0 && z >= 0 && x < size && z < size && bytes[z * size + x] === 2;
    /** Distance from a point to the nearest clear column's square, and to the nearest other one. */
    const dist = (x: number, z: number, want: boolean): number => {
      let best = 9;
      for (let zz = Math.floor(z) - 2; zz <= Math.floor(z) + 2; zz++) {
        for (let xx = Math.floor(x) - 2; xx <= Math.floor(x) + 2; xx++) {
          if (isClear(xx, zz) !== want) continue;
          best = Math.min(best, Math.hypot(Math.max(xx - x, x - xx - 1, 0), Math.max(zz - z, z - zz - 1, 0)));
        }
      }
      return best;
    };
    let wrong = 0;
    for (let z = 8.05; z < 54; z += 0.1) {
      for (let x = 8.05; x < 46; x += 0.1) {
        for (const w of [-EDGE_WOBBLE, EDGE_WOBBLE]) {
          const c = edgeClear(edgeAt(f, size, x, z) + w);
          // Inside a clear column: at least half clear. Half a column or more from any: under the mist.
          if (dist(x, z, true) === 0 && dist(x, z, false) >= 0.75 && c < 0.5) wrong++;
          if (dist(x, z, true) >= 0.75 && c >= 0.5) wrong++;
        }
      }
    }
    expect(wrong).toBe(0);
  });
});

describe('a light fed to a wider reach spreads again', () => {
  test('the landing\'s fire fed: from the fire, over three seconds; a hint on a light wins', () => {
    const size = 96;
    const small = standInMask(size, 48, 48, 8).bytes, big = standInMask(size, 48, 48, 12).bytes;
    const before = [{ id: 'fire', x: 47, z: 47, great: true, reach: 8 }];
    const after = [{ id: 'fire', x: 47, z: 47, great: true, reach: 12 }];
    const r = revealOf(size, small, big, before, after)!;
    expect(r).toMatchObject({ x: 47.5, z: 47.5, grow: true, seconds: SPREAD_FIRE });
    const hinted = revealOf(size, small, big, before, [{ ...after[0]!, spread: 4 }])!;
    expect(hinted.seconds).toBe(4);
  });
});

describe('explored ground shows through a thin veil (Derek, 2026-12-09: "boats should blaze a path")', () => {
  // A light round (30, 48) and a swath the boat explored from it out to the east, 8 columns wide.
  const size = 96;
  const bytes = new Uint8Array(size * size);
  for (let z = 0; z < size; z++) {
    for (let x = 0; x < size; x++) {
      if (Math.hypot(x + 0.5 - 30, z + 0.5 - 48) <= 10) bytes[z * size + x] = 2;
      else if (x > 30 && x < 85 && Math.abs(z + 0.5 - 48) <= 8) bytes[z * size + x] = 1;
    }
  }
  const f = mistField(size, bytes);
  const seen = (x: number, z: number): number => f[(Math.floor(z) * size + Math.floor(x)) * 4 + 1]! / 255 / SEEN_SHARE;
  const cover = (x: number, z: number, night: number, drift: number): number => mistCoverOf(seen(x, z), edgeAt(f, size, x, z), night, drift);

  test('explored water a column or more from its bank and the border lies under the veil only, by day and night', () => {
    for (const night of [0, 1]) {
      for (const drift of [-0.15, 0.15]) {
        for (let x = 45.5; x < 80; x += 1) {
          for (let z = 45.5; z <= 50.5; z += 1) {
            const c = cover(x, z, night, drift);
            const veil = night ? VEIL_NIGHT : VEIL_DAY;
            expect(c).toBeGreaterThanOrEqual(veil - 1e-6);
            expect(c).toBeLessThanOrEqual(veil + 0.03);
          }
        }
      }
    }
    expect(VEIL_DAY).toBeGreaterThanOrEqual(0.18);
    expect(VEIL_DAY).toBeLessThanOrEqual(0.35);
  });

  test('the unexplored stays under the whole mist; the bank between is about two columns', () => {
    for (const drift of [-0.15, 0.15]) {
      expect(cover(60.5, 30.5, 0, drift)).toBe(1);
      expect(cover(60.5, 66.5, 0, drift)).toBe(1);
    }
    // From full veil to full mist across the swath's edge (z 56.5 is its last row) within about three columns.
    let from = -1, to = -1;
    for (let z = 52.5; z < 62; z += 0.1) {
      const c = cover(60.5, z, 0, 0);
      if (from < 0 && c > VEIL_DAY + 0.02) from = z;
      if (to < 0 && c > 0.98) to = z;
    }
    expect(to - from).toBeGreaterThan(1);
    expect(to - from).toBeLessThan(6);
  });

  test('the border is where full colour meets the veil: no denser lip (it read as a ring on the grass), no mist inside', () => {
    let most = 0;
    for (let x = 40.05; x < 44; x += 0.05) most = Math.max(most, cover(x, 48.5, 0, 0));
    expect(most).toBeLessThanOrEqual(VEIL_DAY + 0.02);
    expect(edgeClear(edgeAt(f, size, 38.2, 48.5))).toBe(1);
  });

  test('(Platform 33) what changed between two masks is found wherever it is, whatever lies beside it', () => {
    const n = 37, plain = (a: Uint8Array, b: Uint8Array) => {
      const at = [...a.keys()].filter((i) => a[i] !== b[i]);
      if (at.length === 0) return null;
      const xs = at.map((i) => i % n), zs = at.map((i) => Math.floor(i / n));
      const lit = at.filter((i) => (a[i] === 2) !== (b[i] === 2)), lx = lit.map((i) => i % n), lz = lit.map((i) => Math.floor(i / n));
      return {
        rect: [Math.min(...xs), Math.min(...zs), Math.max(...xs) + 1, Math.max(...zs) + 1], clear: lit.length > 0,
        lit: lit.length > 0 ? [Math.min(...lx), Math.min(...lz), Math.max(...lx) + 1, Math.max(...lz) + 1] : [n, n, 0, 0],
      };
    };
    const was = Uint8Array.from({ length: n * n }, (_, i) => (i * 7919) % 3);
    expect(maskChange(n, was, was.slice())).toBeNull();
    for (let k = 0; k < 200; k++) {
      const now = was.slice();
      for (let j = 0; j <= k % 3; j++) now[(k * 6841 + j * 977) % now.length] = (k + j) % 3;
      if (k % 9 === 0) now[now.length - 1] = 1;
      expect(maskChange(n, was, now)).toEqual(plain(was, now));
      // (A mask that lies askew in a bigger array.)
      const askew = new Uint8Array(now.length + 1);
      askew.set(now, 1);
      expect(maskChange(n, was, askew.subarray(1))).toEqual(plain(was, now));
    }
  });

  test('a change of what is explored only is worked out where it changed, the same as the whole field', () => {
    const more = bytes.slice();
    for (let z = 40; z < 57; z++) for (let x = 85; x < 92; x++) more[z * size + x] = 1;
    const ch = maskChange(size, bytes, more)!;
    expect(ch.clear).toBe(false);
    const patched = f.slice();
    seenPatch(size, more, patched, ch.rect);
    expect(patched).toEqual(mistField(size, more));
  });
});

describe('ships part the cloud (Derek, 2026-12-09: "ships still don\'t part the fog at all")', () => {
  test('explored open water lies under 5% of cloud at most, by day and night; explored land keeps its veil', () => {
    for (const night of [0, 1]) {
      for (const drift of [-0.15, 0.15]) {
        expect(mistCoverOf(1, 5, night, drift, 1)).toBeLessThanOrEqual(0.05);
        expect(mistCoverOf(1, 5, night, drift, 0)).toBeGreaterThanOrEqual((night ? VEIL_NIGHT : VEIL_DAY) - 1e-9);
        // (Unexplored water stays under the whole cloud.)
        expect(mistCoverOf(0, 8, night, drift, 1)).toBe(1);
      }
    }
    expect(VEIL_WATER).toBeLessThanOrEqual(0.05);
  });

  test('the band forced under cloud at the world\'s edge is the last five columns or so', () => {
    const size = 256;
    let worst = 0;
    for (let i = 20; i < size - 20; i += 3) worst = Math.max(worst, ...[0.5, 1.5, 2.5, 3.5, 4.5, 5.5, 6.5, 7.5].filter((d) => edgeOpen(size, i + 0.5, d) < 0.99));
    expect(worst).toBeLessThanOrEqual(6.5);
    expect(edgeOpen(size, 100.5, 0.5)).toBe(0);
    expect(EDGE_MIST + EDGE_SOFT).toBeLessThan(5);
  });
});

describe('what a ship explored shows at once, even while a light spreads (the map once kept her track under cloud)', () => {
  test('the field before a spread takes the newest explored channel; its light\'s edge stays the old one', () => {
    const size = 64;
    const a = new Uint8Array(size * size), b = new Uint8Array(size * size);
    for (let z = 0; z < size; z++) for (let x = 0; x < size; x++) if (Math.hypot(x - 20, z - 32) < 6) a[z * size + x] = b[z * size + x] = 2;
    // The light grows (a spread begins from the old field) and, meanwhile, a boat explores a swath to the east.
    for (let z = 0; z < size; z++) for (let x = 0; x < size; x++) if (Math.hypot(x - 20, z - 32) < 9) b[z * size + x] = 2;
    const sailed = b.slice();
    for (let z = 28; z < 37; z++) for (let x = 30; x < 60; x++) if (sailed[z * size + x] === 0) sailed[z * size + x] = 1;
    const old = mistField(size, a), now = mistField(size, sailed);
    const i = (x: number, z: number): number => (z * size + x) * 4;
    expect(old[i(45, 32) + 1]).toBe(0);
    exploredInto(size, old, now, [0, 0, size, size]);
    // Out on her swath the old field (shown outside the front) now holds it explored, at once.
    expect(old[i(45, 32) + 1]).toBe(now[i(45, 32) + 1]);
    expect(old[i(45, 32) + 1]).toBeGreaterThan(200 * SEEN_SHARE);
    // The light's edge in the old field is untouched: only its front moves it.
    expect(old[i(28, 32)]).toBe(mistField(size, a)[i(28, 32)]);
    expect(old[i(28, 32) + 3]).toBe(mistField(size, a)[i(28, 32) + 3]);
  });
});
