// The storm's own drawings (Home 13): the swell and the great wave, white water, spray off her bow, and the
// lightning. Purpose-made for the opening, in the game's hand: soft inked shapes in the sea's own blues and the
// foam's white, the bolt a bright core in a warm-white glow with the ink line round it. Owner: Home.
//
// Every one is "air" to the renderer (airborne patterns): moving them every frame costs no grounding redraw.

import { compose, rotationZ, translation } from '@/core/mat4';
import { rand } from '@/core/rand';
import { airborne } from '@/gen/airborne';
import { MeshBuilder, PATTERN, type MeshData } from '@/gen/mesh';
import { smoothBall } from '@/gen/soft';
import { cached } from '@/parts/lights/art';
import { PALETTE, RAMPS } from '@/style/palette';
import { GREAT, profile } from './surge';

/**
 * The wave's body, from its foot to under its crest: the sea's own blue as the night shows it (the sea's surface is
 * drawn darker than its palette colour; these are matched to it on the built page), paler up its back toward the
 * crest, a shade deeper on its face; white water along the crest.
 */
const FOOT = '#6b7fa6', BACK_HIGH = '#94b2de', FACE = '#5d7097', FOAM = PALETTE.foam;
const mixHex = (a: string, b: string, k: number): [number, number, number] => {
  const p = (h: string, i: number): number => Number.parseInt(h.slice(1 + i * 2, 3 + i * 2), 16);
  const u = Math.min(1, Math.max(0, k));
  return [0, 1, 2].map((i) => Math.round(p(a, i) + (p(b, i) - p(a, i)) * u)) as [number, number, number];
};
/** The sea's own ink (src/gen/terrain, src/render/stream: the 'terrain' builder's 'sea'): the wave's body is drawn as
 * part of the sea, so no line runs round its foot; only its crest is inked. */
const SEA_INK = new MeshBuilder({ ink: 'terrain' }).inkOf('sea');

/** How tall the wave stands across its width (x from -0.5 to 0.5): nothing at the banks, whole in the middle. */
const across = (x: number): number => {
  const u = Math.min(1, Math.max(0, (0.5 - Math.abs(x)) / 0.36));
  return u * u * (3 - 2 * u);
};

/** The size a wave's drawing is made for (its normals are true at it: see waveMesh): width, height, length. */
export interface WaveBake {
  w: number;
  h: number;
  long: number;
}

/**
 * A wave: a ridge one wide (x, -0.5 to 0.5) and one tall, travelling toward +z, its crest at z = 0, its long back
 * to z = -GREAT.back and its steep face to z = GREAT.front (the same profile her boat rides: ./surge.ts `profile`).
 * Its foot is at y = 0. A ragged crest of white water lies along its top. Scaled per wave (width, height, length).
 */
export function waveMesh(bake: WaveBake): MeshData {
  return cached(`storm-wave-4:${bake.w}:${bake.h}:${bake.long}`, () => {
    const b = new MeshBuilder({ ink: 'storm-wave' });
    const xs = Array.from({ length: 25 }, (_, i) => -0.5 + i / 24);
    // Along: denser round the crest and on the face, where it bends.
    const zs = [-GREAT.back, -2.6, -2.1, -1.65, -1.25, -0.9, -0.62, -0.4, -0.22, -0.08, 0.06, 0.22, 0.42, 0.66, 0.92, 1.18, GREAT.front];
    const y = (x: number, z: number): number => across(x) * profile(z);
    const at = (x: number, z: number, up = 0): [number, number, number] => [x, y(x, z) + up, z];
    // The renderer turns a normal by the instance's matrix (not its inverse transpose): so the normal given here is
    // the true one of the wave as drawn at `bake`'s size, taken back through that scale, and comes out true.
    const nAt = (x: number, z: number): [number, number, number] => {
      const e = 0.02;
      // (Shaded as a wave half as steep as it is: water is lit through, never a dark hill; its form is in its colours.)
      const dx = ((y(x + e, z) - y(x - e, z)) / (2 * e)) * (bake.h / bake.w) * 0.5, dz = ((y(x, z + e) - y(x, z - e)) / (2 * e)) * (bake.h / bake.long) * 0.5;
      const nx = -dx / bake.w, ny = 1 / bake.h, nz = -dz / bake.long;
      const l = Math.hypot(nx, ny, nz);
      return [nx / l, ny / l, nz / l];
    };
    const tone = (x: number, z: number): [number, number, number] => {
      const h = y(x, z);
      return z > 0.05 ? mixHex(FOOT, FACE, h * 1.4) : mixHex(FOOT, BACK_HIGH, (h - 0.25) / 0.65);
    };
    b.setPattern(airborne(PATTERN.none)).setInkId(SEA_INK);
    for (let j = 0; j + 1 < zs.length; j++) {
      const z0 = zs[j]!, z1 = zs[j + 1]!;
      for (let i = 0; i + 1 < xs.length; i++) {
        const x0 = xs[i]!, x1 = xs[i + 1]!;
        b.quad(at(x0, z0), at(x0, z1), at(x1, z1), at(x1, z0), { colors: [tone(x0, z0), tone(x0, z1), tone(x1, z1), tone(x1, z0)], normals: [nAt(x0, z0), nAt(x0, z1), nAt(x1, z1), nAt(x1, z0)] });
      }
    }
    // The crest: a ragged band of white water laid just over the body, from a little down its back over the top and
    // a way down its face, each edge wandering; it thins out toward the banks.
    b.setPattern(airborne(PATTERN.foam)).setInk('crest').setColor(FOAM);
    for (let i = 0; i + 1 < xs.length; i++) {
      const x0 = xs[i]!, x1 = xs[i + 1]!;
      const w0 = across(x0), w1 = across(x1);
      if (w0 < 0.3 && w1 < 0.3) continue;
      const back = (x: number, k: number): number => -0.36 - 0.26 * rand(7, 'crest-back', k) * Math.min(1, across(x) * 1.3);
      const front = (x: number, k: number): number => 0.18 + 0.34 * rand(7, 'crest-front', k) * Math.min(1, across(x) * 1.3);
      const k0 = Math.max(0.05, Math.min(1, (w0 - 0.3) / 0.4)), k1 = Math.max(0.05, Math.min(1, (w1 - 0.3) / 0.4));
      const rows0 = [back(x0, i) * k0, -0.08 * k0, 0.06 * k0, front(x0, i) * k0];
      const rows1 = [back(x1, i + 1) * k1, -0.08 * k1, 0.06 * k1, front(x1, i + 1) * k1];
      for (let r = 0; r + 1 < rows0.length; r++) {
        b.quad(at(x0, rows0[r]!, 0.012), at(x0, rows0[r + 1]!, 0.012), at(x1, rows1[r + 1]!, 0.012), at(x1, rows1[r]!, 0.012), {
          normals: [nAt(x0, rows0[r]!), nAt(x0, rows0[r + 1]!), nAt(x1, rows1[r + 1]!), nAt(x1, rows1[r]!)],
        });
      }
    }
    // Streaks of foam left on its back by the crest gone before, lying along it.
    b.setInk('streaks');
    for (let k = 0; k < 6; k++) {
      const cx = -0.32 + 0.64 * rand(9, 'streak-x', k), half = 0.05 + 0.07 * rand(9, 'streak-w', k);
      const z0 = -0.75 - 1.6 * rand(9, 'streak-z', k), z1 = z0 + 0.08 + 0.06 * rand(9, 'streak-l', k);
      if (across(cx) < 0.5) continue;
      const xa = cx - half, xb = cx + half;
      b.quad(at(xa, z0, 0.01), at(xa + half * 0.4, z1, 0.01), at(xb, z1, 0.01), at(xb - half * 0.3, z0, 0.01), { normals: [nAt(xa, z0), nAt(xa, z1), nAt(xb, z1), nAt(xb, z0)] });
    }
    return b.build();
  });
}

const FOAM_INK = new MeshBuilder({ ink: 'storm-foam' }).inkOf('white-water');

/** A patch of white water lying on the water or the sand, about one across, its middle at the origin: a ragged round. */
export function foamMesh(look: number): MeshData {
  return cached(`storm-foam-3:${look % 4}`, () => {
    const b = new MeshBuilder({ ink: `storm-foam-${look % 4}` });
    // (One ink for all of them: patches that overlap run together into one sheet of white water, one line round it.)
    b.setPattern(airborne(PATTERN.foam)).setColor(FOAM).setInkId(FOAM_INK);
    const n = 22;
    const pts: [number, number, number][] = [];
    for (let i = 0; i < n; i++) {
      const a = -(i / n) * Math.PI * 2;
      // Lobes and bites: a churned patch, never a round or a polygon.
      const lobe = 0.5 + 0.5 * Math.sin(a * (2 + (look % 3)) + look * 1.7);
      const r = 0.5 * (0.55 + 0.25 * lobe + 0.2 * rand(look, 'foam', i)) * (i % 3 === 1 ? 0.8 : 1);
      pts.push([Math.cos(a) * r, 0.012, Math.sin(a) * r * 0.7]);
    }
    b.polygon(pts);
    return b.build();
  });
}

/** Spray thrown off her bow: a fan of white drops, its foot at the origin, about half a column across, rising +y and forward +z. */
export function sprayMesh(): MeshData {
  return cached('storm-spray-1', () => {
    const b = new MeshBuilder({ ink: 'storm-spray' });
    b.setPattern(airborne(PATTERN.foam)).setColor(FOAM);
    const drops: [number, number, number, number][] = [
      [0, 0.16, 0.05, 0.13],
      [-0.2, 0.26, 0.02, 0.1],
      [0.21, 0.24, 0.04, 0.1],
      [-0.1, 0.42, 0.12, 0.08],
      [0.12, 0.44, 0.1, 0.07],
      [-0.3, 0.36, -0.04, 0.06],
      [0.32, 0.34, -0.02, 0.06],
      [0.02, 0.58, 0.18, 0.05],
    ];
    drops.forEach(([x, y, z, r], i) => {
      b.setInk(`drop${i % 3}`);
      smoothBall(b, x, y, z, r, r * 0.9, r, 8, 5);
    });
    return b.build();
  });
}

/** One bolt of lightning (its look 0 to 2): a jagged stroke from the cloud (y = BOLT_TALL) down to its foot at the origin, with forks. */
export const BOLT_TALL = 15;

interface Stroke {
  pts: [number, number][];
  w: number;
}

/** The bolt's strokes in its own plane (x across, y up), pure: the main channel and its forks. */
export function boltStrokes(look: number): Stroke[] {
  const r = (k: string, i: number): number => rand(look + 11, `bolt-${k}`, i);
  const main: [number, number][] = [];
  const N = 30;
  let x = 0, y = BOLT_TALL;
  for (let i = 0; i <= N; i++) {
    main.push([x, y]);
    // Each step down jags aside, now and then a hard kink, and is pulled back toward its line; the steps are uneven.
    const kink = r('kink', i) < 0.2 ? (r('kd', i) - 0.5) * 2.4 : 0;
    x += (r('x', i) - 0.5) * 1.0 + kink - x * 0.14;
    y -= (BOLT_TALL / N) * (0.55 + 0.9 * r('y', i));
  }
  // Ending at the ground (the steps are scaled to come down to it).
  const drop = main[0]![1] - main[N]![1];
  for (const p of main) p[1] = ((p[1] - main[N]![1]) / drop) * BOLT_TALL;
  main[N] = [main[N]![0], 0];
  const strokes: Stroke[] = [{ pts: main, w: 1 }];
  // Two or three forks from its upper two thirds, down and away, thinning out in the air.
  const forks = 3 + (look % 2);
  for (let f = 0; f < forks; f++) {
    const from = 4 + Math.floor(r('from', f) * (N * 0.6));
    const side = r('side', f) < 0.5 ? -1 : 1;
    const pts: [number, number][] = [main[from]!];
    let [fx, fy] = main[from]!;
    const steps = 5 + Math.floor(r('len', f) * 6);
    for (let i = 0; i < steps; i++) {
      fx += side * (0.15 + r('fx', f * 10 + i) * 0.6) + (r('fj', f * 10 + i) - 0.5) * 0.4;
      fy -= 0.3 + r('fy', f * 10 + i) * 0.5;
      pts.push([fx, fy]);
    }
    strokes.push({ pts, w: 0.55 });
    // A fork of the fork, now and then.
    if (r('twig', f) < 0.6) {
      const at = pts[Math.min(pts.length - 1, 2)]!;
      let [tx, ty] = at;
      const twig: [number, number][] = [at];
      for (let i = 0; i < 3; i++) {
        tx += -side * (0.2 + r('tx', f * 10 + i) * 0.4);
        ty -= 0.45 + r('ty', f * 10 + i) * 0.4;
        twig.push([tx, ty]);
      }
      strokes.push({ pts: twig, w: 0.35 });
    }
  }
  return strokes;
}

/** Widths of the bolt's white core and of the warm glow round it (world units, at the main channel). */
export const BOLT_CORE = 0.1, BOLT_GLOW = 0.32;

/**
 * A bolt's mesh: `glow` false its white core, true the warm-white glow round it (drawn just behind it). Both self-lit,
 * one ink group, so the ink line goes round the whole and none between the core and its glow. In the xy plane, facing +z.
 */
export function boltMesh(look: number, glow: boolean): MeshData {
  return cached(`storm-bolt-2:${look % 3}:${glow ? 1 : 0}`, () => {
    const b = new MeshBuilder({ ink: `storm-bolt-${look % 3}` });
    b.setPattern(airborne(PATTERN.glow)).setInk('bolt').setColor(glow ? '#ffe9bd' : '#fffdf6');
    const z = glow ? -0.04 : 0;
    for (const s of boltStrokes(look)) {
      const n = s.pts.length;
      for (let i = 0; i + 1 < n; i++) {
        const [ax, ay] = s.pts[i]!, [bx, by] = s.pts[i + 1]!;
        // Thinning toward its end (a fork to nothing).
        const k0 = s.w * (s.w < 1 ? 1 - (i / n) * 0.7 : 1), k1 = s.w * (s.w < 1 ? 1 - ((i + 1) / n) * 0.7 : 1);
        const w0 = (glow ? BOLT_GLOW : BOLT_CORE) * k0 * 0.5, w1 = (glow ? BOLT_GLOW : BOLT_CORE) * k1 * 0.5;
        const dx = bx - ax, dy = by - ay, l = Math.hypot(dx, dy) || 1;
        const px = -dy / l, py = dx / l;
        // Each piece reaches a little past its ends so the joints close.
        const ex = (dx / l) * w0 * 0.6, ey = (dy / l) * w0 * 0.6;
        b.quad([ax - px * w0 - ex, ay - py * w0 - ey, z], [bx - px * w1 + ex, by - py * w1 + ey, z], [bx + px * w1 + ex, by + py * w1 + ey, z], [ax + px * w0 - ex, ay + py * w0 - ey, z]);
      }
    }
    return b.build();
  });
}

/** Her odds and ends washing about in the white water (Home 13): a broken plank (looks 0 to 2) or a cask (3). Middle at the origin, floating. */
export function flotsamMesh(look: number): MeshData {
  return cached(`storm-flotsam:${look % 4}`, () => {
    const b = new MeshBuilder({ ink: `storm-flotsam-${look % 4}` });
    if (look % 4 === 3) {
      b.setPattern(airborne(PATTERN.planks)).setColor(RAMPS.wood[3]!).setInk('cask');
      // A cask on its side, along x.
      b.at(rotationZ(Math.PI / 2), () => b.lathe([[0.13, -0.2], [0.17, -0.1], [0.18, 0], [0.17, 0.1], [0.13, 0.2]], { segments: 10, capBottom: true, capTop: true }));
      b.setPattern(airborne(PATTERN.metal)).setColor('#6d6259').setInk('hoops');
      for (const x of [-0.12, 0.12]) b.at(compose(translation(x, 0, 0), rotationZ(Math.PI / 2)), () => b.lathe([[0.18, -0.015], [0.18, 0.015]], { segments: 10 }));
    } else {
      const long = 0.7 + 0.25 * (look % 3);
      b.setPattern(airborne(PATTERN.planks)).setColor(RAMPS.wood[(look * 3) % 8]!).setInk('plank');
      b.box([-long / 2, -0.03, -0.08], [long / 2, 0.03, 0.08]);
      // Its broken end: a split splinter.
      b.box([long / 2, -0.025, -0.07], [long / 2 + 0.14, 0.02, -0.01]);
    }
    return b.build();
  });
}
