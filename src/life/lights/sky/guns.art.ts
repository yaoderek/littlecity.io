// What an enemy gun at her plane is drawn with (Fighting 49). Owner: Fighting. Placed by ./guns.show.ts.
import type { Vec3 } from '@/core/mat4';
import { airborne } from '@/gen/airborne';
import { MeshBuilder, PATTERN, type MeshData } from '@/gen/mesh';
import { cached } from '@/parts/lights/art';
import { tube } from '@/parts/ground/kit';
import { ball } from '@/parts/monuments/kit';

const RED = '#ff3b22', DEEP = '#c9201a', CREAM = '#fff1cf', GOLD = '#ffc94d', ORANGE = '#ff8a2b', IRON = '#454049', DARK = '#322e38', BRASS = '#d9a441';
type P2 = readonly [number, number];
/** A flat shape facing +Z, seen from both sides. */
function flat(b: MeshBuilder, pts: readonly P2[], z: number): void {
  const p = pts.map(([x, y]): Vec3 => [x, y, z]);
  b.polygon(p);
  b.polygon([...p].reverse());
}
const on = (a: number, r: number): P2 => [Math.sin(a) * r, Math.cos(a) * r];
/** An arc of a band, from angle to angle. */
function arc(b: MeshBuilder, a0: number, a1: number, r0: number, r1: number, z: number): void {
  const n = Math.max(2, Math.ceil((a1 - a0) / 0.16));
  for (let i = 0; i < n; i++) {
    const p = a0 + ((a1 - a0) * i) / n, q = a0 + ((a1 - a0) * (i + 1)) / n;
    flat(b, [on(p, r0), on(p, r1), on(q, r1), on(q, r0)], z);
  }
}

/**
 * Where a shell will burst: four jaws of a ring, 1 in radius, each with a tooth pointing in, red on a pale edge, facing +Z. It
 * closes and turns as it is placed.
 */
export function jawsMesh(): MeshData {
  return cached('flak-jaws', () => {
    const b = new MeshBuilder({ ink: 'flak-jaws' });
    b.setPattern(airborne(PATTERN.glow));
    const Q = Math.PI / 2;
    for (let i = 0; i < 4; i++) {
      const m = i * Q, w = 0.6;
      b.setInk('edge').setColor(CREAM);
      arc(b, m - w - 0.035, m + w + 0.035, 0.84, 1.08, 0);
      flat(b, [on(m - 0.2, 0.86), on(m, 0.42), on(m + 0.2, 0.86)], 0);
      b.setInk('jaw').setColor(RED);
      arc(b, m - w, m + w, 0.88, 1.03, 0.012);
      flat(b, [on(m - 0.14, 0.9), on(m, 0.5), on(m + 0.14, 0.9)], 0.012);
    }
    return b.build();
  });
}
/** The small ones of a curtain: a plain broken ring. */
export function ringletMesh(): MeshData {
  return cached('flak-ringlet', () => {
    const b = new MeshBuilder({ ink: 'flak-ringlet' });
    b.setPattern(airborne(PATTERN.glow));
    for (let i = 0; i < 3; i++) {
      const m = (i * Math.PI * 2) / 3;
      b.setInk('edge').setColor(CREAM);
      arc(b, m - 0.84, m + 0.84, 0.82, 1.08, 0);
      b.setInk('jaw').setColor(DEEP);
      arc(b, m - 0.8, m + 0.8, 0.88, 1.02, 0.012);
    }
    return b.build();
  });
}
/** The glow of a gun that is laid: 1 long along +Z, strongest at the muzzle, in strokes that thin and are gone before its end. */
export function glowMesh(): MeshData {
  return cached('flak-glow', () => {
    const b = new MeshBuilder({ ink: 'flak-glow' });
    b.setPattern(airborne(PATTERN.glow));
    const strokes: readonly (readonly [number, number, number, number, string])[] = [[0, 0.26, 1, 0.7, GOLD], [0.3, 0.5, 0.66, 0.46, ORANGE], [0.55, 0.71, 0.42, 0.27, RED], [0.77, 0.87, 0.23, 0.12, RED], [0.94, 1, 0.09, 0.02, DEEP]];
    strokes.forEach(([z0, z1, w0, w1, c], i) => {
      b.setInk(`stroke${i}`).setColor(c);
      tube(b, [[0, 0, z0], [0, 0, z1]], [w0 * 0.5, w1 * 0.5], { seg: 6 });
    });
    return b.build();
  });
}
/** A glint on a muzzle: four long points and four short, 1 across, facing +Z. */
export function glintMesh(): MeshData {
  return cached('flak-glint', () => {
    const b = new MeshBuilder({ ink: 'flak-glint' });
    b.setPattern(airborne(PATTERN.glow));
    const star = (k: number): P2[] => Array.from({ length: 16 }, (_, i) => on((i * Math.PI) / 8, (i % 2 ? 0.1 : i % 4 ? 0.24 : 0.62) * k));
    const fan = (pts: readonly P2[], z: number): void => pts.forEach((p, i) => flat(b, [[0, 0], p, pts[(i + 1) % pts.length]!], z));
    b.setInk('rim').setColor(ORANGE);
    fan(star(1), 0);
    b.setInk('heart').setColor(CREAM);
    fan(star(0.66), 0.01);
    return b.build();
  });
}
/** A shell coming up: a hot heart, and its trail behind it (−Z), gold to red to nothing. */
export function shellMesh(): MeshData {
  return cached('flak-shell', () => {
    const b = new MeshBuilder({ ink: 'flak-shell' });
    b.setPattern(airborne(PATTERN.glow)).setInk('glow').setColor(ORANGE);
    ball(b, 0, 0, 0, 0.21, 0.21, 10);
    b.setInk('heart').setColor(CREAM);
    ball(b, 0, 0, 0.09, 0.16, 0.16, 9);
    b.setInk('trail').setColor(GOLD);
    tube(b, [[0, 0, -0.08], [0, 0, -0.9]], [0.13, 0.075], { seg: 6 });
    b.setInk('tail').setColor(RED);
    tube(b, [[0, 0, -0.9], [0, 0, -3.6]], [0.075, 0.006], { seg: 6 });
    return b.build();
  });
}
/** A splinter off a burst: a slim streak, hot at its point. */
export function shardMesh(): MeshData {
  return cached('flak-shard', () => {
    const b = new MeshBuilder({ ink: 'flak-shard' });
    b.setPattern(airborne(PATTERN.glow)).setInk('hot').setColor(GOLD);
    tube(b, [[0, 0, 0.12], [0, 0, 0], [0, 0, -0.1]], [0.004, 0.036, 0.034], { seg: 5 });
    b.setInk('cold').setColor(RED);
    tube(b, [[0, 0, -0.1], [0, 0, -0.62]], [0.034, 0.003], { seg: 5 });
    return b.build();
  });
}
/** A gun for the sky on a ship's deck: its foot and its cradle, turning; its barrels (two, and a shield) lift about the cradle at y = 0.42. */
export function footMesh(): MeshData {
  return cached('flak-foot', () => {
    const b = new MeshBuilder({ ink: 'flak-foot' });
    b.setPattern(airborne(PATTERN.metal)).setInk('foot').setColor(DARK);
    b.lathe([[0.34, 0], [0.3, 0.08], [0.13, 0.12], [0.11, 0.3], [0, 0.31]], { segments: 12 });
    b.setInk('cradle').setColor(BRASS);
    for (const x of [-0.17, 0.17]) tube(b, [[x * 0.6, 0.24, 0], [x, 0.44, 0]], 0.045, { seg: 6 });
    return b.build();
  });
}
export function barrelsMesh(): MeshData {
  return cached('flak-barrels', () => {
    const b = new MeshBuilder({ ink: 'flak-barrels' });
    b.setPattern(airborne(PATTERN.metal));
    for (const x of [-0.085, 0.085]) {
      b.setInk('barrel').setColor(IRON);
      tube(b, [[x, 0, -0.26], [x, 0, 0.25], [x, 0, 0.92]], [0.075, 0.07, 0.045], { seg: 8 });
      b.setInk('mouth').setColor(BRASS);
      tube(b, [[x, 0, 0.86], [x, 0, 0.98]], [0.066, 0.066], { seg: 8 });
    }
    b.setInk('shield').setColor('#8a3a32');
    const s: Vec3[] = [[-0.3, -0.2, 0.2], [0.3, -0.2, 0.2], [0.36, 0.12, 0.14], [0.2, 0.3, 0.08], [-0.2, 0.3, 0.08], [-0.36, 0.12, 0.14]];
    b.polygon(s);
    b.polygon([...s].reverse());
    return b.build();
  });
}
