// Platform 14: with a focus (Empire's: where the world streams in round her), the district resolver dresses
// only the districts near it, and those the caller keeps (the player's own), so the start's dressing work
// stays flat when the map is bigger: the same eight to twelve landmasses on a map twice as wide, the focus in
// the corner, dress no more than on the small map. A district she comes near is dressed one a poll, and one
// she has sailed far from lets its dressing go. Without a focus, every district is dressed, as before.
// Platform 14b: with a slice, a district she comes near is dressed a rule at a time over many polls, each
// within the frame's budget, and comes out the same as dressed in one go.
import { afterEach, describe, expect, test } from 'vitest';
import { keyX, keyZ, setMapSize } from '@/core/grid';
import type { DressingPlan } from './plan';
import { generateOneWorld } from '@/townmaker/oneworld';
import { createDistrictResolver, districtsDressed, districtsOf, DRESS_DROP, DRESS_NEAR, setDressFocus } from './districts';

afterEach(() => {
  setDressFocus(null);
  setMapSize(48);
});

/** The districts the first poll of a world `size` wide dressed, and how many it has, the focus at (x, z) (null: none). */
function firstPoll(size: number, at: { x: number; z: number } | null): { dressed: number; districts: number } {
  setMapSize(size);
  const ow = generateOneWorld(3, size);
  setDressFocus(at ? { at: () => at } : null);
  const r = createDistrictResolver(ow.terrain);
  r.update(ow.world);
  const before = districtsDressed();
  expect(r.poll()).not.toBeNull();
  return { dressed: districtsDressed() - before, districts: districtsOf(ow.world, ow.terrain).list.length };
}

describe('district dressing by distance', () => {
  test('without a focus every district is dressed', () => {
    const all = firstPoll(256, null);
    expect(all.dressed).toBe(all.districts);
  });

  test('the first dressing does not grow with the map: twice as wide, no more districts dressed', () => {
    const small = firstPoll(256, { x: 40, z: 40 });
    const big = firstPoll(512, { x: 40, z: 40 });
    expect(small.dressed).toBeGreaterThan(0);
    expect(big.dressed).toBeLessThanOrEqual(small.dressed);
    expect(big.dressed).toBeLessThan(big.districts);
    process.stderr.write(`dressed at the start: ${small.dressed} of ${small.districts} (256), ${big.dressed} of ${big.districts} (512)\n`);
  }, 60_000);

  test('coming near dresses one district a poll; sailing far lets it go; a kept one stays', () => {
    setMapSize(512);
    const ow = generateOneWorld(3, 512);
    const list = districtsOf(ow.world, ow.terrain).list;
    const centre = (i: number) => ({ x: (list[i]!.box[0] + list[i]!.box[2]) / 2, z: (list[i]!.box[1] + list[i]!.box[3]) / 2 });
    const gap = (i: number, p: { x: number; z: number }) => {
      const [x0, z0, x1, z1] = list[i]!.box;
      return Math.hypot(Math.max(x0 - p.x, 0, p.x - x1), Math.max(z0 - p.z, 0, p.z - z1));
    };
    // The two districts furthest apart: she starts at one (c) and goes to the other (b). A third (k), not
    // near the start, is kept: the player's.
    let c = 0, b = 0;
    for (let i = 0; i < list.length; i++) for (let j = 0; j < list.length; j++) if (gap(j, centre(i)) > gap(b, centre(c))) [c, b] = [i, j];
    expect(gap(b, centre(c))).toBeGreaterThan(DRESS_DROP);
    const k = list.findIndex((_, i) => i !== b && gap(i, centre(c)) > DRESS_NEAR);
    expect(k).toBeGreaterThanOrEqual(0);
    let at = centre(c);
    setDressFocus({ at: () => at, keep: (_w, box) => box === list[k]!.box, keepVersion: () => 1 });
    const r = createDistrictResolver(ow.terrain);
    r.update(ow.world);
    const inBox = (d: DressingPlan, i: number): number => {
      const [x0, z0, x1, z1] = list[i]!.box;
      return d.props.filter((p) => 'cell' in p.at && keyX(p.at.cell) >= x0 && keyX(p.at.cell) < x1 && keyZ(p.at.cell) >= z0 && keyZ(p.at.cell) < z1).length;
    };
    let last = r.poll()!.dressing;
    expect(inBox(last, c)).toBeGreaterThan(0);
    expect(inBox(last, k)).toBeGreaterThan(0);
    expect(inBox(last, b)).toBe(0);
    expect(r.poll()).toBeNull();

    at = centre(b);
    let polls = 0;
    for (let n = districtsDressed(), got = r.poll(); got && polls < list.length; n = districtsDressed(), got = r.poll()) {
      expect(districtsDressed() - n).toBeLessThanOrEqual(1);
      last = got.dressing;
      polls++;
    }
    expect(polls).toBeGreaterThan(0);
    expect(inBox(last, b)).toBeGreaterThan(0);
    expect(inBox(last, k)).toBeGreaterThan(0);
    expect(inBox(last, c)).toBe(0);
  }, 60_000);

  test('with a slice, a district coming near is dressed over many polls, each within its budget, and the same', () => {
    setMapSize(512);
    const ow = generateOneWorld(3, 512);
    const list = districtsOf(ow.world, ow.terrain).list;
    const centre = (i: number) => ({ x: (list[i]!.box[0] + list[i]!.box[2]) / 2, z: (list[i]!.box[1] + list[i]!.box[3]) / 2 });
    // She starts at the first district and sails to the one furthest from it.
    let b = 0;
    const d0 = centre(0);
    for (let i = 0; i < list.length; i++) if (Math.hypot(centre(i).x - d0.x, centre(i).z - d0.z) > Math.hypot(centre(b).x - d0.x, centre(b).z - d0.z)) b = i;
    /** Dressed where she ends: by the whole district a poll (no slice), or a slice of `ms` on a clock that ticks 1 ms a reading. */
    const sail = (ms: number | null): { ids: string[]; empty: number; steps: number[] } => {
      let clock = 0, at = d0;
      setDressFocus({ at: () => at, ...(ms === null ? {} : { slice: { ms, now: () => clock++ } }) });
      const r = createDistrictResolver(ow.terrain);
      r.update(ow.world);
      let last = r.poll()!.dressing;
      at = centre(b);
      let empty = 0;
      const steps: number[] = [];
      for (let n = 0; n < 5000; n++) {
        const from = clock;
        const got = r.poll();
        steps.push(clock - from);
        if (got) last = got.dressing;
        if (!got) empty++;
        if (!got && empty > 50 && steps.slice(-20).every((s) => s === 0)) break;
      }
      return { ids: last.props.map((p) => p.id).sort(), empty, steps };
    };
    const whole = sail(null);
    const sliced = sail(3);
    // Worked out over many polls that gave nothing yet, each stopping at its budget: the clock read once to
    // start and once after each rule (a rule is not cut short), so never more than the budget's ms and one.
    expect(sliced.empty).toBeGreaterThan(whole.empty + 10);
    expect(Math.max(...sliced.steps)).toBeLessThanOrEqual(3 + 1);
    expect(sliced.ids).toEqual(whole.ids);
  }, 120_000);
});
