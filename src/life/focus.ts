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

/** (Platform 33) The middle of the view and the reach as they are now, into `out` (nothing made): an infinite reach where nothing sleeps. */
export function lifeReach(out: { x: number; z: number; reach: number }): void {
  out.x = fx;
  out.z = fz;
  out.reach = set ? reach : Infinity;
}

/** Something at (x, z) (columns) is too far from the view to be awake (Empire: see `setLifeFocus`). */
export function asleepAt(x: number, z: number): boolean {
  if (!set || reach === Infinity) return false;
  const dx = x - fx, dz = z - fz;
  return dx * dx + dz * dz > reach * reach;
}

/** (Platform 14c) Life far from the view sleeps (Empire): `asleepAt` can be true somewhere. */
export function lifeSleeps(): boolean {
  return set && reach !== Infinity;
}

/** The middle of the view, or null before the page has said. */
export function lifeFocus(): { x: number; z: number } | null {
  return set ? { x: fx, z: fz } : null;
}
