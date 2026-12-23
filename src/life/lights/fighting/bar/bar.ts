// The one health bar (Fighting 24; Derek, 2026-12-22: "Move health bars to the middle like most games normally are").
// What it shows, worked out here with no page (drawn by ./bar.show.ts).
//
// Whoever draws a foe gives the bar a source (`addFoeBar`): what it is now, or null. Two kinds:
//   ships    a patrol, a pair, one ship, a serpent: the bar is ONE ship's hull (its name over it), with a small pip a
//            ship under it when there are more than one, dark when sunk. Which ship: her fleet's marked target (T) if it
//            is one of them; else the one under her aim; else the one she last hit; else it stays; else the nearest.
//   parts    the kraken: one bar in segments, drained in order, the last its head; `last` once only that is left: the
//            bar fills again, once, for it.
// Two foes at once: the one with the marked target has the bar, else the nearer (it must be STAY columns nearer to
// take it, so it never flickers between two); the other is a thin one under it. No third.

import type { LifeStage } from '@/life/api';

/** One ship of a foe. */
export interface BarShip {
  /** Its foe id (src/empire/lights/fighting/foes.ts). */
  id: string;
  name: string;
  x: number;
  z: number;
  left: number;
  of: number;
  sunk: boolean;
  /** Limping home, mending: never picked for being near. */
  away?: boolean;
  /** (Fighting 27) A part of it worth breaking (a Harpooner's winch): a small segment beside its hull. */
  part?: BarPart;
}

/** One segment of a foe in parts. */
export interface BarPart {
  id: string;
  left: number;
  of: number;
  /** Severed: its segment breaks off. */
  gone: boolean;
}

export interface BarFoe {
  /** The owner's name (`kraken`, `grey-navy`). */
  id: string;
  ships?: readonly BarShip[];
  /** (In parts) its name, where it lies, its segments in the order they drain. */
  name?: string;
  x?: number;
  z?: number;
  parts?: readonly BarPart[];
  /** (In parts) Only its last part is left: the bar is that part's, filled again. */
  last?: { name: string; left: number; of: number } | null;
  /** (In parts) Its foes' ids begin so. */
  prefix?: string;
  /** Something she may do about it now (the kraken spear): shown by her own bar. */
  act?: { key: string; word: string; run: () => void } | null;
}

/** What a bar shows. */
export interface BarView {
  /** Another key is another bar: nothing eases from one to the other. */
  key: string;
  name: string;
  segs: { id: string; share: number; gone: boolean }[];
  pips: { id: string; share: number; sunk: boolean; on: boolean }[];
  /** It fills again as it comes (the head, its arms gone). */
  refill: boolean;
}

/** Columns nearer a foe must be to take the bar from the one that has it. */
export const STAY = 4;

const sources = new WeakMap<LifeStage, Set<() => BarFoe | null>>();

/** A show gives the bar its foe while it is in sight. Returns the unregister. */
export function addFoeBar(stage: LifeStage, source: () => BarFoe | null): () => void {
  let set = sources.get(stage);
  if (!set) sources.set(stage, (set = new Set()));
  set.add(source);
  return () => void set.delete(source);
}

const acts = new WeakMap<LifeStage, Set<() => BarFoe['act']>>();
/** (Fighting 27) Something of her own she may throw at whatever foe has the bar (her harpoon), when that foe asks for nothing itself. */
export function addOwnAct(stage: LifeStage, source: () => BarFoe['act']): () => void {
  let set = acts.get(stage);
  if (!set) acts.set(stage, (set = new Set()));
  set.add(source);
  return () => void set.delete(source);
}
export function ownActOf(stage: LifeStage): NonNullable<BarFoe['act']> | null {
  for (const s of acts.get(stage) ?? []) {
    const a = s();
    if (a) return a;
  }
  return null;
}

/** Every foe in sight now, one just beaten among them. */
export function foeBarsOf(stage: LifeStage): BarFoe[] {
  const out: BarFoe[] = [];
  for (const s of sources.get(stage) ?? []) {
    const f = s();
    if (f && (f.parts || f.ships?.length)) out.push(f);
  }
  return out;
}

const share = (left: number, of: number): number => Math.max(0, Math.min(1, left / Math.max(1, of)));

/** This foe is (or holds) the foe `id`. */
export const holds = (f: BarFoe, id: string | null): boolean =>
  id !== null && ((f.ships?.some((s) => s.id === id && !s.sunk) ?? false) || (!!f.prefix && id.startsWith(f.prefix)));

/** Columns from her to the nearest of it afloat. */
export function farOf(f: BarFoe, her: { x: number; z: number }): number {
  if (f.parts) return Math.hypot((f.x ?? 0) - her.x, (f.z ?? 0) - her.z);
  let d = Infinity;
  for (const s of f.ships ?? []) if (!s.sunk) d = Math.min(d, Math.hypot(s.x - her.x, s.z - her.z) + (s.away ? 20 : 0));
  return d;
}

/** The foes with a bar: the first has the bar, the second the thin one. `had`: who has it now. */
export function chooseFoes(foes: readonly BarFoe[], her: { x: number; z: number }, target: string | null, had: string | null): BarFoe[] {
  const rank = (f: BarFoe): number => (holds(f, target) ? -Infinity : farOf(f, her) - (f.id === had ? STAY : 0));
  return [...foes].sort((a, b) => rank(a) - rank(b) || (a.id < b.id ? -1 : 1)).slice(0, 2);
}

/** The ship of a foe the bar is of. `now`: the one it is of now; `aimed` under her aim; `hit` just hit by her. */
export function chooseShip(f: BarFoe, her: { x: number; z: number }, by: { target: string | null; aimed: string | null; hit: string | null; now: string | null }): string | null {
  const up = (f.ships ?? []).filter((s) => !s.sunk);
  for (const id of [by.target, by.aimed, by.hit, by.now]) if (id !== null && up.some((s) => s.id === id)) return id;
  let best: BarShip | null = null, bd = Infinity;
  for (const s of up) {
    const d = Math.hypot(s.x - her.x, s.z - her.z) + (s.away ? 1000 : 0);
    if (d < bd) [best, bd] = [s, d];
  }
  return best?.id ?? null;
}

/** What the bar of this foe shows; `ship`: the one of its ships it is of. */
export function viewOf(f: BarFoe, ship: string | null): BarView | null {
  if (f.parts) {
    if (f.last) return { key: `${f.id}:last`, name: f.last.name, segs: [{ id: 'last', share: share(f.last.left, f.last.of), gone: false }], pips: [], refill: true };
    return { key: f.id, name: f.name ?? '', segs: f.parts.map((p) => ({ id: p.id, share: p.gone ? 0 : share(p.left, p.of), gone: p.gone })), pips: [], refill: false };
  }
  const all = f.ships ?? [];
  const s = all.find((x) => x.id === ship);
  if (!s) return null;
  return {
    key: `${f.id}:${s.id}`,
    name: s.name,
    segs: [{ id: s.id, share: s.sunk ? 0 : share(s.left, s.of), gone: false }, ...(s.part ? [{ id: s.part.id, share: s.part.gone ? 0 : share(s.part.left, s.part.of), gone: s.part.gone }] : [])],
    pips: all.length > 1 ? all.map((x) => ({ id: x.id, share: x.sunk ? 0 : share(x.left, x.of), sunk: x.sunk, on: x.id === s.id })) : [],
    refill: false,
  };
}

// ── where it stands ──

export interface Box {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

export const PLACE = { edge: 14, gap: 12, wide: [300, 540] as readonly [number, number], share: 0.4, least: 230, own: 200 } as const;

/**
 * The bar at the top middle of a screen `w` wide: its left and width, clear of the Leave button and the Missions. Too
 * narrow between them (a phone held up): it takes the top row beside Leave and the Missions go under it (`push`).
 */
export function placeTop(w: number, leave: Box | null, missions: Box | null, chart: Box | null = null): { left: number; width: number; push: boolean } {
  const l = leave ? leave.right + PLACE.gap : PLACE.edge;
  // (A phone's chart stands in the top corner, round: nothing goes under it, pushed or not.)
  const end = chart ? chart.left - PLACE.gap : w - PLACE.edge;
  const r = Math.min(end, missions ? missions.left - PLACE.gap : w - PLACE.edge);
  const want = Math.max(PLACE.wide[0], Math.min(PLACE.wide[1], w * PLACE.share));
  const room = 2 * Math.min(w / 2 - l, r - w / 2);
  if (room >= PLACE.least) {
    const width = Math.round(Math.min(want, room));
    return { left: Math.round((w - width) / 2), width, push: false };
  }
  return { left: Math.round(l), width: Math.round(Math.min(want, end - l)), push: true };
}

/**
 * Her own bar at the bottom middle of a screen (`w` × `h`), `width` × `height`: its distance from the bottom, raised over
 * whatever stands in its way there (the chart). A touch screen's is placed by ./bar.css.
 */
export function placeOwn(w: number, h: number, width: number, height: number, stands: readonly Box[]): number {
  const l = (w - width) / 2 - 8, r = (w + width) / 2 + 8;
  let bottom: number = PLACE.edge;
  for (const b of [...stands].sort((p, q) => q.bottom - p.bottom)) {
    if (b.right <= l || b.left >= r) continue;
    if (h - bottom > b.top && h - bottom - height < b.bottom) bottom = Math.round(h - b.top + 10);
  }
  return bottom;
}
