// (Sea 25) A wreck on her reef as she is drawn, said once for the voyage, pure. Owner: Voyage.
//
// The finds draw her (src/life/lights/finds/layout.ts `wreckLay`, src/parts/lights/finds.ts `reefWreckMesh`): her middle
// on the find's water column kept 0.4 back from the nearest land within 6 columns (her reef), her bow run up toward
// it; the mesh at its scale runs 3.9 columns along her, its middle 0.57 astern of where she is laid, and 1.6 across,
// heeled a third of a radian or more: her rail leans out a fifth of a column over the water on one side (2.0 across).
// What a hull keeps off is that rectangle (`wreckBox`), so she lies beside the wreck she sees, never off a ring of
// open water round it.
//
// No clock; the one chance (a wreck with no land near) is the finds' own `rand(seed, 'wreck', id)`.

import { rand } from '@/core/rand';
import type { HullBox } from './sailing';

/** The wreck's mesh, columns: along her, across, and how far astern of where she is laid its middle lies. */
export const WRECK_DRAWN = { long: 3.9, beam: 2.0, astern: 0.57 } as const;

/** The wreck of find `f` (its water column x, z) as drawn: a rectangle (HullBox headings: CameraPose.yaw's degrees). */
export function wreckBox(height: ArrayLike<number>, size: number, f: { id: string; x: number; z: number }, seed: number): HullBox {
  const cx = f.x + 0.5, cz = f.z + 0.5;
  let land: { x: number; z: number } | null = null, bd = Infinity;
  for (let dz = -6; dz <= 6; dz++)
    for (let dx = -6; dx <= 6; dx++) {
      const x = f.x + dx, z = f.z + dz;
      if (x < 0 || z < 0 || x >= size || z >= size || !(height[x + z * size]! > 0)) continue;
      const d = Math.hypot(dx, dz);
      if (d < bd) [bd, land] = [d, { x, z }];
    }
  const yaw = land ? Math.atan2(land.x + 0.5 - cx, land.z + 0.5 - cz) : rand(seed, 'wreck', f.id) * Math.PI * 2;
  const back = (land ? 0.4 : 0) + WRECK_DRAWN.astern;
  const s = Math.sin(yaw), c = Math.cos(yaw);
  // (Her bow points along (sin yaw, cos yaw); a HullBox's heading h points along (−sin h, −cos h).)
  return { x: cx - s * back, z: cz - c * back, heading: ((yaw * 180) / Math.PI + 180 + 360) % 360, long: WRECK_DRAWN.long, beam: WRECK_DRAWN.beam };
}
