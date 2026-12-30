// Longwatch's beacons (World 26): on every tower of its wall logs stand stacked in a ring of stones. Once she has lit the
// first they burn for good; while the film tells it (./longwatch.film.ts) each catches as the fire reaches it. Owner: World.

import type { Vec3 } from '@/core/mat4';
import type { MeshData } from '@/gen/mesh';
import { MeshBuilder, PATTERN } from '@/gen/mesh';
import { airborne } from '@/gen/airborne';
import { CELL_H } from '@/core/grid';
import { cached } from '@/parts/lights/art';
import { tube } from '@/parts/ground/kit';
import { DAMAGE_COLORS } from '@/style/damage';
import { PALETTE } from '@/style/palette';
import { nearPlace } from '@/world/big/near-places';
import { PORTS } from '@/world/big/ports';
import { beacons } from './town';

/** Seconds into its film the first catches, and the columns a second the fire goes on by. */
export const CATCHES = { first: 2.2, pace: 15 } as const;

export interface Beacon { x: number; y: number; z: number; on: number }
let all: Beacon[] | null = null;
/** Each beacon in the world, and the second of the film it catches in. */
export function beaconsLaid(): readonly Beacon[] {
  if (all) return all;
  const at = PORTS.find((p) => p.id === 'longwatch')!;
  return (all = beacons(nearPlace('longwatch')).map((b) => ({ x: at.x + b.x, y: b.y * CELL_H, z: at.z + b.z, on: CATCHES.first + b.from / CATCHES.pace })));
}

/** The film's second while it is told; null: none is. */
let told: number | null = null;
export const tellFires = (t: number | null): void => void (told = t);
export const firesTold = (): number | null => told;

export const pileMesh = (): MeshData =>
  cached('longwatch-pile', () => {
    const b = new MeshBuilder({ ink: 'longwatch-pile' });
    b.setPattern(PATTERN.none).setColor('#cfc6b6').setInk('ring');
    b.lathe([[0.42, 0], [0.62, 0], [0.62, 0.16], [0.42, 0.16]], { segments: 12 });
    b.setColor('#8a5a34').setInk('logs');
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2;
      tube(b, [[Math.cos(a) * 0.46, 0.04, Math.sin(a) * 0.46], [-Math.cos(a) * 0.08, 0.86, -Math.sin(a) * 0.08]], [0.075, 0.06], { seg: 6, capEnd: true });
    }
    return b.build();
  });

/** A tall fire: licks that swell and curl over, each its own height, a yellow heart; 1.5 high. */
export const fireMesh = (): MeshData =>
  cached('longwatch-fire', () => {
    const b = new MeshBuilder({ ink: 'longwatch-fire' });
    b.setPattern(airborne(PATTERN.glow));
    // Out of the pile at `a` round it, `o` from its middle; the tip curls round after the one before it.
    const lick = (a: number, o: number, r: number, h: number, hue: string): void => {
      const n = 7, way: Vec3[] = [], wide: number[] = [];
      for (let i = 0; i <= n; i++) {
        const u = i / n, turn = a + 0.9 * u * u, off = o * (1 - 0.35 * u) + 0.2 * Math.sin(u * Math.PI * 1.35) * h * 0.3;
        way.push([Math.cos(turn) * off, 0.08 + h * u, Math.sin(turn) * off]);
        wide.push(Math.max(0.006, r * (0.62 + 1.5 * u - 0.4 * u * u) * Math.pow(1 - u, 0.72)));
      }
      b.setColor(hue);
      tube(b, way, wide, { seg: 9, capEnd: true });
    };
    b.setInk('outer');
    for (let i = 0; i < 5; i++) lick((i / 5) * Math.PI * 2 + 0.3, 0.34, 0.25, [1.1, 0.78, 1.28, 0.86, 1.02][i]!, DAMAGE_COLORS.flameRoot);
    b.setInk('mid');
    for (let i = 0; i < 4; i++) lick((i / 4) * Math.PI * 2 + 0.95, 0.4, 0.2, [0.7, 0.92, 0.6, 0.82][i]!, DAMAGE_COLORS.flameMid);
    lick(1.9, 0.06, 0.34, 1.5, DAMAGE_COLORS.flameMid);
    b.setInk('heart');
    for (let i = 0; i < 5; i++) lick((i / 5) * Math.PI * 2 + 0.7, 0.5, 0.13, [0.42, 0.5, 0.36, 0.46, 0.4][i]!, PALETTE.yellow);
    return b.build();
  });
