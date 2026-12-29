// What stands at sea as a drawing, not as blocks or land, and stops a ball (Lighthouses 11, Derek 2026-12-24: "make them
// undestroyable, but have the shot explode on it. Right now cannon shots just pass through it."): the lighthouses' towers
// and the Red Fort (../../nations/nations.system.ts).
//
// Whoever draws one says so here with its drawn shape (`standSolid`): round its middle, so
// wide at each height. The one trace every ball flies (./arc.ts `strikeOf`) asks `inSolid` beside the blocks and the land; a
// ball that meets one bursts on it (./hit.ts `stoneAt`) and harms nothing. Pure; empty where nothing is drawn (tests).

/** How wide a thing stands at each height over its foot: [radius, height], from the foot up (world units). */
export type Outline = readonly (readonly [number, number])[];

export interface Solid {
  x: number;
  z: number;
  /** The height of its foot (world units). */
  foot: number;
  outline: Outline;
  /** Hollow within so many columns of its middle (a palisade's ring). */
  hollow?: number;
  /** (World 24) Hollow within this wide at each height, from the foot up: a sea wall whose inner face leans. */
  inner?: Outline;
  /** (World 24) Only a stretch of it stands: so many degrees either side of a bearing (0 east, 90 south). */
  arc?: { readonly bearing: number; readonly half: number };
}

/** An outline's radius at a height over its foot (above its top: its top's). */
function radiusAt(o: Outline, h: number): number {
  for (let i = 1; i < o.length; i++) {
    const [r1, h1] = o[i]!, [r0, h0] = o[i - 1]!;
    if (h <= h1) return h1 > h0 ? r0 + ((r1 - r0) * Math.max(0, h - h0)) / (h1 - h0) : Math.max(r0, r1);
  }
  return o[o.length - 1]![0];
}
/** (By the arc's own way and the cosine of its half, kept with it: a ray asks at every step, and an arc tangent there was most of the aim's cost.) */
const ways = new WeakMap<object, readonly [number, number, number]>();
function offArc(s: Pick<Standing, 'x' | 'z' | 'arc'>, x: number, z: number): boolean {
  if (!s.arc) return false;
  let w = ways.get(s.arc);
  if (!w) {
    const a = (s.arc.bearing * Math.PI) / 180;
    ways.set(s.arc, (w = [Math.cos(a), Math.sin(a), Math.cos((Math.min(180, s.arc.half) * Math.PI) / 180)]));
  }
  const dx = x - s.x, dz = z - s.z;
  return dx * w[0] + dz * w[1] < Math.sqrt(dx * dx + dz * dz) * w[2] - 1e-9;
}

type Standing = Omit<Solid, 'inner' | 'arc'> & { inner?: Outline | undefined; arc?: Solid['arc'] | undefined; widest: number; top: number };
const solids = new Map<string, Standing>();
/** The same in a row (a ray to a mortar's mark asks some hundreds of times a frame, among a hundred ruins and walls). */
let row: readonly Standing[] = [];
/** Which of them reach into each square of 8 columns, asked once a square. */
const SQUARE = 8;
let squares = new Map<number, readonly Standing[]>();
/** The square asked last: a ray's next step lies in it nearly always. */
let lastAt = NaN, lastList: readonly Standing[] = [];
function about(x: number, z: number): readonly Standing[] {
  const cx = Math.floor(x / SQUARE), cz = Math.floor(z / SQUARE), at = cx * 65536 + cz;
  if (at === lastAt) return lastList;
  let list = squares.get(at);
  if (!list) {
    const x0 = cx * SQUARE, z0 = cz * SQUARE;
    list = row.filter((s) => {
      const dx = Math.max(x0 - s.x, 0, s.x - x0 - SQUARE), dz = Math.max(z0 - s.z, 0, s.z - z0 - SQUARE);
      const fx = Math.max(Math.abs(x0 - s.x), Math.abs(x0 + SQUARE - s.x)), fz = Math.max(Math.abs(z0 - s.z), Math.abs(z0 + SQUARE - s.z));
      return Math.hypot(dx, dz) <= s.widest && Math.hypot(fx, fz) >= (s.hollow ?? 0);
    });
    squares.set(at, list);
  }
  lastAt = at;
  lastList = list;
  return list;
}

/** This stands there now; null: no more. */
export function standSolid(id: string, s: Solid | null): void {
  const had = solids.get(id);
  if (!s && !had) return;
  if (s) {
    const now = { ...s, widest: Math.max(...s.outline.map(([r]) => r)), top: s.outline[s.outline.length - 1]![1] };
    // (Said again each frame by some: as wide and in the same place, the squares it reaches stay.)
    if (had && had.x === s.x && had.z === s.z && had.widest === now.widest && had.hollow === s.hollow) return void Object.assign(had, { inner: undefined, arc: undefined }, now);
    solids.set(id, now);
  } else solids.delete(id);
  row = [...solids.values()];
  squares = new Map();
  lastAt = NaN;
}

/** Whether anything drawn stands at all. */
export const anySolid = (): boolean => solids.size > 0;

/** The way a struck face looks: out over the ground, a unit long. */
export interface Face {
  nx: number;
  nz: number;
  /** How far round it bends: the thing's radius there (columns). */
  r?: number;
}

/** The face of the drawn thing a point (world units) is inside, or null: inside none. */
export function inSolid(x: number, y: number, z: number): Face | null {
  const near = about(x, z);
  for (let k = 0; k < near.length; k++) {
    const s = near[k]!, dx = x - s.x, dz = z - s.z, h = y - s.foot;
    if (h > s.top || h < s.outline[0]![1]) continue;
    const d = Math.sqrt(dx * dx + dz * dz);
    if (d > s.widest || d < (s.hollow ?? 0) || offArc(s, x, z)) continue;
    const within = s.inner ? radiusAt(s.inner, h) : 0;
    if (d < within) continue;
    // (Nearer its inner face: that is the one struck.)
    if (s.inner && d <= radiusAt(s.outline, h) && d - within < radiusAt(s.outline, h) - d) return { nx: (s.x - x) / d, nz: (s.z - z) / d, r: d };
    for (let i = 1; i < s.outline.length; i++) {
      const [r1, h1] = s.outline[i]!;
      if (h > h1) continue;
      const [r0, h0] = s.outline[i - 1]!;
      if (d <= (h1 > h0 ? r0 + ((r1 - r0) * (h - h0)) / (h1 - h0) : Math.max(r0, r1))) return d > 1e-6 ? { nx: (x - s.x) / d, nz: (z - s.z) / d, r: d } : { nx: 1, nz: 0 };
      break;
    }
  }
  return null;
}

/** The top (world units) of what stands drawn over a column's point, or null: nothing. */
export function solidTop(x: number, z: number): number | null {
  let top: number | null = null;
  for (const s of solids.values()) {
    const d = Math.hypot(x - s.x, z - s.z);
    if (d > s.widest || d < (s.hollow ?? 0) || offArc(s, x, z) || (s.inner && d < s.inner[0]![0])) continue;
    for (const [r, h] of s.outline) if (r >= d) top = Math.max(top ?? -Infinity, s.foot + h);
  }
  return top;
}
