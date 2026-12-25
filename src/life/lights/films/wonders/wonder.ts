// A wonder's first meeting as a film (Slice 06): what the ten share. Each wonder's own file says its shots and its gesture
// (`plays`): what it does as she first sees it. Owner: Slice.
//
// Told from its middle, ahead being her side of it. `own` gives a place on its own map (columns and levels, as its recipe
// has them: src/life/lights/wonders) in that frame, so what it does happens where it stands whichever way she came.

import { CELL_H, keyX, keyY, keyZ, SEA_Y } from '@/core/grid';
import type { Empire } from '@/empire/lights-api';
import { directionOf, headingOf } from '@/empire/voyage/sailing';
import type { Signals } from '@/life/api';
import type { WeatherSignal } from '@/life/season';
import { slotBox, slotOf } from '@/world/big/chart';
import { wonderOf } from '@/world/big/wonders';
import { lighthouseName } from '../../lighthouses/chain';
import { seaOf } from '../../sea/show';
import { sightOf, wonderLightId } from '../../sea/first-sight/first-sight';
import { momentOf } from '../../sound/hooks';
import { appView } from '../../view';
import { quiet } from '../calm';
import { fleetOf } from '../../ships/fleet.system';
import { herPlace } from '../her';
import { defineFilm, type Film, type FilmKit, type Place } from '../film';
import { pointOf, type Look, type Shot, type V3 } from '../shots';
import { setStillThere } from './stagecraft';
import { meetWonder, saysFilm, wonderMet } from './meet';

/** A place in the world (world units). */
export interface At {
  x: number;
  y: number;
  z: number;
}

export interface Sight {
  /** Its width (columns), half of it, and its top over the sea (world units). */
  across: number;
  r: number;
  top: number;
  /** Its middle and first corner in the world. */
  x: number;
  z: number;
  x0: number;
  z0: number;
  /** A few columns astern of her as she lies off it now (of where she first met it, when she is no longer there). */
  off: number;
  /** A place on its own map (columns, level) in the film's frame; and in the world. */
  own(x: number, level: number, z: number): V3;
  world(x: number, level: number, z: number): At;
  /** The level on top of what stands at a column of its own map (0: open sea). */
  roof(x: number, z: number): number;
  /** An eye round it: degrees from her side, columns from its middle, up; looking so high up its middle. */
  round(turn: number, far: number, up: number, at: number, fov: number): Look;
}

const seen = new Map<string, Int16Array>();
function roofs(id: string): Int16Array {
  let r = seen.get(id);
  if (r) return r;
  const w = wonderOf(id), n = w?.across ?? 1;
  r = new Int16Array(n * n);
  if (w) {
    for (let i = 0; i < r.length; i++) r[i] = w.height[i]!;
    for (const [c] of w.blocks) {
      const i = keyX(c) + keyZ(c) * n;
      if (i >= 0 && i < r.length) r[i] = Math.max(r[i]!, keyY(c) + 1);
    }
  }
  seen.set(id, r);
  return r;
}

export function sightOfWonder(id: string, at: Place, her: { x: number; z: number } | null = null): Sight {
  const slot = slotOf(id)!, [x0, z0, x1] = slotBox(slot), across = x1 - x0, w = wonderOf(id);
  const [fx, fz] = directionOf(at.heading), high = roofs(id);
  const there = her ? Math.hypot(her.x - at.x, her.z - at.z) : Infinity, off = (there < sightOf(across, id) + 12 ? there : sightOf(across, id)) + 5;
  const own = (x: number, level: number, z: number): V3 => {
    const dx = x0 + x + 0.5 - at.x, dz = z0 + z + 0.5 - at.z;
    return [dz * fx - dx * fz, level * CELL_H - SEA_Y, dx * fx + dz * fz];
  };
  return {
    across, r: across / 2, top: ((w?.top ?? 40) + 1) * CELL_H, x: at.x, z: at.z, x0, z0, off, own,
    world: (x, level, z) => ({ x: x0 + x + 0.5, y: level * CELL_H, z: z0 + z + 0.5 }),
    roof: (x, z) => high[Math.round(x) + Math.round(z) * across] ?? 0,
    round(turn, far, up, look, fov) {
      const a = (turn * Math.PI) / 180;
      return { eye: [Math.sin(a) * far, up, Math.cos(a) * far], at: [0, look, 0], fov };
    },
  };
}

export interface WonderPlay {
  step(t: number, dt: number, signals: Signals): void;
  close(): void;
  shade?(t: number): readonly [number, number];
  evening?(t: number): number;
}
export interface WonderFilm {
  /** The wonder's id on the chart. */
  of: string;
  seconds: number;
  named: number;
  still: number;
  /** Too tall for the helm's view at rest: the first time, the camera comes home to it lifted this far (degrees). */
  lifts?: number;
  /** `her`: where she lies. */
  shots(s: Sight, her: { readonly x: number; readonly z: number }): readonly Shot[];
  plays(k: FilmKit, s: Sight): WonderPlay;
}

/** Seconds the camera takes from her side to the wonder, and from there out to where all of it is seen. */
const GOES = [0, 1.7, 1.7] as const;
/** Seconds what the film added takes to go as the view goes home; skipped. */
const LEAVES = { long: 2.6, skipped: 1.4 } as const;
/** Its near view is built while she sails up to it, a little a frame, and its film waits for that: no longer than this (ms). */
const BUILT_BY = 24000;
/** ... and this long at the least: what the mist had over it comes into the world first (ms). */
const SEEN_BY = 700;
const sightAcross = (id: string): number => {
  const [x0, , x1] = slotBox(slotOf(id)!);
  return x1 - x0;
};
/** Asks for all of it to be built (and kept) as near things are; whether it is. */
function built(at: { x: number; z: number }, across: number): boolean {
  const view = appView() as { aheadAt?(x: number, z: number, reach?: number): void; aheadWhole?(): boolean } | undefined;
  if (!view?.aheadAt) return true;
  view.aheadAt(at.x, at.z, across / 2 + 6);
  return view.aheadWhole?.() ?? true;
}

/** Where the first eye may stand: its own place times this, across her (the first that is clear is taken). */
export const SIDES = [1, -1, 1.8, -1.8, 2.8, -2.8, 4, -4] as const;
/** A ship this near the way before the eye fills the picture (columns); how far before it that is asked. */
const ROOM = 4.5, BEFORE = 12;
/** How near any of `ships` comes to what lies before these eyes, on their way to the middle. */
export function roomBefore(eyes: readonly (readonly [number, number, number])[], mid: { readonly x: number; readonly z: number }, ships: readonly { readonly x: number; readonly z: number }[]): number {
  let room = Infinity;
  for (const [x, , z] of eyes) {
    const dx = mid.x - x, dz = mid.z - z, d = Math.hypot(dx, dz) || 1;
    for (const o of ships) {
      const t = Math.max(0, Math.min(BEFORE, ((o.x - x) * dx + (o.z - z) * dz) / d));
      room = Math.min(room, Math.hypot(o.x - x - (dx / d) * t, o.z - z - (dz / d) * t));
    }
  }
  return room;
}
/** The first of `ways` over open sea with room before it; failing that, the one with the least land, then the most room. */
export function clearest(ways: readonly number[], land: (m: number) => number, room: (m: number) => number): number {
  const all = ways.map((m) => ({ m, land: land(m), room: room(m) }));
  return (all.find((w) => w.land === 0 && w.room >= ROOM) ?? all.sort((a, b) => a.land - b.land || b.room - a.room)[0]!).m;
}

export function defineWonder(d: WonderFilm): Film {
  saysFilm(d.of);
  return defineFilm({
    id: `wonder-${d.of}`,
    name: () => slotOf(d.of)?.name ?? d.of,
    seconds: d.seconds,
    named: d.named,
    still: d.still,
    sided: false,
    titled: (k) => lighthouseName(k.empire as Empire, wonderLightId(d.of)),
    due(k) {
      const m = wonderMet(k.stage), b = k.voyage.boat;
      if (m?.id !== d.of) return null;
      if (Math.hypot(b.x - m.x, b.z - m.z) > m.reach) {
        // (She turned away before it could begin: it is still to be met.)
        meetWonder(k.stage, null);
        return null;
      }
      const been = performance.now() - m.since, whole = built(m, sightAcross(m.id));
      if (been < SEEN_BY || (!whole && been < BUILT_BY)) return null;
      return quiet(k) ? { x: m.x, z: m.z, heading: headingOf(b.x - m.x, b.z - m.z) } : null;
    },
    her(at, k) {
      // (As far off it as its waters reach, on the side she came from, wherever there is sea.)
      const [fx, fz] = directionOf(at.heading), far = sightOf(sightAcross(d.of), d.of);
      let r = far;
      for (const o of [0, -3, 3, -6, 6, -10, 10, -14]) if (!k.voyage.solid(at.x + fx * (far + o), at.z + fz * (far + o))) { r = far + o; break; }
      return { x: at.x + fx * r, z: at.z + fz * r, heading: (at.heading + 180) % 360 };
    },
    shots(k, at) {
      const [first, ...rest] = d.shots(sightOfWonder(d.of, at, herPlace(k.stage, k.voyage)), herPlace(k.stage, k.voyage));
      // (Its first eye stands where there is no land and no other ship of hers before it: on either side of her, or farther out.)
      const wide = (l: Look, m: number): Look => ({ ...l, eye: [l.eye[0] * m, l.eye[1], l.eye[2]] });
      const eyes = (m: number): (readonly [number, number, number])[] => [first!.from, first!.to].map((l) => pointOf({ ...at, side: 1 }, wide(l, m).eye));
      const land = (m: number): number => eyes(m).filter((e) => k.voyage.solid(e[0], e[2])).length;
      const hers = fleetOf(k.stage).filter((o) => o.id !== k.voyage.craft.ship);
      const m = clearest(SIDES, land, (q) => roomBefore(eyes(q), at, hers)), across = (l: Look): Look => wide(l, m);
      // (One camera: it goes from her side to the wonder and out again, never cut.)
      return [{ ...first!, from: across(first!.from), to: across(first!.to) }, ...rest.map((q, i) => ({ into: GOES[i + 1] ?? 1.7, ...q }))];
    },
    open(k, f, again) {
      if (!again) wonderMet(k.stage)?.mark();
      meetWonder(k.stage, null);
      const play = d.plays(k, sightOfWonder(d.of, f, herPlace(k.stage, k.voyage)));
      const wide = sightAcross(d.of);
      let told = false, going = 0, left = 1;
      setStillThere(1);
      return {
        ready: () => built(f, wide),
        step(t, dt, signals) {
          built(f, wide);
          if (going) {
            left = Math.max(0, left - dt / going);
            setStillThere(left * left * (3 - 2 * left));
          }
          if (t > 0 && !told) {
            told = true;
            momentOf(k.stage, 'wonder');
          }
          play.step(t, dt, signals);
        },
        leave(skipped) {
          going = skipped ? LEAVES.skipped : LEAVES.long;
          if (d.lifts && !again) seaOf(k.stage)?.lookUp?.(d.lifts);
        },
        after: () => left > 0,
        close() {
          play.close();
          setStillThere(1);
        },
        ...(play.evening ? { evening: (t: number) => play.evening!(t) } : {}),
        ...(play.shade ? { shade: (t: number) => play.shade!(t) } : {}),
      };
    },
  });
}

/** The wind over all of it (0 to 1): what stands in it sways. */
export function blow(signals: Signals, gust: number): void {
  const w = (signals as { weather?: WeatherSignal }).weather;
  if (w && !Object.isFrozen(w)) w.gust = Math.max(w.gust, gust);
}
