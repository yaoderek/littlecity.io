// Masonry on a giant's scale (Lighthouses 11): what the great lighthouses are drawn from. Owner: Lighthouses.
//
// A drum is a ring of flat bays (a prism of `n` sides, its first side facing +Z), so a wall can be cut into: a bay with an
// arch has a real reveal and a back wall, and throws a real shadow. Courses, cornices and roofs are turned round the same
// sides (`turned`). Frame: the tower's axis at the origin, y up, in world units.

import { compose, rotationY, translation, type Vec3 } from '@/core/mat4';
import { PATTERN, type MeshBuilder } from '@/gen/mesh';
import { ball, TAU } from '@/parts/monuments/kit';

export interface Paint {
  color: string;
  pattern?: number;
  ink: string;
}
export const paint = (b: MeshBuilder, p: Paint, f: () => void): void => void b.with({ color: p.color, pattern: p.pattern ?? PATTERN.none, ink: p.ink }, f);

/** A profile of [radius to the middle of a side, y] turned round `n` sides. From 20 sides on it is drawn round. */
export function turned(b: MeshBuilder, n: number, profile: readonly (readonly [number, number])[], o: { top?: boolean; round?: boolean } = {}): void {
  const k = 1 / Math.cos(Math.PI / n);
  b.lathe(profile.map(([r, y]): [number, number] => [r * k, y]), { segments: n, smooth: o.round ?? n >= 20, start: Math.PI / 2 - Math.PI / n, capTop: o.top });
}

/** Each side of a drum of `n` sides `r` from the axis at height y: `f` draws in the side's own frame (its foot's middle at the origin, +Z out, +X to the viewer's right), told its width. */
export function sides(b: MeshBuilder, n: number, r: number, y: number, f: (i: number, w: number) => void, turn = 0): void {
  const w = 2 * r * Math.tan(Math.PI / n);
  for (let i = 0; i < n; i++) b.at(compose(rotationY(turn + (i / n) * TAU), translation(0, y, r)), () => f(i, w));
}

export interface Arch {
  /** The opening: its width, its sill and its crown over the bay's foot; how deep it is cut. */
  w: number;
  sill: number;
  top: number;
  deep: number;
  /** Its head pointed rather than round. */
  pointed?: boolean;
  /** Its middle's x in the bay. */
  x?: number;
  cuts?: number;
}
/** The opening's edge from its left foot up, over and down to its right foot. */
export function archLine(a: Arch): [number, number][] {
  const r = a.w / 2, n = a.cuts ?? (a.w > 1.5 ? 10 : 6), x = a.x ?? 0, rise = a.pointed ? a.w * 0.95 : r, out: [number, number][] = [[x - r, a.sill]];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    // (Pointed: two arcs that meet at the crown.)
    if (a.pointed) {
      const s = Math.abs(1 - 2 * t), h = Math.sqrt(Math.max(0, 1 - s ** 1.7));
      out.push([x + (t < 0.5 ? -1 : 1) * r * s, a.top - rise + rise * h]);
    } else out.push([x - r * Math.cos(Math.PI * t), a.top - r + r * Math.sin(Math.PI * t)]);
  }
  out.push([x + r, a.sill]);
  return out;
}

/** A wall `w` wide from y 0 to h with one arched opening cut into it: its face, the opening's reveal, and its back wall (left out with no `back`: open). */
export function bay(b: MeshBuilder, w: number, h: number, a: Arch, wall: Paint, reveal: Paint, back?: Paint): void {
  const line = archLine(a), l = -w / 2, r = w / 2, x = a.x ?? 0;
  paint(b, wall, () => {
    if (x - a.w / 2 - l > 1e-3) b.quad([l, 0, 0], [x - a.w / 2, 0, 0], [x - a.w / 2, h, 0], [l, h, 0]);
    if (r - x - a.w / 2 > 1e-3) b.quad([x + a.w / 2, 0, 0], [r, 0, 0], [r, h, 0], [x + a.w / 2, h, 0]);
    if (a.sill > 1e-3) b.quad([x - a.w / 2, 0, 0], [x + a.w / 2, 0, 0], [x + a.w / 2, a.sill, 0], [x - a.w / 2, a.sill, 0]);
    for (let i = 1; i + 2 < line.length; i++) {
      const p = line[i]!, q = line[i + 1]!;
      b.quad([p[0], p[1], 0], [q[0], q[1], 0], [q[0], h, 0], [p[0], h, 0]);
    }
  });
  paint(b, reveal, () => {
    for (let i = 0; i + 1 < line.length; i++) {
      const p = line[i]!, q = line[i + 1]!;
      if (Math.abs(p[0] - q[0]) + Math.abs(p[1] - q[1]) > 1e-4) b.quad([p[0], p[1], 0], [p[0], p[1], -a.deep], [q[0], q[1], -a.deep], [q[0], q[1], 0]);
    }
    b.quad([x - a.w / 2, a.sill, 0], [x + a.w / 2, a.sill, 0], [x + a.w / 2, a.sill, -a.deep], [x - a.w / 2, a.sill, -a.deep]);
  });
  if (back) paint(b, back, () => b.polygon([...line].reverse().map(([px, py]): Vec3 => [px, py, -a.deep])));
}

/** A raised band round an opening, `wide` across and `proud` of the wall. */
export function archBand(b: MeshBuilder, a: Arch, wide: number, proud: number, p: Paint): void {
  const inner = archLine(a), outer = archLine({ ...a, w: a.w + wide * 2, top: a.top + wide * (a.pointed ? 1.5 : 1) });
  paint(b, p, () => {
    for (let i = 0; i + 1 < inner.length; i++) {
      const [p0, p1, q0, q1] = [inner[i]!, inner[i + 1]!, outer[i]!, outer[i + 1]!];
      if (Math.abs(p0[0] - p1[0]) + Math.abs(p0[1] - p1[1]) < 1e-4) continue;
      b.quad([q0[0], q0[1], proud], [p0[0], p0[1], proud], [p1[0], p1[1], proud], [q1[0], q1[1], proud]);
      b.quad([q0[0], q0[1], 0], [q0[0], q0[1], proud], [q1[0], q1[1], proud], [q1[0], q1[1], 0]);
    }
  });
}

/** A window on a flat wall: a proud stone round-headed frame and its pane. (x, y): the middle of its sill. */
export function pane(b: MeshBuilder, x: number, y: number, w: number, h: number, frame: Paint, glass: Paint, z = 0): void {
  const a: Arch = { w, sill: y, top: y + h, deep: 0, x, cuts: 5 };
  archBand(b, a, w * 0.22, 0.09, frame);
  paint(b, frame, () => b.box([x - w * 0.85, y - 0.12, z], [x + w * 0.85, y, z + 0.2], { skip: ['n'] }));
  paint(b, glass, () => b.polygon([...archLine(a)].reverse().map(([px, py]): Vec3 => [px, py, z + 0.03])));
}

/** A cornice round a drum: stepped out by `out` over `h`, with a flat top. */
export function cornice(b: MeshBuilder, n: number, r: number, y: number, h: number, out: number, p: Paint, inner = r - 0.5): void {
  paint(b, p, () => turned(b, n, [[r, y], [r + out * 0.3, y + h * 0.22], [r + out * 0.3, y + h * 0.42], [r + out * 0.8, y + h * 0.68], [r + out, y + h * 0.72], [r + out, y + h], [inner, y + h]]));
}

/** Corbels under a gallery: `n` stone brackets reaching out from r to R, their tops at y. */
export function corbels(b: MeshBuilder, n: number, r: number, R: number, y: number, tall: number, wide: number, p: Paint): void {
  paint(b, p, () => sides(b, n, r, y, () => {
    const d = R - r, w = wide / 2, prof: [number, number][] = [[-0.1, -tall], [d * 0.28, -tall * 0.72], [d * 0.55, -tall * 0.34], [d * 0.92, -tall * 0.2], [d * 0.92, 0]];
    for (let i = 0; i + 1 < prof.length; i++) {
      const [z0, y0] = prof[i]!, [z1, y1] = prof[i + 1]!;
      b.quad([-w, y0, z0], [w, y0, z0], [w, y1, z1], [-w, y1, z1]);
      b.quad([w, y0, z0], [w, y0, -0.1], [w, y1, -0.1], [w, y1, z1]);
      b.quad([-w, y0, -0.1], [-w, y0, z0], [-w, y1, z1], [-w, y1, -0.1]);
    }
  }));
}

/** A parapet round a walk: a low wall with a gap every so often (battlements), or posts with a rail. */
export function parapet(b: MeshBuilder, n: number, r: number, y: number, h: number, p: Paint, kind: 'battlement' | 'rail', per = 3): void {
  paint(b, p, () => sides(b, n, r, y, (_i, w) => {
    if (kind === 'battlement') {
      b.box([-w / 2, 0, -0.35], [w / 2, h * 0.5, 0], { skip: ['bottom', 'e', 'w'] });
      for (let k = 0; k < per; k++) b.boxAt([(-0.5 + (k + 0.5) / per) * w, h * 0.5, -0.175], [(w / per) * 0.56, h * 0.5, 0.35], { skip: ['bottom'] });
    } else {
      b.box([-w / 2 - 0.03, h - 0.16, -0.24], [w / 2 + 0.03, h, 0.02], { skip: ['e', 'w'] });
      for (let k = 0; k < per; k++) b.boxAt([(-0.5 + k / per) * w, 0, -0.11], [0.17, h - 0.1, 0.17], { skip: ['bottom', 'top'] });
    }
  }));
}

/** A little round turret with a pointed cap, its foot at y. */
export function turret(b: MeshBuilder, x: number, z: number, y: number, r: number, h: number, cap: number, wall: Paint, trim: Paint, roof: Paint, tip: Paint, seg = 10): void {
  b.at(translation(x, y, z), () => {
    paint(b, wall, () => b.lathe([[r, 0], [r, h]], { segments: seg }));
    paint(b, trim, () => b.lathe([[r, h - 0.1], [r * 1.22, h + 0.12], [r * 1.22, h + 0.3], [0, h + 0.3]], { segments: seg }));
    paint(b, roof, () => b.lathe([[r * 1.3, h + 0.28], [r * 0.72, h + 0.28 + cap * 0.42], [0, h + 0.28 + cap]], { segments: seg }));
    paint(b, tip, () => b.lathe([[0, h + cap + 0.1], [r * 0.2, h + cap + 0.3], [0, h + cap + 0.62]], { segments: 6 }));
  });
}

/** A rib standing out from the axis at yaw `a`, `t` thick: between its inner and outer edge at each height ([inner r, outer r, y, thickness]). */
export function rib(b: MeshBuilder, a: number, prof: readonly (readonly [number, number, number, number])[], p: Paint, inside = false): void {
  b.at(rotationY(a), () => paint(b, p, () => {
    for (let i = 0; i + 1 < prof.length; i++) {
      const [i0, o0, y0, t0] = prof[i]!, [i1, o1, y1, t1] = prof[i + 1]!, h0 = t0 / 2, h1 = t1 / 2;
      b.quad([-h0, y0, o0], [h0, y0, o0], [h1, y1, o1], [-h1, y1, o1]);
      b.quad([h0, y0, o0], [h0, y0, i0], [h1, y1, i1], [h1, y1, o1]);
      b.quad([-h0, y0, i0], [-h0, y0, o0], [-h1, y1, o1], [-h1, y1, i1]);
      if (inside) b.quad([h0, y0, i0], [-h0, y0, i0], [-h1, y1, i1], [h1, y1, i1]);
    }
    const [i1, o1, y1, t1] = prof[prof.length - 1]!, h1 = t1 / 2;
    b.quad([-h1, y1, o1], [h1, y1, o1], [h1, y1, i1], [-h1, y1, i1]);
  }));
}

/** A band of stone along a path of [r, y] at yaw `a`, `tall` deep under it and `thick` across: a flying buttress, a handrail. */
export function strap(b: MeshBuilder, a: number, path: readonly (readonly [number, number])[], tall: number, thick: number, p: Paint): void {
  const h = thick / 2;
  b.at(rotationY(a), () => paint(b, p, () => {
    for (let i = 0; i + 1 < path.length; i++) {
      // (From the outer end in: the top faces up.)
      const [z0, y0] = path[i]!, [z1, y1] = path[i + 1]!;
      b.quad([-h, y0, z0], [h, y0, z0], [h, y1, z1], [-h, y1, z1]);
      b.quad([h, y0 - tall, z0], [-h, y0 - tall, z0], [-h, y1 - tall, z1], [h, y1 - tall, z1]);
      b.quad([h, y0 - tall, z0], [h, y1 - tall, z1], [h, y1, z1], [h, y0, z0]);
      b.quad([-h, y1 - tall, z1], [-h, y0 - tall, z0], [-h, y0, z0], [-h, y1, z1]);
    }
  }));
}

/** A ring of round section: `R` to its middle, `r` thick, about the axis (turn the builder for another). */
export function hoop(b: MeshBuilder, R: number, r: number, p: Paint, seg = 28): void {
  paint(b, p, () => b.lathe([0, 1, 2, 3, 4, 5, 6].map((i): [number, number] => [R - r * Math.cos((i / 6) * TAU), -r * Math.sin((i / 6) * TAU)]).reverse(), { segments: seg }));
}

/** Ivy on a flat side: leaves from (x, 0) climbing to `high`, spread `wide` at the foot and thinning up. */
export function ivy(b: MeshBuilder, x: number, high: number, wide: number, n: number, seed: number, leaf: (i: number) => Paint): void {
  const rnd = (i: number, k: number): number => {
    const v = Math.sin(i * 127.1 + k * 311.7 + seed * 74.7) * 43758.5453;
    return v - Math.floor(v);
  };
  for (let i = 0; i < n; i++) {
    const u = (i / n) ** 1.2, size = 0.62 - 0.3 * u + 0.16 * rnd(i, 5);
    const at = x + (rnd(i, 1) - 0.5) * wide * (1 - 0.72 * u) + Math.sin(u * 8 + seed) * 0.35 * u;
    paint(b, leaf(i), () => b.at(compose(translation(at, u * high, 0)), () => ball(b, 0, 0, 0, size, size * 0.8, 6)));
  }
}

/** A crack running down a flat side from (x, y), `long` in all. */
export function crack(b: MeshBuilder, x: number, y: number, long: number, seed: number, p: Paint): void {
  paint(b, p, () => {
    const n = 7;
    let at = x;
    for (let i = 0; i < n; i++) {
      const next = at + Math.sin(i * 7.3 + seed) * 0.34 + (i % 2 ? 0.16 : -0.16), w0 = 0.11 * (1 - i / n), w1 = 0.11 * (1 - (i + 1) / n), y0 = y - (long * i) / n, y1 = y - (long * (i + 1)) / n;
      b.quad([next - w1, y1, 0.03], [next + w1, y1, 0.03], [at + w0, y0, 0.03], [at - w0, y0, 0.03]);
      at = next;
    }
  });
}
