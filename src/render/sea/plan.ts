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
// ── the change between the two (Derek, 2026-12-09: "add some plus minus room to allow the transition to take
// roughly the same amount of time every time ... right now it varies on speed") ──
//
// The change is not tied to the zoom's position: zoomed out past a threshold it starts, and then always
// runs MAP_SECONDS, however fast or slow the wheel turned. There is a band of zoom either side (the map comes
// in below mapEnter and goes out only above mapLeave), so a wheel or a pinch resting near the line never
// flutters it, and while it runs the zoom is not looked at (the view's scrolls wait for it, src/ui/nav.ts).

/** Seconds the change takes, either way. */
export const MAP_SECONDS = 0.6;
/** The band: the map goes out above flatStart and comes in only below flatStart / MAP_BAND (two wheel notches). */
export const MAP_BAND = 1.25;
/** Zoomed out below this, the map comes in. */
export function mapEnter(aspect: number): number {
  return flatStart(aspect) / MAP_BAND;
}
/** Zoomed in above this, the map goes out (the interface's own line for the map, src/ui/lights). */
export function mapLeave(aspect: number): number {
  return flatStart(aspect);
}
/** Where M takes the view: the map with the world round home well in it. */
export function mapZoom(aspect: number): number {
  return mapEnter(aspect) * 0.5;
}

/** The change's state: heading for the map (`on`) or the 3D view, and how far it has got (0 the 3D view, 1 the map, linear in time). */
export interface MapSwitch {
  on: boolean;
  k: number;
}
export const MAP_OFF: MapSwitch = { on: false, k: 0 };
/** Under way (not resting at either end). */
export function mapMoving(s: MapSwitch): boolean {
  return s.on ? s.k < 1 : s.k > 0;
}
/**
 * One frame of the change: at rest, the zoom (the player's goal) past the band's far edge starts it; under
 * way it runs on by `dt` seconds whatever the zoom does.
 */
export function stepMap(s: MapSwitch, zoom: number, aspect: number, dt: number): MapSwitch {
  let on = s.on;
  if (!mapMoving(s)) {
    if (!on && zoom < mapEnter(aspect)) on = true;
    else if (on && zoom > mapLeave(aspect)) on = false;
  }
  const k = Math.min(1, Math.max(0, s.k + ((on ? 1 : -1) * Math.max(0, dt)) / MAP_SECONDS));
  return k === s.k && on === s.on ? s : { on, k };
}
/** A cut (a pose set, not moved to): the change at whichever end the zoom asks for; inside the band, the end it was heading for. */
export function snapMap(s: MapSwitch, zoom: number, aspect: number): MapSwitch {
  const on = zoom < mapEnter(aspect) ? true : zoom > mapLeave(aspect) ? false : s.on;
  return { on, k: on ? 1 : 0 };
}

/** How far the camera has risen to straight overhead and turned north-up (`amount`: the change's k): ahead of the cross-fade. */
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
