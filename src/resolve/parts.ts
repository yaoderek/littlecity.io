// (Platform 33) What a joined plan was joined from (./districts.ts): each district's own shape, and each district's
// dressing with the shape it dressed. A district that did not change keeps its plans from join to join, so what a
// reader makes of one can be kept by it, and only a district that is new is read again: the world's plans are read
// after every edit and every district that comes near, and nearly all of them are the same as the time before.
// Kept apart so the rules read it without the resolver.

import { keyX, keyZ, type CellKey } from '@/core/grid';
import type { Fact } from './facts/api';
import type { Actor, DressingPlan, Prop, ShapePlan, Socket, Structure } from './plan';

export interface DressedPart {
  dressing: DressingPlan;
  /** The shape it dressed. */
  shape: ShapePlan;
}

const shapes = new WeakMap<ShapePlan, readonly ShapePlan[]>();
const dressings = new WeakMap<DressingPlan, readonly DressedPart[]>();

export const setShapeParts = (joined: ShapePlan, parts: readonly ShapePlan[]): void => void shapes.set(joined, parts);
export const setDressingParts = (joined: DressingPlan, parts: readonly DressedPart[]): void => void dressings.set(joined, parts);

/** The districts' shapes a plan was joined from, in its order; a plan not joined is its own one part. */
export const shapeParts = (shape: ShapePlan): readonly ShapePlan[] => shapes.get(shape) ?? [shape];

const values = new WeakMap<ShapePlan, (fact: Fact<unknown>) => readonly unknown[]>();
export const setPartValues = (joined: ShapePlan, of: (fact: Fact<unknown>) => readonly unknown[]): void => void values.set(joined, of);
/** A joining fact (./joined.ts) as each district has it, in the plan's order: for who asks after one place, not the whole world's put together. */
export const partValues = <T>(shape: ShapePlan, fact: Fact<T>): readonly T[] => (values.get(shape)?.(fact as Fact<unknown>) as readonly T[] | undefined) ?? [shape.facts.get(fact)];

/** The districts of `next` that are not in `prev` as they are: where the two plans may differ (none taken away is said). */
export function newParts(prev: ShapePlan, next: ShapePlan): readonly ShapePlan[] {
  const had = new Set(shapeParts(prev));
  return shapeParts(next).filter((p) => !had.has(p));
}

/** The districts' dressings a dressing was joined from, in its order; one not joined is one part, read with `shape`. */
export const dressingParts = (dressing: DressingPlan, shape: ShapePlan): readonly DressedPart[] => dressings.get(dressing) ?? [dressedPart(dressing, shape)];

/** The districts' dressings alone, in the dressing's order. */
export const dressingsOf = (dressing: DressingPlan): readonly DressingPlan[] => dressings.get(dressing)?.map((p) => p.dressing) ?? [dressing];

export interface DressingChange {
  /** Districts' dressings that come, each whole as the district was dressed. */
  added: readonly DressingPlan[];
  /** Districts' dressings that go. */
  dropped: readonly DressingPlan[];
}
/**
 * (Platform 14c) What comes and goes from one joined dressing to another (a big map dressed by distance; an edit, whose
 * district alone is dressed anew): a view that shows the one adds and takes away only these. (Platform 33) Of any two:
 * it was kept with each dressing, from the one before it, and one passed over on the way (a newer edit's was there
 * already) had everything gone through again, 20 ms. Null: neither is joined of districts, all may differ.
 */
export function dressingChange(from: DressingPlan, to: DressingPlan): DressingChange | null {
  if (from !== to && !dressings.has(from) && !dressings.has(to)) return null;
  const was = dressingsOf(from), is = dressingsOf(to), before = new Set(was), now = new Set(is);
  return { added: is.filter((d) => !before.has(d)), dropped: was.filter((d) => !now.has(d)) };
}

const pairs = new WeakMap<DressingPlan, DressedPart>();
/** A dressing with the shape it dressed: the same object every time, so what is made of it can be kept by it. */
export function dressedPart(dressing: DressingPlan, shape: ShapePlan): DressedPart {
  const had = pairs.get(dressing);
  if (had && had.shape === shape) return had;
  const p: DressedPart = { dressing, shape };
  pairs.set(dressing, p);
  return p;
}

/** The columns a district's buildings and grounds stand in, ends in (none: an empty box). */
export const partBox = keptBy((shape: ShapePlan): readonly [number, number, number, number] => {
  let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
  const take = (c: CellKey): void => {
    const x = keyX(c), z = keyZ(c);
    if (x < x0) x0 = x;
    if (z < z0) z0 = z;
    if (x > x1) x1 = x;
    if (z > z1) z1 = z;
  };
  shape.kinds.forEach((_kind, c) => take(c));
  shape.structures.forEach((s) => s.cells.forEach(take));
  return [x0, z0, x1, z1];
});

/** `read` of a plan, worked out once and kept for as long as the plan is. */
export function keptBy<P extends object, T>(read: (plan: P) => T): (plan: P) => T {
  const kept = new WeakMap<P, { v: T }>();
  return (plan) => {
    let k = kept.get(plan);
    if (!k) kept.set(plan, (k = { v: read(plan) }));
    return k.v;
  };
}

function byType<T extends { readonly type: string }>(read: (d: DressingPlan) => readonly T[]): (dressing: DressingPlan, type: T['type']) => readonly T[] {
  const kept = keptBy((d: DressingPlan): ReadonlyMap<string, readonly T[]> => {
    const out = new Map<string, T[]>();
    for (const v of read(d)) {
      const l = out.get(v.type);
      if (l) l.push(v);
      else out.set(v.type, [v]);
    }
    return out;
  });
  return (dressing, type) => {
    const parts = dressingsOf(dressing);
    return parts.length === 1 ? kept(parts[0]!).get(type) ?? [] : parts.flatMap((d) => kept(d).get(type) ?? []);
  };
}
/** (Platform 43) A dressing's props, actors or sockets of one type, in its order: a district's are sorted once, and the world's joined list (made again whenever a district comes near or goes) is not asked for. */
export const propsOf = byType<Prop>((d) => d.props), actorsOf = byType<Actor>((d) => d.actors), socketsOf = byType<Socket>((d) => d.sockets);

const byKind = keptBy((part: ShapePlan): ReadonlyMap<Structure['kind'], readonly Structure[]> => {
  const out = new Map<Structure['kind'], Structure[]>();
  part.structures.forEach((s) => {
    const l = out.get(s.kind);
    if (l) l.push(s);
    else out.set(s.kind, [s]);
  });
  return out;
});
/** A plan's structures of one kind, in its order: read of a district once, not of every structure of the world after every edit. */
export const structuresOf = (shape: ShapePlan, kind: Structure['kind']): readonly Structure[] => shapeParts(shape).flatMap((p) => byKind(p).get(kind) ?? []);

const socketsById = keptBy((part: ShapePlan): ReadonlyMap<string, Socket> => {
  const out = new Map<string, Socket>();
  for (const s of part.sockets) if (!out.has(s.id)) out.set(s.id, s);
  return out;
});
/** The first socket of a plan with this id: looked up in each district, whose sockets are read once, not one after another through every socket of the world. */
export function socketOf(shape: ShapePlan, id: string): Socket | undefined {
  for (const p of shapeParts(shape)) {
    const s = socketsById(p).get(id);
    if (s) return s;
  }
  return undefined;
}
