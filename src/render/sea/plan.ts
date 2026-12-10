// The flat map's decisions, as pure functions: drawn far enough back, the 3D world gives way to a flat map
// seen straight down, north up (src/render/worldmap.ts on the one world). No Three.js, no DOM.
// (What is left of the retired lattice's sea view, removed at the Stage 1 join of The Lights.)

import type { CameraPose } from '../api';

/** The width the flat map's zooms are measured in (the retired lattice's region: 48 columns). */
const REGION = 48;

// ── the flat map (Derek, 2026-12-10: "if you zoom out far enough, it almost should turn into like a flat 2D map") ──

/** The zoom at which three regions fit across the screen's longer side: the 3D builder's view down to here. */
export function flatStart(aspect: number): number {
  // Across the longer side: on a phone held upright, three regions up and down.
  return (24 * Math.max(1, aspect)) / (REGION * 1.5);
}
/** The zoom at which the flat map has fully taken over: about five and a half regions across. */
export function flatFull(aspect: number): number {
  return flatStart(aspect) * 0.55;
}
/** 0 the 3D view, to 1 the flat map, by zoom: continuous both ways. */
export function flatAmount(zoom: number, aspect: number): number {
  const a = flatStart(aspect), b = flatFull(aspect);
  const t = Math.min(1, Math.max(0, (a - zoom) / (a - b)));
  return t * t * (3 - 2 * t);
}
/** How far the camera has risen to straight overhead and turned north-up: ahead of the cross-fade. */
export function flatTurn(amount: number): number {
  const t = Math.min(1, amount / 0.7);
  return t * t * (3 - 2 * t);
}
/** How much of the picture is the drawn map: behind the camera's turn, so the world is seen from above as it fades. */
export function flatFade(amount: number): number {
  const t = Math.min(1, Math.max(0, (amount - 0.25) / 0.75));
  return t * t * (3 - 2 * t);
}

/** The pose drawn: the player's own, risen toward straight overhead and turned toward north by `turn` (0 to 1). */
export function flatPose(pose: CameraPose, turn: number): CameraPose {
  if (turn <= 0) return pose;
  // The yaw the short way round to 0 (north up).
  const yaw = ((((pose.yaw % 360) + 540) % 360) - 180) * (1 - turn);
  return { ...pose, yaw, pitch: pose.pitch + (90 - pose.pitch) * turn };
}
