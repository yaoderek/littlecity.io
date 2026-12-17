// The storm's own drawings (Home 13, 14): spray, and the lightning. In the game's hand: the bolt a bright core in a
// warm-white glow with the ink line round it. The sea of the storm is not drawn here: it is the sea itself
// (src/render/shaders/storm.ts). Owner: Home.
//
// Every one is "air" to the renderer (airborne patterns): moving them every frame costs no grounding redraw.

import { rand } from '@/core/rand';
import { airborne } from '@/gen/airborne';
import { MeshBuilder, PATTERN, type MeshData } from '@/gen/mesh';
import { smoothBall } from '@/gen/soft';
import { cached } from '@/parts/lights/art';
import { PALETTE } from '@/style/palette';

/** Spray thrown off her bow: a fan of white drops, its foot at the origin, about half a column across, rising +y and forward +z. */
export function sprayMesh(): MeshData {
  return cached('storm-spray-1', () => {
    const b = new MeshBuilder({ ink: 'storm-spray' });
    b.setPattern(airborne(PATTERN.foam)).setColor(PALETTE.foam);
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
