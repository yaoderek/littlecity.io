// A town hailed from the sea (Neighbours 03). Owner: Neighbours.
//
// Sailing up to a survivor town, her pier wears "Talk to <name>": E rings the ship's bell, her name stands over
// the town (as a lighthouse found is named), her banner runs up (./towns.system.ts, once she is met), and she
// says over her pier, one line at a time, what the neighbours' rules give her to say (`hailWords`). A town is
// hailed once. (Slice 03: her want, a load taken on at Home's pier and given at hers, and the bringing in
// alongside a pier, are cut.)
//
// The sea's acts (src/life/lights/sea/acts/{hail,join}.act.ts) read the towns from here: ./start.ts
// hands them in (`useTownsAtSea`) and plays the lines (`tickHail`). With none handed in (the Free build, a
// test that makes none), no town is offered.

import { CELL_H, key, SEA_Y } from '@/core/grid';
import type { World } from '@/core/world';
import type { Empire } from '@/empire/lights-api';
import { neighboursOf } from '@/empire/lights/neighbours/rules';
import { contentOf } from '@/empire/lights/shared/content';
import hailLight from './hail-light/hail-light.rules';
import deeds, { FIGHTS } from './ports/deeds.rules';
import hailLightLines from './hail-light/hail-light.lines';
import { num, t } from '@/i18n';
import type { WorldTown } from '@/world/big/towns';
import { directionOf } from '@/empire/voyage/sailing';
import { fromHer, type ActTarget, type ActWorld } from '../sea/acts/act';
import { sayAtSea } from '../sea/show';
import voices from './voices/voices.lines';

/** Columns from her within which a town's acts are offered (her pier lies across her berth). */
export const TOWN_REACH = 10;
/** Seconds each of her lines is held, at least (and a little more for a long one). */
const LINE_LIFE = 3.4;

/** A place and way for her to lie (columns, degrees). */
export interface Pose {
  x: number;
  z: number;
  heading: number;
}

/** A place to stand (world units: x, the foot's y, z). */
export interface Spot {
  x: number;
  y: number;
  z: number;
}

/** A town's pier as her people walk it: its head beside her berth, then up it toward the town, a column at a time. */
export interface TownPier {
  /** The pier's head: the dock or shore column nearest her berth. */
  head: Spot;
  /** Up the pier from its head (its first is a column past the head), toward the town's middle. */
  up: Spot[];
}

export interface TownsAtSea {
  empire: Empire;
  towns: readonly WorldTown[];
  piers: ReadonlyMap<string, TownPier>;
  /** The ground a figure stands on at a column (world units), or null: water. */
  stand(x: number, z: number): number | null;
  /** The ship's bell (silent in tests). */
  bell(): void;
  /** (Sea 54) The traders lying at her ports now, home's among them, and opening one's stall (its port). Left out: none. */
  traders?(): readonly { port: string; x: number; z: number; heading: number }[];
  stall?(port: string): void;
}

let inUse: TownsAtSea | null = null;
/** The towns in sight, nearest to Home first (./start.ts keeps them): the logbook's stop is the first one's with something to do (./town-step.ts). */
let sighted: readonly string[] = [];
/** Her lines waiting to be said, in order, and the seconds until the next. */
let queue: { text: string; x: number; y: number; z: number; ui: string }[] = [];
let wait = 0;
/** The towns at sea now (./start.ts; null: none). Handing in null forgets the lines. */
export function useTownsAtSea(s: TownsAtSea | null): void {
  inUse = s;
  rings.clear();
  sighted = [];
  queue = [];
  wait = 0;
}

export function townsAtSea(): TownsAtSea | null {
  return inUse;
}

/** (./start.ts) The towns in sight now, nearest to Home first (one id, or none: null). */
export function noteSighted(ids: string | readonly string[] | null): void {
  sighted = ids === null ? [] : typeof ids === 'string' ? [ids] : [...ids];
}

/** The towns in sight, nearest to Home first. */
export function townsSighted(): WorldTown[] {
  return sighted.map((id) => inUse?.towns.find((q) => q.id === id)).filter((q): q is WorldTown => !!q);
}

/** The nearest town to Home in sight, with the rules' word on her, or null. */
export function townInSight(): { town: WorldTown; empire: Empire } | null {
  const tw = townsSighted()[0];
  return tw && inUse ? { town: tw, empire: inUse.empire } : null;
}

/** One of the things it says when first talked to, its name to it, filled in: the gold. */
export function hailLine(w: { key: string; town: string; gold?: number }): string {
  return voices.line('voices.says', { town: w.town, line: t(w.key, { gold: w.gold !== undefined ? num(w.gold) : '' }) });
}

/** The columns of a town's pier from its berth: the nearest dock (or dry shore) to her berth, and on up toward her middle. */
export function pierOf(tw: WorldTown, world: World, height: ArrayLike<number>, size: number): TownPier | null {
  const ground = groundAt(world, height, size);
  const bx = tw.berth.x + 0.5, bz = tw.berth.z + 0.5;
  let head: { x: number; z: number; y: number; d: number } | null = null;
  for (let dz = -6; dz <= 6; dz++)
    for (let dx = -6; dx <= 6; dx++) {
      const x = tw.berth.x + dx, z = tw.berth.z + dz;
      const y = ground(x, z);
      if (y === null) continue;
      const d = Math.hypot(x + 0.5 - bx, z + 0.5 - bz);
      if (!head || d < head.d) head = { x, z, y, d };
    }
  if (!head) return null;
  return { head: { x: head.x + 0.5, y: head.y, z: head.z + 0.5 }, up: upFrom(head, tw, ground, size) };
}

/** Up a pier from its head (a column), five columns at most: each step the next free column (of the eight round) nearer `toward`, never back. */
export function upFrom(head: { x: number; z: number }, toward: { x: number; z: number }, ground: (x: number, z: number) => number | null, size: number): Spot[] {
  const up: Spot[] = [];
  const been = new Set<number>([head.x + head.z * size]);
  let at = { x: head.x, z: head.z };
  for (let i = 0; i < 5; i++) {
    let best: { x: number; z: number; y: number; d: number } | null = null;
    const here = Math.hypot(at.x + 0.5 - toward.x, at.z + 0.5 - toward.z);
    for (let dz = -1; dz <= 1; dz++)
      for (let dx = -1; dx <= 1; dx++) {
        const x = at.x + dx, z = at.z + dz;
        if ((!dx && !dz) || been.has(x + z * size)) continue;
        const y = ground(x, z);
        if (y === null) continue;
        const d = Math.hypot(x + 0.5 - toward.x, z + 0.5 - toward.z);
        if (d < here - 0.3 && (!best || d < best.d)) best = { x, z, y, d };
      }
    if (!best) break;
    been.add(best.x + best.z * size);
    up.push({ x: best.x + 0.5, y: best.y, z: best.z + 0.5 });
    at = best;
  }
  return up;
}

/** Where a figure stands at a column: on a dock over the water, or on dry ground clear of any piece; null: water or built over. */
export function groundAt(world: World, height: ArrayLike<number>, size: number): (x: number, z: number) => number | null {
  return (x, z) => {
    if (x < 0 || z < 0 || x >= size || z >= size) return null;
    const h = height[x + z * size] ?? 0;
    if (h === 0) return world.blocks.has(key(x, 0, z)) && !world.blocks.has(key(x, 1, z)) ? CELL_H : null;
    return world.blocks.has(key(x, h, z)) ? null : h * CELL_H;
  };
}

// ── what the acts are offered on ──

const seenAt = (w: ActWorld, tw: WorldTown): boolean => w.mist(tw.berth.x, tw.berth.z) > 0 || w.mist(Math.round(tw.x), Math.round(tw.z)) > 0;

const townTarget = (tw: WorldTown): ActTarget => ({ id: tw.id, ...ringOf(tw), reach: TOWN_REACH });

/**
 * (2026-12-29, Derek: "when you talk to them that should be basically the same thing as the interaction, the interaction spot is kind of
 * hard to find") A port's one thing to do, not done yet, is what E is for at her pier, in the place of "Talk to": reached from
 * anywhere between it and the water the thing is seen from. Null: none, done, a ship of it out, or she is cross.
 */
export function deedTarget(w: ActWorld, tw: WorldTown): ActTarget | null {
  const d = contentOf(w.empire, deeds), n = neighboursOf(w.empire);
  if (!tw.deed || !d?.pays(tw.id) || !seenAt(w, tw) || n.grudge(tw.id) || d.run(tw.id)?.aboard || (FIGHTS[tw.id] && d.round(tw.id)?.ship)) return null;
  const at = ringOf(tw);
  return { ...at, id: `deed:${tw.id}`, reach: Math.max(TOWN_REACH, Math.hypot(tw.deed.x - at.x, tw.deed.z - at.z) + 5) };
}

/** (Sea 21) Each town's ring, found once while these towns are at sea. */
const rings = new Map<string, { x: number; z: number; r: number }>();

/**
 * (Sea 21) Where a town's ring lies: on the water by her pier, never over land or the pier. The nearest middle to her
 * berth whose whole ring is water, as wide as fits (2 columns down to 1.2), with a little water past its line; none within four columns: at her berth.
 */
export function ringOf(tw: WorldTown): { x: number; z: number; r: number } {
  const had = rings.get(tw.id);
  if (had) return had;
  const bx = tw.berth.x + 0.5, bz = tw.berth.z + 0.5;
  const wet = (x: number, z: number): boolean => !inUse || inUse.stand(x, z) === null;
  const clear = (x: number, z: number, r: number): boolean => {
    if (!wet(x, z)) return false;
    for (let k = 0; k < 24; k++) {
      const a = (k / 24) * Math.PI * 2;
      const m = r + 0.3;
      if (!wet(x + Math.cos(a) * m, z + Math.sin(a) * m) || !wet(x + Math.cos(a) * r * 0.5, z + Math.sin(a) * r * 0.5)) return false;
    }
    return true;
  };
  let at = { x: bx, z: bz, r: 2 };
  find: for (const r of [2, 1.6, 1.2])
    for (let d = 0; d <= 4; d += 0.5)
      for (let k = 0, n = d === 0 ? 1 : Math.ceil(d * 8); k < n; k++) {
        const a = (k / n) * Math.PI * 2, x = bx + Math.cos(a) * d, z = bz + Math.sin(a) * d;
        if (clear(x, z, r)) {
          at = { x, z, r };
          break find;
        }
      }
  rings.set(tw.id, at);
  return at;
}

/** Every town in sight: hailed at her berth. */
export function hailTargets(w: ActWorld): ActTarget[] {
  const n = neighboursOf(w.empire);
  // (05) A friendly town that may be asked to join wears the join instead (../sea/acts/join.act.ts).
  const asked = (id: string): boolean => n.hailed(id) && (n.joinWhy(id) === null || n.joinWhy(id) === 'gold');
  // (10) Nor one she has fired on: it is sorry it wants to hear (../sea/acts/sorry.act.ts).
  // A town joined is yours, and a town hailed has said her piece: nothing more is asked of her at her pier.
  return (inUse?.towns ?? []).filter((tw) => seenAt(w, tw) && !deedTarget(w, tw) && !n.hailed(tw.id) && !n.grudge(tw.id) && !asked(tw.id) && n.joinWhy(tw.id) !== 'joined').map(townTarget);
}

/** A town's act is in reach of her now (the net is not offered then). */
export function townActNear(w: ActWorld): boolean {
  const b = w.voyage.boat;
  const near = (ts: ActTarget[]): boolean => ts.some((q) => fromHer(b, q.x, q.z) <= q.reach);
  return near((inUse?.towns ?? []).filter((tw) => seenAt(w, tw)).map(townTarget));
}

// ── what doing them shows ──

/** Her lines over her pier, one at a time from now (any not yet said are dropped). */
function sayOverPier(tw: WorldTown, lines: readonly string[], after: number): void {
  const p = inUse?.piers.get(tw.id);
  const at = p ? (p.up[1] ?? p.up[0] ?? p.head) : { x: tw.berth.x + 0.5, y: SEA_Y, z: tw.berth.z + 0.5 };
  queue = lines.map((text) => ({ text, x: at.x, y: at.y + 1.5, z: at.z, ui: 'town-says' }));
  wait = after;
}

/** (03b) Degrees either side of her bow the helm's view holds a large name whole (its eye stands behind her). */
const NAME_VIEW = 20;

/**
 * Where her name stands when she is first hailed (03b): over her middle (her pole, on her tallest roof near it) if
 * that lies within NAME_VIEW of the boat's bow, else the first place on the way from it toward her pier's top that
 * does (her roofs nearest the view's middle); none in view: the one nearest it.
 */
export function nameAt(tw: WorldTown, her: Pose): { x: number; z: number } {
  const p = inUse?.piers.get(tw.id);
  const edge = p ? (p.up[p.up.length - 1] ?? p.head) : { x: tw.berth.x + 0.5, z: tw.berth.z + 0.5 };
  const [fx, fz] = directionOf(her.heading);
  const off = (q: { x: number; z: number }): number => {
    const dx = q.x - her.x, dz = q.z - her.z, d = Math.hypot(dx, dz) || 1;
    return (Math.acos(Math.max(-1, Math.min(1, (dx * fx + dz * fz) / d))) * 180) / Math.PI;
  };
  let best: { x: number; z: number; a: number } | null = null;
  for (const k of [0, 0.2, 0.4, 0.6, 0.8]) {
    const q = { x: tw.banner.x + (edge.x - tw.banner.x) * k, z: tw.banner.z + (edge.z - tw.banner.z) * k };
    const a = off(q);
    if (a <= NAME_VIEW) return q;
    if (!best || a < best.a) best = { ...q, a };
  }
  return { x: best!.x, z: best!.z };
}

/** E on "Talk to <name>": the bell, her name and her lines. */
export function hailTown(w: ActWorld, id: string): boolean {
  const tw = inUse?.towns.find((q) => q.id === id);
  if (!tw) return false;
  const n = neighboursOf(w.empire);
  const first = !n.hailed(id);
  n.hail(id);
  const words = n.hailWords(id).map(hailLine);
  // (Sea 33) Hailed and not wary of her, her shore is lit for her at once: said last, plainly (./hail-light).
  if (contentOf(w.empire, hailLight)?.light(id)) words.push(hailLightLines.line('hail-light.lit', { town: tw.name }));
  if (first) {
    inUse!.bell();
    // (Her name over her roofs, at the height of her pole's foot: the banner is run up above it. Over the pole's top
    // it met the top of the screen at the helm's eye and was held down across the banner. 03b: over the roofs of
    // hers that lie in the helm's view, not at its edge.)
    const at = nameAt(tw, w.voyage.boat);
    sayAtSea({ ui: 'town-name', text: tw.name, x: at.x, y: Math.max(tw.banner.y + 0.2, SEA_Y + 2), z: at.z, life: 4, name: true });
    sayOverPier(tw, words, 1.4);
  } else sayOverPier(tw, words.slice(0, 1), 0);
  return true;
}

/** Plays her lines (./start.ts calls it each frame). */
export function tickHail(dt: number): void {
  if (!queue.length) return;
  wait -= dt;
  if (wait > 0) return;
  const l = queue.shift()!;
  const life = LINE_LIFE + Math.min(2.5, l.text.length * 0.03);
  sayAtSea({ ui: l.ui, text: l.text, x: l.x, y: l.y, z: l.z, life });
  wait = life + 0.25;
}
