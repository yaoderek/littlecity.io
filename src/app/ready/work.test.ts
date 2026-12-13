// The town at work (ready=chains, ./work.ts): chapter 5, about forty people; the bread chain whole by the
// fire (grain → flour → loaves to the stall), carried; crates waiting at the stall with a second Stall held;
// the lane's gaps, which paved turn a link to a handcart.
import { afterAll, describe, expect, test } from 'vitest';
import { setMapSize } from '@/core/grid';
import { setBuildGate } from '@/world/world';
import { night, readyBoot, Stage } from '../lights-ready';
import { frameOf, project } from '@/render/camera';
import { chainsScene, paveGaps } from './work';

afterAll(() => {
  setBuildGate(null);
  setMapSize(48);
});

// (Platform 08.) The scene opens on the works: every column of the bread's lot, the orchard, its lane and its
// shop is in the middle of the screen at both sizes the director looks at, as the game's own camera draws it.
describe.each([7, 1, 12])('ready=chains opens on the works, seed %i', (seed) => {
  const st = new Stage(seed);
  const r = chainsScene(st, night);
  test.each([[1440, 900], [1024, 700]] as const)('the bread and the orchard lane are on a %i × %i screen, clear of the bars', (w, h) => {
    expect(r.bread).not.toBeNull();
    expect(r.apples).not.toBeNull();
    expect(r.shop).not.toBeNull();
    expect(r.works.length).toBeGreaterThan(60);
    expect(r.look.zoom).toBeGreaterThanOrEqual(1.6);
    expect(r.look.zoom).toBeLessThanOrEqual(2.6);
    const f = frameOf({ yaw: 45, pitch: 35, zoom: r.look.zoom, target: [r.look.x, 1, r.look.z] }, w, h);
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
    for (const [x, z] of r.works) {
      const [sx, sy] = project(f, [x + 0.5, 1, z + 0.5], w, h);
      x0 = Math.min(x0, sx);
      x1 = Math.max(x1, sx);
      y0 = Math.min(y0, sy);
      y1 = Math.max(y1, sy);
    }
    // Clear of the screen's sides, the count at the top and the build bar at the bottom (its tabs stand at 0.87).
    expect(x0).toBeGreaterThan(w * 0.04);
    expect(x1).toBeLessThan(w * 0.96);
    expect(y0).toBeGreaterThan(h * 0.12);
    expect(y1).toBeLessThan(h * 0.84);
    // And about the middle: the works' own middle within a tenth of the screen's.
    expect(Math.abs((x0 + x1) / 2 - w / 2)).toBeLessThan(w * 0.1);
    expect(Math.abs((y0 + y1) / 2 - h / 2)).toBeLessThan(h * 0.1);
  });
});

describe('ready=chains', () => {
  const st = new Stage(7);
  const r = chainsScene(st, night);
  const e = st.e;

  test('chapter 5, about forty people, every producer of the bread side staffed', () => {
    expect(e.chapter).toBeGreaterThanOrEqual(5);
    expect(e.people).toBeGreaterThanOrEqual(36);
    expect(e.people).toBeLessThanOrEqual(70);
    expect(r.bread).not.toBeNull();
    for (const kind of ['wheat-field', 'windmill', 'bakery', 'stall'] as const) expect(e.producers().some((p) => p.kind === kind && p.worker !== null)).toBe(true);
  });

  test('the bread chain whole and carried: grain, flour, loaves to a stall', () => {
    const links = e.links();
    for (const good of ['grain', 'flour', 'loaves'] as const) expect(links.some((l) => l.good === good && (l.carried ?? 0) > 0)).toBe(true);
    const stalls = new Set(e.producers().filter((p) => p.kind === 'stall').map((p) => p.key));
    expect(links.some((l) => l.good === 'loaves' && stalls.has(l.to))).toBe(true);
  });

  test('crates waiting at a stall, and a second Stall held to put beside it', () => {
    expect(e.producers().some((p) => p.kind === 'stall' && (p.waiting ?? 0) > 0)).toBe(true);
    expect(e.specials().find((s) => s.piece === 'stall')?.held ?? 0).toBeGreaterThanOrEqual(1);
  });

  test('the lane has gaps to pave, and paved its links go by handcart', () => {
    expect(r.gaps.length).toBeGreaterThanOrEqual(5);
    const carts = e.links().filter((l) => l.cart).length;
    expect(paveGaps(st, r.gaps)).toBeGreaterThanOrEqual(5);
    st.tick(10);
    expect(st.e.links().filter((l) => l.cart).length).toBeGreaterThan(carts);
  });

  test('the scene opens from the address', () => {
    const boot = readyBoot(new URLSearchParams('empire=new&ready=chains'), 1_800_000_000_000, []);
    expect(boot.keeps).toBe(false);
    expect((boot.state.empire as { chapter: number }).chapter).toBeGreaterThanOrEqual(5);
  });
});
