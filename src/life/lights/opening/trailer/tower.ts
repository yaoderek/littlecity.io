// The Great Lighthouse of the opening film, read from its file: baked once (./tower.bake.ts, tools/film/bake-tower.mjs), the same on every
// start, so that no machine has to build it while a player waits in the dark. Owner: Slice.
//
// The file (deflated): a line of JSON with its length before it (four bytes); the outline; the drawing's corners, each kind once, a byte of
// all of them after another, each as its difference from the one before; and which of them each corner is, three bytes, how far back from the newest.

import type { Packed } from '../../films/ink/pack';
import url from './tower.bin?url';

export interface Tower {
  packed: Packed;
  /** Where it stands about its own middle. */
  at: number[];
  /** The tower's own outline as the film's eye sees it, for the morning: `w` across and `h` high, a byte each (1: tower); `across`: its breadth for its height. */
  outline: { w: number; h: number; across: number; on: Uint8Array };
}

/** Where it stands in the film, how large, how it is turned. */
export const TOWER: { at: [number, number, number]; size: number; turn: number } = { at: [-330, -14, -1500], size: 13.5, turn: 0.42 };
const CORNER = 16;

/** The file's bytes, before they are deflated. */
export function write(t: Tower): Uint8Array {
  const n = t.packed.corners, u32 = new Uint32Array(t.packed.bytes), kinds = new Map<string, number>(), first: number[] = [], which = new Uint8Array(n * 3);
  for (let i = 0; i < n; i++) {
    const key = u32.subarray(i * 4, i * 4 + 4).join(), newest = kinds.size;
    let k = kinds.get(key);
    if (k === undefined) {
      kinds.set(key, (k = newest));
      first.push(i);
    }
    for (let b = 0; b < 3; b++) which[b * n + i] = ((newest - k) >>> (8 * b)) & 255;
  }
  const from = new Uint8Array(t.packed.bytes), m = first.length, planes = new Uint8Array(m * CORNER);
  for (let b = 0; b < CORNER; b++) for (let j = 0, was = 0; j < m; j++) {
    const v = from[first[j]! * CORNER + b]!;
    planes[b * m + j] = v - was;
    was = v;
  }
  const { w, h, across, on } = t.outline, head = new TextEncoder().encode(JSON.stringify({ corners: n, kinds: m, lo: t.packed.lo, size: t.packed.size, at: t.at, w, h, across }));
  const out = new Uint8Array(4 + head.length + on.length + planes.length + which.length);
  new DataView(out.buffer).setUint32(0, head.length, true);
  let o = 4;
  for (const part of [head, on, planes, which]) {
    out.set(part, o);
    o += part.length;
  }
  return out;
}

/** The other way. */
export function read(bytes: Uint8Array): Tower {
  const long = new DataView(bytes.buffer, bytes.byteOffset).getUint32(0, true), head = JSON.parse(new TextDecoder().decode(bytes.subarray(4, 4 + long))) as { corners: number; kinds: number; lo: Packed['lo']; size: Packed['size']; at: number[]; w: number; h: number; across: number };
  const { corners: n, kinds: m, w, h } = head;
  let o = 4 + long;
  const on = bytes.slice(o, (o += w * h)), planes = bytes.subarray(o, (o += m * CORNER)), which = bytes.subarray(o, o + n * 3), each = new Uint8Array(m * CORNER);
  for (let b = 0; b < CORNER; b++) for (let j = 0, was = 0; j < m; j++) each[j * CORNER + b] = was = (was + planes[b * m + j]!) & 255;
  const kinds = new Uint32Array(each.buffer), out = new Uint32Array(n * 4);
  for (let i = 0, newest = 0; i < n; i++) {
    const back = which[i]! | (which[n + i]! << 8) | (which[2 * n + i]! << 16), k = (newest - back) * 4;
    if (!back) newest++;
    out[i * 4] = kinds[k]!;
    out[i * 4 + 1] = kinds[k + 1]!;
    out[i * 4 + 2] = kinds[k + 2]!;
    out[i * 4 + 3] = kinds[k + 3]!;
  }
  return { packed: { bytes: out.buffer, corners: n, lo: head.lo, size: head.size }, at: head.at, outline: { w, h, across: head.across, on } };
}

let coming: Promise<Uint8Array> | null = null;
/** Sent for, once: called as soon as a new Empire is begun, long before the film asks for it. */
export function sendForTower(): Promise<Uint8Array> {
  return (coming ??= fetch(url).then(async (r) => {
    if (!r.ok || !r.body) throw new Error(`the lighthouse: ${r.status}`);
    return new Uint8Array(await new Response(r.body.pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer());
  }));
}
/** The tower, once. */
export async function towerFile(): Promise<Tower> {
  const bytes = await sendForTower();
  coming = null;
  return read(bytes);
}
