// (Look 10) The small fast craft of the Iron Fleet and the Red Sails: the dart, a steam launch that comes in threes, and the
// gunboat. Low, sharp and lean, all of it leaning aft as if blown back: they must read as fast lying still. Under way each
// rides on its own bow wave (`sprayMesh`, thrown up as high as it goes fast). Never drawn in Free build. Owner: Look.
//
//   the dart     an open launch: a foredeck with a gun fixed on it, a boiler with a leaning stack, its man crouched at the
//                tiller; teeth painted down the bow
//   the gunboat  a long bare foredeck and one gun that turns (`gunMesh`, `gunBarrelMesh`), a low wheelhouse swept back, a
//                fat funnel leaning far aft, teeth and a red eye at the bow
//
// Frame as ./plan.ts: the origin the middle of her hull, +Z the bow, +X port.

import { compose, rotationX, translation, type Vec3 } from '@/core/mat4';
import { airborne } from '@/gen/airborne';
import { MeshBuilder, PATTERN, type ColorInput, type MeshData } from '@/gen/mesh';
import { mixColor } from '@/parts/ground/kit';
import { cached } from '@/parts/lights/art';
import { PALETTE, RAMPS } from '@/style/palette';
import { face, flat, stick } from '../../boats/hull';
import { ball, seaInk } from '../../kit';
import { livery, type Livery } from '../empire/livery';
import { EMPIRE_STYLE } from '../empire/style';
import { drawShipHull, shipShape, type ShipHull, type ShipHullSpec } from '../hull';
import { cowl, plateHouse } from '../ironclad';
import { barrel, LAMP } from './iron';
import { WARSHIPS, type WarshipSide } from './plan';

const SOOT = '#2f2c30', STEEL = '#3b3942', SKIN = '#e8b48c';

interface Paint {
  liv: Livery;
  teeth: ColorInput;
  gum: ColorInput;
  stack: ColorInput;
  band: ColorInput;
}
const paint = (side: WarshipSide): Paint => {
  if (side === 'red') {
    const liv = livery(EMPIRE_STYLE.red);
    return { liv, teeth: PALETTE.white, gum: '#2f2421', stack: '#2f2421', band: '#f3ead6' };
  }
  const liv = livery(EMPIRE_STYLE.iron);
  return { liv, teeth: '#f0dfae', gum: '#9a5a3c', stack: '#dcbd82', band: liv.emblem };
};

const DART: ShipHullSpec = {
  length: 1.9, beam: 0.7, draft: 0.14, widest: 0.36, widestY: 0.2, transom: 0.74, bowPoint: 0.95, stemRake: 0.75, transomRake: 0.1,
  round: 0.26, vee: 0.85, tumble: 0, rail: (t) => 0.26 + 0.17 * Math.max(0, (t - 0.35) / 0.65) ** 1.5,
  decks: [{ t0: 0, t1: 0.56, y: 0.1 }, { t0: 0.56, t1: 1, y: 0.27 }], skin: 0.045, stations: [0, 0.12, 0.26, 0.4, 0.56, 0.7, 0.82, 0.92, 1],
};
const GUNBOAT: ShipHullSpec = {
  length: 4.4, beam: 1.1, draft: 0.26, widest: 0.36, widestY: 0.34, transom: 0.66, bowPoint: 1.05, stemRake: 0.95, transomRake: 0.25,
  round: 0.2, vee: 0.95, tumble: 0, rail: (t) => 0.38 + 0.34 * Math.max(0, (t - 0.4) / 0.6) ** 1.7,
  decks: [], skin: 0.045, stations: [0, 0.06, 0.16, 0.28, 0.4, 0.52, 0.64, 0.75, 0.84, 0.91, 0.96, 1],
};
const midOf = (hull: ShipHull): number => (hull.z(0, hull.rail(0)) + hull.z(1, hull.rail(1))) / 2;

/** A grin painted down each bow from station t0 to t1 between heights: a dark mouth, its teeth above and below, an eye over it. */
function teeth(b: MeshBuilder, hull: ShipHull, t0: number, t1: number, y: number, h: number, n: number, p: Paint, eye: number): void {
  for (const s of [1, -1]) {
    const at = (t: number, yy: number, out: number): Vec3 => [s * (hull.outer(t, yy) + out), yy, hull.z(t, yy)], rise = (f: number): number => y + h * 0.55 * f * f;
    b.with({ color: p.gum, ink: 'grin', pattern: PATTERN.none }, () => {
      for (let i = 0; i < n; i++) {
        const f0 = i / n, f1 = (i + 1) / n, a = t0 + (t1 - t0) * f0, c = t0 + (t1 - t0) * f1, w0 = h * Math.min(1, 0.25 + f0 * 2), w1 = h * Math.min(1, 0.25 + f1 * 2);
        flat(b, [at(a, rise(f0) - w0 / 2, 0.008), at(c, rise(f1) - w1 / 2, 0.008), at(c, rise(f1) + w1 / 2, 0.008), at(a, rise(f0) + w0 / 2, 0.008)], [s, 0, 0]);
      }
    });
    b.with({ color: p.teeth, ink: 'teeth', pattern: PATTERN.none }, () => {
      for (let i = 0; i < n; i++) {
        const f0 = (i + 0.08) / n, f1 = (i + 0.92) / n, fm = (f0 + f1) / 2, t = (f: number): number => t0 + (t1 - t0) * f, w = (f: number): number => (h * Math.min(1, 0.25 + f * 2)) / 2;
        flat(b, [at(t(f0), rise(f0) + w(f0), 0.014), at(t(f1), rise(f1) + w(f1), 0.014), at(t(fm), rise(fm) + w(fm) * 0.05, 0.014)], [s, 0, 0]);
        flat(b, [at(t(f0), rise(f0) - w(f0), 0.014), at(t(f1), rise(f1) - w(f1), 0.014), at(t(fm), rise(fm) - w(fm) * 0.05, 0.014)], [s, 0, 0]);
      }
    });
    const te = t0 + (t1 - t0) * 0.55, ye = Math.min(hull.rail(te) - eye * 1.1, y + h * 1.35);
    const ring = (r: number, out: number): Vec3[] => Array.from({ length: 8 }, (_, k): Vec3 => {
      const a = (k / 8) * Math.PI * 2, yy = ye + Math.sin(a) * r * 0.8;
      return [s * (hull.outer(te, yy) + out), yy, hull.z(te, ye) + Math.cos(a) * r];
    });
    b.with({ color: p.teeth, ink: 'eye', pattern: PATTERN.none }, () => flat(b, ring(eye, 0.012), [s, 0, 0]));
    b.with({ color: LAMP.red, ink: 'eye', pattern: PATTERN.glow }, () => flat(b, ring(eye * 0.6, 0.02), [s, 0, 0]));
  }
}

/** A seaman crouched at (x, y, z), leaning into the wind of his going. */
function hand(b: MeshBuilder, x: number, y: number, z: number, k: number, coat: ColorInput, cap: ColorInput, ink: string): void {
  b.at(compose(translation(x, y, z), rotationX(0.3)), () => {
    b.with({ color: coat, ink }, () => b.lathe([[0.1 * k, 0], [0.115 * k, 0.1 * k], [0.08 * k, 0.24 * k], [0.03 * k, 0.27 * k]], { segments: 8 }));
    b.with({ color: SKIN, ink: `${ink}-head` }, () => ball(b, 0, 0.34 * k, 0.01 * k, 0.085 * k, 0.09 * k, 0.085 * k, 8, 5));
    b.with({ color: cap, ink: `${ink}-cap` }, () => b.at(translation(0, 0.36 * k, 0), () => b.lathe([[0.1 * k, 0], [0.095 * k, 0.04 * k], [0.06 * k, 0.09 * k], [0, 0.1 * k]], { segments: 8 })));
  });
}

/** A leaning stack from (0, y, z), its top `h` along it. */
function stack(b: MeshBuilder, y: number, z: number, h: number, r: number, rake: number, p: Paint): void {
  b.at(compose(translation(0, y, z), rotationX(-rake)), () => {
    b.with({ color: p.stack, ink: 'stack' }, () => b.lathe([[r * 1.25, 0], [r, h * 0.12], [r, h * 0.8]], { segments: 10 }));
    b.with({ color: p.band, ink: 'stack-band' }, () => b.lathe([[r + 0.008, h * 0.5], [r + 0.008, h * 0.7]], { segments: 10 }));
    b.with({ color: SOOT, ink: 'stack-top' }, () => b.lathe([[r, h * 0.8], [r * 1.25, h * 0.96], [r * 1.25, h], [r * 0.9, h], [0, h - 0.05]], { segments: 10 }));
  });
}

function drawDart(b: MeshBuilder, side: WarshipSide): void {
  const p = paint(side), liv = p.liv, plan = WARSHIPS.dart;
  b.at(translation(0, 0, -midOf(shipShape(DART))), () => {
    const hull = drawShipHull(b, DART, { ...liv, hull: liv.upper }, { boot: 0.035, wale: [0.19, 0.215], waleOut: 0.018 });
    teeth(b, hull, 0.6, 0.93, 0.125, 0.12, 5, p, 0.045);
  });
  // The boiler across her waist, its leaning stack; the tiller's man abaft it; the gun on its block forward.
  b.with({ color: liv.trim, ink: 'boiler' }, () => b.at(compose(translation(0, 0.27, -0.5), rotationX(Math.PI / 2)), () => b.lathe([[0, 0], [0.15, 0.02], [0.17, 0.05], [0.17, 0.42], [0.15, 0.45], [0, 0.47]], { segments: 10 })));
  stack(b, 0.36, -0.22, 0.6, 0.065, 0.34, p);
  hand(b, 0, 0.12, -0.68, 1.15, side === 'red' ? '#4b3a34' : '#45434d', side === 'red' ? '#c8362f' : liv.trim, 'hand');
  const g = plan.guns[0]!;
  b.with({ color: STEEL, ink: 'gun-block' }, () => b.boxAt([0, 0.25, g.at[2]], [0.16, 0.13, 0.2], { skip: ['bottom'] }));
  b.at(translation(g.at[0], g.at[1], g.at[2] + g.hinge), () => barrel(b, 0, g.tube, 0.05, null, liv, 7));
  // A short staff over her stern with a red lamp on it.
  b.with({ color: STEEL, ink: 'staff' }, () => stick(b, [0, 0.24, -0.88], [0, 0.72, -0.98], 0.02));
  b.with({ color: LAMP.red, ink: 'staff-lamp', pattern: PATTERN.glow }, () => ball(b, 0, 0.75, -0.985, 0.042, 0.05, 0.042, 6, 4));
}

function drawGunboat(b: MeshBuilder, side: WarshipSide): void {
  const p = paint(side), liv = p.liv, plan = WARSHIPS.gunboat;
  b.at(translation(0, 0, -midOf(shipShape(GUNBOAT))), () => {
    const hull = drawShipHull(b, GUNBOAT, { ...liv, hull: liv.upper, rail: liv.hull }, { boot: 0.05, wale: [0.27, 0.305], waleOut: 0.025, flush: true });
    teeth(b, hull, 0.7, 0.95, 0.19, 0.17, 6, p, 0.06);
  });
  // The wheelhouse, swept back: its front leans far aft, lit panes across it and down its sides.
  const ring = (w: number, z0: number, z1: number): [number, number][] => [[w, z0], [w, z1 - 0.12], [w * 0.6, z1], [-w * 0.6, z1], [-w, z1 - 0.12], [-w, z0]];
  const lower = ring(0.3, -0.42, 0.42), upper = ring(0.24, -0.38, 0.12), y0 = 0.36, y1 = 0.92;
  plateHouse(b, lower, upper, y0, y1, side === 'red' ? RAMPS.wood[3]! : liv.upper, liv.hull, 'wheelhouse');
  const on = (i: number, j: number, f: number, y: number, out: number): Vec3 => {
    const v = (y - y0) / (y1 - y0), q = (k: number): [number, number] => [lower[k]![0] + (upper[k]![0] - lower[k]![0]) * v, lower[k]![1] + (upper[k]![1] - lower[k]![1]) * v];
    const [a, c] = [q(i), q(j)];
    return [(a[0] + (c[0] - a[0]) * f) * (1 + out * 2), y, a[1] + (c[1] - a[1]) * f + (i === 2 ? out : 0)];
  };
  b.with({ color: LAMP.warm, ink: 'panes', pattern: PATTERN.glow }, () => {
    for (const [i, j, n] of [[2, 3, 3], [0, 1, 2], [4, 5, 2], [1, 2, 1], [3, 4, 1]] as const) {
      for (let k = 0; k < n; k++) {
        const f0 = (k + 0.16) / n, f1 = (k + 0.84) / n;
        flat(b, [on(i, j, f0, 0.66, 0.012), on(i, j, f1, 0.66, 0.012), on(i, j, f1, 0.82, 0.012), on(i, j, f0, 0.82, 0.012)], [i < 2 ? 1 : i > 2 ? -1 : 0, 0.3, i === 2 ? 1 : 0]);
      }
    }
  });
  b.with({ color: liv.trim, ink: 'wheelhouse-eaves' }, () => b.extrude(ring(0.27, -0.42, 0.18), y1, y1 + 0.04));
  // The casing abaft it, the fat funnel leaning far aft, two cowls.
  plateHouse(b, ring(0.24, -1.35, -0.42), ring(0.2, -1.3, -0.42), 0.36, 0.6, liv.hull, RAMPS.wood[5]!, 'casing');
  stack(b, 0.56, -0.52, 1.1, 0.16, 0.3, p);
  for (const s of [1, -1]) cowl(b, s * 0.34, 0.38, -0.62, 0.26, `cowl${s}`, s * 0.3);
  // The gun's round bed; a short mast behind the wheelhouse with a red lamp; her two hands aft.
  const g = plan.guns[0]!;
  b.with({ color: liv.hull, ink: 'gun-bed' }, () => b.at(translation(0, 0, g.at[2]), () => b.lathe([[0.3, 0.38], [0.3, 0.5], [0.22, 0.54], [0, 0.54]], { segments: 12 })));
  b.with({ color: STEEL, ink: 'mast' }, () => {
    stick(b, [0, 0.9, -0.3], [0, 1.8, -0.52], 0.035);
    stick(b, [-0.3, 1.5, -0.45], [0.3, 1.5, -0.45], 0.025);
  });
  b.with({ color: LAMP.red, ink: 'mast-lamp', pattern: PATTERN.glow }, () => ball(b, 0, 1.84, -0.53, 0.05, 0.06, 0.05, 6, 4));
  const coat = side === 'red' ? '#4b3a34' : '#45434d', cap = side === 'red' ? '#c8362f' : liv.trim;
  hand(b, 0.18, 0.38, -1.62, 1.1, coat, cap, 'hand0');
  hand(b, -0.2, 0.38, -1.8, 1.1, coat, cap, 'hand1');
}

export function smallHullMesh(kind: 'dart' | 'gunboat', side: WarshipSide): MeshData {
  return cached(`warship-${kind}-${side}`, () => {
    const b = new MeshBuilder({ ink: `warship-${kind}` });
    (kind === 'dart' ? drawDart : drawGunboat)(b, side);
    return b.build();
  });
}

/** The gunboat's gun: what turns (its post and its shield), and its barrel, which lifts and kicks. */
export function gunMesh(side: WarshipSide): MeshData {
  return cached(`warship-gun-${side}`, () => {
    const b = new MeshBuilder({ ink: 'warship-gun' }), { liv } = paint(side);
    b.with({ color: STEEL, ink: 'post' }, () => b.lathe([[0.13, -0.26], [0.09, -0.1], [0.11, 0.02], [0, 0.06]], { segments: 8 }));
    // The shield: three plates bent round the breech, their tops leaning back.
    const at = (x: number, y: number, z: number): Vec3 => [x, y, z - (y + 0.2) * 0.3];
    b.with({ color: liv.upper, ink: 'shield' }, () => {
      for (const o of [0, -0.03]) {
        const s = o ? -1 : 1;
        flat(b, [at(-0.17, -0.2, 0.22 + o), at(0.17, -0.2, 0.22 + o), at(0.15, 0.24, 0.22 + o), at(-0.15, 0.24, 0.22 + o)], [0, 0.3 * s, s]);
        for (const e of [1, -1]) flat(b, [at(e * 0.17, -0.2, 0.22 + o), at(e * 0.32, -0.2, -0.04 + o), at(e * 0.28, 0.2, -0.04 + o), at(e * 0.15, 0.24, 0.22 + o)], [e * s, 0.2 * s, 0.6 * s]);
      }
    });
    b.with({ color: mixColor(liv.trim, PALETTE.ink, 0.05), ink: 'shield-band' }, () => stick(b, at(-0.17, 0.25, 0.21), at(0.17, 0.25, 0.21), 0.035));
    return b.build();
  });
}
export function gunBarrelMesh(side: WarshipSide): MeshData {
  return cached(`warship-gun-barrel-${side}`, () => {
    const b = new MeshBuilder({ ink: 'warship-gun-barrel' }), g = WARSHIPS.gunboat.guns[0]!;
    barrel(b, 0, g.tube, 0.065, null, paint(side).liv);
    return b.build();
  });
}

/**
 * What a sharp bow throws up: a wing of water each side of it, from the stem at the origin aft along −Z one long, a solid sheet
 * that climbs fast, curls out and over and breaks into fingers along its top; loose drops over it. White, and without a pen line
 * (drops this small would be all line). Drawn as wide and as high as its ship goes fast.
 */
export function sprayMesh(): MeshData {
  return cached('warship-spray', () => {
    const b = new MeshBuilder({ ink: 'warship-spray' }), n = 10, m = 3;
    b.setColor(PALETTE.foam).setInk('spray').setPattern(airborne(PATTERN.none));
    const at = (i: number, j: number, s: number): Vec3 => {
      const u = i / n, v = j / m, h = Math.min(1, u * 5 + 0.15) * (1 - u) ** 0.7 * (j === m ? (i % 2 ? 1.12 : 0.78) : 1);
      const out = 0.06 + 0.62 * u ** 0.8 + v ** 1.6 * 0.5 * h;
      return [s * out, Math.sin(v * 1.75) * h, 0.06 - u - 0.1 * v];
    };
    for (const s of [1, -1]) {
      for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) {
        const q = [at(i, j, s), at(i + 1, j, s), at(i + 1, j + 1, s), at(i, j + 1, s)], up: Vec3 = [s * 0.35, 0.9, 0.2];
        for (const o of [0, 1]) {
          const pts = q.map(([x, y, z]): Vec3 => [x - o * s * 0.015, y - o * 0.01, z]);
          for (const [a, c, d] of [[0, 1, 2], [0, 2, 3]] as const) {
            const t = o ? [pts[a]!, pts[d]!, pts[c]!] : [pts[a]!, pts[c]!, pts[d]!];
            if (s > 0) b.tri(t[0]!, t[1]!, t[2]!, { normals: [up, up, up] });
            else b.tri(t[0]!, t[2]!, t[1]!, { normals: [up, up, up] });
          }
        }
      }
      for (let k = 0; k < 6; k++) {
        const u = 0.08 + k * 0.13, r = 0.05 + 0.025 * ((k * 7) % 3);
        ball(b, s * (0.55 + 0.75 * u + 0.12 * (k % 2)), 1.02 - 0.8 * u + 0.14 * Math.sin(k * 2.4), -u - 0.05, r, r, r, 5, 3);
      }
    }
    return b.build();
  });
}

/** A dab of foam left on the water: a flat stroke one long down Z and one wide, pointed at both ends, a low ridge along it. */
export function dabMesh(): MeshData {
  return cached('warship-dab', () => {
    const b = new MeshBuilder({ ink: 'warship-dab' }), up: Vec3 = [0, 1, 0], n = 6;
    b.setColor(PALETTE.foam).setInkId(seaInk());
    const w = (i: number): number => 0.5 * Math.sin((Math.PI * i) / n) ** 0.7;
    for (let i = 0; i < n; i++) {
      const z0 = i / n - 0.5, z1 = (i + 1) / n - 0.5;
      for (const s of [1, -1]) {
        const q: Vec3[] = [[0, 1, z0], [0, 1, z1], [s * w(i + 1), 0, z1], [s * w(i), 0, z0]];
        face(b, q, [up, up, up, up]);
      }
    }
    return b.build();
  });
}
