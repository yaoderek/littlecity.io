import { describe, expect, test } from 'vitest';
import { MAP_OFF, MAP_SECONDS, mapEnter, mapLeave, mapMoving, mapZoom, snapMap, stepMap, type MapSwitch } from './plan';

const A = 1440 / 900;
const DT = 1 / 60;

/** Runs the change over a zoom given each frame; returns the states and how many times it started. */
function run(zoomAt: (t: number) => number, seconds: number, from: MapSwitch = MAP_OFF, dt = DT): { states: MapSwitch[]; starts: number } {
  let s = from, starts = 0;
  const states: MapSwitch[] = [];
  for (let t = 0; t < seconds; t += dt) {
    const next = stepMap(s, zoomAt(t), A, dt);
    if (mapMoving(next) && (!mapMoving(s) || next.on !== s.on)) starts++;
    s = next;
    states.push(s);
  }
  return { states, starts };
}

describe('the change between the 3D view and the map', () => {
  test('a band: the map comes in further out than it goes out, two wheel notches apart; M lands well inside it', () => {
    expect(mapEnter(A)).toBeLessThan(mapLeave(A));
    expect(mapLeave(A) / mapEnter(A)).toBeGreaterThan(1.12 ** 1.9);
    expect(mapZoom(A)).toBeLessThan(mapEnter(A) * 0.8);
  });

  test('inside the band nothing starts, either way', () => {
    const mid = Math.sqrt(mapEnter(A) * mapLeave(A));
    expect(run(() => mid, 2).starts).toBe(0);
    expect(run(() => mid, 2, { on: true, k: 1 }).starts).toBe(0);
  });

  test('it takes the same time however fast the zoom went past the line', () => {
    const took = (rate: number): number => {
      // The zoom falls from just above the band at `rate` (log units a second), then keeps going.
      const z0 = mapLeave(A) * 1.1;
      const { states } = run((t) => z0 * Math.exp(-rate * t), 4);
      const first = states.findIndex((s) => s.k > 0);
      const last = states.findIndex((s) => s.k >= 1);
      return (last - first + 1) * DT;
    };
    const slow = took(0.3), fast = took(12);
    expect(slow).toBeCloseTo(MAP_SECONDS, 1);
    expect(fast).toBeCloseTo(MAP_SECONDS, 1);
    expect(Math.abs(slow - fast)).toBeLessThan(DT * 1.5);
  });

  test('on the way, the zoom is not looked at: turning back mid-way does not stutter or reverse it', () => {
    const z = (t: number): number => (t < 0.1 ? mapEnter(A) * 0.9 : mapLeave(A) * 1.5);
    const { states } = run(z, 3);
    // It rises steadily to the map, then (the zoom now in close) goes back down: each a whole run.
    let peak = 0;
    while (states[peak + 1] && states[peak + 1]!.k >= states[peak]!.k) peak++;
    expect(states[peak]!.k).toBe(1);
    for (let i = peak + 1; i < states.length; i++) expect(states[i]!.k).toBeLessThanOrEqual(states[i - 1]!.k);
    expect(states[states.length - 1]).toEqual({ on: false, k: 0 });
  });

  test('a wheel jittering about either line never flutters it', () => {
    for (const line of [mapEnter(A), mapLeave(A)]) {
      for (const from of [MAP_OFF, { on: true, k: 1 }]) {
        // Up and down by a notch (12%) every few frames for four seconds.
        const { starts } = run((t) => line * (Math.floor(t * 20) % 2 ? 1.06 : 1 / 1.06), 4, from);
        expect(starts).toBeLessThanOrEqual(1);
      }
    }
  });

  test('a wheel swinging right across the band changes it at most once a change-time', () => {
    const { starts, states } = run((t) => (Math.floor(t * 30) % 2 ? mapLeave(A) * 1.3 : mapEnter(A) / 1.3), 3);
    expect(starts).toBeLessThanOrEqual(Math.ceil(3 / MAP_SECONDS));
    // Every change it made ran to its end before the next began.
    for (let i = 1; i < states.length; i++) {
      if (states[i]!.on !== states[i - 1]!.on) expect(states[i - 1]!.k === 0 || states[i - 1]!.k === 1).toBe(true);
    }
  });

  test('the time is measured, not the frames: slow frames take as long', () => {
    const z = (): number => mapEnter(A) * 0.5;
    const at60 = run(z, 2, MAP_OFF, 1 / 60).states.findIndex((s) => s.k >= 1) / 60;
    const at20 = run(z, 2, MAP_OFF, 1 / 20).states.findIndex((s) => s.k >= 1) / 20;
    expect(Math.abs(at60 - at20)).toBeLessThan(0.06);
  });

  test('a cut lands at the end the zoom asks for; in the band, the end it was heading for', () => {
    expect(snapMap(MAP_OFF, mapEnter(A) * 0.5, A)).toEqual({ on: true, k: 1 });
    expect(snapMap({ on: true, k: 0.3 }, mapLeave(A) * 2, A)).toEqual({ on: false, k: 0 });
    const mid = Math.sqrt(mapEnter(A) * mapLeave(A));
    expect(snapMap({ on: true, k: 0.3 }, mid, A)).toEqual({ on: true, k: 1 });
    expect(snapMap(MAP_OFF, mid, A)).toEqual(MAP_OFF);
  });
});
