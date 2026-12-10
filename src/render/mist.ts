// The mist over the one world (The Lights, design section 6; docs/lights/CONTRACTS.md, the view). Pure:
// no Three.js, tested in Node. The view takes the Light owner's mask (a byte a column: 0 unknown, 1 seen,
// 2 clear) and draws from the field made here (shaders/composite.ts, LIGHT_MIST):
//
//   r  clear, soft: 1 where a light reaches, falling to 0 over a few columns past its edge, so the edge
//      of the light is a gradient (and the lamplight ring drawn along it is round, not stepped)
//   g  seen, soft: 1 where the shape of things shows through the mist in pencil
//   b  the lamplight: the light's own glow spilling a little way out into the mist (wider and softer)
//
// A field is made again only when the mask's version changes. Nothing in it moves but the light's front
// as it spreads (revealOf, below; the view blends the field before and after it on the card).

/** Columns over which the light's edge softens, and the seen ground's. */
export const CLEAR_SOFT = 3;
export const SEEN_SOFT = 2;
/** Columns the lamplight spills out into the mist. */
export const GLOW_SOFT = 6;

/** Three passes of a box blur of radius `r` over a size × size field (close to a Gaussian), in place. */
function blur(f: Float32Array, size: number, r: number): void {
  if (r <= 0) return;
  const line = new Float32Array(size), tmp = new Float32Array(size);
  const n = 2 * r + 1;
  for (let pass = 0; pass < 3; pass++) {
    for (let axis = 0; axis < 2; axis++) {
      const step = axis === 0 ? 1 : size;
      for (let l = 0; l < size; l++) {
        const base = axis === 0 ? l * size : l;
        for (let i = 0; i < size; i++) line[i] = f[base + i * step]!;
        // Past the world's edge counts as the edge column (the edge never brightens or darkens).
        let acc = 0;
        for (let i = -r; i <= r; i++) acc += line[i < 0 ? 0 : i >= size ? size - 1 : i]!;
        for (let i = 0; i < size; i++) {
          tmp[i] = acc / n;
          const add = i + r + 1, drop = i - r;
          acc += line[add >= size ? size - 1 : add]! - line[drop < 0 ? 0 : drop]!;
        }
        for (let i = 0; i < size; i++) f[base + i * step] = tmp[i]!;
      }
    }
  }
}

/** A smooth, seeded wobble (0 to 1) for the mist bank along the world's edge. */
function wobble(x: number, z: number): number {
  const hash = (a: number, b: number): number => {
    let h = (a * 374761393 + b * 668265263) | 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  };
  const ix = Math.floor(x), iz = Math.floor(z), fx = x - ix, fz = z - iz;
  const sx = fx * fx * (3 - 2 * fx), sz = fz * fz * (3 - 2 * fz);
  const a = hash(ix, iz), b = hash(ix + 1, iz), c = hash(ix, iz + 1), d = hash(ix + 1, iz + 1);
  return a + (b - a) * sx + (c - a) * sz + (a - b - c + d) * sx * sz;
}

/**
 * The world never ends where it can be seen (art-0 fix 1): within EDGE_MIST columns of its edge no light
 * clears the mist, and from there it may thin out to clear over EDGE_SOFT more, along a bank that wanders
 * (so the world's square never shows as a ruled line). Past the edge the shaders draw mist as deep as it gets.
 */
export const EDGE_MIST = 1.5;
export const EDGE_SOFT = 8;
/** How much light the world's edge lets through at (x, z) (column middles): 0 at the edge, 1 well inside. */
export function edgeOpen(size: number, x: number, z: number): number {
  const d = Math.min(x, z, size - x, size - z);
  const w = (wobble(x * 0.11, z * 0.11) - 0.5) * 5 + (wobble(x * 0.31 + 17, z * 0.31) - 0.5) * 2;
  const t = Math.min(1, Math.max(0, (d + w - EDGE_MIST) / EDGE_SOFT));
  return t * t * (3 - 2 * t);
}

/**
 * The field the view uploads (RGBA bytes, size × size, row-major like the mask). Clear is grown by
 * one column before it is softened, so the whole of every clear column stays fully clear.
 */
export function mistField(size: number, bytes: Uint8Array): Uint8Array {
  const clear = new Float32Array(size * size), seen = new Float32Array(size * size);
  for (let z = 0; z < size; z++) {
    for (let x = 0; x < size; x++) {
      const i = z * size + x;
      const b = bytes[i] ?? 0;
      if (b >= 1) seen[i] = 1;
      if (b < 2) continue;
      for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
        const xx = x + dx, zz = z + dz;
        if (xx >= 0 && zz >= 0 && xx < size && zz < size) clear[zz * size + xx] = 1;
      }
    }
  }
  const glow = clear.slice();
  blur(glow, size, GLOW_SOFT);
  blur(clear, size, CLEAR_SOFT);
  blur(seen, size, SEEN_SOFT);
  const out = new Uint8Array(size * size * 4);
  for (let i = 0; i < size * size; i++) {
    const x = i % size, z = (i - x) / size;
    const open = edgeOpen(size, x + 0.5, z + 0.5);
    // Clear land stays clear right to its edge: the field is pushed up so its half-way lies a column out.
    const c = Math.min(1, clear[i]! * 2) * open;
    out[i * 4] = Math.round(c * 255);
    out[i * 4 + 1] = Math.round(Math.max(c, seen[i]! * open) * 255);
    out[i * 4 + 2] = Math.round(Math.min(1, glow[i]! * 2) * open * 255);
    out[i * 4 + 3] = 255;
  }
  return out;
}

/** Three passes of a box blur of radius `r` over a w × h field, in place (the edge column stands for past it). */
function blurRect(f: Float32Array, w: number, h: number, r: number): void {
  if (r <= 0) return;
  const n = 2 * r + 1;
  const most = Math.max(w, h);
  const line = new Float32Array(most), tmp = new Float32Array(most);
  for (let pass = 0; pass < 3; pass++) {
    for (let axis = 0; axis < 2; axis++) {
      const len = axis === 0 ? w : h, lines = axis === 0 ? h : w, step = axis === 0 ? 1 : w;
      for (let l = 0; l < lines; l++) {
        const base = axis === 0 ? l * w : l;
        for (let i = 0; i < len; i++) line[i] = f[base + i * step]!;
        let acc = 0;
        for (let i = -r; i <= r; i++) acc += line[i < 0 ? 0 : i >= len ? len - 1 : i]!;
        for (let i = 0; i < len; i++) {
          tmp[i] = acc / n;
          const a = i + r + 1, d = i - r;
          acc += line[a >= len ? len - 1 : a]! - line[d < 0 ? 0 : d]!;
        }
        for (let i = 0; i < len; i++) f[base + i * step] = tmp[i]!;
      }
    }
  }
}

/** How far a change of the mask reaches into the field (columns): the grown clear column and three blur passes. */
const REACH = 1 + 3 * Math.max(GLOW_SOFT, CLEAR_SOFT, SEEN_SOFT);

/**
 * The field after a change of the mask, made again only round what changed (Towns, Stage 3: a house placed
 * changes a few columns of a 256 world): the same bytes as `mistField(size, bytes)`. Reads the field and mask
 * before; writes neither.
 */
export function mistFieldPatch(size: number, bytes: Uint8Array, before: Uint8Array, field: Uint8Array): Uint8Array {
  let x0 = size, z0 = size, x1 = -1, z1 = -1;
  for (let i = 0; i < size * size; i++) {
    if (bytes[i] === before[i]) continue;
    const x = i % size, z = (i - x) / size;
    if (x < x0) x0 = x;
    if (x > x1) x1 = x;
    if (z < z0) z0 = z;
    if (z > z1) z1 = z;
  }
  const out = field.slice();
  if (x1 < 0) return out;
  // Worked in a window twice the reach round the change; written only within the reach, where it is exact.
  const wx0 = Math.max(0, x0 - 2 * REACH), wz0 = Math.max(0, z0 - 2 * REACH), wx1 = Math.min(size - 1, x1 + 2 * REACH), wz1 = Math.min(size - 1, z1 + 2 * REACH);
  const w = wx1 - wx0 + 1, h = wz1 - wz0 + 1;
  const clear = new Float32Array(w * h), seen = new Float32Array(w * h);
  for (let z = 0; z < h; z++) {
    for (let x = 0; x < w; x++) {
      const b = bytes[(z + wz0) * size + x + wx0] ?? 0;
      if (b >= 1) seen[z * w + x] = 1;
      if (b < 2) continue;
      for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
        const xx = x + dx, zz = z + dz;
        if (xx >= 0 && zz >= 0 && xx < w && zz < h) clear[zz * w + xx] = 1;
      }
    }
  }
  // (A clear column just outside the window grows into its edge column: as the whole field has it.)
  for (let z = -1; z <= h; z++) for (let x = -1; x <= w; x++) {
    if (x >= 0 && z >= 0 && x < w && z < h) continue;
    const gx = x + wx0, gz = z + wz0;
    if (gx < 0 || gz < 0 || gx >= size || gz >= size || (bytes[gz * size + gx] ?? 0) < 2) continue;
    for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
      const xx = x + dx, zz = z + dz;
      if (xx >= 0 && zz >= 0 && xx < w && zz < h) clear[zz * w + xx] = 1;
    }
  }
  const glow = clear.slice();
  blurRect(glow, w, h, GLOW_SOFT);
  blurRect(clear, w, h, CLEAR_SOFT);
  blurRect(seen, w, h, SEEN_SOFT);
  const rx0 = Math.max(0, x0 - REACH), rz0 = Math.max(0, z0 - REACH), rx1 = Math.min(size - 1, x1 + REACH), rz1 = Math.min(size - 1, z1 + REACH);
  for (let z = rz0; z <= rz1; z++) {
    for (let x = rx0; x <= rx1; x++) {
      const j = (z - wz0) * w + (x - wx0), i = z * size + x;
      const open = edgeOpen(size, x + 0.5, z + 0.5);
      const c = Math.min(1, clear[j]! * 2) * open;
      out[i * 4] = Math.round(c * 255);
      out[i * 4 + 1] = Math.round(Math.max(c, seen[j]! * open) * 255);
      out[i * 4 + 2] = Math.round(Math.min(1, glow[j]! * 2) * open * 255);
      out[i * 4 + 3] = 255;
    }
  }
  return out;
}

/** A light as the view is told of it (render/api.ts setMist): where it stands and whether it is great. */
export interface MistLight {
  x: number;
  z: number;
  great?: boolean;
  id?: string;
}

/** Columns over which the moving front of a spreading light is soft. */
export const MIST_FRONT = 3;
/** Seconds a great light takes to spread to its full reach, and a small one (art-0 fix 2). */
export const SPREAD_GREAT = 1.5;
export const SPREAD_SMALL = 0.5;

/**
 * A change of the light, as the view shows it: the front leaves (x, z) and travels `reach` columns,
 * clearing as it goes (`grow`), or comes in from `reach` to (x, z), the mist closing behind it.
 */
export interface Reveal {
  x: number;
  z: number;
  reach: number;
  grow: boolean;
  seconds: number;
}

const lightKey = (l: MistLight): string => l.id ?? `${l.x},${l.z},${l.great ? 1 : 0}`;

/**
 * What changed between two masks, and where it spreads from: a light added (great before small) is
 * where the light grows from; a light taken away is where the mist closes in to. Told of no lights, the
 * middle of what changed stands in. Null if no column was cleared or lost its light.
 */
export function revealOf(
  size: number,
  before: Uint8Array,
  after: Uint8Array,
  lightsBefore: readonly MistLight[] = [],
  lightsAfter: readonly MistLight[] = [],
): Reveal | null {
  let gained = 0, lost = 0, sx = 0, sz = 0;
  for (let i = 0; i < size * size; i++) {
    const a = before[i] === 2, b = after[i] === 2;
    if (a === b) continue;
    if (b) gained++;
    else lost++;
    sx += (i % size) + 0.5;
    sz += Math.floor(i / size) + 0.5;
  }
  if (gained + lost === 0) return null;
  const grow = gained >= lost;
  const was = new Set(lightsBefore.map(lightKey)), is = new Set(lightsAfter.map(lightKey));
  const pick = (from: readonly MistLight[], not: Set<string>): MistLight | undefined => {
    const changed = from.filter((l) => !not.has(lightKey(l)));
    return changed.find((l) => l.great) ?? changed[0];
  };
  const lamp = grow ? pick(lightsAfter, was) : pick(lightsBefore, is);
  const x = lamp ? lamp.x + 0.5 : sx / (gained + lost), z = lamp ? lamp.z + 0.5 : sz / (gained + lost);
  let far = 0;
  for (let i = 0; i < size * size; i++) {
    if ((before[i] === 2) === (after[i] === 2)) continue;
    far = Math.max(far, Math.hypot((i % size) + 0.5 - x, Math.floor(i / size) + 0.5 - z));
  }
  // The soft field reaches a few columns past the clear ones.
  const reach = far + 2 * CLEAR_SOFT + 1;
  const great = lamp ? !!lamp.great : reach > 12;
  return { x, z, reach, grow, seconds: great ? SPREAD_GREAT : SPREAD_SMALL };
}

/** The front's radius `t` seconds into a reveal (eased out: quick at first, settling), and whether it is done. */
export function frontAt(r: Reveal, t: number): { radius: number; done: boolean } {
  const u = Math.min(1, Math.max(0, t / r.seconds));
  const e = 1 - (1 - u) ** 3;
  const full = r.reach + MIST_FRONT;
  return { radius: r.grow ? e * full : (1 - e) * full, done: u >= 1 };
}

/** How much of the new field shows at a distance `d` from the lamp with the front at `radius` (as the shaders do). */
export function newShare(r: Reveal, radius: number, d: number): number {
  const t = Math.min(1, Math.max(0, (d - (radius - MIST_FRONT)) / MIST_FRONT));
  const k = t * t * (3 - 2 * t);
  return r.grow ? 1 - k : k;
}

/** The field part-way through a reveal (when another change comes before it is done): before and after blended. */
export function blendField(size: number, before: Uint8Array, after: Uint8Array, r: Reveal, radius: number): Uint8Array {
  const out = new Uint8Array(after.length);
  for (let i = 0; i < size * size; i++) {
    const k = newShare(r, radius, Math.hypot((i % size) + 0.5 - r.x, Math.floor(i / size) + 0.5 - r.z));
    for (let c = 0; c < 4; c++) out[i * 4 + c] = Math.round(before[i * 4 + c]! + (after[i * 4 + c]! - before[i * 4 + c]!) * k);
  }
  return out;
}

/**
 * The mist in a shader (LIGHT_MIST): the field at a world point (x, z), the light's front blended in as
 * it moves; past the world's edge, mist as deep as it gets (all zero).
 */
export const MIST_GLSL = /* glsl */ `
uniform sampler2D tMist;     // The Lights: the mist's field (render/mist.ts): r clear, g seen, b lamplight
uniform sampler2D tMistOld;  // ... as it was before the light last changed
uniform vec2 uMistSize;      // the world's size in columns, and one over it
uniform vec4 uMistReveal;    // the light's front: its lamp (x, z, columns), its radius, and 1 growing, -1 closing, 0 still
vec4 mistAt(vec2 xz){
  vec2 mu = xz * uMistSize.y;
  vec2 cuv = clamp(mu, 0.0, 1.0);
  vec4 m = texture(tMist, cuv);
  if (uMistReveal.w != 0.0) {
    float k = smoothstep(uMistReveal.z - ${MIST_FRONT.toFixed(1)}, uMistReveal.z, length(xz - uMistReveal.xy));
    m = mix(texture(tMistOld, cuv), m, uMistReveal.w > 0.0 ? 1.0 - k : k);
  }
  vec2 outside = max(-mu, mu - 1.0);
  return max(outside.x, outside.y) > 0.0 ? vec4(0.0) : m;
}
`;

/**
 * A stand-in mask until the Light owner's exists (CONTRACTS): clear within `reach` columns of (cx, cz),
 * seen within `reach + 8`.
 */
export function standInMask(size: number, cx: number, cz: number, reach = 30): { size: number; bytes: Uint8Array; version: number; lights: { x: number; z: number; great: boolean }[] } {
  const bytes = new Uint8Array(size * size);
  for (let z = 0; z < size; z++) {
    for (let x = 0; x < size; x++) {
      const d = Math.hypot(x + 0.5 - cx, z + 0.5 - cz);
      bytes[z * size + x] = d <= reach ? 2 : d <= reach + 8 ? 1 : 0;
    }
  }
  return { size, bytes, version: 1, lights: [{ x: cx, z: cz, great: true }] };
}
