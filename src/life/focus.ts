// One world (docs/empire/requests/oneworld.md): where the player is looking, for life on a big map.
// The page sets it from the camera every frame; the crowd chooses who walks about (its cap) from the
// homes nearest it, so the town on screen is the busy one. On the island nothing reads it.

let fx = 0;
let fz = 0;
let reach = Infinity;
let set = false;

/**
 * The point (columns) in the middle of the view; `wake` (Empire): how far from it life is awake. Beyond it the
 * behaviours of what stands there, and ships calling there, sleep (they keep their pose and take up where they
 * were when the view comes near again: the reach is always past the edge of the view, so nothing is seen to
 * stop or start). Without it everything is awake, as on the island.
 */
export function setLifeFocus(x: number, z: number, wake = Infinity): void {
  fx = x;
  fz = z;
  reach = wake;
  set = true;
}

/** Something at (x, z) (columns) is too far from the view to be awake (Empire: see `setLifeFocus`). */
export function asleepAt(x: number, z: number): boolean {
  if (!set || reach === Infinity) return false;
  const dx = x - fx, dz = z - fz;
  return dx * dx + dz * dz > reach * reach;
}

/** The middle of the view, or null before the page has said. */
export function lifeFocus(): { x: number; z: number } | null {
  return set ? { x: fx, z: fz } : null;
}

// Nations (Stage 5a, marked): homes whose people stay indoors (a nation's huts until it is beaten: its own people are
// drawn by the nation's life, src/life/lights/nations). Beaten, they come out as the town's people do.
let keptIn: ((x: number, z: number) => boolean) | null = null;
export function setKeptIn(fn: ((x: number, z: number) => boolean) | null): void {
  keptIn = fn;
}
export function keptInAt(x: number, z: number): boolean {
  return keptIn !== null && keptIn(x, z);
}
