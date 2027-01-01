// The hands on her planes, her missiles and her rockets, up and down (Derek, 2026-12-31: "just have inverted pitch on by default"): W and
// the mouse pushed away drop the nose, S and the mouse drawn back lift it, as a stick does.

/** Flights whose W was let go since they began. */
const freed = new WeakSet<object>();

/** What the keys ask of this flight's nose, up positive. W held since before it began (at the helm, or to take off) asks nothing till it is let go: it would dive into the sea. */
export function keysLift(flight: object, moveY: number): number {
  if (!freed.has(flight)) {
    if (moveY > 0.1) return 0;
    freed.add(flight);
  }
  return -moveY || 0;
}
/** The mouse's movement up and down (pixels), as the flight takes it. */
export const mouseLift = (dy: number): number => -dy || 0;
