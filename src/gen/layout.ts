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
  get(id: string): T | undefined {
    return this.all.get(id);
  }
  drop(list: readonly T[]): void {
    for (const x of list) if (this.all.get(x.id) === x) this.all.delete(x.id);
  }
  add(list: readonly T[]): void {
    for (const x of list) this.all.set(x.id, x);
  }
  clear(): void {
    this.all.clear();
  }
}
/** The lists of `next` in place of those of `was`: only what is not in both is touched. */
function follow<P, T extends { id: string }>(was: ReadonlySet<P>, next: ReadonlySet<P>, into: Named<T>, of: (p: P) => readonly T[]): void {
  let same = 0;
  for (const p of was) if (next.has(p)) same++;
  if (same === 0) into.clear();
  else for (const p of was) if (!next.has(p)) into.drop(of(p));
  for (const p of next) if (same === 0 || !was.has(p)) into.add(of(p));
}

export function createLayout(input: LayoutInput): Layout {
  const anchorOf =
    input.anchors instanceof Map
      ? (id: string): Mat4Like | undefined => (input.anchors as ReadonlyMap<string, Mat4Like>).get(id)
      : (id: string): Mat4Like | undefined => (input.anchors as Record<string, Mat4Like>)[id];

  // (The dressing's sockets before the shape's own, should both name one.)
  const own = new Named<Socket>(), dressed = new Named<Socket>();
  const items = new Named<Prop | Actor>(), props = new Named<Prop>();
  let shapes: ReadonlySet<ShapePlan> = new Set(), dressings: ReadonlySet<DressingPlan> = new Set();
  const dress = (next: ReadonlySet<DressingPlan>): void => {
    follow(dressings, next, dressed, (d) => d.sockets);
    follow(dressings, next, props, (d) => d.props);
    follow(dressings, next, items, (d) => [...d.props, ...d.actors]);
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
