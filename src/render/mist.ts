// The mist over the one world (The Lights, design section 6; docs/lights/CONTRACTS.md, the view). Pure:
// no Three.js, tested in Node. The view takes the Light owner's mask (a byte a column: 0 unknown, 1 seen,
// 2 clear) and draws from the field made here (shaders/composite.ts, LIGHT_MIST):
//
//   r  clear, soft: 1 where a light reaches, falling to 0 over a few columns past its edge, so the edge
//      of the light is a gradient (and the lamplight ring drawn along it is round, not stepped)
//   g  seen, soft: 1 where the shape of things shows through the mist in pencil
//   b  the lamplight: the light's own glow spilling a little way out into the mist (wider and softer)
//
// A field is made again only when the mask's version changes. Nothing in it moves.

/** Columns over which the light's edge softens, and the seen ground's. */
export const CLEAR_SOFT = 3;
export const SEEN_SOFT = 2;
/** Columns the lamplight spills out into the mist. */
export const GLOW_SOFT = 6;

/** Three passes of a box blur of radius `r` over a size × size field (close to a Gaussian), in place. */
function blur(f: Float32Array, size: number, r: number): void {
  if (r <= 0) return;
  const tmp = new Float32Array(size);
  const n = 2 * r + 1;
  for (let pass = 0; pass < 3; pass++) {
    for (let axis = 0; axis < 2; axis++) {
      for (let line = 0; line < size; line++) {
        const at = (i: number): number => (axis === 0 ? line * size + i : i * size + line);
        // Past the world's edge counts as the edge column (the edge never brightens or darkens).
        let acc = 0;
        for (let i = -r; i <= r; i++) acc += f[at(Math.min(size - 1, Math.max(0, i)))]!;
        for (let i = 0; i < size; i++) {
          tmp[i] = acc / n;
          acc += f[at(Math.min(size - 1, i + r + 1))]! - f[at(Math.max(0, i - r))]!;
        }
        for (let i = 0; i < size; i++) f[at(i)] = tmp[i]!;
      }
    }
  }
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
    // Clear land stays clear right to its edge: the field is pushed up so its half-way lies a column out.
    const c = Math.min(1, clear[i]! * 2);
    out[i * 4] = Math.round(c * 255);
    out[i * 4 + 1] = Math.round(Math.max(c, seen[i]!) * 255);
    out[i * 4 + 2] = Math.round(Math.min(1, glow[i]! * 2) * 255);
    out[i * 4 + 3] = 255;
  }
  return out;
}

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
