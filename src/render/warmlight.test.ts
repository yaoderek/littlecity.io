// A flame's light in the picture (Home 05b): on only in an Empire, no edge, warm side and far side.

import { afterEach, describe, expect, test } from 'vitest';
import { compositeFragment } from './shaders/composite';
import { flicker, useWarmLight, WARM_LIGHTS, warmAt, warmLights, type WarmLight } from './warmlight';

const fire: WarmLight = { x: 0, y: 1.5, z: 0, reach: 9, strength: 1.7 };

afterEach(() => {
  for (let i = 0; i < WARM_LIGHTS; i++) useWarmLight(i, null);
});

describe('a flame’s light', () => {
  test('Free build has none of it: the shader reads the light only inside LIGHT_MIST, which only an Empire compiles', () => {
    // Walk the source's conditionals: every line that names the light stands inside a block that needs LIGHT_MIST.
    const stack: boolean[] = [];
    let named = 0;
    for (const line of compositeFragment.split('\n')) {
      const t = line.trim();
      if (/^#\s*if/.test(t)) stack.push(/^#\s*ifdef\s+LIGHT_MIST\b/.test(t) || /^#\s*if\s+defined\(LIGHT_MIST\)/.test(t));
      else if (/^#\s*(else|elif)/.test(t)) stack[stack.length - 1] = false;
      else if (/^#\s*endif/.test(t)) stack.pop();
      else if (/uWarm|uLeaf/.test(t)) {
        named++;
        expect(stack.some(Boolean), t).toBe(true);
      }
    }
    expect(named).toBeGreaterThan(3);
    expect(stack.length).toBe(0);
  });
  test('nothing is set until an Empire sets it, and a light of no strength is none', () => {
    expect(warmLights().every((l) => l === null)).toBe(true);
    useWarmLight(0, { ...fire, strength: 0 });
    expect(warmLights()[0]).toBeNull();
    useWarmLight(0, fire);
    expect(warmLights()[0]).toEqual(fire);
    useWarmLight(WARM_LIGHTS, fire);
    expect(warmLights().length).toBe(WARM_LIGHTS);
  });
  test('no edge: it falls away smoothly to nothing at its reach, and by the flame it is never a level patch', () => {
    expect(warmAt(fire, fire.reach, 1)).toBe(0);
    expect(warmAt(fire, fire.reach + 3, 1)).toBe(0);
    let last = warmAt(fire, 0, 1);
    expect(last).toBeLessThan(1);
    for (let d = 0.25; d <= fire.reach; d += 0.25) {
      const k = warmAt(fire, d, 1);
      expect(k).toBeLessThan(last);
      expect(last - k).toBeLessThan(0.09);
      last = k;
    }
    // The last column before the reach is all but nothing.
    expect(warmAt(fire, fire.reach - 1, 1)).toBeLessThan(0.06);
  });
  test('the side turned to the flame is warm and the far side is not', () => {
    const to = warmAt(fire, 3, 1), away = warmAt(fire, 3, -1), level = warmAt(fire, 3, 0.45);
    expect(to).toBeGreaterThan(0.6);
    expect(away).toBeLessThan(to * 0.35);
    expect(level).toBeGreaterThan(to * 0.9);
  });
  test('it breathes a little with the flame, never more than a tenth', () => {
    let lo = 9, hi = 0;
    for (let t = 0; t < 20; t += 0.05) {
      lo = Math.min(lo, flicker(t, 0));
      hi = Math.max(hi, flicker(t, 0));
    }
    expect(hi - lo).toBeGreaterThan(0.06);
    expect(lo).toBeGreaterThan(0.92);
    expect(hi).toBeLessThan(1.08);
  });
});
