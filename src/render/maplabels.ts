// The names on the map, laid so that none covers another or a mark (World 16; Derek, 2026-12-20: "Every area should
// have a label, and when you've discovered it and zoom out, you should be able to see the label of that area").
//
// Three things write names over the map: the view's own marks (./mapmarks.ts: home, finds, towns, forts), the chain's
// rings (src/ui/lights/finds.ts) and the chart's places and areas (src/life/lights/places/marks.show.ts). Each hands
// its names and the boxes of its marks here every frame the map shows (`publishLabels`); the view's marks, drawn
// last in the frame, lay them all at once (`resolveLabels`), and each reads back where its names go (`labelChoice`).
//
// A name asks for a few places beside its mark (`at`, in order: right of it, then left, …); the first that covers no
// mark and no name laid before it is taken. Names are laid by rank: the areas, home, then the wonders and lighthouses, then the
// towns and the foes' homes, then the rest: when the map is crowded, the least of them hides first.
// Nothing is moved about by the frame: the same view lays the same names. Nor by the zoom (Derek, 2026-12-30: "keep the names
// in roughly the same spot, dont have weird rearranging"): a name keeps the side of its mark it was first laid on. Crowded out
// there it hides, it does not jump round its mark; among names of one rank those showing stay (`steadyAsks`).
//
// `seenNear` is the one rule for what she has found (the light field's explored ground: the mist's own record).
// Pure but for the board (a module's map of what was published), which is the frame's only.

/** A box on the screen, CSS pixels (x, y its top left). */
export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** A name to lay: its places in order of preference (CSS pixels), and its rank (lower: laid first). */
export interface LabelAsk {
  id: string;
  rank: number;
  at: readonly Box[];
}

/** Ranks: home and the wonders over the towns over the rest (Derek's order for a crowded map). */
export const RANK = { area: -0.5, home: 0, wonder: 1, town: 2, foe: 2, place: 4, find: 5 } as const;

/**
 * Pixels kept clear beside a name and over it (Sea 49: names that only just missed each other read as one crowd): between any
 * two, round an area's, and round a small one (a place's, a find's), which gives way: its dot stays, its name comes nearer in.
 */
const GAP = { any: [8, 4], area: [12, 6], small: [24, 10] } as const;
const gapOf = (rank: number): readonly [number, number] => (rank >= RANK.place ? GAP.small : rank === RANK.area ? GAP.area : GAP.any);

const hits = (a: Box, b: Box, px: number, py: number): boolean => a.x < b.x + b.w + px && b.x < a.x + a.w + px && a.y < b.y + b.h + py && b.y < a.y + a.h + py;

/**
 * Lays the names: id → the index of the place taken in its `at`; a name left out is hidden. By rank (ties in the
 * order given); a place is free if it covers no mark and no name laid before it (and, with `screen`, lies on it).
 */
export function placeLabels(asks: readonly LabelAsk[], marks: readonly Box[], screen?: { w: number; h: number }): Map<string, number> {
  const out = new Map<string, number>();
  const laid: { b: Box; gap: readonly [number, number] }[] = [];
  const order = asks.map((a, i) => [a, i] as const).sort((p, q) => p[0].rank - q[0].rank || p[1] - q[1]);
  for (const [a] of order) {
    const own = gapOf(a.rank);
    for (let k = 0; k < a.at.length; k++) {
      const b = a.at[k]!;
      if (screen && (b.x < 0 || b.y < 0 || b.x + b.w > screen.w || b.y + b.h > screen.h)) continue;
      if (marks.some((m) => hits(b, m, 0, 0)) || laid.some((l) => hits(b, l.b, Math.max(own[0], l.gap[0]), Math.max(own[1], l.gap[1])))) continue;
      out.set(a.id, k);
      laid.push({ b, gap: own });
      break;
    }
  }
  return out;
}

/** One name for each id, the first of the best rank: `placeLabels` answers by id, and an answer for one of two is no place in the other's `at`. */
export function oncePerId<T extends { id: string; rank: number }>(names: readonly T[]): T[] {
  const best = new Map<string, T>();
  for (const n of names) {
    const was = best.get(n.id);
    if (!was || n.rank < was.rank) best.set(n.id, n);
  }
  return [...best.values()];
}

/**
 * The places a name may take beside a mark whose drawing is `mark` (CSS pixels): right of it, middle to middle; then
 * left of it; then above and below it, centred.
 */
export function besideMark(mark: Box, w: number, h: number, gap = 3): Box[] {
  const cy = mark.y + mark.h / 2 - h / 2, cx = mark.x + mark.w / 2 - w / 2;
  return [
    { x: mark.x + mark.w + gap, y: cy, w, h },
    { x: mark.x - gap - w, y: cy, w, h },
    { x: cx, y: mark.y - gap - h, w, h },
    { x: cx, y: mark.y + mark.h + gap, w, h },
  ];
}

/**
 * Found: any explored column within `r` of (x, z) (sampled every two columns, so a town's island or a fort's walls
 * count once any of it was seen). `seen` is the light field's own (columns, whole numbers).
 */
export function seenNear(seen: (x: number, z: number) => boolean, x: number, z: number, r: number): boolean {
  const cx = Math.floor(x), cz = Math.floor(z);
  if (seen(cx, cz)) return true;
  const step = r > 8 ? 3 : 2;
  for (let dz = -r; dz <= r; dz += step)
    for (let dx = -r; dx <= r; dx += step) if (dx * dx + dz * dz <= r * r && seen(cx + dx, cz + dz)) return true;
  return false;
}

/** Columns: how far round a place's middle explored ground finds it (its box's half-width, within these). */
export const PLACE_FOUND = { min: 5, max: 14 } as const;

/** A place on the chart found: she has explored the ground round it (its box's half-width, PLACE_FOUND.min to .max). */
export function placeFound(p: { x: number; z: number; box: readonly [number, number, number, number] }, seen: (x: number, z: number) => boolean): boolean {
  const half = Math.max(p.box[2] - p.box[0], p.box[3] - p.box[1]) / 2;
  return seenNear(seen, p.x, p.z, Math.round(Math.min(PLACE_FOUND.max, Math.max(PLACE_FOUND.min, half))));
}

// ── the board: what the writers handed this frame ─────────────────────────

const published = new Map<string, { asks: readonly LabelAsk[]; marks: readonly Box[] }>();
let chosen = new Map<string, number>();
/** When the view last laid the names (ms): a writer whose names the view has not laid lately shows them all. */
let laidAt = -Infinity;
const nowMs = (): number => (typeof performance === 'object' ? performance.now() : 0);

/** A writer's names and its marks' boxes now (replacing what it handed before); nothing while the map is not shown. */
export function publishLabels(source: string, asks: readonly LabelAsk[], marks: readonly Box[]): void {
  if (asks.length === 0 && marks.length === 0) published.delete(source);
  else published.set(source, { asks, marks });
}

/** Each name's side of its mark, and since when it has been hidden (ms; null: it shows). Kept from one opening of the map to the next. */
export type Sides = Map<string, { k: number; hidden: number | null }>;
/** A name hidden this long (ms) may come back on another side of its mark: nobody sees it move. */
export const RETURNS = 900;

/** What each name may ask for now, by where it was: the names showing first (within a rank), each only its own side. */
export function steadyAsks(asks: readonly LabelAsk[], sides: Sides, now: number): { ask: LabelAsk; ks: number[] }[] {
  const shows = (a: LabelAsk): number => (sides.get(a.id)?.hidden === null ? 0 : 1);
  return [...asks]
    .sort((p, q) => p.rank - q.rank || shows(p) - shows(q))
    .map((a) => {
      const s = sides.get(a.id), all = a.at.map((_b, i) => i);
      const ks = !s || s.k >= a.at.length ? all : s.hidden === null || now - s.hidden < RETURNS ? [s.k] : [s.k, ...all.filter((i) => i !== s.k)];
      return { ask: { ...a, at: ks.map((i) => a.at[i]!) }, ks };
    });
}

/** Lays the names so, and keeps where each went. */
export function placeSteady(asks: readonly LabelAsk[], marks: readonly Box[], screen: { w: number; h: number }, sides: Sides, now: number): Map<string, number> {
  const asked = steadyAsks(asks, sides, now), laid = placeLabels(asked.map((q) => q.ask), marks, screen), out = new Map<string, number>();
  for (const { ask, ks } of asked) {
    const i = laid.get(ask.id), was = sides.get(ask.id);
    if (i !== undefined) {
      out.set(ask.id, ks[i]!);
      sides.set(ask.id, { k: ks[i]!, hidden: null });
    } else if (was && was.hidden === null) was.hidden = now;
  }
  return out;
}

const sides: Sides = new Map();

/** Lays every writer's names with the view's own (called by the view once a frame the map shows). */
export function resolveLabels(asks: readonly LabelAsk[], marks: readonly Box[], screen: { w: number; h: number }): Map<string, number> {
  const all = [...asks], boxes = [...marks];
  for (const p of published.values()) {
    for (const a of p.asks) all.push(a);
    for (const m of p.marks) boxes.push(m);
  }
  laidAt = nowMs();
  chosen = placeSteady(all, boxes, screen, sides, laidAt);
  return chosen;
}

/** Where a name was laid last (its index in `at`), or undefined: hidden. Before the view lays any (or long after): its first. */
export function labelChoice(id: string): number | undefined {
  if (nowMs() - laidAt > 500) return 0;
  return chosen.get(id);
}

/** (Tests) The board emptied. */
export function clearLabels(): void {
  published.clear();
  chosen = new Map();
  sides.clear();
  laidAt = -Infinity;
}
