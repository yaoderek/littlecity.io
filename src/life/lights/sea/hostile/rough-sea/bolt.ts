// (Sea 41b) A storm's bolt as the player sees it: out of the sky down onto what it strikes. Derek saw it begin at a cut
// end in the middle of the picture, from the helm's high view. So it is drawn square to whatever eye there is, from its
// strike up past the picture's top, and as fine at any distance: its height and breadth are shares of the picture, worked
// out each frame (`boltPose`). Its zigzag is the opening's (../../../opening/sea-art.ts), drawn thinner.

import { CELL_H } from '@/core/grid';
import { airborne } from '@/gen/airborne';
import { MeshBuilder, PATTERN, type MeshData } from '@/gen/mesh';
import { BOLT_TALL, boltStrokes } from '@/life/lights/opening/sea-art';
import type { AppView } from '@/life/lights/view';
import { cached } from '@/parts/lights/art';

export const BOLT = {
  /** How far past the picture's top it begins (of half the picture's height). */
  past: 0.14,
  /** Its breadth: this share of its height, and this of half the picture's height (a short one is not a scribble). */
  wide: 0.4,
  least: 0.32,
  /** The white core and the light round it, as shares of its breadth's unit; the light's strength. */
  core: 0.0095,
  halo: 0.13,
  light: 3.6,
} as const;

/** The strokes of one look, a unit tall, the main one's foot at the origin; each point with half its breadth there (1 the main stroke's, at its top). */
function unitStrokes(look: number): { x: number; y: number; w: number }[][] {
  const strokes = boltStrokes(look), foot = strokes[0]!.pts.at(-1)![0];
  // Fining down toward the strike, a fork to nothing.
  return strokes.map((s) => s.pts.map(([x, y], i) => ({ x: (x - foot) / BOLT_TALL, y: y / BOLT_TALL, w: 0.5 * s.w * (1 - (s.w < 1 ? 0.8 : 0.4) * (i / (s.pts.length - 1))) })));
}

/** One bolt's core, white, a unit tall, its foot at the origin. */
export function skyBoltMesh(look: number): MeshData {
  return cached(`sky-bolt-2:${look % 3}`, () => {
    const b = new MeshBuilder({ ink: `sky-bolt-${look % 3}` });
    b.setPattern(airborne(PATTERN.glow)).setInk('bolt').setColor('#ffffff');
    for (const s of unitStrokes(look))
      for (let i = 0; i + 1 < s.length; i++) {
        const { x: ax, y: ay } = s[i]!, { x: bx, y: by } = s[i + 1]!, w0 = s[i]!.w * BOLT.core, w1 = s[i + 1]!.w * BOLT.core;
        const l = Math.hypot(bx - ax, by - ay) || 1, ux = (bx - ax) / l, uy = (by - ay) / l;
        const ex = ux * w0 * 0.6, ey = uy * w0 * 0.6;
        b.quad([ax + uy * w0 - ex, ay - ux * w0 - ey, 0], [bx + uy * w1 + ex, by - ux * w1 + ey, 0], [bx - uy * w1 + ex, by + ux * w1 + ey, 0], [ax - uy * w0 - ex, ay + ux * w0 - ey, 0]);
      }
    return b.build();
  });
}

/** The light round it: soft from the core out, laid over the page with no pen line (a lighthouse beam's light); its strength is param a. */
export function boltHaloMesh(look: number): MeshData {
  return cached(`sky-bolt-halo-2:${look % 3}`, () => {
    const b = new MeshBuilder({ ink: `sky-bolt-halo-${look % 3}` });
    b.setPattern(airborne(PATTERN.beam)).setInk('halo').setColor('#ffffff');
    for (const s of unitStrokes(look))
      for (let i = 0; i + 1 < s.length; i++) {
        // (Closing to a point over its last few steps.)
        const p = s[i]!, q = s[i + 1]!, end = s.length - 1;
        const w0 = p.w * BOLT.halo * Math.min(1, (end - i) / 5), w1 = q.w * BOLT.halo * Math.min(1, (end - i - 1) / 5);
        // (Level across at every joint, so the pieces meet with neither a gap nor a doubled light.)
        for (const side of [-1, 1]) {
          const at: [number, number, number][] = [[p.x, p.y, 0], [q.x, q.y, 0], [q.x + side * w1, q.y, 0], [p.x + side * w0, p.y, 0]];
          if (side > 0) b.quad(at[0]!, at[1]!, at[2]!, at[3]!, { edge: [0, 0, 1, 1] });
          else b.quad(at[3]!, at[2]!, at[1]!, at[0]!, { edge: [1, 1, 0, 0] });
        }
      }
    return b.build();
  });
}

const DEG = Math.PI / 180;

/** Where a bolt striking (x, y, z) stands for this view, into `out`; false if the strike is behind the eye or over the picture's top. */
export function boltPose(view: AppView | undefined, x: number, y: number, z: number, out: number[]): boolean {
  const eye = view?.getEyeCamera?.() as { eye: readonly number[]; yaw: number; pitch: number; fov: number } | null | undefined;
  const cam = eye ? null : (view?.getCamera?.() as { yaw: number; pitch: number; zoom: number; target: readonly number[] } | undefined);
  if (!eye && !cam) return false;
  const yaw = (eye ?? cam!).yaw * DEG, pitch = (eye ? -eye.pitch : cam!.pitch) * DEG;
  const c = Math.cos(yaw), s = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
  // The picture's up, in the world; and half its height there, where the strike is.
  const ux = -s * sp, uy = cp, uz = -c * sp;
  const dx = x - (eye ? eye.eye[0]! : cam!.target[0]!), dy = y - (eye ? eye.eye[1]! : cam!.target[1]! * CELL_H), dz = z - (eye ? eye.eye[2]! : cam!.target[2]!);
  const half = eye ? -(dx * s * cp + dy * sp + dz * c * cp) * Math.tan((eye.fov * DEG) / 2) : 24 / cam!.zoom;
  const tall = half * (1 + BOLT.past) - (dx * ux + dy * uy + dz * uz);
  if (half <= 0.05 || tall <= half * BOLT.past) return false;
  const wide = tall * BOLT.wide + half * BOLT.least;
  out[0] = c * wide; out[1] = 0; out[2] = -s * wide; out[3] = 0;
  out[4] = ux * tall; out[5] = uy * tall; out[6] = uz * tall; out[7] = 0;
  out[8] = s * cp; out[9] = sp; out[10] = c * cp; out[11] = 0;
  out[12] = x; out[13] = y; out[14] = z; out[15] = 1;
  return true;
}
