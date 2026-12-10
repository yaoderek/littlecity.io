// One world (docs/empire/requests/oneworld.md): where the player is looking, for life on a big map.
// The page sets it from the camera every frame; the crowd chooses who walks about (its cap) from the
// homes nearest it, so the town on screen is the busy one. On the island nothing reads it.

let fx = 0;
let fz = 0;
let set = false;

/** The point (columns) in the middle of the view. */
export function setLifeFocus(x: number, z: number): void {
  fx = x;
  fz = z;
  set = true;
}

/** The middle of the view, or null before the page has said. */
export function lifeFocus(): { x: number; z: number } | null {
  return set ? { x: fx, z: fz } : null;
}
