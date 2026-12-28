// How far back the eye is drawn behind what she flies (Fighting 49): the wheel or a pinch, from its own place to three times it.
// Smooth, and kept for the next flight, for planes, the rocket and the missile each. Owner: Fighting.

/** `big`: how much larger a thing is drawn for each time further off. */
export const ZOOM = { most: 3.1, wheel: 0.0016, settles: 0.16, big: 0.24 } as const;
const KEPT = 'littlecity.flight-zoom';

export interface Zoom {
  /** This many times its own distance, now. */
  readonly now: number;
  /** A frame on, with the wheel's turn. */
  step(wheel: number, dt: number): number;
  /** A flight begins: where it was left. */
  begin(of: string): void;
}
const kept = (): Record<string, number> => {
  try {
    const o = JSON.parse(localStorage.getItem(KEPT) ?? '{}') as Record<string, number>;
    return o && typeof o === 'object' ? o : {};
  } catch {
    return {};
  }
};
const held = (v: unknown): number => (typeof v === 'number' && Number.isFinite(v) ? Math.max(1, Math.min(ZOOM.most, v)) : 1);

export function createZoom(): Zoom {
  let now = 1, want = 1, what = '', since = -1;
  return {
    get now() {
      return now;
    },
    begin(of) {
      what = of;
      now = want = held(kept()[of]);
      since = -1;
    },
    step(wheel, dt) {
      if (wheel) {
        want = held(want * Math.exp(wheel * ZOOM.wheel));
        since = 0;
      }
      now += (want - now) * (1 - Math.exp(-dt / ZOOM.settles));
      // (Written once the hand is still, not at every notch.)
      if (since >= 0 && (since += dt) > 0.6) {
        since = -1;
        try {
          localStorage.setItem(KEPT, JSON.stringify({ ...kept(), [what]: Math.round(want * 100) / 100 }));
        } catch {
          // (No room, or not allowed: it is only not remembered.)
        }
      }
      return now;
    },
  };
}
