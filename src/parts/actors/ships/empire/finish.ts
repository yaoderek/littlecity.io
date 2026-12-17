// (Look 02) The Empire's ship style: the honest details every big hull of the Empire carries, whatever its kind,
// laid over its own drawing (../cog.part.ts, ../galleon.part.ts, ../pathfinder.part.ts, ../frigate.part.ts) in its
// side's livery (./livery.ts). Owner: Look.
//
//   planking   pencil seams along her side, following the sheer: the strakes of her planking, a step darker than her
//              paint (lines on the hull, never a pattern: a pattern would swim as she moves)
//   ports      each gun port with its lid triced up over it, the lid's inside in the side's colour
//   stern      a row of small cabin windows in a trim frame across the transom, on a hull that has none of its own
//   anchors    an anchor hung at each bow, its stock across, its flukes against her side
//   bow        a figurehead under the bowsprit on a hull built to fight
//
// Frame: afloat, +Z the bow, y = 0 the waterline.

import type { Vec3 } from '@/core/mat4';
import { PATTERN, type ColorInput, type MeshBuilder } from '@/gen/mesh';
import { mixColor } from '@/parts/ground/kit';
import { PALETTE } from '@/style/palette';
import { flat, stick } from '../../boats/hull';
import { sidePanel, type ShipHull } from '../hull';
import { figurehead } from '../kit';
import type { Livery } from './livery';

/** A strake's seam: a thin pencil line along each side at height y (from station t0 to t1), standing a hair proud. */
export function seams(b: MeshBuilder, hull: ShipHull, ys: readonly number[], color: ColorInput, ink: string, t0 = 0.03, t1 = 0.96): void {
  const ts = hull.spec.stations.filter((t) => t > t0 && t < t1);
  ts.unshift(t0);
  ts.push(t1);
  b.with({ color: mixColor(color, PALETTE.ink, 0.3), ink, pattern: PATTERN.none }, () => {
    for (const y of ys) {
      for (const side of [1, -1]) {
        const p = (t: number, dy: number): Vec3 => [side * (hull.outer(t, y + dy) + 0.004), y + dy, hull.z(t, y + dy)];
        for (let i = 0; i + 1 < ts.length; i++) {
          const a = ts[i]!, c = ts[i + 1]!;
          if (y > hull.rail(a) - 0.02 || y > hull.rail(c) - 0.02) continue;
          const q = side > 0 ? [p(a, -0.006), p(c, -0.006), p(c, 0.006), p(a, 0.006)] : [p(a, 0.006), p(c, 0.006), p(c, -0.006), p(a, -0.006)];
          flat(b, q, [side, 0, 0]);
        }
      }
    }
  });
}

/** The sheer strake: a band `h` deep just under the rail, following her sheer, standing a little proud. */
export function sheerStrake(b: MeshBuilder, hull: ShipHull, h: number, color: ColorInput, t0 = 0.012, t1 = 0.975): void {
  const ts = hull.spec.stations.filter((t) => t > t0 && t < t1);
  ts.unshift(t0);
  ts.push(t1);
  b.with({ color, ink: 'strake', pattern: PATTERN.none }, () => {
    for (const side of [1, -1]) {
      const p = (t: number, dy: number, out: number): Vec3 => {
        const y = hull.rail(t) + dy;
        return [side * (hull.outer(t, y) + out), y, hull.z(t, y)];
      };
      for (let i = 0; i + 1 < ts.length; i++) {
        const a = ts[i]!, c = ts[i + 1]!;
        flat(b, [p(a, -h, 0.012), p(c, -h, 0.012), p(c, -0.012, 0.012), p(a, -0.012, 0.012)], [side, 0, 0]);
        flat(b, [p(a, -h, 0), p(c, -h, 0), p(c, -h, 0.012), p(a, -h, 0.012)], [0, -1, 0]);
      }
    }
  });
}

/** Gun ports (station t, the port's middle at height y, w × h) with their lids triced up over them. */
export function ports(b: MeshBuilder, hull: ShipHull, ts: readonly number[], y: number, liv: Livery, ink: string, w = 0.12, h = 0.1): void {
  b.with({ color: liv.port, ink: `${ink}`, pattern: PATTERN.none }, () => {
    for (const t of ts) for (const side of [1, -1]) sidePanel(b, hull, t, y, w, h, side, 0.03);
  });
  b.with({ color: liv.lid, ink: `${ink}-lids`, pattern: PATTERN.none }, () => {
    for (const t of ts) {
      for (const side of [1, -1]) {
        // The lid hinged at the port's head, triced up and out: a small panel leaning out over the port.
        const zc = hull.z(t, y + h / 2);
        const yh = y + h / 2 + 0.008;
        const x0 = side * (hull.outer(t, yh) + 0.03), x1 = side * (hull.outer(t, yh) + 0.03 + h * 0.55);
        const y1 = yh + h * 0.7;
        flat(b, [[x0, yh, zc - w / 2], [x0, yh, zc + w / 2], [x1, y1, zc + w / 2], [x1, y1, zc - w / 2]], [side, -0.6, 0]);
      }
    }
  });
}

/** Cabin windows across the stern at height y: `n` panes of w × h in a frame of the trim. */
export function sternWindows(b: MeshBuilder, hull: ShipHull, y: number, n: number, w: number, h: number, liv: Livery): void {
  const half = hull.outer(0, y) * 0.78;
  const at = (x: number, dy: number, out: number): Vec3 => [x, y + dy, hull.z(0, y + dy) - out];
  b.with({ color: liv.trim, ink: 'stern-frame', pattern: PATTERN.none }, () => {
    flat(b, [at(-half - 0.03, -h / 2 - 0.035, 0.012), at(half + 0.03, -h / 2 - 0.035, 0.012), at(half + 0.03, h / 2 + 0.035, 0.012), at(-half - 0.03, h / 2 + 0.035, 0.012)].reverse(), [0, 0, -1]);
  });
  b.with({ color: PALETTE.glass, pattern: PATTERN.glass, ink: 'stern-glass' }, () => {
    for (let i = 0; i < n; i++) {
      const x = n === 1 ? 0 : -half + w / 2 + ((2 * half - w) * i) / (n - 1);
      flat(b, [at(x - w / 2, -h / 2, 0.02), at(x + w / 2, -h / 2, 0.02), at(x + w / 2, h / 2, 0.02), at(x - w / 2, h / 2, 0.02)].reverse(), [0, 0, -1]);
    }
  });
}

/** An anchor hung at each bow at station t from the rail: its ring at the cathead, the shank down her side. */
export function anchors(b: MeshBuilder, hull: ShipHull, t: number, size: number): void {
  const iron = '#3b3632';
  b.with({ color: iron, ink: 'anchors', pattern: PATTERN.none }, () => {
    for (const side of [1, -1]) {
      const top = hull.rail(t) - 0.02;
      const bot = top - size;
      const out = (y: number): number => side * (hull.outer(t, y) + 0.035);
      const z = hull.z(t, top);
      const zb = hull.z(t, bot) - size * 0.05;
      // The shank, the arms bent up to their flukes, the stock across under the ring.
      stick(b, [out(top), top, z], [out(bot), bot, zb], 0.028);
      for (const dz of [1, -1]) {
        const tip: Vec3 = [out(bot + size * 0.32), bot + size * 0.32, zb + dz * size * 0.34];
        stick(b, [out(bot), bot, zb], tip, 0.026);
        b.boxAt([tip[0], tip[1] - 0.025, tip[2]], [0.03, 0.07, 0.07]);
      }
      stick(b, [out(top - 0.06), top - 0.06, z - size * 0.28], [out(top - 0.06), top - 0.06, z + size * 0.28], 0.026);
    }
  });
}

/** A figurehead leaning out at the head of the beak (the livery's: a lion, a lady, a dragon, a bird). */
export function bowFigure(b: MeshBuilder, liv: Livery, at: Vec3): void {
  figurehead(b, liv.figurehead, at, 'figurehead');
}

/** Where a hull's paint changes (its boot stripe's top, its wale), as its part draws it. */
export interface Bands {
  boot: number;
  wale: readonly [number, number];
}

/**
 * The Empire's details over a hull drawn by its part: seams on the topsides below the wale and on the strake above
 * it, an anchor at each bow (`anchor`: station and size), cabin windows across the stern (`stern`: height, panes),
 * a figurehead (`figure`: where).
 */
export function finishShip(b: MeshBuilder, hull: ShipHull, liv: Livery, bands: Bands, o: { anchor?: readonly [number, number]; stern?: readonly [number, number, number]; figure?: Vec3; strake?: number; seams?: boolean } = {}): void {
  const lo = bands.boot, hi = bands.wale[0];
  const below = [lo + (hi - lo) * 0.36, lo + (hi - lo) * 0.7];
  const top = hull.rail(0.5);
  const above = top - bands.wale[1] > 0.22 ? [bands.wale[1] + (top - bands.wale[1]) * 0.45] : [];
  // (An iron hull has plates, not planks: its part lays its own butts and rivets, `seams: false`.)
  if (o.seams !== false) {
    seams(b, hull, below, liv.hull, 'planks');
    if (above.length) seams(b, hull, above, liv.upper, 'planks-upper');
  }
  if (liv.strake) sheerStrake(b, hull, o.strake ?? 0.1, liv.strake);
  if (o.anchor) anchors(b, hull, o.anchor[0], o.anchor[1]);
  if (o.stern) sternWindows(b, hull, o.stern[0], o.stern[1], o.stern[2], o.stern[2] * 1.2, liv);
  if (o.figure) bowFigure(b, liv, o.figure);
}
