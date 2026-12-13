import { describe, expect, it } from 'vitest';
import { SEA_Y } from '@/core/grid';
import type { EyePose } from '@/render/api';
import { eyeToScreen } from './eye';
import { cornersOf, createFightView, edgeOf, FIGHT, fit, hides, secondOf, type Held } from './fight-view';

const W = 1440, H = 900;

/** The helm's own eye behind a boat on a heading, about as src/empire/jobs/helm.ts sets it. */
const helmEye = (x: number, z: number, heading: number): EyePose => {
  const a = (heading * Math.PI) / 180;
  const fx = -Math.sin(a), fz = -Math.cos(a);
  return { eye: [x - fx * 9, SEA_Y + 5, z - fz * 9], yaw: heading, pitch: -24, fov: 56 };
};
const herAt = (x: number, z: number, heading: number): Held => ({ id: 'her', x, z, heading, ...FIGHT.her });
const foeAt = (x: number, z: number, heading: number | null = 70, id = 'hulk'): Held => ({ id, x, z, heading, long: 3.9, wide: 1.2, tall: 1.4 });

/** How far inside the screen the nearest corner of a thing falls (CSS pixels; negative: off it). */
const inside = (eye: EyePose, h: Held, w = W, hh = H): number => {
  let least = Infinity;
  for (const p of cornersOf(h)) {
    const s = eyeToScreen(eye, p, w, hh);
    if (!s) return -Infinity;
    least = Math.min(least, s[0], w - s[0], s[1], hh - s[1]);
  }
  return least;
};
/** The view run until it has eased. */
const settled = (v: ReturnType<typeof createFightView>, helm: EyePose, her: Held, held: Held[], w = W, h = H): EyePose => {
  let out = helm;
  for (let i = 0; i < 240; i++) out = v.step(1 / 60, helm, w, h, her, held, false);
  return out;
};

describe('the helm’s view in a fight', () => {
  it('with nothing held hands the helm’s own eye back untouched', () => {
    const v = createFightView();
    const helm = helmEye(100, 100, 30);
    expect(v.step(1 / 60, helm, W, H, herAt(100, 100, 30), [], false)).toBe(helm);
    expect(v.debug()).toEqual({ held: '', easing: false });
  });

  it('takes in her and the foe, 120 px in from every edge, on every bearing at 9 columns and at full reach, on both screens', () => {
    for (const [w, h] of [[1440, 900], [1024, 700]] as const)
      for (const far of [9, 12, 3])
        for (let heading = 0; heading < 360; heading += 45)
          for (let bearing = 0; bearing < 360; bearing += 30) {
            const a = ((heading + bearing) * Math.PI) / 180;
            const her = herAt(200, 200, heading), foe = foeAt(200 - Math.sin(a) * far, 200 - Math.cos(a) * far, (heading * 3 + bearing) % 360);
            const eye = settled(createFightView(), helmEye(200, 200, heading), her, [foe], w, h);
            expect(inside(eye, her, w, h), `her, foe ${far} off at ${bearing}, ${w} wide`).toBeGreaterThanOrEqual(120);
            expect(inside(eye, foe, w, h), `foe ${far} off at ${bearing}, ${w} wide`).toBeGreaterThanOrEqual(120);
            expect(eye.yaw).toBe(heading);
          }
  });

  it('never stands nearer her than the helm’s own eye (a foe alongside)', () => {
    const helm = helmEye(50, 50, 0);
    const eye = settled(createFightView(), helm, herAt(50, 50, 0), [foeAt(52, 50, 0)]);
    const far = (e: EyePose): number => Math.hypot(e.eye[0] - 50, e.eye[1] - SEA_Y, e.eye[2] - 50);
    expect(far(eye)).toBeGreaterThanOrEqual(far(helm) * 0.9 - 1e-6);
  });

  it('eases there and back: no frame moves the eye far or turns it', () => {
    const v = createFightView();
    const helm = helmEye(100, 100, 0), her = herAt(100, 100, 0), foe = foeAt(91, 100);
    let last = v.step(1 / 60, helm, W, H, her, [], false);
    const stepOf = (held: Held[], yielding = false): number => {
      const e = v.step(1 / 60, helm, W, H, her, held, yielding);
      const d = Math.hypot(e.eye[0] - last.eye[0], e.eye[1] - last.eye[1], e.eye[2] - last.eye[2]) + Math.abs(e.pitch - last.pitch) / 10;
      expect(e.yaw).toBe(helm.yaw);
      last = e;
      return d;
    };
    // In: over about a second, never a jump.
    let most = 0;
    for (let i = 0; i < 30; i++) most = Math.max(most, stepOf([foe]));
    expect(v.debug()).toEqual({ held: 'hulk', easing: true });
    for (let i = 0; i < 60; i++) most = Math.max(most, stepOf([foe]));
    expect(v.debug().easing).toBe(false);
    expect(inside(last, foe)).toBeGreaterThanOrEqual(120);
    // Out: the foe is held a moment after the ring has gone (it is seen to sink), then the helm's own eye again.
    for (let i = 0; i < 60; i++) most = Math.max(most, stepOf([]));
    expect(v.debug().held).toBe('hulk');
    for (let i = 0; i < 90; i++) most = Math.max(most, stepOf([]));
    expect(last).toBe(helm);
    expect(most).toBeLessThan(0.5);
  });

  it('gives way to her own drag, and comes back after it', () => {
    const v = createFightView();
    const helm = helmEye(100, 100, 0), her = herAt(100, 100, 0), foe = foeAt(109, 100);
    settled(v, helm, her, [foe]);
    let e = helm;
    for (let i = 0; i < 40; i++) e = v.step(1 / 60, helm, W, H, her, [foe], true);
    expect(e).toBe(helm);
    expect(settled(v, helm, her, [foe])).not.toBe(helm);
  });

  it('holds both through a hard turn: her heading and the helm’s eye swing 45 degrees a second for ten seconds', () => {
    const v = createFightView();
    const foe = foeAt(109, 100);
    let heading = 0;
    settled(v, helmEye(100, 100, heading), herAt(100, 100, heading), [foe]);
    for (let i = 0; i < 600; i++) {
      heading = (heading + 45 / 60) % 360;
      const her = herAt(100, 100, heading);
      const e = v.step(1 / 60, helmEye(100, 100, heading), W, H, her, [foe], false);
      expect(inside(e, her)).toBeGreaterThanOrEqual(120);
      expect(inside(e, foe)).toBeGreaterThanOrEqual(120);
    }
  });

  it('the ring moving to another foe eases across', () => {
    const v = createFightView();
    const helm = helmEye(100, 100, 0), her = herAt(100, 100, 0);
    const a = foeAt(109, 100, 70, 'a'), b = foeAt(92, 96, 10, 'b');
    let last = settled(v, helm, her, [a]);
    for (let i = 0; i < 120; i++) {
      const e = v.step(1 / 60, helm, W, H, her, [b], false);
      expect(Math.hypot(e.eye[0] - last.eye[0], e.eye[1] - last.eye[1], e.eye[2] - last.eye[2])).toBeLessThan(0.5);
      last = e;
    }
    expect(inside(last, b)).toBeGreaterThanOrEqual(120);
  });
});

describe('fit', () => {
  it('is exact: the outermost points touch the margins', () => {
    const pts = [...cornersOf(herAt(10, 10, 0)), ...cornersOf(foeAt(19, 10))];
    const look = { yaw: 0, pitch: -40, fov: 56 };
    const eye: EyePose = { eye: fit(look, W, H, pts, { side: 150, top: 140, bottom: 150 }), ...look };
    const s = pts.map((p) => eyeToScreen(eye, p, W, H)!);
    const l = Math.min(...s.map((p) => p[0])), r = W - Math.max(...s.map((p) => p[0])), t = Math.min(...s.map((p) => p[1])), b = H - Math.max(...s.map((p) => p[1]));
    expect(Math.min(l, r)).toBeGreaterThanOrEqual(150 - 0.01);
    expect(t).toBeGreaterThanOrEqual(140 - 0.01);
    expect(b).toBeGreaterThanOrEqual(150 - 0.01);
    expect(Math.min(l - 150, t - 140)).toBeLessThan(0.5);
  });
});

describe('hides', () => {
  const hull: Held = { id: 'hulk', x: 10, z: 10, heading: 0, long: 4, wide: 1.2, tall: 1.4 };
  it('a point on the water behind a hull is hidden from an eye before it, one beside it or before it is not', () => {
    const eye = [10.2, SEA_Y + 6, 20];
    expect(hides(eye, [10, SEA_Y, 7.2], hull)).toBe(true);
    expect(hides(eye, [10, SEA_Y, 12.6], hull)).toBe(false);
    expect(hides(eye, [13, SEA_Y, 10], hull)).toBe(false);
    // From high overhead nothing beyond her ends is hidden.
    expect(hides([10, SEA_Y + 40, 10.5], [10, SEA_Y, 7.6], hull)).toBe(false);
  });
  it('a hull lying across the look hides less of the water behind it than one lying along it', () => {
    const eye = [10, SEA_Y + 6, 20];
    const across: Held = { ...hull, heading: 90 };
    expect(hides(eye, [10, SEA_Y, 8.4], across)).toBe(true);
    expect(hides(eye, [10, SEA_Y, 5], across)).toBe(false);
    expect(hides(eye, [10, SEA_Y, 5], hull)).toBe(true);
  });
});

describe('two foes', () => {
  const her = { x: 100, z: 100 };
  it('the view takes in a second foe that fires at her while it is near, and both stand 120 px inside', () => {
    const v = createFightView();
    const helm = helmEye(100, 100, 0), ship = herAt(100, 100, 0);
    const a = foeAt(100, 91, 180, 'a'), b = foeAt(108, 108, 300, 'b');
    const eye = settled(v, helm, ship, [a, b]);
    for (const q of [ship, a, b]) expect(inside(eye, q)).toBeGreaterThanOrEqual(120);
    expect(v.debug().held).toBe('a|b');
  });
  it('the second is the nearest other foe firing at her within reach of the view, never the ringed one', () => {
    const foes = [
      { id: 'ringed', x: 100, z: 92, firing: true },
      { id: 'quiet', x: 103, z: 100, firing: false },
      { id: 'far', x: 100, z: 100 + FIGHT.second + 1, firing: true },
      { id: 'near', x: 90, z: 100, firing: true },
    ];
    expect(secondOf(1 / 60, her, foes, 'ringed', { id: null, quiet: 0 })).toEqual({ id: 'near', quiet: 0 });
    expect(secondOf(1 / 60, her, foes.slice(0, 3), 'ringed', { id: null, quiet: 0 })).toEqual({ id: null, quiet: 0 });
  });
  it('one taken in is kept a little farther off and through a few seconds of not bearing, then let go', () => {
    const at = (d: number, firing: boolean) => [{ id: 'b', x: 100 + d, z: 100, firing }];
    expect(secondOf(1 / 60, her, at(FIGHT.second + 1, true), 'a', { id: 'b', quiet: 0 }).id).toBe('b');
    expect(secondOf(1 / 60, her, at(FIGHT.second + FIGHT.slack + 1, true), 'a', { id: 'b', quiet: 0 }).id).toBe(null);
    let s = { id: 'b' as string | null, quiet: 0 };
    for (let i = 0; i < 60 * (FIGHT.quiet - 1); i++) s = secondOf(1 / 60, her, at(8, false), 'a', s);
    expect(s.id).toBe('b');
    for (let i = 0; i < 60 * 1.1; i++) s = secondOf(1 / 60, her, at(8, false), 'a', s);
    expect(s.id).toBe(null);
    // The ring moves to it: it is the ringed one now, no second.
    expect(secondOf(1 / 60, her, at(8, true), 'b', { id: 'b', quiet: 0 }).id).toBe(null);
  });
  it('a foe out of the view gets a mark at the screen’s edge, pointing its way; one on the screen gets none', () => {
    const eye: EyePose = { eye: [100, SEA_Y + 14, 112], yaw: 0, pitch: -40, fov: 56 };
    expect(edgeOf(eye, [100, SEA_Y, 100], W, H)).toBeNull();
    const right = edgeOf(eye, [160, SEA_Y, 100], W, H)!;
    expect(right.x).toBeCloseTo(W - FIGHT.mark.side, 0);
    expect(Math.abs(right.turn)).toBeLessThan(45);
    const left = edgeOf(eye, [40, SEA_Y, 100], W, H)!;
    expect(left.x).toBeCloseTo(FIGHT.mark.side, 0);
    expect(Math.abs(left.turn)).toBeGreaterThan(135);
    // Behind the eye: at the bottom, pointing down the screen; far ahead: at the top, clear of the bar.
    const astern = edgeOf(eye, [100, SEA_Y, 140], W, H)!;
    expect(astern.y).toBeCloseTo(H - FIGHT.mark.bottom, 0);
    expect(astern.turn).toBeCloseTo(90, 0);
    const ahead = edgeOf(eye, [100, SEA_Y, 20], W, H)!;
    expect(ahead.y).toBeCloseTo(FIGHT.mark.top, 0);
    expect(ahead.turn).toBeCloseTo(-90, 0);
    for (const m of [right, left, astern, ahead]) {
      expect(m.x).toBeGreaterThanOrEqual(FIGHT.mark.side - 0.5);
      expect(m.x).toBeLessThanOrEqual(W - FIGHT.mark.side + 0.5);
      expect(m.y).toBeGreaterThanOrEqual(FIGHT.mark.top - 0.5);
      expect(m.y).toBeLessThanOrEqual(H - FIGHT.mark.bottom + 0.5);
    }
  });
});
