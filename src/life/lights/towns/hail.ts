// A town hailed from the sea (Neighbours 03). Owner: Neighbours.
//
// Sailing up to a survivor town, her pier wears "Hail <name>": E rings the ship's bell, her name stands over
// the town (as a lighthouse found is named), her banner runs up (./towns.system.ts, once she is met), and she
// says over her pier, one line at a time, what the neighbours' rules give her to say (`hailWords`). Hailed
// again she says her want again. The boat takes a load on at Home's pier ("Take on 10 apples", the good the
// nearest town's open want asks) and gives it to her at hers; the carrying is drawn by ./hail.show.ts.
//
// (Neighbours 03b, Sea 21) Before the crates move she is brought in alongside the pier: the voyage's one way
// alongside (src/empire/voyage/alongside.ts, `comeAlongside`) brings her round to its open side over the water and
// lays her a hand's width off it (`bringingIn`; ./hail.show.ts waits for it). The crates then go over the pier's
// edge, never across open water.
//
// The sea's acts (src/life/lights/sea/acts/{hail,take-on,give}.act.ts) read the towns from here: ./start.ts
// hands them in (`useTownsAtSea`) and plays the lines (`tickHail`). With none handed in (the Free build, a
// test that makes none), no town is offered.

import { CELL_H, key, SEA_Y } from '@/core/grid';
import type { World } from '@/core/world';
import type { Empire, Good } from '@/empire/lights-api';
import { neighboursOf } from '@/empire/lights/neighbours/rules';
import { contentOf } from '@/empire/lights/shared/content';
import mole from '../lighthouses/mole/mole.rules';
import { num, t } from '@/i18n';
import type { WorldTown } from '@/world/big/towns';
import type { Voyage } from '@/empire/voyage/voyage';
import { directionOf } from '@/empire/voyage/sailing';
import { fromHer, type ActTarget, type ActWorld } from '../sea/acts/act';
import { sayAtSea } from '../sea/show';

/** A load carried for a town, as the word counts it: "Take on 10 apples". */
export const LOAD = 10;
/** Columns from her within which a town's acts are offered (her pier lies across her berth). */
export const TOWN_REACH = 6;
/** Seconds each of her lines is held, at least (and a little more for a long one). */
const LINE_LIFE = 3.4;
/** (03b) Water between her side and the pier lying alongside (columns): a hand's width (the voyage's, Sea 21). */
export { HAND } from '@/empire/voyage/alongside';

/** A place and way for her to lie (columns, degrees). */
export interface Pose {
  x: number;
  z: number;
  heading: number;
}

/** (Sea 21) The voyage asked to bring her alongside (its `coming` says she is still on her way). */
let bringing: Pick<Voyage, 'coming'> | null = null;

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
  /** (03b) Home's middle (its fire): Home's pier is walked up toward it. Left out: no carriers at Home. */
  home?: { x: number; z: number };
}

let inUse: TownsAtSea | null = null;
/** The nearest town to Home in sight (./start.ts keeps it): the logbook's stop is hers. */
let sighted: string | null = null;
/** Her lines waiting to be said, in order, and the seconds until the next. */
let queue: { text: string; x: number; y: number; z: number; ui: string }[] = [];
let wait = 0;
/** Carrying asked of the show (./hail.show.ts takes them in order). */
const carries: Carry[] = [];

export type Carry = { kind: 'aboard'; good: Good } | { kind: 'ashore'; town: string; good: Good; met: boolean };

/** The towns at sea now (./start.ts; null: none). Handing in null forgets the lines and the carrying asked. */
export function useTownsAtSea(s: TownsAtSea | null): void {
  inUse = s;
  rings.clear();
  sighted = null;
  bringing = null;
  queue = [];
  wait = 0;
  carries.length = 0;
}

export function townsAtSea(): TownsAtSea | null {
  return inUse;
}

/** (./start.ts) The nearest town to Home that is in sight now, or null. */
export function noteSighted(id: string | null): void {
  sighted = id;
}

/** The nearest town to Home in sight, with the rules' word on her (the logbook's stop), or null. */
export function townInSight(): { town: WorldTown; empire: Empire } | null {
  const tw = sighted ? inUse?.towns.find((q) => q.id === sighted) : undefined;
  return tw && inUse ? { town: tw, empire: inUse.empire } : null;
}

/** The carrying asked since last taken (./hail.show.ts). */
export function takeCarries(): Carry[] {
  return carries.splice(0);
}

/** A good's name, as the shared words name it ("apples", "bread" for loaves). */
export function goodName(g: Good): string {
  return t(g === 'loaves' ? 'bread' : g);
}

/** One of her hail's lines, filled in: her name, the good's name, the gold. */
export function hailLine(w: { key: string; town: string; good?: Good; gold?: number }): string {
  return t(w.key, { town: w.town, good: w.good ? goodName(w.good) : '', gold: w.gold !== undefined ? num(w.gold) : '' });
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

/** Home's berth, where she lies at her own pier (the full voyage has it; a test's may not). */
function homeBerth(w: ActWorld): { x: number; z: number } | null {
  return (w.voyage as Partial<Pick<Voyage, 'berth'>>).berth ?? null;
}

const seenAt = (w: ActWorld, tw: WorldTown): boolean => w.mist(tw.berth.x, tw.berth.z) > 0 || w.mist(Math.round(tw.x), Math.round(tw.z)) > 0;

const townTarget = (tw: WorldTown): ActTarget => ({ id: tw.id, ...ringOf(tw), reach: TOWN_REACH });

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
  // The Mole town given her want waits only for her light: its relight is the word there, not "what she needs".
  const held = contentOf(w.empire, mole)?.town();
  const waits = (id: string): boolean => n.joinWhy(id) === 'lighthouse' && held?.id === id && held.met;
  // A town joined is yours: nothing more is asked of her at her pier.
  return (inUse?.towns ?? []).filter((tw) => seenAt(w, tw) && !asked(tw.id) && !waits(tw.id) && n.joinWhy(tw.id) !== 'joined').map(townTarget);
}

/** A town whose want asks for what is in the hold: given at her berth. */
export function giveTargets(w: ActWorld): ActTarget[] {
  const n = neighboursOf(w.empire);
  const hold = n.hold;
  if (hold === null) return [];
  return (inUse?.towns ?? []).filter((tw) => n.hailed(tw.id) && n.joinWhy(tw.id) !== 'joined' && n.wantOf(tw.id)?.good === hold && seenAt(w, tw)).map(townTarget);
}

/** The good the nearest hailed town's open want asks (nearest her), and that town; null: none. */
export function wantedNow(w: ActWorld): { town: WorldTown; good: Good } | null {
  const n = neighboursOf(w.empire);
  const b = w.voyage.boat;
  let best: { town: WorldTown; good: Good; d: number } | null = null;
  for (const tw of inUse?.towns ?? []) {
    const want = n.hailed(tw.id) && n.joinWhy(tw.id) !== 'joined' ? n.wantOf(tw.id) : null;
    if (!want) continue;
    const d = Math.hypot(tw.berth.x - b.x, tw.berth.z - b.z);
    if (!best || d < best.d) best = { town: tw, good: want.good, d };
  }
  return best ? { town: best.town, good: best.good } : null;
}

/** The id the take-on act is offered on: Home's pier. */
export const HOME_PIER = 'home-pier';

/** Home's pier, while the hold is empty and the good a town wants is in stock. */
export function takeOnTargets(w: ActWorld): ActTarget[] {
  const at = homeBerth(w);
  if (!at || !inUse) return [];
  const want = wantedNow(w);
  if (!want || neighboursOf(w.empire).hold !== null || w.empire.stock(want.good) <= 0) return [];
  // (03b: as far as a town's pier: "Sail there" home stops her four columns off her berth.)
  return [{ id: HOME_PIER, x: at.x, z: at.z, reach: TOWN_REACH, r: 1.8 }];
}

/** A town's act is in reach of her now (the net is not offered then). */
export function townActNear(w: ActWorld): boolean {
  const b = w.voyage.boat;
  const near = (ts: ActTarget[]): boolean => ts.some((q) => fromHer(b, q.x, q.z) <= q.reach);
  return near(takeOnTargets(w)) || near((inUse?.towns ?? []).filter((tw) => seenAt(w, tw)).map(townTarget));
}

// ── alongside (03b; Sea 21: the voyage's one way in) ──

/** The voyage's own pieces an act's world may carry (the full voyage has them; a test's may not). */
type Full = Partial<Pick<Voyage, 'comeAlongside' | 'pierAt' | 'coming'>>;

/** Bring her in alongside the pier whose column is `head`; false: no pier, or no place by it she can reach (she lies where she is). */
function bringIn(w: ActWorld, head: { x: number; z: number } | null): boolean {
  const v = w.voyage as ActWorld['voyage'] & Full;
  if (!head || typeof v.comeAlongside !== 'function' || typeof v.pierAt !== 'function') return false;
  if (!v.comeAlongside(v.pierAt(head.x, head.z))) return false;
  bringing = v as Pick<Voyage, 'coming'>;
  return true;
}

/** (05) Bring her in alongside a town's pier, as a hail does; false: no pier, or no place fits. */
export function bringAlongside(w: ActWorld, id: string): boolean {
  return bringIn(w, inUse?.piers.get(id)?.head ?? null);
}

/** She is being brought in alongside now (./hail.show.ts waits before the crates move). */
export function bringingIn(): boolean {
  if (bringing && !bringing.coming) bringing = null;
  return bringing !== null;
}

/** Home's pier's head: the standing column nearest her berth (world units, a column's middle), or null. */
export function headNear(berth: { x: number; z: number } | null): { x: number; z: number } | null {
  if (!berth || !inUse) return null;
  let best: { x: number; z: number; d: number } | null = null;
  for (let dz = -3; dz <= 3; dz++)
    for (let dx = -3; dx <= 3; dx++) {
      const x = Math.floor(berth.x) + dx + 0.5, z = Math.floor(berth.z) + dz + 0.5;
      if (inUse.stand(x, z) === null) continue;
      const d = Math.hypot(x - berth.x, z - berth.z);
      if (!best || d < best.d) best = { x, z, d };
    }
  return best ? { x: best.x, z: best.z } : null;
}

/** (03b) Home's pier as her carriers walk it: its head beside her berth, then up toward Home's middle; null: none. */
export function homePierAt(berth: { x: number; z: number } | null): TownPier | null {
  const head = headNear(berth);
  const s = inUse;
  if (!head || !s?.home) return null;
  const y = s.stand(head.x, head.z)!;
  const col = { x: Math.floor(head.x), z: Math.floor(head.z) };
  // (Columns, as `upFrom` walks them; no world's edge to keep off here but the walk's own five steps.)
  const up = upFrom(col, s.home, (x, z) => s.stand(x + 0.5, z + 0.5), 1 << 16);
  return { head: { x: head.x, y, z: head.z }, up };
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

/** E on "Hail <name>": the bell and her name the first time, and her lines; hailed again, her want again. */
export function hailTown(w: ActWorld, id: string): boolean {
  const tw = inUse?.towns.find((q) => q.id === id);
  if (!tw) return false;
  const n = neighboursOf(w.empire);
  const first = !n.hailed(id);
  n.hail(id);
  const words = n.hailWords(id).map(hailLine);
  if (first) {
    inUse!.bell();
    // (Her name over her roofs, at the height of her pole's foot: the banner is run up above it. Over the pole's top
    // it met the top of the screen at the helm's eye and was held down across the banner. 03b: over the roofs of
    // hers that lie in the helm's view, not at its edge.)
    const at = nameAt(tw, w.voyage.boat);
    sayAtSea({ ui: 'town-name', text: tw.name, x: at.x, y: Math.max(tw.banner.y + 0.2, SEA_Y + 2), z: at.z, life: 4, name: true });
    sayOverPier(tw, words, 1.4);
  } else {
    const want = n.wantOf(id);
    sayOverPier(tw, want ? [hailLine({ key: want.lines.asks, town: tw.name, good: want.good })] : words.slice(0, 1), 0);
  }
  return true;
}

/** E on "Take on 10 apples" at Home's pier: one load into the hold, and two of the town's people carry it down. */
export function takeOn(w: ActWorld): boolean {
  const want = wantedNow(w);
  if (!want || neighboursOf(w.empire).takeOn(want.good) !== null) return false;
  bringIn(w, headNear(homeBerth(w)));
  carries.push({ kind: 'aboard', good: want.good });
  return true;
}

/** E on "Give Haverstock her apples" at her pier: the load landed toward her want; her people carry it up, and she thanks you if it is met. */
export function giveTown(w: ActWorld, id: string): boolean {
  const tw = inUse?.towns.find((q) => q.id === id);
  const n = neighboursOf(w.empire);
  const want = n.wantOf(id);
  const good = n.hold;
  if (!tw || !want || good === null) return false;
  const before = n.wantsMet(id).length;
  if (n.give(id) !== null) return false;
  const met = n.wantsMet(id).length > before;
  bringIn(w, inUse?.piers.get(id)?.head ?? null);
  carries.push({ kind: 'ashore', town: id, good, met });
  if (met) sayOverPier(tw, [hailLine({ key: want.lines.thanks, town: tw.name })], 2.4);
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
