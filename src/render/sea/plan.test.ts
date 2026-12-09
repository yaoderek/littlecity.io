import { describe, expect, test } from 'vitest';
import { CELL_H, SEA_Y } from '@/core/grid';
import { REGION, SEA_REGIONS } from '@/empire/api';
import { clampPose, frameOf, seaClipReach, CAMERA_DISTANCE } from '../camera';
import { eyeFrame, EYE_NEAR, SEA_EYE_FAR } from '../eyecam';
import { chartAmount, chartZoom, inChannel, KNOWN_INSET, knownBounds, planDetail, rayOnSea, regionAt, revealDistance, revealFront, revealSlab, ringOf, seaBounds, seaZoomMin, type DetailAsk } from './plan';

const cost = { full: 400_000, masses: 65_000, lite: 3_000, outline: 2_800 };
const ask = (id: number, dx: number, dz: number, extra: Partial<DetailAsk> = {}): DetailAsk => ({ id, offset: [dx * REGION, dz * REGION], cost, ...extra });

describe('the sea view: details and budgets', () => {
  test('rings are counted in regions from the focus', () => {
    expect(ringOf([0, 0])).toBe(0);
    expect(ringOf([REGION, -REGION * 2])).toBe(2);
    expect(ringOf([-REGION * 5, REGION])).toBe(5);
  });

  test('nearest first: full close in, masses then lite further out, an outline past five rings', () => {
    const asks = [ask(1, 1, 0), ask(2, 3, 0), ask(3, 4, 0), ask(4, 7, 0)];
    const plan = planDetail(asks, 1_500_000, false);
    expect(plan.get(1)).toBe('full');
    expect(plan.get(2)).toBe('masses');
    expect(plan.get(3)).toBe('lite');
    expect(plan.get(4)).toBe('outline');
  });

  test('the budget is never exceeded, the nearest get the detail, and every region keeps at least its cheapest form', () => {
    const asks: DetailAsk[] = [];
    let id = 0;
    for (let dz = -6; dz <= 6; dz++) for (let dx = -6; dx <= 6; dx++) if (dx || dz) asks.push(ask(id++, dx, dz));
    for (const budget of [1_500_000, 150_000]) {
      const plan = planDetail(asks, budget, false);
      let spent = 0, farthestDrawn = 0, nearestLeft = Infinity;
      for (const a of asks) {
        const d = plan.get(a.id);
        if (budget > 1e6) expect(d).not.toBeNull();
        if (d) {
          spent += cost[d];
          farthestDrawn = Math.max(farthestDrawn, ringOf(a.offset));
        } else nearestLeft = Math.min(nearestLeft, ringOf(a.offset));
      }
      expect(spent).toBeLessThanOrEqual(budget);
      // What the budget cannot hold is the far horizon, never a near region.
      expect(nearestLeft).toBeGreaterThanOrEqual(farthestDrawn);
    }
    const desk = planDetail(asks, 1_500_000, false);
    const fulls = asks.filter((a) => desk.get(a.id) === 'full');
    expect(fulls.length).toBe(2);
    for (const a of fulls) expect(ringOf(a.offset)).toBe(1);
    const phone = planDetail(asks, 150_000, false);
    expect(asks.some((a) => phone.get(a.id) === 'full')).toBe(false);
  });

  test('the rough levels never draw a region in full; mist and the far horizon are not drawn', () => {
    const plan = planDetail([ask(1, 1, 0), ask(2, 0, 1, { hidden: true }), ask(3, 13, 0)], 1_500_000, true);
    expect(plan.get(1)).toBe('masses');
    expect(plan.get(2)).toBeNull();
    expect(plan.get(3)).toBeNull();
  });
});

describe('the sea view: camera and chart', () => {
  const aspect = 1.6;
  test('the camera may draw back until six regions fit across, and on to the whole sea; the chart takes over past six', () => {
    const z6 = chartZoom(aspect);
    // At zoom z6 the picture is six regions across.
    const halfW = (24 / z6) * aspect;
    expect(halfW * 2).toBeCloseTo(REGION * 6, 5);
    expect(chartAmount(z6 * 1.2, aspect)).toBe(0);
    expect(chartAmount(z6 * 0.5, aspect)).toBe(1);
    expect(seaZoomMin(aspect)).toBeLessThan(z6 / 4);
    const b = seaBounds([-12 * REGION, -12 * REGION], aspect);
    const p = clampPose({ yaw: 45, pitch: 35, zoom: 0.01, target: [5000, 1, -5000] }, aspect, b);
    expect(p.zoom).toBe(b.zoomMin);
    expect(p.target[0]).toBe(b.x1);
    expect(p.target[2]).toBe(b.z0);
    // Free build's clamp is untouched.
    expect(clampPose({ yaw: 45, pitch: 35, zoom: 0.01, target: [5000, 1, -5000] }, aspect).target[0]).toBe(51);
  });

  test("the clip planes hold the sea under the camera's whole picture, from any pose", () => {
    for (const pitch of [10, 35, 85]) {
      for (const zoom of [seaZoomMin(aspect), 0.3, 1.6, 8]) {
        const pose = { yaw: 30, pitch, zoom, target: [100, 1, 100] as [number, number, number] };
        const R = seaClipReach(pose, 1600, 1000);
        const f = frameOf(pose, 1600, 1000);
        for (const [a, b] of [[-1, -1], [1, 1], [-1, 1], [1, -1]]) {
          const o = [f.eye[0] + f.right[0] * a! * f.halfW + f.up[0] * b! * f.halfH, f.eye[1] + f.up[1] * b! * f.halfH, f.eye[2] + f.right[2] * a! * f.halfW + f.up[2] * b! * f.halfH];
          for (const y of [-4, SEA_Y, 60]) {
            const t = (y - o[1]!) / f.forward[1];
            expect(t - CAMERA_DISTANCE).toBeLessThanOrEqual(R + 1e-6);
            expect(t - CAMERA_DISTANCE).toBeGreaterThanOrEqual(-R - 1e-6);
          }
        }
      }
    }
  });

  test("over the open sea the eye's planes are measured from the eye", () => {
    const f = eyeFrame({ eye: [900, 2, -700], yaw: 10, pitch: -3, fov: 60 }, 1280, 800, true);
    expect(f.near).toBe(EYE_NEAR);
    expect(f.far).toBe(SEA_EYE_FAR);
  });
});

describe('the sea view: places', () => {
  const origin: [number, number] = [-12 * REGION, -12 * REGION];
  test('render space to regions', () => {
    expect(regionAt(origin, 10, 10)).toEqual({ id: 12 + 12 * SEA_REGIONS, gx: 12, gz: 12 });
    expect(regionAt(origin, -1, 50)!.id).toBe(11 + 13 * SEA_REGIONS);
    expect(regionAt(origin, -12 * REGION - 1, 0)).toBeNull();
    expect(inChannel(2, 20)).toBe(true);
    expect(inChannel(45, 20)).toBe(true);
    expect(inChannel(3, 44)).toBe(false);
  });

  test('a ray finds the ground before the sea, and the sea where there is no ground', () => {
    const land = (x: number, z: number): number => (x >= 10 && x < 20 && z >= 10 && z < 20 ? 3 : 0);
    const down = Math.SQRT1_2;
    const hit = rayOnSea([15, 50, -35], [0, -down, down], land)!;
    // It comes down over the island's north side and meets its top (level 3) a little way in.
    expect(hit[1]).toBeGreaterThan(12);
    expect(hit[1]).toBeLessThan(13);
    const sea = rayOnSea([40, 10, 0], [0, -1, 0], land)!;
    expect(sea).toEqual([40, 0]);
    expect(rayOnSea([0, 10, 0], [0, 1, 0], land)).toBeNull();
    void CELL_H;
  });

  test('the reveal: the slab goes first, the sea runs out slowly then fast, the nearest islands appear first', () => {
    expect(revealSlab(0, 4)).toBe(1);
    expect(revealSlab(4, 4)).toBe(0);
    expect(revealFront(0.4, 4)).toBeLessThan(10);
    expect(revealFront(3, 4)).toBeGreaterThan(200);
    expect(revealFront(4, 4)).toBe(Infinity);
    expect(revealFront(1, 0)).toBe(Infinity);
    expect(revealDistance([REGION, 0])).toBeLessThan(revealDistance([REGION * 2, REGION]));
  });
});

describe('the sea view: how far the builder view pans', () => {
  test('the middle of the view stays a third of a region inside the known sea, never at its outer corner', () => {
    const home = 12 * SEA_REGIONS + 12;
    const known = new Set([home - SEA_REGIONS - 1, home - SEA_REGIONS, home - SEA_REGIONS + 1, home - 1, home, home + 1, home + SEA_REGIONS - 1, home + SEA_REGIONS, home + SEA_REGIONS + 1]);
    const origin: [number, number] = [-12 * REGION, -12 * REGION];
    const b = knownBounds(origin, known, 1.6);
    expect(b.x0).toBe(-REGION + KNOWN_INSET);
    expect(b.z0).toBe(-REGION + KNOWN_INSET);
    expect(b.x1).toBe(2 * REGION - KNOWN_INSET);
    expect(b.z1).toBe(2 * REGION - KNOWN_INSET);
    // One region known: still a box, round its middle.
    const one = knownBounds(origin, new Set([home]), 1.6);
    expect(one.x0).toBeLessThan(one.x1);
    expect((one.x0 + one.x1) / 2).toBe(REGION / 2);
  });
});
