// Where anything may come into being, and go (Sea 52). Pure. Owner: Sea. The one rule for all of it: raids, ships, monsters,
// weather, what floats.
//
// Derek, 2026-12-27: "Sometimes they spawn literally right in front of you, it's off-putting and breaks immersion. It should
// always spawn somewhere behind your POV, so even if it's close it should not happen in your FOV, or it should spawn a
// little further away."
//
// `inSight(ctx, x, z, tall)`   the camera of this moment (town, helm, flight, map) has that place in its picture, or would
//                              with a turn of SIGHT.turn degrees, and a thing `tall` world units high would stand there more
//                              than SIGHT.least pixels high. So: beside her, behind her, beyond the picture's edge, or so far
//                              out that it is a speck, or low in the water under the unexplored sea's cloud, it is not in sight. While a film has the view, everything is.
// `unseenSpot(ctx, want)`      a place not in sight, as near as may be to where it is wanted; null: none now, ask again.
// `mayGo(ctx, x, z, tall)`     it may vanish there.
//
// Use: never lay a thing without one of them. No place now: keep it due and ask again in a second (never drop it: there is
// always water outside the picture). It then sails, swims or drifts in. What is begun near her in the open (a storm, rough
// water, a kraken's churning) may be in the picture only if it grows from nothing over some seconds.
//
// The view is told each frame by src/life/lights/births/births.show.ts. Nobody told (the tests, the server): nothing is in sight.

import type { Ctx } from './context';

export const SIGHT = {
  /** Degrees past each side of the picture that count as in it: she may be turning. */
  turn: 22,
  /** The same for a view from above, as a share of the picture. */
  edge: 0.12,
  /** A thing this many pixels high (of a picture 800 high) or less is a speck: not yet in sight. */
  least: 6,
  /** A ship, and what lies low in the water (world units). */
  ship: 3,
  low: 0.8,
  /** The cloud over the unexplored sea hides what is no higher than this. */
  under: 2,
} as const;

/** What the camera shows: where a point of the world falls, in shares of the picture (0 to 1 both ways), and how many pixels (of 800) one world unit is high there. Null: behind it. */
export interface Sight {
  /** An eye's look sideways beyond its picture is measured in degrees, a view from above in shares of the picture. */
  at(x: number, y: number, z: number): { u: number; v: number; px: number } | null;
  /** The margin across and up, in shares of the picture. */
  across: number;
  up: number;
  /** The unexplored sea's cloud lies thick over that place: what is low in the water there is not seen. */
  mist?(x: number, z: number): boolean;
}

/** An eye's sight (the helm's, a flight's): `yaw` and `pitch` as the view has them (degrees; yaw 0 looks to -z), `fov` up and down. */
export function eyeSight(eye: { eye: readonly [number, number, number]; yaw: number; pitch: number; fov: number }, aspect: number): Sight {
  const y = (eye.yaw * Math.PI) / 180, p = (eye.pitch * Math.PI) / 180, [ex, ey, ez] = eye.eye;
  const fx = -Math.sin(y) * Math.cos(p), fy = Math.sin(p), fz = -Math.cos(y) * Math.cos(p), rx = Math.cos(y), rz = -Math.sin(y);
  const ux = -rz * fy, uy = rz * fx - rx * fz, uz = rx * fy;
  const tv = Math.tan((eye.fov * Math.PI) / 360), th = tv * aspect;
  const half = Math.atan(th), wide = Math.tan(Math.min(1.48, half + (SIGHT.turn * Math.PI) / 180));
  return {
    across: (wide / th - 1) / 2,
    up: 0.25,
    at(x, yy, z) {
      const dx = x - ex, dy = yy - ey, dz = z - ez, d = dx * fx + dy * fy + dz * fz;
      if (d <= 0.05) return null;
      return { u: 0.5 + (dx * rx + dz * rz) / (d * th) / 2, v: 0.5 - (dx * ux + dy * uy + dz * uz) / (d * tv) / 2, px: 400 / (d * tv) };
    },
  };
}

interface Told {
  sight: Sight | null;
  /** A film has the view: it may look anywhere next. */
  film: boolean;
}
const told = new WeakMap<Ctx, Told>();
/** The shell's word, once a frame. */
export function tellSight(ctx: Ctx, sight: Sight | null, film = false): void {
  const t = told.get(ctx);
  if (t) [t.sight, t.film] = [sight, film];
  else told.set(ctx, { sight, film });
}

/** Whether `s` shows a thing `tall` high standing at (x, z) on the water, its margin counted. */
export function shows(s: Sight, x: number, z: number, tall: number): boolean {
  if (tall <= SIGHT.under && s.mist?.(x, z)) return false;
  for (const y of [0, tall]) {
    const q = s.at(x, y, z);
    if (q && q.px * tall > SIGHT.least && q.u > -s.across && q.u < 1 + s.across && q.v > -s.up && q.v < 1 + s.up) return true;
  }
  return false;
}

/** In sight now. `wide`: how far it reaches from its middle (columns). */
export function inSight(ctx: Ctx, x: number, z: number, tall: number = SIGHT.ship, wide = 0): boolean {
  const t = told.get(ctx);
  if (!t) return false;
  if (t.film) return true;
  const s = t.sight;
  if (!s) return false;
  if (shows(s, x, z, tall)) return true;
  if (wide > 0) for (let k = 0; k < 8; k++) if (shows(s, x + Math.cos((k * Math.PI) / 4) * wide, z + Math.sin((k * Math.PI) / 4) * wide, tall)) return true;
  return false;
}
/** The page is open and has said what it shows. */
export const watched = (ctx: Ctx): boolean => !!told.get(ctx)?.sight;
export const mayGo = (ctx: Ctx, x: number, z: number, tall: number = SIGHT.ship): boolean => !inSight(ctx, x, z, tall);

export interface Want {
  /** Round this point, from `near` to `far` columns off it. */
  x: number;
  z: number;
  near: number;
  far: number;
  /** The way it is wanted (radians, as Math.atan2(dz, dx)); left out: any, by `luck`. */
  way?: number;
  /** 0 to 1, the seed's: which of the places as good as each other. */
  luck?: number;
  tall?: number;
  wide?: number;
  /** May it lie there (water, room, its own rule)? */
  ok(x: number, z: number): boolean;
}
/** A place for it not in sight now: the ways nearest the one wanted first, on each the nearest ring first. Null: none now. */
export function unseenSpot(ctx: Ctx, w: Want): { x: number; z: number } | null {
  const luck = w.luck ?? 0, a0 = w.way ?? luck * Math.PI * 2, rings = 6;
  for (let k = 0; k < 24; k++) {
    const a = a0 + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * (Math.PI / 12);
    for (let i = 0; i < rings; i++) {
      const r = w.near + ((w.far - w.near) * (i + ((luck * 7.31 + k * 0.37) % 1) * 0.8)) / rings;
      const x = w.x + Math.cos(a) * r, z = w.z + Math.sin(a) * r;
      if (!inSight(ctx, x, z, w.tall, w.wide) && w.ok(x, z)) return { x, z };
    }
  }
  return null;
}
