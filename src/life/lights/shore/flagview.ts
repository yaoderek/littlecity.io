// The flag's moment (discovery-a mend 11): the view eases once to the home Flag as the town gathers, turned
// so no roof stands between the eye and the banner. Owner: Shore. Pure.
//
// The camera is the orbit camera's pose (src/render/api.ts CameraPose: yaw 0 looks north, toward −z, so the
// eye stands to the south; yaw 90 looks west). From the banner's top the line to the eye rises at the
// view's pitch; a column whose top stands above that line hides the banner from there.

import type { CameraPose } from '@/render/api';

/** How near the flag the view comes (CameraPose.zoom): close enough for the banner and the crowd to read. */
export const FLAG_ZOOM = { least: 3.2, most: 4.5 } as const;
/** Yaws tried, either side of the view's own (degrees), nearest first. */
const TURNS = [0, 15, -15, 30, -30, 45, -45, 60, -60, 75, -75, 90, -90];

/** How many columns along the line from the banner's top to the eye stand above that line. */
export function hiddenBy(flag: { x: number; z: number; top: number }, yaw: number, pitch: number, topAt: (x: number, z: number) => number): number {
  const sx = Math.sin((yaw * Math.PI) / 180), sz = Math.cos((yaw * Math.PI) / 180);
  const rise = Math.tan((Math.max(5, pitch) * Math.PI) / 180);
  let n = 0;
  let lastCol = '';
  for (let d = 0.8; d <= 12; d += 0.4) {
    const x = Math.floor(flag.x + sx * d), z = Math.floor(flag.z + sz * d);
    const col = `${x},${z}`;
    if (col === lastCol) continue;
    lastCol = col;
    if (topAt(x, z) > flag.top + rise * d) n++;
  }
  return n;
}

/**
 * The pose the view eases to for the flag: the flag in the middle, near enough to read, turned to the yaw
 * nearest the view's own from which nothing hides the banner (or the least hidden).
 */
export function flagPose(cam: CameraPose, flag: { x: number; z: number; level: number; top: number }, topAt: (x: number, z: number) => number): CameraPose {
  let best = { yaw: cam.yaw, n: Infinity };
  for (const turn of TURNS) {
    const yaw = cam.yaw + turn;
    const n = hiddenBy(flag, yaw, cam.pitch, topAt);
    if (n < best.n) best = { yaw, n };
    if (n === 0) break;
  }
  return { ...cam, yaw: best.yaw, zoom: Math.min(FLAG_ZOOM.most, Math.max(FLAG_ZOOM.least, cam.zoom)), target: [flag.x, flag.level, flag.z] };
}
