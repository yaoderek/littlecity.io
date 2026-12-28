// (World 13, redrawn in World 13b) The Iron Fleet's ships, drawn on the frigate's part by their looks (rig.ts
// IRON_LOOK). Steam and sail: iron plate, rust and brass, in the game's own pen. Never drawn in Free build; never a
// town ship's or hers.
//
//   the hull         iron over red bottom paint, a ram bow tipped in brass (the stem leans aft as it rises from it), a
//                    brass wale, and above it the armour belt a step lighter: its plates' butts as pencil lines, a row
//                    of rivets under the rail and over the wale; a poop and a forecastle; a brass crest at each bow,
//                    cabin windows across the stern (./empire/finish.ts)
//   the ironclad     amidships her armoured battery, its sides leaning in from the hull's own: three ports a side with
//                    their lids triced up and the guns run out, a brass band, riveted plates; on its roof two tall
//                    raked funnels (buff, a rust band, a black top, a brass ring), the flying bridge and its chart
//                    house under a copper roof, two white boats on chocks, ventilator cowls (red inside), a skylight,
//                    rails; before it the conning tower; a capstan, hatches, a companion, the wheel on her poop;
//                    two masts with course and topsail, a spanker abaft the main
//   the turret ship  lower: a great riveted drum turret fore and aft on its barbette, a domed roof with its sighting
//                    hood, two banded guns run out of each; between them the deckhouse with its brass ports under a
//                    wide hurricane deck (boats, cowls, the funnel, the wheelhouse); one mast
//   `lost`           (a bitmask of masts, fore 1, main 2) leaves a mast shot away as a stump; funnels stand.
//
// Where her upper works stand is rig.ts IRON_PLAN (her smoke rises from the same funnels). Nothing here is a pattern:
// every seam and rivet is laid on the plate it belongs to (a pattern would swim as she moves).
//
// Frame: afloat, +Z the bow.

import { compose, rotationX, rotationZ, translation, type Vec3 } from '@/core/mat4';
import { PATTERN, type ColorInput, type MeshBuilder } from '@/gen/mesh';
import { mixColor } from '@/parts/ground/kit';
import { PALETTE, RAMPS } from '@/style/palette';
import { flat, stick, unit } from '../boats/hull';
import { ball } from '../kit';
import type { Livery } from './empire/livery';
import { drawShipHull, type ShipHull } from './hull';
import { drawMast, lantern, line, prism, shipsBoat, shrouds } from './kit';
import { IRON_LOOK, IRON_PLAN, ironFunnelsOf, onMast, type IronFunnel, type ShipRig } from './rig';

/** Its hull's bands (the red bottom's top, the brass wale): the one style's finish reads them. */
export const IRON_BANDS = { boot: 0.085, wale: [0.3, 0.355] } as const;

/** The funnels' buff, their tops' soot, the boats' and awnings' canvas, the copper roofs' green. */
export const BUFF = '#dcbd82', SOOT = '#2f2c30', CANVAS = '#ece5d6', COPPER = RAMPS.roof[3]!, STEEL = '#3b3942';

/** Half a rivet head's breadth; half a plate butt's. */
const RIVET = 0.019, BUTT = 0.009;

const cross = (a: Vec3, c: Vec3): Vec3 => [a[1] * c[2] - a[2] * c[1], a[2] * c[0] - a[0] * c[2], a[0] * c[1] - a[1] * c[0]];

/** A rivet's head: a small square lying on a plate at p, facing n. */
function stud(b: MeshBuilder, p: Vec3, n: Vec3, r: number): void {
  const u = unit(cross(n, Math.abs(n[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0]));
  const v = cross(n, u);
  const at = (su: number, sv: number): Vec3 => [p[0] + (u[0] * su + v[0] * sv) * r, p[1] + (u[1] * su + v[1] * sv) * r, p[2] + (u[2] * su + v[2] * sv) * r];
  flat(b, [at(-1, -1), at(1, -1), at(1, 1), at(-1, 1)], n);
}

/** Rivets along each side of the hull at height y, `step` apart, from station t0 to t1 (on the hull's own ink: no pen line). */
function hullRivets(b: MeshBuilder, hull: ShipHull, y: number, t0: number, t1: number, step: number, color: ColorInput): void {
  b.with({ color, ink: 'hull', pattern: PATTERN.none }, () => {
    for (let z = hull.z(t0, y); z <= hull.z(t1, y); z += step) {
      const t = hull.t(z);
      if (y > hull.rail(t) - 0.03) continue;
      for (const side of [1, -1]) stud(b, [side * (hull.outer(t, y) + 0.006), y, hull.z(t, y)], [side, 0, 0], RIVET);
    }
  });
}

/** The plates' butts: a pencil line up each side of the hull at each station of `ts`, from y0 to y1. */
export function hullButts(b: MeshBuilder, hull: ShipHull, ts: readonly number[], y0: number, y1: number, color: ColorInput): void {
  b.with({ color, ink: 'hull', pattern: PATTERN.none }, () => {
    for (const t of ts) {
      const top = Math.min(y1, hull.rail(t) - 0.02);
      for (const side of [1, -1]) {
        const p = (y: number, dz: number): Vec3 => [side * (hull.outer(t, y) + 0.005), y, hull.z(t, y) + dz];
        flat(b, [p(y0, -BUTT), p(y0, BUTT), p(top, BUTT), p(top, -BUTT)], [side, 0, 0]);
      }
    }
  });
}

/** A strip `w` square along each side on top of the rail from station t0 to t1 (hammock nettings in their canvas). */
function railStrip(b: MeshBuilder, hull: ShipHull, t0: number, t1: number, w: number, color: ColorInput, ink: string): void {
  const ts = [t0, ...hull.spec.stations.filter((t) => t > t0 && t < t1), t1];
  b.with({ color, ink }, () => {
    for (const side of [1, -1]) {
      const p = (t: number): Vec3 => [side * (hull.outer(t, hull.rail(t)) - 0.025), hull.rail(t) + w * 0.5, hull.z(t, hull.rail(t))];
      for (let i = 0; i + 1 < ts.length; i++) stick(b, p(ts[i]!), p(ts[i + 1]!), w);
    }
  });
}

/** A rail of thin iron along `pts` at height `h` over them, a stanchion at each point. */
export function handRail(b: MeshBuilder, pts: readonly Vec3[], h: number, color: ColorInput, ink: string, closed = false): void {
  b.with({ color, ink }, () => {
    const up = (p: Vec3): Vec3 => [p[0], p[1] + h, p[2]];
    pts.forEach((p, i) => {
      stick(b, p, up(p), 0.018);
      const q = pts[i + 1] ?? (closed ? pts[0] : undefined);
      if (!q) return;
      // (Each length stops a hair short of the next stanchion: on a straight run their ends would lie in one another.)
      const a = up(p), c = up(q), len = Math.hypot(c[0] - a[0], c[1] - a[1], c[2] - a[2]) || 1, k = 1 - 0.006 / len;
      stick(b, a, [a[0] + (c[0] - a[0]) * k, a[1] + (c[1] - a[1]) * k, a[2] + (c[2] - a[2]) * k], 0.016);
    });
  });
}

/**
 * A funnel standing on (0, f.foot, z), raked aft: a riveted collar at its foot, the buff tube, a broad rust band, a
 * brass ring over it and a sooted flaring top; its steam pipe up its after side, and four stays down to `stay` out.
 */
function funnel(b: MeshBuilder, f: IronFunnel, z: number, liv: Livery, i: number): void {
  const { h, r } = f;
  b.at(compose(translation(0, f.foot, z), rotationX(-f.rake)), () => {
    b.with({ color: liv.hull, ink: `funnel-foot${i}` }, () => b.lathe([[r * 1.42, 0], [r * 1.42, 0.07], [r * 1.2, 0.1], [r * 1.02, 0.1]], { segments: 12 }));
    b.with({ color: BUFF, ink: `funnel${i}` }, () => b.lathe([[r, 0.08], [r, h - 0.2]], { segments: 12 }));
    b.with({ color: liv.emblem, ink: `funnel-band${i}` }, () => b.lathe([[r + 0.008, h * 0.62], [r + 0.008, h * 0.62 + 0.2]], { segments: 12 }));
    b.with({ color: liv.trim, ink: `funnel-ring${i}` }, () => b.lathe([[r + 0.02, h * 0.62 + 0.2], [r + 0.02, h * 0.62 + 0.245], [r, h * 0.62 + 0.245]], { segments: 12 }));
    b.with({ color: SOOT, ink: `funnel-top${i}` }, () => {
      b.lathe([[r, h - 0.2], [r * 1.05, h - 0.17], [r * 1.22, h - 0.03], [r * 1.22, h], [r * 0.86, h], [r * 0.86, h - 0.05], [0, h - 0.05]], { segments: 12 });
    });
    // The steam pipe: a thin brass tube up its after side, turned out at the top.
    b.with({ color: liv.trim, ink: `steam-pipe${i}` }, () => {
      stick(b, [0, 0.1, -r - 0.045], [0, h - 0.3, -r - 0.045], 0.036);
      stick(b, [0, h - 0.3, -r - 0.045], [0, h - 0.24, -r - 0.11], 0.036);
    });
  });
}

/** The funnels' stays: thin lines from under each funnel's band down to the corners of the deck it stands on. */
function funnelStays(b: MeshBuilder, f: IronFunnel, z: number, out: number, color: ColorInput, i: number): void {
  const y = f.foot + Math.cos(f.rake) * f.h * 0.6, zt = z - Math.sin(f.rake) * f.h * 0.6;
  b.with({ color, ink: `funnel-stays${i}` }, () => {
    for (const sx of [1, -1]) for (const sz of [1, -1]) line(b, [sx * f.r * 0.7, y, zt + sz * f.r * 0.7], [sx * out, f.foot + 0.02, z + sz * 0.42], 0.012);
  });
}

/** A ventilator cowl standing at (x, y, z), `h` tall, its mouth forward (`turn`: radians toward +X): buff, red inside. */
export function cowl(b: MeshBuilder, x: number, y: number, z: number, h: number, ink: string, turn = 0): void {
  const r = 0.05;
  b.with({ color: BUFF, ink }, () => {
    b.at(translation(x, y, z), () => b.lathe([[r * 1.3, 0], [r * 1.3, 0.03], [r, 0.04], [r, h]], { segments: 8 }));
    ball(b, x + Math.sin(turn) * 0.02, y + h + 0.03, z + Math.cos(turn) * 0.02, 0.085, 0.085, 0.085, 8, 5);
  });
  // The mouth: a red disc on the ball's forward face.
  b.with({ color: PALETTE.redDark, ink: `${ink}-mouth` }, () => {
    const cx = x + Math.sin(turn) * 0.1, cz = z + Math.cos(turn) * 0.1, cy = y + h + 0.035;
    const rim: Vec3[] = [];
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2;
      rim.push([cx + Math.cos(turn) * Math.cos(a) * 0.066, cy + Math.sin(a) * 0.066, cz - Math.sin(turn) * Math.cos(a) * 0.066]);
    }
    flat(b, rim, [Math.sin(turn), 0, Math.cos(turn)]);
  });
}

/** A skylight on deck at (0, y, z): a low brass-framed box, its two glass leaves pitched like a roof. */
function skylight(b: MeshBuilder, y: number, z: number, w: number, d: number, liv: Livery, ink: string): void {
  b.with({ color: liv.trim, ink }, () => b.boxAt([0, y, z], [w, 0.07, d], { skip: ['bottom'] }));
  b.with({ color: PALETTE.glass, pattern: PATTERN.glass, ink: `${ink}-glass` }, () => {
    for (const side of [1, -1]) {
      flat(b, [[0, y + 0.15, z - d / 2 + 0.02], [0, y + 0.15, z + d / 2 - 0.02], [side * (w / 2 - 0.015), y + 0.07, z + d / 2 - 0.02], [side * (w / 2 - 0.015), y + 0.07, z - d / 2 + 0.02]], [side, 1, 0]);
    }
    for (const end of [1, -1]) flat(b, [[-w / 2 + 0.015, y + 0.07, z + end * (d / 2 - 0.02)], [w / 2 - 0.015, y + 0.07, z + end * (d / 2 - 0.02)], [0, y + 0.15, z + end * (d / 2 - 0.02)]], [0, 0, end]);
  });
}

/** A hatch on deck: a dark coaming and a grating of lighter wood. */
function hatch(b: MeshBuilder, y: number, z: number, w: number, d: number, ink: string): void {
  b.with({ color: RAMPS.wood[7]!, ink }, () => b.boxAt([0, y, z], [w, 0.05, d], { skip: ['bottom'] }));
  b.with({ color: RAMPS.wood[5]!, ink: `${ink}-grating` }, () => b.boxAt([0, y + 0.05, z], [w - 0.07, 0.012, d - 0.07], { skip: ['bottom'] }));
}

/** A capstan standing at (0, y, z): a waisted drum of dark wood under a brass head. */
function capstan(b: MeshBuilder, y: number, z: number, liv: Livery): void {
  b.with({ color: RAMPS.wood[7]!, ink: 'capstan' }, () => b.at(translation(0, y, z), () => b.lathe([[0.1, 0], [0.1, 0.03], [0.06, 0.06], [0.05, 0.15], [0.085, 0.18]], { segments: 8 })));
  b.with({ color: liv.trim, ink: 'capstan-head' }, () => b.at(translation(0, y, z), () => b.lathe([[0.09, 0.18], [0.09, 0.215], [0, 0.225]], { segments: 8 })));
}

/** The wheel on its post at (0, y, z): a brass-bound ring of dark wood standing across her. */
function wheel(b: MeshBuilder, y: number, z: number, liv: Livery): void {
  b.with({ color: RAMPS.wood[7]!, ink: 'wheel' }, () => {
    b.boxAt([0, y, z], [0.07, 0.2, 0.07], { skip: ['bottom'] });
    const r = 0.13, cy = y + 0.25;
    for (let k = 0; k < 8; k++) {
      const a0 = (k / 8) * Math.PI * 2, a1 = ((k + 1) / 8) * Math.PI * 2;
      stick(b, [Math.cos(a0) * r, cy + Math.sin(a0) * r, z + 0.05], [Math.cos(a1) * r, cy + Math.sin(a1) * r, z + 0.05], 0.028);
    }
    for (let k = 0; k < 4; k++) {
      const a = (k / 4) * Math.PI;
      stick(b, [Math.cos(a) * r * 1.2, cy + Math.sin(a) * r * 1.2, z + 0.05], [-Math.cos(a) * r * 1.2, cy - Math.sin(a) * r * 1.2, z + 0.05], 0.018);
    }
  });
  b.with({ color: liv.trim, ink: 'wheel-boss' }, () => ball(b, 0, y + 0.25, z + 0.06, 0.035, 0.035, 0.03, 6, 4));
}

/**
 * A house of plate between two rings of points (each [x, z], the same count, going round): its walls from the lower
 * ring at y0 up to the upper at y1, flat plates with a pen line at each corner of the plan; its roof in `roof`.
 */
export function plateHouse(b: MeshBuilder, lower: readonly (readonly [number, number])[], upper: readonly (readonly [number, number])[], y0: number, y1: number, wall: ColorInput, roof: ColorInput, ink: string): void {
  const n = lower.length;
  let cx = 0, cz = 0;
  for (const [x, z] of lower) [cx, cz] = [cx + x / n, cz + z / n];
  b.with({ color: wall, ink }, () => {
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      const a = lower[i]!, c = lower[j]!, d = upper[j]!, e = upper[i]!;
      flat(b, [[a[0], y0, a[1]], [c[0], y0, c[1]], [d[0], y1, d[1]], [e[0], y1, e[1]]], [(a[0] + c[0]) / 2 - cx, 0.3, (a[1] + c[1]) / 2 - cz]);
    }
  });
  b.with({ color: roof, ink: `${ink}-roof` }, () => flat(b, upper.map(([x, z]): Vec3 => [x, y1, z]), [0, 1, 0]));
}

/** A round port in brass with its glass, lying on a wall at p facing n. */
export function porthole(b: MeshBuilder, p: Vec3, n: Vec3, r: number, liv: Livery, ink: string): void {
  const u = unit(cross(n, [0, 1, 0])), v = cross(n, u);
  const disc = (rr: number, out: number): Vec3[] => {
    const pts: Vec3[] = [];
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2, c = Math.cos(a) * rr, s = Math.sin(a) * rr;
      pts.push([p[0] + u[0] * c + v[0] * s + n[0] * out, p[1] + u[1] * c + v[1] * s + n[1] * out, p[2] + u[2] * c + v[2] * s + n[2] * out]);
    }
    return pts;
  };
  b.with({ color: liv.trim, ink, pattern: PATTERN.none }, () => flat(b, disc(r, 0.008), n));
  b.with({ color: PALETTE.glass, ink, pattern: PATTERN.glass }, () => flat(b, disc(r * 0.6, RIVET), n));
}

/**
 * A gun run out of a port: its barrel from p along `dir` (a unit vector, level), `len` long: a reinforced breech, the
 * chase tapering to a swell at the muzzle, the bore dark.
 */
function gun(b: MeshBuilder, p: Vec3, dir: Vec3, len: number, r: number, ink: string): void {
  // The lathe's axis (+Y) laid along dir: about Z for a gun pointing abeam, about X for one pointing fore or aft.
  const turn = Math.abs(dir[0]) > 0.5 ? rotationZ((-Math.sign(dir[0]) * Math.PI) / 2) : rotationX((Math.sign(dir[2]) * Math.PI) / 2);
  b.at(compose(translation(p[0], p[1], p[2]), turn), () => {
    b.with({ color: STEEL, ink }, () => b.lathe([[r * 1.25, 0], [r * 1.25, len * 0.3], [r, len * 0.34], [r * 0.82, len * 0.88], [r * 1.08, len * 0.92], [r * 1.08, len], [r * 0.6, len]], { segments: 8 }));
    b.with({ color: SOOT, ink }, () => b.lathe([[r * 0.6, len - 0.012], [0, len - 0.012]], { segments: 8 }));
  });
}

/**
 * A turret on the centreline at (0, deck, zc), its guns out along `dir` (+1 over the bow, -1 over the stern): the
 * barbette's ring, the riveted drum of plates, a brass band under its eaves, a low domed roof with its sighting hood
 * and a hatch, and two guns run out of their ports.
 */
function turret(b: MeshBuilder, deck: number, zc: number, dir: 1 | -1, liv: Livery, i: number): void {
  const R = 0.47, H = 0.44, y0 = 0.07;
  const plate = liv.upper, seam = mixColor(plate, PALETTE.ink, 0.5), rivet = mixColor(plate, PALETTE.ink, 0.72);
  b.at(translation(0, deck, zc), () => {
    b.with({ color: liv.hull, ink: `barbette${i}` }, () => b.lathe([[R + 0.09, 0], [R + 0.09, y0 - 0.015], [R + 0.03, y0], [R, y0]], { segments: 18 }));
    b.with({ color: plate, ink: `turret${i}` }, () => b.lathe([[R, y0], [R, H]], { segments: 18 }));
    b.with({ color: liv.trim, ink: `turret-band${i}` }, () => b.lathe([[R + 0.014, H - 0.085], [R + 0.014, H - 0.03], [R, H - 0.03]], { segments: 18 }));
    b.with({ color: mixColor(plate, PALETTE.ink, 0.18), ink: `turret-roof${i}` }, () => b.lathe([[R + 0.02, H - 0.03], [R + 0.02, H], [R * 0.82, H + 0.06], [R * 0.3, H + 0.1], [0, H + 0.1]], { segments: 18 }));
    // The plates' butts and two rows of rivets round the drum (on the drum's own ink: pencil, not pen).
    b.with({ color: seam, ink: `turret${i}`, pattern: PATTERN.none }, () => {
      for (let k = 0; k < 8; k++) {
        const a = ((k + 0.5) / 8) * Math.PI * 2 + (dir > 0 ? 0 : Math.PI / 8), d = 0.016;
        const p = (aa: number, y: number): Vec3 => [Math.cos(aa) * (R + 0.005), y, Math.sin(aa) * (R + 0.005)];
        flat(b, [p(a - d, y0 + 0.01), p(a + d, y0 + 0.01), p(a + d, H - 0.09), p(a - d, H - 0.09)], [Math.cos(a), 0, Math.sin(a)]);
      }
    });
    b.with({ color: rivet, ink: `turret${i}`, pattern: PATTERN.none }, () => {
      for (const y of [y0 + 0.05, H - 0.13]) {
        for (let k = 0; k < 24; k++) {
          const a = (k / 24) * Math.PI * 2;
          stud(b, [Math.cos(a) * (R + 0.006), y, Math.sin(a) * (R + 0.006)], [Math.cos(a), 0, Math.sin(a)], RIVET);
        }
      }
    });
    // The sighting hood: a small armoured drum on the roof, a slit round it; a hatch beside it.
    b.with({ color: plate, ink: `hood${i}` }, () => b.at(translation(0, H + 0.07, -dir * 0.14), () => b.lathe([[0.1, 0], [0.1, 0.1], [0.07, 0.14], [0, 0.15]], { segments: 8 })));
    b.with({ color: SOOT, ink: `hood${i}`, pattern: PATTERN.none }, () => b.at(translation(0, H + 0.07, -dir * 0.14), () => b.lathe([[0.104, 0.055], [0.104, 0.08]], { segments: 8 })));
    b.with({ color: liv.trim, ink: `turret-hatch${i}` }, () => b.at(translation(0.2, H + 0.035, dir * 0.12), () => b.lathe([[0.07, 0], [0.07, 0.02], [0, 0.03]], { segments: 8 })));
    // The ports: a dark mantlet let into the drum's face, a gun run out of each.
    for (const x of [-0.16, 0.16]) {
      const zf = Math.sqrt(R * R - x * x);
      b.with({ color: SOOT, ink: `turret${i}`, pattern: PATTERN.none }, () => {
        const p = (dx: number, y: number): Vec3 => [x + dx, y, dir * (Math.sqrt(R * R - (x + dx) * (x + dx)) + 0.007)];
        flat(b, [p(-0.085, 0.15), p(0.085, 0.15), p(0.085, 0.33), p(-0.085, 0.33)], [0, 0, dir]);
      });
      gun(b, [x, 0.24, dir * (zf - 0.06)], [0, 0, dir], 0.72, 0.062, `turret-gun${i}`);
    }
  });
}

/** Davit-less boats on chocks either side at x = ±x, on a deck at y. */
export function boats(b: MeshBuilder, x: number, y: number, z: number, liv: Livery): void {
  for (const side of [1, -1]) shipsBoat(b, side * x, y, z, { topsides: CANVAS, strake: liv.emblem, seat: RAMPS.wood[5]! });
}

/** The brass crest at each bow: a sun of eight points on the belt under the forecastle's rail. */
export function bowCrest(b: MeshBuilder, hull: ShipHull, t: number, y: number, r: number, liv: Livery): void {
  for (const side of [1, -1]) {
    const c: Vec3 = [side * (hull.outer(t, y) + 0.014), y, hull.z(t, y)];
    const pts: Vec3[] = [];
    for (let k = 0; k < 16; k++) {
      const a = (k / 16) * Math.PI * 2, rr = k % 2 === 0 ? r : r * 0.5;
      pts.push([c[0], c[1] + Math.sin(a) * rr, c[2] + Math.cos(a) * rr]);
    }
    b.with({ color: liv.trim, ink: 'crest', pattern: PATTERN.none }, () => flat(b, pts, [side, 0, 0]));
  }
}

/** The ram: an iron beak run out from the stem at the water, its point sheathed in brass. */
function ram(b: MeshBuilder, hull: ShipHull, reach: number, liv: Livery): void {
  const z = hull.z(1, 0);
  const w = (zz: number): number => 0.1 * Math.max(0.18, 1 - (zz - (z - 0.3)) / (reach + 0.3));
  b.with({ color: liv.hull, ink: 'ram' }, () => prism(b, [[z - 0.3, -0.2], [z + reach * 0.72, -0.06], [z + reach * 0.72, 0.13], [z - 0.3, 0.32]], w));
  b.with({ color: liv.trim, ink: 'ram-tip' }, () => prism(b, [[z + reach * 0.72, -0.065], [z + reach, 0.0], [z + reach, 0.07], [z + reach * 0.72, 0.135]], (zz) => w(zz) + 0.008));
}

/** The details every iron hull carries: the plates' butts and rivets, her crest, hammock nettings on the waist's rail. */
function ironHull(b: MeshBuilder, rig: ShipRig, hull: ShipHull, liv: Livery, nettings: readonly (readonly [number, number])[], scuttles: readonly (readonly [number, number])[] = []): void {
  const belt0 = IRON_BANDS.wale[1];
  const top = rig.spec.rail(0.5);
  const seam = mixColor(liv.upper, PALETTE.ink, 0.5), rivet = mixColor(liv.upper, PALETTE.ink, 0.72);
  const butts: number[] = [];
  for (let t = 0.1; t < 0.93; t += 0.083) butts.push(t);
  hullButts(b, hull, butts, belt0 + 0.012, top, seam);
  hullRivets(b, hull, belt0 + 0.05, 0.035, 0.955, 0.125, rivet);
  if (top - belt0 > 0.3) hullRivets(b, hull, top - 0.085, 0.035, 0.955, 0.125, rivet);
  hullRivets(b, hull, (IRON_BANDS.boot + IRON_BANDS.wale[0]) / 2 + 0.02, 0.05, 0.95, 0.25, mixColor(liv.hull, PALETTE.ink, 0.6));
  // Brass-rimmed scuttles along the belt where it stands high enough for them.
  if (top - belt0 > 0.3) {
    for (const [a, c] of scuttles) {
      for (let t = a; t <= c + 1e-6; t += 0.042) for (const side of [1, -1]) porthole(b, [side * hull.outer(t, belt0 + 0.19), belt0 + 0.19, hull.z(t, belt0 + 0.19)], [side, 0, 0], 0.045, liv, 'hull');
    }
  }
  bowCrest(b, hull, 0.925, (belt0 + rig.spec.rail(0.93)) / 2 + 0.02, Math.min(0.13, (rig.spec.rail(0.93) - belt0) * 0.36), liv);
  for (const [t0, t1] of nettings) railStrip(b, hull, t0, t1, 0.05, CANVAS, 'nettings');
}

export function drawIronclad(b: MeshBuilder, rig: ShipRig, liv: Livery, look: number, lostBits = 0): void {
  const turretShip = look === IRON_LOOK.turret;
  const lost = (i: number): boolean => (lostBits & (1 << i)) !== 0;
  const spec = rig.spec;
  const hull = drawShipHull(b, spec, liv, { boot: IRON_BANDS.boot, wale: [...IRON_BANDS.wale], waleOut: 0.024 });
  const [poop, deck, fc] = spec.decks.map((d) => d.y) as [number, number, number];
  const [aftBreak, foreBreak] = [spec.decks[0]!.t1, spec.decks[1]!.t1];
  const funnels = ironFunnelsOf(look);
  const zOf = (t: number): number => hull.z(t, deck);
  const half = (t: number, y: number): number => hull.inner(t, y);

  ram(b, hull, turretShip ? 0.4 : 0.45, liv);
  // The rudder's head showing under her counter.
  b.with({ color: liv.hull, ink: 'rudder' }, () => {
    const zs = (y: number): number => hull.z(0, y);
    prism(b, [[zs(-0.3) - 0.2, -0.3], [zs(-0.3), -0.3], [zs(0.3), 0.3], [zs(0.3) - 0.06, 0.3], [zs(0.1) - 0.2, 0.1]], () => 0.035);
  });

  if (!turretShip) {
    ironHull(b, rig, hull, liv, [[aftBreak + 0.02, IRON_PLAN.ironclad.battery[0] - 0.015], [IRON_PLAN.ironclad.battery[1] + 0.015, foreBreak - 0.02]], [[0.05, 0.31], [0.7, 0.83]]);
    const [t0, t1] = IRON_PLAN.ironclad.battery, roof = IRON_PLAN.ironclad.roof;
    // ── the battery: its sides rise from the hull's own and lean in; chamfered corners; three ports a side ──
    const foot = spec.rail(0.5) - 0.005, lean = 0.2, cham = 0.16;
    const zs = zOf(t0), zb = zOf(t1), zm = (zs + zb) / 2, squeeze = 1 - 0.1 / ((zb - zs) / 2);
    const side: [number, number][] = [];
    const ts = [t0, t0 + 0.035, 0.44, 0.51, 0.58, t1 - 0.035, t1];
    ts.forEach((t, k) => {
      const end = k === 0 || k === ts.length - 1;
      const x = hull.outer(Math.min(Math.max(t, t0 + 0.035), t1 - 0.035), foot) + 0.004 - (end ? cham : 0);
      side.push([x, zOf(t)]);
    });
    const lower: [number, number][] = [...side, ...[...side].reverse().map(([x, z]): [number, number] => [-x, z])];
    const upper = lower.map(([x, z]): [number, number] => [x - Math.sign(x) * lean, zm + (z - zm) * squeeze]);
    plateHouse(b, lower, upper, foot, roof, liv.upper, mixColor(liv.upper, PALETTE.ink, 0.2), 'battery');
    // A point on its side at station t, `f` of the way up, standing `out` proud; its side's outward normal.
    const wallN = (s: number): Vec3 => unit([s * (roof - foot), lean, 0]);
    const onWall = (t: number, f: number, s: number, out = 0): Vec3 => {
      const n = wallN(s);
      return [s * (hull.outer(t, foot) + 0.004 - lean * f) + n[0] * out, foot + (roof - foot) * f + n[1] * out, zm + (zOf(t) - zm) * (1 - (1 - squeeze) * f)];
    };
    const seam = mixColor(liv.upper, PALETTE.ink, 0.5), rivet = mixColor(liv.upper, PALETTE.ink, 0.72);
    const portT = [0.445, 0.51, 0.575];
    for (const s of [1, -1]) {
      const n = wallN(s);
      // The plates' butts between the ports, rivets along its foot and under its eaves.
      b.with({ color: seam, ink: 'battery', pattern: PATTERN.none }, () => {
        for (const t of [0.4125, 0.4775, 0.5425, 0.6075]) {
          const p = (f: number, dz: number): Vec3 => {
            const q = onWall(t, f, s, 0.005);
            return [q[0], q[1], q[2] + dz];
          };
          flat(b, [p(0.04, -BUTT), p(0.04, BUTT), p(0.8, BUTT), p(0.8, -BUTT)], n);
        }
      });
      b.with({ color: rivet, ink: 'battery', pattern: PATTERN.none }, () => {
        for (const f of [0.1, 0.72]) for (let t = t0 + 0.045; t <= t1 - 0.04; t += 0.019) stud(b, onWall(t, f, s, 0.006), n, RIVET);
      });
      // The brass band under its eaves.
      b.with({ color: liv.trim, ink: 'battery-band' }, () => {
        const bt = [t0 + 0.036, 0.44, 0.51, 0.58, t1 - 0.036];
        for (let k = 0; k + 1 < bt.length; k++) flat(b, [onWall(bt[k]!, 0.82, s, 0.012), onWall(bt[k + 1]!, 0.82, s, 0.012), onWall(bt[k + 1]!, 0.94, s, 0.012), onWall(bt[k]!, 0.94, s, 0.012)], n);
      });
      // The ports: dark, their lids triced up over them (rust inside), a gun run out of each.
      for (const [k, t] of portT.entries()) {
        const c = onWall(t, 0.42, s, 0.008);
        b.with({ color: SOOT, ink: 'battery', pattern: PATTERN.none }, () => {
          const q = (dz: number, f: number): Vec3 => {
            const w = onWall(t, f, s, 0.008);
            return [w[0], w[1], w[2] + dz];
          };
          flat(b, [q(-0.1, 0.24), q(0.1, 0.24), q(0.1, 0.6), q(-0.1, 0.6)], n);
        });
        b.with({ color: liv.lid, ink: `battery-lid${s}${k}` }, () => {
          const h0 = onWall(t, 0.62, s, 0.01);
          flat(b, [[h0[0], h0[1], h0[2] - 0.1], [h0[0], h0[1], h0[2] + 0.1], [h0[0] + s * 0.12, h0[1] + 0.07, h0[2] + 0.1], [h0[0] + s * 0.12, h0[1] + 0.07, h0[2] - 0.1]], [s, -0.6, 0]);
          // (Its upper face a hair over its under: a lid has thickness, and no face lies in another's.)
          flat(b, [[h0[0], h0[1] + 0.014, h0[2] - 0.1], [h0[0], h0[1] + 0.014, h0[2] + 0.1], [h0[0] + s * 0.12, h0[1] + 0.084, h0[2] + 0.1], [h0[0] + s * 0.12, h0[1] + 0.084, h0[2] - 0.1]], [-s, 0.6, 0]);
        });
        gun(b, [c[0] - s * 0.1, c[1], c[2]], [s, 0, 0], 0.4, 0.05, `battery-gun${s}${k}`);
      }
    }
    // ── on its roof: funnels and their stays, the boats, cowls, a skylight, the rail round it ──
    const roofHalf = hull.outer(0.51, foot) - lean;
    funnels.forEach((f, i) => {
      funnel(b, f, zOf(f.t), liv, i);
      funnelStays(b, f, zOf(f.t), roofHalf - 0.06, liv.rope, i);
    });
    boats(b, roofHalf - 0.3, roof, zOf(0.5), liv);
    cowl(b, roofHalf - 0.2, roof, zOf(0.6), 0.3, 'cowl0', 0.3);
    cowl(b, -(roofHalf - 0.2), roof, zOf(0.6), 0.3, 'cowl1', -0.3);
    cowl(b, 0.2, roof, zOf(0.405), 0.24, 'cowl2', 0.5);
    cowl(b, -0.2, roof, zOf(0.405), 0.24, 'cowl3', -0.5);
    const railPts: Vec3[] = upper.map(([x, z]): Vec3 => [x - Math.sign(x) * 0.03, roof, zm + (z - zm) * 0.97]);
    handRail(b, railPts, 0.15, liv.hull, 'roof-rail', true);
    // The flying bridge across the fore end of the roof, its wings out over the sides; the chart house on it under
    // a copper roof, windows all round; a lamp on each wing.
    const zbr = zb - 0.34, by = roof + 0.34, wing = roofHalf + 0.26;
    b.with({ color: RAMPS.wood[5]!, ink: 'bridge' }, () => b.box([-wing, by - 0.035, zbr - 0.13], [wing, by, zbr + 0.13]));
    b.with({ color: liv.hull, ink: 'bridge-legs' }, () => {
      for (const sx of [1, -1]) for (const dz of [-0.1, 0.1]) stick(b, [sx * (roofHalf - 0.12), roof, zbr + dz], [sx * (roofHalf - 0.12), by - 0.035, zbr + dz], 0.03);
    });
    handRail(b, [[-wing, by, zbr + 0.12], [-0.24, by, zbr + 0.12]], 0.13, liv.hull, 'bridge-rail0');
    handRail(b, [[0.24, by, zbr + 0.12], [wing, by, zbr + 0.12]], 0.13, liv.hull, 'bridge-rail1');
    handRail(b, [[-wing, by, zbr - 0.12], [-0.24, by, zbr - 0.12]], 0.13, liv.hull, 'bridge-rail2');
    handRail(b, [[0.24, by, zbr - 0.12], [wing, by, zbr - 0.12]], 0.13, liv.hull, 'bridge-rail3');
    b.with({ color: CANVAS, ink: 'chart-house' }, () => b.box([-0.2, by, zbr - 0.14], [0.2, by + 0.25, zbr + 0.14], { skip: ['bottom'] }));
    b.with({ color: PALETTE.glass, pattern: PATTERN.glass, ink: 'chart-house' }, () => {
      for (const x of [-0.11, 0.11]) flat(b, [[x - 0.07, by + 0.09, zbr + 0.148], [x + 0.07, by + 0.09, zbr + 0.148], [x + 0.07, by + 0.2, zbr + 0.148], [x - 0.07, by + 0.2, zbr + 0.148]], [0, 0, 1]);
      for (const s of [1, -1]) flat(b, [[s * 0.208, by + 0.09, zbr - 0.08], [s * 0.208, by + 0.09, zbr + 0.08], [s * 0.208, by + 0.2, zbr + 0.08], [s * 0.208, by + 0.2, zbr - 0.08]], [s, 0, 0]);
    });
    b.with({ color: COPPER, ink: 'chart-roof' }, () => b.at(translation(0, by + 0.25, zbr), () => b.lathe([[0.31, 0], [0.31, 0.025], [0.2, 0.09], [0, 0.12]], { segments: 4, smooth: false, start: Math.PI / 4 })));
    for (const s of [1, -1]) lantern(b, s * (wing - 0.04), by + 0.22, zbr, 0.05, `bridge-lamp${s}`);
    // ── before the battery: the conning tower, a slit round it under a brass cap ──
    const zc = zOf(0.705);
    b.with({ color: liv.upper, ink: 'conning' }, () => b.at(translation(0, deck, zc), () => b.lathe([[0.19, 0], [0.19, 0.34]], { segments: 10 })));
    b.with({ color: SOOT, ink: 'conning', pattern: PATTERN.none }, () => b.at(translation(0, deck, zc), () => b.lathe([[0.196, 0.22], [0.196, 0.265]], { segments: 10 })));
    b.with({ color: liv.trim, ink: 'conning-cap' }, () => b.at(translation(0, deck, zc), () => b.lathe([[0.23, 0.34], [0.23, 0.365], [0.1, 0.43], [0, 0.44]], { segments: 10 })));
    cowl(b, 0.46, deck, zOf(0.69), 0.34, 'cowl4', 0.4);
    cowl(b, -0.46, deck, zOf(0.69), 0.34, 'cowl5', -0.4);
    // ── the forecastle: the capstan; the fore hatch under its break; abaft the battery a hatch and the companion ──
    capstan(b, fc, zOf(0.925), liv);
    hatch(b, deck, zOf(0.815), 0.44, 0.26, 'hatch0');
    hatch(b, deck, zOf(0.32), 0.44, 0.26, 'hatch1');
    // The companion: a little house of wood with a rounded copper top, abaft the mainmast.
    const zk = zOf(0.19);
    b.with({ color: RAMPS.wood[3]!, ink: 'companion' }, () => b.boxAt([0, deck, zk], [0.36, 0.2, 0.3], { skip: ['bottom'] }));
    b.with({ color: COPPER, ink: 'companion-top' }, () => {
      b.at(compose(translation(0, deck + 0.2, zk - 0.16), rotationX(Math.PI / 2)), () => b.lathe([[0.19, 0], [0.19, 0.32]], { segments: 10, start: 0, sweep: Math.PI, capBottom: true, capTop: true }));
    });
    // ── the poop: the skylight, the wheel ──
    skylight(b, poop, zOf(0.085), 0.4, 0.3, liv, 'skylight');
    wheel(b, poop, zOf(0.04), liv);
    void half;
  } else {
    ironHull(b, rig, hull, liv, []);
    const P = IRON_PLAN.turret;
    P.turrets.forEach(([t, dir], i) => turret(b, deck, zOf(t), dir, liv, i));
    // ── the deckhouse between the turrets: plate walls with brass ports; over it the hurricane deck, wider ──
    const [t0, t1] = P.house, roof = P.roof;
    const zs = zOf(t0), zb = zOf(t1), hw = 0.46, cham = 0.12;
    const lower: [number, number][] = [[hw - cham, zs], [hw, zs + cham], [hw, zb - cham], [hw - cham, zb], [-(hw - cham), zb], [-hw, zb - cham], [-hw, zs + cham], [-(hw - cham), zs]];
    plateHouse(b, lower, lower, deck, roof - 0.04, liv.upper, liv.upper, 'house');
    const rivet = mixColor(liv.upper, PALETTE.ink, 0.72);
    for (const s of [1, -1]) {
      for (const z of [zs + 0.3, zs + 0.62, zb - 0.62, zb - 0.3]) porthole(b, [s * hw, deck + 0.25, z], [s, 0, 0], 0.062, liv, 'house');
      b.with({ color: rivet, ink: 'house', pattern: PATTERN.none }, () => {
        for (let z = zs + cham + 0.04; z <= zb - cham - 0.02; z += 0.1) stud(b, [s * (hw + 0.006), deck + 0.07, z], [s, 0, 0], RIVET);
      });
    }
    // A door in its after end, brass-handled.
    b.with({ color: RAMPS.wood[3]!, ink: 'house', pattern: PATTERN.none }, () => flat(b, [[-0.09, deck + 0.01, zs - 0.008], [0.09, deck + 0.01, zs - 0.008], [0.09, deck + 0.33, zs - 0.008], [-0.09, deck + 0.33, zs - 0.008]], [0, 0, -1]));
    const deckHalf = Math.min(hull.outer(t0, roof), hull.outer(t1, roof)) - 0.04;
    const dz0 = zs - 0.1, dz1 = zb + 0.06;
    b.with({ color: RAMPS.wood[5]!, ink: 'hurricane' }, () => b.box([-deckHalf, roof - 0.04, dz0], [deckHalf, roof, dz1]));
    b.with({ color: liv.hull, ink: 'hurricane-legs' }, () => {
      for (const sx of [1, -1]) for (const z of [dz0 + 0.06, (dz0 + dz1) / 2, dz1 - 0.06]) stick(b, [sx * (deckHalf - 0.04), deck, z], [sx * (deckHalf - 0.04), roof - 0.04, z], 0.03);
    });
    const corners: Vec3[] = [];
    for (const [sx, zz] of [[1, dz0], [1, (dz0 * 2 + dz1) / 3], [1, (dz0 + dz1 * 2) / 3], [1, dz1], [-1, dz1], [-1, (dz0 + dz1 * 2) / 3], [-1, (dz0 * 2 + dz1) / 3], [-1, dz0]] as const) corners.push([sx * (deckHalf - 0.02), roof, zz + (zz === dz0 ? 0.02 : zz === dz1 ? -0.02 : 0)]);
    handRail(b, corners, 0.15, liv.hull, 'hurricane-rail', true);
    funnels.forEach((f, i) => {
      funnel(b, f, zOf(f.t), liv, i);
      funnelStays(b, f, zOf(f.t), deckHalf - 0.08, liv.rope, i);
    });
    boats(b, deckHalf - 0.27, roof, zOf(0.5) - 0.05, liv);
    cowl(b, 0.22, roof, zOf(0.445), 0.26, 'cowl0', 0.5);
    cowl(b, -0.22, roof, zOf(0.445), 0.26, 'cowl1', -0.5);
    // The wheelhouse at its fore end: canvas-white, windows all round, a copper roof; a lamp either side.
    const zw = zb - 0.14;
    b.with({ color: CANVAS, ink: 'wheelhouse' }, () => b.box([-0.21, roof, zw - 0.15], [0.21, roof + 0.27, zw + 0.15], { skip: ['bottom'] }));
    b.with({ color: PALETTE.glass, pattern: PATTERN.glass, ink: 'wheelhouse' }, () => {
      for (const x of [-0.11, 0.11]) flat(b, [[x - 0.075, roof + 0.1, zw + 0.158], [x + 0.075, roof + 0.1, zw + 0.158], [x + 0.075, roof + 0.22, zw + 0.158], [x - 0.075, roof + 0.22, zw + 0.158]], [0, 0, 1]);
      for (const s of [1, -1]) flat(b, [[s * 0.218, roof + 0.1, zw - 0.09], [s * 0.218, roof + 0.1, zw + 0.09], [s * 0.218, roof + 0.22, zw + 0.09], [s * 0.218, roof + 0.22, zw - 0.09]], [s, 0, 0]);
    });
    b.with({ color: COPPER, ink: 'wheelhouse-roof' }, () => b.at(translation(0, roof + 0.27, zw), () => b.lathe([[0.33, 0], [0.33, 0.025], [0.2, 0.09], [0, 0.13]], { segments: 4, smooth: false, start: Math.PI / 4 })));
    for (const s of [1, -1]) lantern(b, s * (deckHalf - 0.1), roof + 0.2, dz1 - 0.08, 0.05, `bridge-lamp${s}`);
    // ── a capstan on her forecastle, a skylight on her poop ──
    capstan(b, fc, zOf(0.965), liv);
    skylight(b, poop, zOf(0.045), 0.34, 0.2, liv, 'skylight');
  }

  // ── a short bowsprit over the ram ──
  const bsFoot: Vec3 = [0, fc + 0.06, hull.z(0.965, fc)];
  const elev = 0.3, bsLen = turretShip ? 0.95 : 1.2;
  b.with({ color: liv.spar, ink: 'bowsprit' }, () => {
    b.at(compose(translation(bsFoot[0], bsFoot[1], bsFoot[2]), rotationX(Math.PI / 2 - elev)), () => b.lathe([[0.055, -0.25], [0.03, bsLen], [0, bsLen + 0.02]], { segments: 7 }));
  });
  const bs = (f: number): Vec3 => [0, bsFoot[1] + Math.sin(elev) * bsLen * f, bsFoot[2] + Math.cos(elev) * bsLen * f];

  // ── masts and their rigging (a mast shot away is a stump) ──
  rig.masts.forEach((m, i) => drawMast(b, lost(i) ? { ...m, head: m.foot + 0.55, top: null } : m, liv.spar, RAMPS.wood[7]!, `mast${i}`));
  b.with({ color: liv.rope, ink: 'rigging' }, () => {
    rig.masts.forEach((m, i) => {
      if (lost(i)) return;
      const n = m.top === null ? 1 : 3;
      shrouds(b, onMast(m, (m.top ?? m.head * 0.7) - 0.04), (dz) => {
        const tt = hull.t(m.z + dz - 0.22);
        const y = hull.rail(tt);
        return [hull.outer(tt, y) + 0.02, y, hull.z(tt, y)];
      }, n, 0.26);
    });
    const fore = rig.masts[0]!;
    if (!lost(0)) {
      line(b, onMast(fore, (fore.top ?? fore.head * 0.6) + 0.05), bs(0.55));
      line(b, onMast(fore, fore.head - 0.12), bs(0.97));
    }
    const main = rig.masts[1];
    if (main && !lost(0) && !lost(1)) line(b, onMast(main, main.head - 0.15), onMast(fore, (fore.top ?? fore.head * 0.6) + 0.02));
    if (main && !lost(1)) line(b, onMast(main, main.head - 0.1), [0, rig.spec.rail(0) + 0.02, hull.z(0.01, rig.spec.rail(0))]);
  });
  rig.lanterns.forEach(([x, y, z], i) => lantern(b, x, y, z, 0.075, `lantern${i}`));
}
