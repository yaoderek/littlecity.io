// The mist's two fields as the view keeps them (Platform 33): the newest, and the one from before the light last
// changed, which the page shows outside the spreading front (./mist.ts, revealOf). Every change of the light made both
// again over the whole chart, a million columns, and sent both to the card whole: 15 to 35 ms for a house at the light's
// edge. A house changes a few dozen columns: here both are kept for good and brought on in place, only where they
// change, and what was written is told, so that only that is sent. The same bytes as made whole (mist-fields.test.ts).
// (Platform 35) The one before is the newest but for the columns the light changed: those alone are kept beside it while a
// front spreads (`before`), and the same for the picture's explored channel while it eases (`Ease`). Three fields of a big
// world, 4 MB each, were held for good.
// Pure: no Three.js.

import { tellGrown } from './claim';
import { frontAt, maskChange, mistField, newShare, patchField, patchRect, revealOf, seenPatch, seenRect, type MistLight, type MistRect, type Reveal } from './mist';

const union = (a: MistRect | null, b: MistRect): MistRect => (a ? [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[2], b[2]), Math.max(a[3], b[3])] : b);
const holds = (r: MistRect, x: number, z: number): boolean => x >= r[0] && z >= r[1] && x < r[2] && z < r[3];

/** What a change wrote (columns), and whether the light changed, not only what is explored. */
export interface MistChange {
  light: boolean;
  field: MistRect;
  old: MistRect;
  /** Where only what is explored changed: the explored channel of `field`'s columns before, row by row. */
  was?: Uint8Array;
}

/** Texels of some columns of a field, row by row. */
interface Patch {
  rect: MistRect;
  data: Uint8Array;
}
/** The columns of a field of `size`. */
function cut(size: number, field: Uint8Array, rect: MistRect): Uint8Array {
  const [x0, z0, x1, z1] = rect, w = (x1 - x0) * 4, out = new Uint8Array(w * (z1 - z0));
  for (let z = z0; z < z1; z++) out.set(field.subarray((z * size + x0) * 4, (z * size + x1) * 4), (z - z0) * w);
  return out;
}
/** `patch` laid over `data`, the texels of `rect`. */
function lay(data: Uint8Array, rect: MistRect, patch: Patch): Uint8Array {
  const [px0, pz0, px1, pz1] = patch.rect, pw = px1 - px0, w = rect[2] - rect[0];
  const x0 = Math.max(px0, rect[0]), x1 = Math.min(px1, rect[2]);
  if (x0 < x1) for (let z = Math.max(pz0, rect[1]); z < Math.min(pz1, rect[3]); z++) data.set(patch.data.subarray(((z - pz0) * pw + x0 - px0) * 4, ((z - pz0) * pw + x1 - px0) * 4), ((z - rect[1]) * w + x0 - rect[0]) * 4);
  return data;
}

export class MistFields {
  /** The mist's field now. */
  readonly field: Uint8Array;
  /** The mask they are of (our own copy: the Empire writes on in its own). */
  readonly bytes: Uint8Array;
  /** The light spreading, and since when (seconds). */
  spread: { r: Reveal; from: number } | null = null;
  /** The field as it was before the light last changed, where it may differ: shown outside the front while it spreads. */
  private before: Patch | null = null;
  /** Columns told of the one before (`old`) that are not the newest's. */
  private apart: MistRect | null = null;
  private lights: readonly MistLight[];
  /** `showing`'s answer, and where the fields changed since. */
  private shows: { chunk: number; on: Uint8Array } | null = null;
  private stale: MistRect | null = null;

  constructor(
    readonly size: number,
    bytes: Uint8Array,
    lights: readonly MistLight[] = [],
  ) {
    this.field = mistField(size, bytes);
    this.bytes = bytes.slice();
    this.lights = lights.map((l) => ({ ...l }));
  }

  /** The one before, whole (made for the asker: for tests and tools). */
  get old(): Uint8Array {
    return this.oldOf([0, 0, this.size, this.size]);
  }
  /** Where the one before may differ from the newest. */
  get differs(): MistRect | null {
    return this.before?.rect ?? null;
  }
  /** The texels of some columns of the one before. */
  oldOf(rect: MistRect): Uint8Array {
    const out = cut(this.size, this.field, rect);
    return this.before ? lay(out, rect, this.before) : out;
  }
  nowOf(rect: MistRect): Uint8Array {
    return cut(this.size, this.field, rect);
  }
  /** The front is done: the one before is shown nowhere. */
  settled(): void {
    this.spread = this.before = null;
  }

  /** The mask as it is now, `now` in seconds. Returns what was written; null: nothing differs. */
  change(bytes: Uint8Array, lights: readonly MistLight[], now: number): MistChange | null {
    const { size } = this, ch = maskChange(size, this.bytes, bytes);
    const lamps = this.lights;
    this.lights = lights.map((l) => ({ ...l }));
    if (!ch) return null;
    if (!this.spread) this.before = null;
    let out = ch.clear ? this.lit(bytes, lamps, now, ch.lit) : this.explored(bytes, ch.rect);
    // (Sea 49) An area opening while her lamp moves in it: the light's edge is worked out only where it changed, not over
    // the whole of the area (a hundred and fifty columns a side, many times a second).
    if (ch.clear && (ch.rect[0] < ch.lit[0] || ch.rect[1] < ch.lit[1] || ch.rect[2] > ch.lit[2] || ch.rect[3] > ch.lit[3])) {
      const at = seenPatch(size, bytes, this.field, ch.rect), kept = this.before;
      // (What is explored is the newest in both, as in `lit`.)
      if (kept) {
        const [kx0, kz0, kx1, kz1] = kept.rect, x0 = Math.max(kx0, at[0]), x1 = Math.min(kx1, at[2]);
        for (let z = Math.max(kz0, at[1]); z < Math.min(kz1, at[3]); z++) for (let x = x0; x < x1; x++) kept.data[((z - kz0) * (kx1 - kx0) + x - kx0) * 4 + 1] = this.field[(z * size + x) * 4 + 1]!;
      }
      out = { light: true, field: union(out.field, at), old: union(out.old, at) };
    }
    const [x0, z0, x1, z1] = ch.rect;
    for (let z = z0; z < z1; z++) this.bytes.set(bytes.subarray(z * size + x0, z * size + x1), z * size + x0);
    this.stale = union(union(this.stale, out.field), out.old);
    return out;
  }

  /**
   * For each square of `chunk` columns a side: 1 if any column of it is seen, lit or near the light's edge in either
   * field (the edge channel: 255 from about eight columns out, ./mist.ts edgeDistance). Kept, and only the squares that
   * changed looked at again.
   */
  showing(chunk: number): Uint8Array {
    const { size, field, before } = this, n = Math.ceil(size / chunk);
    if (this.shows?.chunk !== chunk) {
      this.shows = { chunk, on: new Uint8Array(n * n) };
      this.stale = [0, 0, size, size];
    }
    const { on } = this.shows;
    if (!this.stale) return on;
    const any = (f: Uint8Array, of: MistRect, x0: number, z0: number): boolean => {
      const w = of[2] - of[0], ax = Math.max(x0, of[0]), bx = Math.min(of[2], x0 + chunk);
      for (let z = Math.max(z0, of[1]), z1 = Math.min(of[3], z0 + chunk); z < z1; z++)
        for (let i = ((z - of[1]) * w + ax - of[0]) * 4, end = ((z - of[1]) * w + bx - of[0]) * 4; i < end; i += 4) if (f[i + 1]! > 0 || f[i + 3]! > 0 || f[i]! < 255) return true;
      return false;
    };
    const [x0, z0, x1, z1] = this.stale, all: MistRect = [0, 0, size, size];
    for (let cz = Math.floor(z0 / chunk); cz * chunk < z1; cz++)
      for (let cx = Math.floor(x0 / chunk); cx * chunk < x1; cx++) on[cz * n + cx] = any(field, all, cx * chunk, cz * chunk) || (before !== null && any(before.data, before.rect, cx * chunk, cz * chunk)) ? 1 : 0;
    this.stale = null;
    return on;
  }

  /** Only what is explored changed (the boat sailing on), also while a light spreads: her track never waits for a front. */
  private explored(bytes: Uint8Array, rect: MistRect): MistChange {
    const { size, field, before } = this, [x0, z0, x1, z1] = seenRect(size, rect);
    const was = new Uint8Array((x1 - x0) * (z1 - z0));
    for (let z = z0, k = 0; z < z1; z++) for (let x = x0; x < x1; x++) was[k++] = field[(z * size + x) * 4 + 1]!;
    const at = seenPatch(size, bytes, field, rect);
    if (before) seenPatch(size, bytes, before.data, rect, before.rect);
    const old = this.spread ? at : union(this.apart, at);
    if (!this.spread) this.apart = null;
    return { light: false, field: at, old, was };
  }

  /**
   * The light spreads from the lamp that changed (or the mist closes in to it): the old field becomes what is shown now
   * (a change that comes before the last is done starts from where that one had got to), the new one follows the mask.
   */
  private lit(bytes: Uint8Array, lamps: readonly MistLight[], now: number, rect: MistRect): MistChange {
    const { size, field, spread, before } = this;
    const r = revealOf(size, this.bytes, bytes, lamps, this.lights, rect)!;
    if (before && spread) this.blend(before, spread.r, frontAt(spread.r, now - spread.from).radius);
    const at = patchRect(size, rect), kept = union(before?.rect ?? null, at), data = this.oldOf(kept);
    patchField(size, bytes, rect, field);
    // What is explored is always the newest, in both: only the light's edge waits for its front.
    for (let z = kept[1], k = 1; z < kept[3]; z++) for (let x = kept[0]; x < kept[2]; x++, k += 4) data[k] = field[(z * size + x) * 4 + 1]!;
    this.before = { rect: kept, data };
    // (Told of both: where they were apart, and where the new one is now.)
    const old = union(this.apart, kept);
    this.apart = kept;
    this.spread = { r, from: now };
    if (r.grow) tellGrown(r.x, r.z, r.reach, r.seconds);
    return { light: true, field: at, old };
  }

  /** (blendField, ./mist.ts, over the columns kept.) */
  private blend({ rect: [x0, z0, x1, z1], data }: Patch, r: Reveal, radius: number): void {
    for (let z = z0, c = 0; z < z1; z++)
      for (let x = x0; x < x1; x++, c += 4) {
        const k = newShare(r, radius, Math.hypot(x + 0.5 - r.x, z + 0.5 - r.z)), to = (z * this.size + x) * 4;
        if (k > 0) for (let q = 0; q < 4; q++) data[c + q] = Math.round(data[c + q]! + (this.field[to + q]! - data[c + q]!) * k);
      }
  }
}

/**
 * Newly explored ground coming out of the mist: the picture's explored channel steps to the field's over a moment, and
 * is kept only where it has not got there.
 */
export class Ease {
  private at: { rect: MistRect; g: Uint8Array } | null = null;
  constructor(private readonly of: MistFields) {}
  get rect(): MistRect | null {
    return this.at?.rect ?? null;
  }
  /** What is explored changed. */
  from(ch: MistChange): void {
    const { field, size } = this.of, had = this.at, rect = union(had?.rect ?? null, ch.field), [x0, z0, x1, z1] = rect;
    const g = new Uint8Array((x1 - x0) * (z1 - z0)), place = (r: MistRect, x: number, z: number): number => (z - r[1]) * (r[2] - r[0]) + x - r[0];
    for (let z = z0, k = 0; z < z1; z++) for (let x = x0; x < x1; x++, k++) g[k] = had && holds(had.rect, x, z) ? had.g[place(had.rect, x, z)]! : ch.was && holds(ch.field, x, z) ? ch.was[place(ch.field, x, z)]! : field[(z * size + x) * 4 + 1]!;
    this.at = { rect, g };
  }
  /** One step of it: the columns that moved. */
  step(by: number): MistRect | null {
    if (!this.at) return null;
    const { field, size } = this.of, { rect: [x0, z0, x1, z1], g } = this.at;
    let a = z1, b = z0, left = false;
    for (let z = z0, k = 0; z < z1; z++)
      for (let x = x0; x < x1; x++, k++) {
        const d = field[(z * size + x) * 4 + 1]! - g[k]!;
        if (d === 0) continue;
        g[k] = g[k]! + Math.max(-by, Math.min(by, d));
        a = Math.min(a, z);
        b = z + 1;
        if (Math.abs(d) > by) left = true;
      }
    if (!left) this.at = null;
    return a < b ? [x0, a, x1, b] : null;
  }
  /** There at once. Returns where it was still on its way. */
  end(): MistRect | null {
    const rect = this.rect;
    this.at = null;
    return rect;
  }
  /** The texels of some columns as the picture has them. */
  shownOf(rect: MistRect): Uint8Array {
    const out = this.of.nowOf(rect), had = this.at;
    if (had) for (let z = rect[1], k = 1; z < rect[3]; z++) for (let x = rect[0]; x < rect[2]; x++, k += 4) if (holds(had.rect, x, z)) out[k] = had.g[(z - had.rect[1]) * (had.rect[2] - had.rect[0]) + x - had.rect[0]]!;
    return out;
  }
}
