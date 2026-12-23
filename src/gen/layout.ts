// World frames for everything in a town (Stage 0, real; treat as frozen).
//
// One pure answer to "where is this socket / prop / actor", shared by the
// renderer (to place instances), life (to walk to a door or sit on a seat)
// and tests. Resolution order for a socket:
//   1. the frame its structure's generator returned in GenOutput.anchors;
//   2. for a socket owned by a prop: the prop's frame × its part's anchors[name];
//   3. the fallback from its cell and dir (socketFallbackFrame).

import { multiply, type Mat4, type Mat4Like } from '@/core/mat4';
import { dressingParts, shapeParts } from '@/resolve/parts';
import type { Actor, DressingPlan, Prop, ShapePlan, Socket } from '@/resolve/plan';
import type { PartOutput } from './api';
import { anchorFrame, socketFallbackFrame, type Placement } from './frames';

export interface Layout {
  /** World frame of a socket, or null if no rule declared it. */
  socket(id: string): Mat4 | null;
  /** World frame (and line span) of a prop or actor; null for free-roaming actors and broken anchors. */
  item(id: string): Placement | null;
  /** Forgets what was worked out for these sockets and items (their anchors changed); the rest stays as it was. */
  forget(sockets: Iterable<string>, items: Iterable<string>): void;
  /**
   * (Platform 14c) Districts' dressings come and go beside the rest (each with its own sockets, props and actors,
   * none of them another's anchor): what the others' were worked out to stays.
   */
  change(added: readonly DressingPlan[], dropped: readonly DressingPlan[]): void;
  /**
   * (Platform 33) Another town, or the same one edited: as if made afresh for it, with the same anchors. Only the
   * districts that are not in both are read; what was worked out is forgotten (what was rebuilt may have moved any of it).
   */
  again(shape: ShapePlan, dressing: DressingPlan | null): void;
}

export interface LayoutInput {
  shape: ShapePlan;
  dressing: DressingPlan | null;
  /** Socket frames from the generators (every GenOutput.anchors merged). */
  anchors: ReadonlyMap<string, Mat4Like> | Record<string, Mat4Like>;
  /** The part output for a prop, to read the frames of sockets the prop owns. */
  propOutput?(p: Prop, span: number): PartOutput | null;
}

/** Things by name, of several lists that come and go, each entry the last one's to name it. */
class Named<T extends { id: string }> {
  private readonly all = new Map<string, T>();
  /** `same`: two of a name say the same, whichever list they are of. */
  constructor(readonly same: (a: T, b: T) => boolean) {}
  get(id: string): T | undefined {
    return this.all.get(id);
  }
  drop(list: readonly T[]): void {
    for (const x of list) {
      const has = this.all.get(x.id);
      if (has && (has === x || this.same(has, x))) this.all.delete(x.id);
    }
  }
  add(list: readonly T[]): void {
    for (const x of list) this.all.set(x.id, x);
  }
  clear(): void {
    this.all.clear();
  }
}
const sameThing = (a: Prop | Actor, b: Prop | Actor): boolean => a.hash === b.hash && a.id === b.id;
const sameSocket = (a: Socket, b: Socket): boolean => a.cell === b.cell && a.dir === b.dir && a.id === b.id && a.type === b.type && a.owner === b.owner && a.name === b.name;
/** How far on a list is looked through for where it goes on as the other does. */
const LOOK_ON = 24;
/** What is in the one list and not the other, both in their order (what only changed its place may be in both). */
function between<T>(was: readonly T[], next: readonly T[], same: (a: T, b: T) => boolean): { gone: T[]; come: T[] } {
  const gone: T[] = [], come: T[] = [];
  let i = 0, j = 0;
  while (i < was.length && j < next.length) {
    const a = was[i]!, b = next[j]!;
    if (a === b || same(a, b)) {
      i++;
      j++;
      continue;
    }
    let k = 1;
    for (; k <= LOOK_ON; k++) {
      if (j + k < next.length && same(a, next[j + k]!)) {
        while (k-- > 0) come.push(next[j++]!);
        break;
      }
      if (i + k < was.length && same(was[i + k]!, b)) {
        while (k-- > 0) gone.push(was[i++]!);
        break;
      }
    }
    if (k > LOOK_ON) {
      gone.push(was[i++]!);
      come.push(next[j++]!);
    }
  }
  while (i < was.length) gone.push(was[i++]!);
  while (j < next.length) come.push(next[j++]!);
  return { gone, come };
}
/**
 * The lists of `next` in place of those of `was`: only what is not in both is touched. A district edited is another
 * list of nearly the same things, each made again: of two that take each other's place only what differs is taken out
 * and put in (all of a crowded one's was, by name, 4 to 9 ms after every edit and again with its dressing).
 */
function follow<P, T extends { id: string }>(was: ReadonlySet<P>, next: ReadonlySet<P>, into: Named<T>, ...of: ((p: P) => readonly T[])[]): void {
  const old = [...was].filter((p) => !next.has(p)), now = [...next].filter((p) => !was.has(p));
  const gone = old.flatMap((p) => of.map((f) => f(p))), come = now.flatMap((p) => of.map((f) => f(p)));
  if (old.length === was.size) into.clear();
  else {
    if (gone.length === come.length) gone.forEach((list, k) => ({ gone: gone[k], come: come[k] } = between(list, come[k]!, into.same)));
    for (const list of gone) into.drop(list);
  }
  for (const list of come) into.add(list);
}

export function createLayout(input: LayoutInput): Layout {
  const anchorOf =
    input.anchors instanceof Map
      ? (id: string): Mat4Like | undefined => (input.anchors as ReadonlyMap<string, Mat4Like>).get(id)
      : (id: string): Mat4Like | undefined => (input.anchors as Record<string, Mat4Like>)[id];

  // (The dressing's sockets before the shape's own, should both name one.)
  const own = new Named<Socket>(sameSocket), dressed = new Named<Socket>(sameSocket);
  const items = new Named<Prop | Actor>(sameThing), props = new Named<Prop>(sameThing);
  let shapes: ReadonlySet<ShapePlan> = new Set(), dressings: ReadonlySet<DressingPlan> = new Set();
  const dress = (next: ReadonlySet<DressingPlan>): void => {
    follow(dressings, next, dressed, (d) => d.sockets);
    follow(dressings, next, props, (d) => d.props);
    follow(dressings, next, items, (d) => d.props, (d) => d.actors);
    dressings = next;
  };
  const read = (shape: ShapePlan, dressing: DressingPlan | null): void => {
    const next = new Set(shapeParts(shape));
    follow(shapes, next, own, (s) => s.sockets);
    shapes = next;
    dress(new Set(dressing ? dressingParts(dressing, shape).map((p) => p.dressing) : []));
  };
  read(input.shape, input.dressing);

  const socketCache = new Map<string, Mat4 | null>();
  const itemCache = new Map<string, Placement | null>();
  /** Those being worked out now (a socket on a prop at that socket: neither has a place). */
  const socketsOn = new Set<string>(), itemsOn = new Set<string>();

  const socket = (id: string): Mat4 | null => {
    const hit = socketCache.get(id);
    if (hit !== undefined) return hit;
    const s = dressed.get(id) ?? own.get(id);
    let result: Mat4 | null = null;
    if (s && !socketsOn.has(id)) {
      socketsOn.add(id);
      const fromGenerator = anchorOf(id);
      if (fromGenerator) {
        result = Array.from(fromGenerator);
      } else {
        const owner = s.owner !== undefined ? props.get(s.owner) : undefined;
        if (owner) {
          const placed = item(owner.id);
          const local = placed ? input.propOutput?.(owner, placed.span)?.anchors?.[s.name ?? s.type] : undefined;
          if (placed && local) result = multiply(placed.frame, local);
        }
        result ??= socketFallbackFrame(s);
      }
      socketsOn.delete(id);
    }
    socketCache.set(id, result);
    return result;
  };

  const item = (id: string): Placement | null => {
    const hit = itemCache.get(id);
    if (hit !== undefined) return hit;
    const it = items.get(id);
    let result: Placement | null = null;
    if (it && it.at && !itemsOn.has(id)) {
      itemsOn.add(id);
      result = anchorFrame(it.at, socket);
      itemsOn.delete(id);
    }
    itemCache.set(id, result);
    return result;
  };

  const forget = (socketIds: Iterable<string>, itemIds: Iterable<string>): void => {
    for (const id of socketIds) socketCache.delete(id);
    for (const id of itemIds) itemCache.delete(id);
  };

  const change = (added: readonly DressingPlan[], dropped: readonly DressingPlan[]): void => {
    const next = new Set(dressings);
    for (const d of dropped) next.delete(d);
    for (const d of added) next.add(d);
    dress(next);
    for (const d of [...dropped, ...added]) {
      forget(
        d.sockets.map((s) => s.id),
        [...d.props, ...d.actors].map((it) => it.id),
      );
    }
  };

  const again = (shape: ShapePlan, dressing: DressingPlan | null): void => {
    read(shape, dressing);
    socketCache.clear();
    itemCache.clear();
  };

  return { socket, item, forget, change, again };
}
