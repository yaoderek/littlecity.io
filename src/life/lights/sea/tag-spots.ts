// (Sea 16i) Where a pier's price tag stands on the screen: just over its own crate on a short stalk, stepped
// aside along the pier when something is in the way. Pure screen geometry (canvas pixels), no DOM: start.ts
// hands it what is drawn there (the ships' outlines, the other bubbles, the tags already stood) and sets the
// tag's `--fly`, `--lift` and `--lean` from the spot (sea.css).
//
// A tag's spot: its crate at (sx, sy); the tag's middle `fly` to the side, its foot `lift` above the crate (and
// the bubble's own 8 px); the stalk from the crate up to `lean` along the tag's foot, so it never leans more than
// it must and is never longer than STALK.

export type Pt = readonly [x: number, y: number];
export interface Box { x0: number; y0: number; x1: number; y1: number }
export interface Spot { fly: number; lift: number; lean: number }

/** The longest stalk (pixels). */
export const STALK = 40;
/** (Sea 16j) The longest stalk when nothing within STALK is clear: a little longer, never over a hull or a house. */
export const STALK_FAR = 72;
/** The bubble's own gap under its foot (sea.css `.lc-sea-bubble` margin-top) and its pointer's reach. */
const FOOT = 8;
/** The pointer keeps this far inside the tag's ends. */
const END = 12;
/** Room kept round a tag (pixels). */
const PAD = 3;

/** The convex outline round some points (screen pixels), counter-clockwise; fewer than three: as given. */
export function outline(pts: readonly Pt[]): Pt[] {
  const p = [...pts].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  if (p.length < 3) return p;
  const cross = (o: Pt, a: Pt, b: Pt): number => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lo: Pt[] = [];
  for (const q of p) {
    while (lo.length >= 2 && cross(lo[lo.length - 2]!, lo[lo.length - 1]!, q) <= 0) lo.pop();
    lo.push(q);
  }
  const hi: Pt[] = [];
  for (let i = p.length - 1; i >= 0; i--) {
    const q = p[i]!;
    while (hi.length >= 2 && cross(hi[hi.length - 2]!, hi[hi.length - 1]!, q) <= 0) hi.pop();
    hi.push(q);
  }
  return lo.slice(0, -1).concat(hi.slice(0, -1));
}

/**
 * (Platform 33) An outline as `depthIn` asks of it: along each of its ways (across, down, and square to each side) how
 * far it reaches. Worked out once an outline, not once for every spot tried: hundreds a frame, for each ship in sight.
 */
interface Reach { ways: Float64Array; n: number }
const reaches = new WeakMap<readonly Pt[], Reach>();
function reachOf(poly: readonly Pt[]): Reach {
  const had = reaches.get(poly);
  if (had) return had;
  const ways = new Float64Array((poly.length + 2) * 4);
  let n = 0;
  const way = (ax: number, ay: number): void => {
    let p0 = Infinity, p1 = -Infinity;
    for (const p of poly) {
      const d = p[0] * ax + p[1] * ay;
      if (d < p0) p0 = d;
      if (d > p1) p1 = d;
    }
    ways.set([ax, ay, p0, p1], 4 * n++);
  };
  way(1, 0);
  way(0, 1);
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i]!, c = poly[(i + 1) % poly.length]!;
    const ex = c[0] - a[0], ey = c[1] - a[1], len = Math.hypot(ex, ey);
    if (len > 1e-6) way(-ey / len, ex / len);
  }
  const r = { ways, n };
  reaches.set(poly, r);
  return r;
}

/** How deep a box lies in a convex outline (pixels; 0: clear). */
export function depthIn(b: Box, poly: readonly Pt[]): number {
  if (poly.length < 3) return 0;
  const { ways, n } = reachOf(poly);
  let least = Infinity;
  for (let i = 0; i < n * 4; i += 4) {
    const ax = ways[i]!, ay = ways[i + 1]!, p0 = ways[i + 2]!, p1 = ways[i + 3]!;
    // (The box's own reach along the way: at the corner each side of the way points to.)
    const q0 = (ax < 0 ? b.x1 : b.x0) * ax + (ay < 0 ? b.y1 : b.y0) * ay, q1 = (ax < 0 ? b.x0 : b.x1) * ax + (ay < 0 ? b.y0 : b.y1) * ay;
    const over = (p1 < q1 ? p1 : q1) - (p0 > q0 ? p0 : q0);
    if (over <= 0) return 0;
    if (over < least) least = over;
  }
  return least;
}

/** How deep two boxes lie in each other (pixels; 0: clear). */
export function depthOf(a: Box, b: Box): number {
  const w = Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0), h = Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0);
  return w > 0 && h > 0 ? Math.min(w, h) : 0;
}

/** The box a tag `wide` × `tall` covers at a spot over its crate (with its pointer). */
export function boxAt(sx: number, sy: number, wide: number, tall: number, s: Spot): Box {
  const foot = sy - s.lift - FOOT;
  const mid = sx + s.fly;
  return { x0: mid - wide / 2 - PAD, x1: mid + wide / 2 + PAD, y0: foot - tall - PAD, y1: foot + 6 };
}

/**
 * What a tag must keep off: the ships' outlines and the boxes of what else stands on the screen; and the tags
 * already stood (their crate's x and their middle's), whose stalks its own must not cross.
 */
export interface InTheWay { hulls: readonly (readonly Pt[])[]; boxes: readonly Box[]; stood?: readonly { sx: number; mid: number }[] }

/** The narrow room over a tag's middle `above` tall (the guide's arrow over the asked tag), or null. */
export function overAt(sx: number, sy: number, tall: number, s: Spot, above: number): Box | null {
  if (above <= 0) return null;
  const top = sy - s.lift - FOOT - tall - PAD, mid = sx + s.fly;
  return { x0: mid - 12, x1: mid + 12, y0: top - above, y1: top };
}

/** What a spot costs with nothing in its way: no spot costs less. */
const bareCost = (s: Spot): number => s.lift + Math.abs(s.fly) * 0.35 + Math.abs(s.lean) * 0.5;

/**
 * How bad a spot is: anything under it counts far more than a longer stalk or a step aside. (Platform 33) `most`: as bad
 * as that or worse, it need not be told how bad (Infinity): by a full pier hundreds of spots are, at the first hull.
 */
export function costOf(sx: number, sy: number, wide: number, tall: number, s: Spot, way: InTheWay, above = 0, most = Infinity): number {
  let over = 0;
  const enough = (most + 1e-6 - bareCost(s)) / 100;
  for (const b of [boxAt(sx, sy, wide, tall, s), overAt(sx, sy, tall, s, above)]) {
    if (!b) continue;
    for (const h of way.hulls) if ((over += depthIn(b, h)) > enough) return Infinity;
    for (const o of way.boxes) if ((over += depthOf(b, o)) > enough) return Infinity;
  }
  // (The stalk's top half over a hull reads as pointing at the ship: a little worse.)
  let stalk = 0;
  const top: Pt = [sx + s.lean, sy - s.lift - FOOT], half: Pt = [sx + s.lean / 2, sy - FOOT - s.lift / 2];
  for (const h of way.hulls) for (const p of [top, half]) if (depthIn({ x0: p[0], x1: p[0] + 1, y0: p[1], y1: p[1] + 1 }, h) > 0) stalk += 4;
  // (Sea 16j: the stalk's upper part through another tag or a house reads as pointing there: nearly as bad.)
  for (const f of [0.55, 0.85]) {
    const p: Box = { x0: sx + s.lean * f - 1, x1: sx + s.lean * f + 1, y0: sy - FOOT - s.lift * f - 1, y1: sy - FOOT - s.lift * f + 1 };
    for (const o of way.boxes) if (depthOf(p, o) > 0) stalk += 30;
  }
  // (Two tags whose stalks cross point at each other's crates: as bad as a tag over a ship.)
  let crossed = 0;
  for (const o of way.stood ?? []) if ((sx - o.sx) * (sx + s.fly - o.mid) < 0) crossed++;
  return over * 100 + crossed * 2000 + stalk * 10 + s.lift + Math.abs(s.fly) * 0.35 + Math.abs(s.lean) * 0.5;
}

/** (Platform 33) The spots for a width, kept: the same few tags ask every frame. */
const tried = new Map<string, readonly Spot[]>();
/** The spots tried for a tag `wide` across: low and straight over the crate first, then aside and up. */
export function spotsFor(wide: number, longest = STALK): readonly Spot[] {
  const key = `${wide}|${longest}`, had = tried.get(key);
  if (had) return had;
  const out: Spot[] = [];
  const slack = Math.max(0, wide / 2 - END);
  for (let lift = 8; lift <= longest; lift += 4) {
    const reach = Math.sqrt(longest * longest - lift * lift);
    for (let fly = 0; fly <= slack + reach; fly += 6) {
      const lean = Math.max(0, fly - slack);
      if (Math.hypot(lean, lift) > longest + 0.5) break;
      out.push({ fly, lift, lean });
      if (fly > 0) out.push({ fly: -fly, lift, lean: -lean });
    }
  }
  if (tried.size > 64) tried.clear();
  tried.set(key, out);
  return out;
}

/**
 * The spot for a tag: the last one while it is still clear (so a tag does not hop about as the view moves),
 * else the cheapest of `spotsFor`.
 */
export function spotFor(sx: number, sy: number, wide: number, tall: number, all: InTheWay, last: Spot | null, above = 0): Spot {
  // (Only what lies within a tag's reach of its crate is looked at.)
  const reach: Box = { x0: sx - wide / 2 - STALK_FAR - PAD - 6, x1: sx + wide / 2 + STALK_FAR + PAD + 6, y0: sy - STALK_FAR - FOOT - tall - PAD - above, y1: sy };
  const near = (pts: readonly Pt[]): boolean => pts.some(([x]) => x >= reach.x0) && pts.some(([x]) => x <= reach.x1) && pts.some(([, y]) => y >= reach.y0) && pts.some(([, y]) => y <= reach.y1);
  const way: InTheWay = { hulls: all.hulls.filter(near), boxes: all.boxes.filter((b) => depthOf(b, reach) > 0), ...(all.stood ? { stood: all.stood } : {}) };
  const lastCost = last && Math.hypot(last.lean, last.lift) <= STALK_FAR + 0.5 ? costOf(sx, sy, wide, tall, last, way, above) : Infinity;
  if (last && lastCost < 100) return last;
  let best: Spot = { fly: 0, lift: 8, lean: 0 }, cost = Infinity;
  for (const s of spotsFor(wide)) {
    // (Platform 33) One that would cost as much with nothing in its way is not looked at.
    if (bareCost(s) >= cost) continue;
    const c = costOf(sx, sy, wide, tall, s, way, above, cost);
    if (c < cost) {
      cost = c;
      best = s;
    }
  }
  // (Sea 16j) Nothing clear within the short stalk: a longer one, so the text never covers a hull, a beacon or a roof.
  if (cost >= 100)
    for (const s of spotsFor(wide, STALK_FAR)) {
      if (bareCost(s) >= cost || Math.hypot(s.lean, s.lift) <= STALK + 0.5) continue;
      const c = costOf(sx, sy, wide, tall, s, way, above, cost);
      if (c < cost) {
        cost = c;
        best = s;
      }
    }
  // (Kept unless the new one is clearly better: no flicker between two near-equal spots.)
  return last && lastCost <= cost + 20 ? last : best;
}

/** A tag to stand: its crate on the screen, its size, and the spot it kept last. */
export interface ToStand { sx: number; sy: number; wide: number; tall: number; above?: number; kept: Spot | null }

/** A small box round a point (pixels each way). */
const dot = (x: number, y: number, r: number): Box => ({ x0: x - r, x1: x + r, y0: y - r, y1: y + r });

/**
 * Every tag's spot, one after another along the pier, each kept off those stood before it (their boxes, their
 * stalks) and off every other tag's crate. Stood from the left and from the right; the way that leaves less in
 * the way wins.
 */
export function standAll(tags: readonly ToStand[], way: InTheWay): Spot[] {
  const tryFrom = (order: number[]): { spots: Spot[]; cost: number } => {
    const spots: Spot[] = new Array<Spot>(tags.length);
    const boxes = [...way.boxes];
    const stood: { sx: number; mid: number }[] = [];
    let cost = 0;
    for (const i of order) {
      const t = tags[i]!;
      // (Another tag's crate stays in sight: the tag points at its own, never sits on a neighbour's.)
      const crates = tags.flatMap((o, j) => (j === i ? [] : [{ x0: o.sx - 9, x1: o.sx + 9, y0: o.sy - FOOT - 12, y1: o.sy }]));
      const now: InTheWay = { hulls: way.hulls, boxes: [...boxes, ...crates], stood };
      const s = spotFor(t.sx, t.sy, t.wide, t.tall, now, t.kept, t.above ?? 0);
      cost += costOf(t.sx, t.sy, t.wide, t.tall, s, now, t.above ?? 0);
      spots[i] = s;
      const b = boxAt(t.sx, t.sy, t.wide, t.tall, s);
      boxes.push({ x0: b.x0 + PAD, x1: b.x1 - PAD, y0: b.y0 + PAD, y1: b.y1 });
      const up = overAt(t.sx, t.sy, t.tall, s, t.above ?? 0);
      if (up) boxes.push(up);
      // (And its stalk: no later tag covers it.)
      for (const f of [0.3, 0.6]) boxes.push(dot(t.sx + s.lean * f, t.sy - FOOT - s.lift * f, 3));
      stood.push({ sx: t.sx, mid: t.sx + s.fly });
    }
    return { spots, cost };
  };
  const ltr = tags.map((_, i) => i).sort((a, b) => tags[a]!.sx - tags[b]!.sx);
  const one = tryFrom(ltr);
  if (tags.length < 2) return one.spots;
  const two = tryFrom([...ltr].reverse());
  return two.cost < one.cost - 1 ? two.spots : one.spots;
}

/**
 * (Lighthouses 07b) The shows' said lines (the sea's `say`: a ship's name, a hulk's, a guard's tag) stand where
 * they are said and nothing moved them, so two said near each other drew one over the other mid-fight. A said
 * pill as the screen has it: its middle `x`, its foot `y` (canvas pixels), its size, and the step it kept last.
 */
export interface Said { x: number; y: number; w: number; h: number; kept: { dx: number; dy: number } | null }

/** How far a said pill is ever moved off its place (pixels): up, and to either side. */
export const APART = { up: 64, side: 48 } as const;

const saidBox = (p: Said, dx: number, dy: number): Box => ({ x0: p.x + dx - p.w / 2 - PAD, x1: p.x + dx + p.w / 2 + PAD, y0: p.y + dy - p.h - PAD, y1: p.y + dy + PAD });

/**
 * Each said pill's step off its place (`dx` across, `dy` up as a negative), in the order given (the first said
 * keeps its place): kept off those stood before it, up first, then aside, the least step that is clear; the step
 * it kept last while that is still clear (no hopping as the view moves). Pure.
 */
export function standApart(pills: readonly Said[]): { dx: number; dy: number }[] {
  const stood: Box[] = [];
  const out: { dx: number; dy: number }[] = [];
  const over = (b: Box): number => stood.reduce((n, o) => n + depthOf(b, o), 0);
  for (const p of pills) {
    let best = { dx: 0, dy: 0 }, cost = over(saidBox(p, 0, 0)) * 100;
    const k = p.kept;
    if (cost > 0 && k && Math.abs(k.dx) <= APART.side && -k.dy <= APART.up && over(saidBox(p, k.dx, k.dy)) === 0) {
      best = k;
      cost = 0;
    }
    if (cost > 0)
      for (let up = 0; up <= APART.up; up += 4)
        for (let side = 0; side <= APART.side; side += 6)
          for (const s of side === 0 ? [1] : [1, -1]) {
            const dx = s * side, dy = -up;
            const c = over(saidBox(p, dx, dy)) * 100 + up + side * 1.5;
            if (c < cost) {
              cost = c;
              best = { dx, dy };
            }
          }
    out.push(best);
    stood.push(saidBox(p, best.dx, best.dy));
  }
  return out;
}
