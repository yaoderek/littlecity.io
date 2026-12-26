// The mist's two fields as the view keeps them (Platform 33): the newest, and the one from before the light last
// changed, which the page shows outside the spreading front (./mist.ts, revealOf). Every change of the light made both
// again over the whole chart, a million columns, and sent both to the card whole: 15 to 35 ms for a house at the light's
// edge. A house changes a few dozen columns: here both are kept for good and brought on in place, only where they
// change, and what was written is told, so that only that is sent. The same bytes as made whole (mist-fields.test.ts).
// Pure: no Three.js.

import { tellGrown } from './claim';
import { blendField, exploredInto, frontAt, maskChange, mistField, patchField, revealOf, seenPatch, type MistLight, type MistRect, type Reveal } from './mist';

const union = (a: MistRect | null, b: MistRect): MistRect => (a ? [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[2], b[2]), Math.max(a[3], b[3])] : b);

/** What a change wrote (columns), and whether the light changed, not only what is explored. */
export interface MistChange {
  light: boolean;
  field: MistRect;
  old: MistRect;
}

export class MistFields {
  /** The mist's field now. */
  readonly field: Uint8Array;
  /** The field as it was before the light last changed: shown outside the front while it spreads, else not at all. */
  readonly old: Uint8Array;
  /** The mask they are of (our own copy: the Empire writes on in its own). */
  readonly bytes: Uint8Array;
  /** The light spreading, and since when (seconds). */
  spread: { r: Reveal; from: number } | null = null;
  /** Where the two may differ. */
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
    this.old = this.field.slice();
    this.bytes = bytes.slice();
    this.lights = lights.map((l) => ({ ...l }));
  }

  /** The mask as it is now, `now` in seconds. Returns what was written; null: nothing differs. */
  change(bytes: Uint8Array, lights: readonly MistLight[], now: number): MistChange | null {
    const { size } = this, ch = maskChange(size, this.bytes, bytes);
    const before = this.lights;
    this.lights = lights.map((l) => ({ ...l }));
    if (!ch) return null;
    let out = ch.clear ? this.lit(bytes, before, now, ch.lit) : this.explored(bytes, ch.rect);
    // (Sea 49) An area opening while her lamp moves in it: the light's edge is worked out only where it changed, not over
    // the whole of the area (a hundred and fifty columns a side, many times a second).
    if (ch.clear && (ch.rect[0] < ch.lit[0] || ch.rect[1] < ch.lit[1] || ch.rect[2] > ch.lit[2] || ch.rect[3] > ch.lit[3])) {
      const at = seenPatch(size, bytes, this.field, ch.rect);
      exploredInto(size, this.old, this.field, at);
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
    const { size, field, old } = this, n = Math.ceil(size / chunk);
    if (this.shows?.chunk !== chunk) {
      this.shows = { chunk, on: new Uint8Array(n * n) };
      this.stale = [0, 0, size, size];
    }
    const { on } = this.shows;
    if (!this.stale) return on;
    const any = (f: Uint8Array, x0: number, z0: number): boolean => {
      for (let z = z0, z1 = Math.min(size, z0 + chunk); z < z1; z++)
        for (let i = (z * size + x0) * 4, end = (z * size + Math.min(size, x0 + chunk)) * 4; i < end; i += 4) if (f[i + 1]! > 0 || f[i + 3]! > 0 || f[i]! < 255) return true;
      return false;
    };
    const [x0, z0, x1, z1] = this.stale;
    for (let cz = Math.floor(z0 / chunk); cz * chunk < z1; cz++) for (let cx = Math.floor(x0 / chunk); cx * chunk < x1; cx++) on[cz * n + cx] = any(field, cx * chunk, cz * chunk) || any(old, cx * chunk, cz * chunk) ? 1 : 0;
    this.stale = null;
    return on;
  }

  /** Only what is explored changed (the boat sailing on), also while a light spreads: her track never waits for a front. */
  private explored(bytes: Uint8Array, rect: MistRect): MistChange {
    const { size, field, old } = this, at = seenPatch(size, bytes, field, rect);
    if (this.spread) seenPatch(size, bytes, old, rect);
    else this.bring(at);
    return { light: false, field: at, old: at };
  }

  /**
   * The light spreads from the lamp that changed (or the mist closes in to it): the old field becomes what is shown now
   * (a change that comes before the last is done starts from where that one had got to), the new one follows the mask.
   */
  private lit(bytes: Uint8Array, before: readonly MistLight[], now: number, rect: MistRect): MistChange {
    const { size, field, old, spread } = this;
    const r = revealOf(size, this.bytes, bytes, before, this.lights, rect)!;
    const was = this.apart;
    if (was && spread) blendField(size, old, field, spread.r, frontAt(spread.r, now - spread.from).radius, was);
    else if (was) this.bring(was);
    const at = patchField(size, bytes, rect, field);
    // (Written in both: where they were apart, and where the new one is now.)
    const both = union(was, at);
    this.apart = spread ? both : at;
    // What is explored is always the newest, in both: only the light's edge waits for its front.
    exploredInto(size, old, field, both);
    this.spread = { r, from: now };
    if (r.grow) tellGrown(r.x, r.z, r.reach, r.seconds);
    return { light: true, field: at, old: both };
  }

  /** The old field brought up to the new one within `rect`. */
  private bring([x0, z0, x1, z1]: MistRect): void {
    const { size, field, old } = this;
    for (let z = z0; z < z1; z++) old.set(field.subarray((z * size + x0) * 4, (z * size + x1) * 4), (z * size + x0) * 4);
  }
}
