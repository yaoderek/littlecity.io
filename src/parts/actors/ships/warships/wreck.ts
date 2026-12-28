// (Look 10) What the enemy's warships come to: their hulls broken in two (cut from the whole ones, so each half is the ship
// that was seen), the torn ends, what is left where a turret, a funnel, the bridge or a mast stood, the holes shot in their
// sides. And the coarse ship, for far off. All of it meshes made beforehand; src/life/lights/fighting/warships moves them.
//
// Frame as ./plan.ts, but the stumps: each round the foot of what stood there.

import { compose, rotationX, rotationY, translation, type Vec3 } from '@/core/mat4';
import { rand } from '@/core/rand';
import { MeshBuilder, PATTERN, type ColorInput, type MeshData } from '@/gen/mesh';
import { mixColor } from '@/parts/ground/kit';
import { cached } from '@/parts/lights/art';
import { PALETTE, RAMPS } from '@/style/palette';
import { flat, stick } from '../../boats/hull';
import { livery, type Livery } from '../empire/livery';
import { EMPIRE_STYLE } from '../empire/style';
import { drawShipHull, shipShape, type ShipHull, type ShipHullSpec } from '../hull';
import { BUFF, plateHouse } from '../ironclad';
import { cut, ironHullMesh, ironHullSome, STEELS, type IronKind } from './iron';
import { WARSHIPS, type WarshipKind, type WarshipSide } from './plan';
import { FIRSTRATE, firstrateHullMesh, firstrateHullSome, MASTS } from './red';
import { DART, GUNBOAT, smallHullMesh } from './small';

const CHAR = '#2a2226', SOOT = '#3a3236', EMBER = '#ff7a35';

const specOf = (kind: WarshipKind): ShipHullSpec => (kind === 'dart' ? DART : kind === 'gunboat' ? GUNBOAT : kind === 'firstrate' ? FIRSTRATE : STEELS[kind].spec);
const paintOf = (side: WarshipSide): Livery => livery(side === 'red' ? EMPIRE_STYLE.red : EMPIRE_STYLE.iron);
const shaped = (kind: WarshipKind): { hull: ShipHull; mid: number } => {
  const hull = shipShape(specOf(kind));
  return { hull, mid: (hull.z(0, hull.rail(0)) + hull.z(1, hull.rail(1))) / 2 };
};
export const hullMesh = (kind: WarshipKind, side: WarshipSide): MeshData =>
  kind === 'firstrate' ? firstrateHullMesh() : kind === 'cruiser' || kind === 'battleship' ? ironHullMesh(kind) : smallHullMesh(kind, side);

/** What may be drawn of her hull ahead, a part at a time, so that no frame draws all of it. */
export const hullSteps = (kind: WarshipKind): (() => void)[] =>
  kind === 'firstrate' ? [firstrateHullSome, firstrateHullSome] : kind === 'cruiser' || kind === 'battleship' ? [0, 1, 2].map(() => () => ironHullSome(kind)) : [];

/** Where along her each breaks: between the bridge and the funnels, where her magazine was. */
export const BREAKS = { battleship: -0.12, cruiser: -0.14, gunboat: -0.36 } as const;
export type Breaks = keyof typeof BREAKS;

/** The part of a mesh for which `keep` is not below nought; a triangle across the edge is cut there. */
function clipped(m: MeshData, keep: (x: number, y: number, z: number) => number): MeshData {
  const pos: number[] = [], nor: number[] = [], col: number[] = [], pat: number[] = [], ink: number[] = [], edg: number[] = [], swy: number[] = [];
  const at = (i: number): number => keep(m.position[i * 3]!, m.position[i * 3 + 1]!, m.position[i * 3 + 2]!);
  const put = (a: number, b: number, t: number): void => {
    for (let k = 0; k < 3; k++) {
      pos.push(m.position[a * 3 + k]! * (1 - t) + m.position[b * 3 + k]! * t);
      nor.push(m.normal[a * 3 + k]! * (1 - t) + m.normal[b * 3 + k]! * t);
      col.push(Math.round(m.color[a * 3 + k]! * (1 - t) + m.color[b * 3 + k]! * t));
    }
    pat.push(m.pattern[a]!);
    ink.push(m.inkId[a]!);
    edg.push(m.edge[a]! * (1 - t) + m.edge[b]! * t);
    swy.push(m.sway[a]!);
  };
  /** How far from a to b the edge lies. */
  const cross = (a: number, b: number): number => {
    let lo = 0, hi = 1;
    const up = at(a) >= 0, P = m.position;
    for (let n = 0; n < 12; n++) {
      const t = (lo + hi) / 2, q = (k: number): number => P[a * 3 + k]! * (1 - t) + P[b * 3 + k]! * t;
      if (keep(q(0), q(1), q(2)) >= 0 === up) lo = t;
      else hi = t;
    }
    return (lo + hi) / 2;
  };
  for (let v = 0; v < m.position.length / 3; v += 3) {
    const ins = [at(v) >= 0, at(v + 1) >= 0, at(v + 2) >= 0], n = ins.filter(Boolean).length;
    if (n === 3) for (let k = 0; k < 3; k++) put(v + k, v + k, 0);
    else if (n) {
      const out: [number, number, number][] = [];
      for (let k = 0; k < 3; k++) {
        const a = v + k, b = v + ((k + 1) % 3);
        if (ins[k]) out.push([a, a, 0]);
        if (ins[k] !== ins[(k + 1) % 3]) out.push([a, b, cross(a, b)]);
      }
      for (let k = 1; k + 1 < out.length; k++) for (const o of [out[0]!, out[k]!, out[k + 1]!]) put(...o);
    }
  }
  // (Unit normals again.)
  for (let i = 0; i < nor.length; i += 3) {
    const l = Math.hypot(nor[i]!, nor[i + 1]!, nor[i + 2]!) || 1;
    for (let k = 0; k < 3; k++) nor[i + k]! /= l;
  }
  return { position: new Float32Array(pos), normal: new Float32Array(nor), color: new Uint8Array(col), pattern: new Uint8Array(pat), inkId: new Uint16Array(ink), edge: new Float32Array(edg), sway: new Float32Array(swy) };
}

/** A thin plate seen from both sides. */
const plate = (b: MeshBuilder, pts: readonly Vec3[], n: Vec3): void => {
  flat(b, pts, n);
  flat(b, pts.map(([x, y, z]): Vec3 => [x - n[0] * 0.02, y - n[1] * 0.02, z - n[2] * 0.02]), [-n[0], -n[1], -n[2]]);
};

/** One half of her, `end` 1 the fore, -1 the after: the ship as she was, a ragged edge where she parted, and in it her burning inside. */
export function halfMesh(kind: Breaks, side: WarshipSide, end: 1 | -1): MeshData {
  return cached(`warship-half-${kind}-${side}-${end}`, () => {
    const c = BREAKS[kind], k = WARSHIPS[kind].beam / 4.3, liv = paintOf(side), { hull, mid } = shaped(kind);
    const saw = (v: number): number => Math.abs(((v % 1) + 1) % 1 - 0.5) * 2;
    const keep = (x: number, y: number, z: number): number => end * (z - c) - 0.42 * k * (saw((y / k) * 1.1 + 0.2) + 0.6 * saw((x / k) * 0.9 + end * 0.3) - 0.8);
    const b = new MeshBuilder({ ink: `warship-${kind}` });
    b.add(clipped(hullMesh(kind, side), keep));
    // Her inside: a dark wall a little way in, decks and ribs torn off short, fire on it.
    const z0 = c + end * 0.62 * k, t = hull.t(z0 + mid), top = hull.rail(t), low = -hull.keel(t), rows = 7;
    const ring: Vec3[] = [];
    for (let i = 0; i <= rows; i++) {
      const y = low + ((top - low) * i) / rows;
      ring.push([Math.max(0.01, hull.outer(t, y) - 0.05), y, z0]);
    }
    const n: Vec3 = [0, 0, -end];
    b.with({ color: CHAR, ink: 'torn' }, () => {
      for (let i = 0; i < rows; i++) flat(b, [ring[i]!, ring[i + 1]!, [-ring[i + 1]![0], ring[i + 1]![1], z0], [-ring[i]![0], ring[i]![1], z0]], n);
    });
    b.with({ color: EMBER, ink: 'torn-fire', pattern: PATTERN.glow }, () => {
      for (let i = 0; i < 7; i++) {
        const y = low * 0.4 + (top - low * 0.4) * (0.15 + 0.7 * rand(i, 'ty')), w = hull.outer(t, y) * 0.75, x = (rand(i, 'tx') * 2 - 1) * w, r = (0.2 + 0.22 * rand(i, 'tr')) * k;
        flat(b, [[x - r, y - r * 0.4, z0 - end * 0.02], [x + r * 0.7, y - r * 0.6, z0 - end * 0.02], [x + r, y + r * 0.5, z0 - end * 0.02], [x - r * 0.3, y + r, z0 - end * 0.02]], n);
      }
    });
    // Decks inside her, their boards ending anyhow.
    [0.1, 0.5].forEach((f, d) => {
      const y = low * 0.6 + (top - low * 0.6) * (f + 0.12), w = hull.outer(t, y) * 0.88, boards = 6;
      b.with({ color: d ? RAMPS.wood[6]! : SOOT, ink: `torn-deck${d}` }, () => {
        for (let i = 0; i < boards; i++) {
          const x0 = -w + (2 * w * i) / boards, x1 = x0 + ((2 * w) / boards) * 0.86, long = (0.5 + 0.75 * rand(i, 'tb', d)) * k;
          b.box([x0, y - 0.03 * k, Math.min(z0, z0 - end * long)], [x1, y + 0.03 * k, Math.max(z0, z0 - end * long)]);
        }
      });
    });
    // Her plates peeled outward round the break.
    b.with({ color: mixColor(liv.upper, PALETTE.ink, 0.35), ink: 'torn-plates' }, () => {
      for (const s of [1, -1]) {
        for (let i = 1; i < rows; i++) {
          const y0 = ring[i]![1], y1 = ring[i]![1] + ((top - low) / rows) * 0.9, long = (0.35 + 0.7 * rand(i, 'tp', s + end)) * k, x = (y: number): number => s * (hull.outer(hull.t(c + mid), Math.min(y, top)) + 0.01);
          const zi = c + end * 0.35 * k;
          plate(b, [[x(y0), y0, zi], [x(y1), y1, zi], [x((y0 + y1) / 2) + s * long * 0.45, (y0 + y1) / 2 + 0.1 * k, zi - end * long]], [s, 0, -end * 0.4]);
        }
      }
    });
    return b.build();
  });
}

/** What is left where something round stood: a burnt ring with a torn lip, fire in it. `r` its radius, `h` how high its lip stands. */
function stump(b: MeshBuilder, r: number, h: number, colour: ColorInput, seed: number): void {
  const n = 11;
  b.with({ color: SOOT, ink: 'stump' }, () => b.lathe([[r * 1.08, -0.05], [r * 1.02, h * 0.35], [r * 0.86, h * 0.35]], { segments: n }));
  b.with({ color: colour, ink: 'stump-lip' }, () => {
    for (let i = 0; i < n; i++) {
      const a0 = (i / n) * Math.PI * 2, a1 = ((i + 1) / n) * Math.PI * 2, am = (a0 + a1) / 2, tip = h * (0.55 + 0.9 * rand(seed, 'sl', i)), out = 1.02 + 0.3 * rand(seed, 'so', i);
      plate(b, [[Math.cos(a0) * r, h * 0.2, Math.sin(a0) * r], [Math.cos(a1) * r, h * 0.2, Math.sin(a1) * r], [Math.cos(am) * r * out, tip, Math.sin(am) * r * out]], [Math.cos(am), 0, Math.sin(am)]);
    }
  });
  b.with({ color: CHAR, ink: 'stump-hole' }, () => b.at(translation(0, h * 0.2, 0), () => b.lathe([[r * 0.98, 0], [0, 0.01]], { segments: n })));
  b.with({ color: EMBER, ink: 'stump-fire', pattern: PATTERN.glow }, () => {
    for (let i = 0; i < 5; i++) {
      const a = i * 2.4 + seed, d = r * 0.55 * rand(seed, 'sd', i), q = r * (0.16 + 0.16 * rand(seed, 'sq', i)), x = Math.cos(a) * d, z = Math.sin(a) * d, y = h * 0.2 + 0.02 + i * 0.004;
      flat(b, [[x - q, y, z], [x, y, z - q * 0.8], [x + q * 1.1, y, z + q * 0.2], [x + q * 0.1, y, z + q]], [0, 1, 0]);
    }
  });
}

/** Where a turret stood: `great`, on its drum; else a small one's. Round the turret's own pivot. */
export function turretStump(kind: 'cruiser' | 'battleship' | 'gunboat', great: boolean): MeshData {
  return cached(`warship-stump-${kind}-${great}`, () => {
    const b = new MeshBuilder({ ink: 'warship-stump' }), iron = kind !== 'gunboat', r = !iron ? 0.24 : great ? STEELS[kind].drum * 0.92 : 0.36, k = r / 0.9;
    const y = !iron ? -0.24 : great ? -0.44 * (STEELS[kind].drum / 0.98) : -0.22;
    b.at(translation(0, y, 0), () => {
      stump(b, r, 0.42 * k + 0.06, '#5a5661', great ? 3 : 8);
      // One barrel left lying across it, bent.
      b.with({ color: '#3b3942', ink: 'stump-barrel' }, () => {
        stick(b, [-r * 0.5, 0.2 * k, -r * 0.6], [r * 0.5, 0.5 * k, r * 0.7], 0.2 * k);
        stick(b, [r * 0.5, 0.5 * k, r * 0.7], [r * 1.35, 0.15 * k, r * 1.5], 0.16 * k);
      });
    });
    return b.build();
  });
}
/** Where a funnel stood; where the bridge stood (its lowest storey, open to the sky). Round `footOf`. */
export function funnelStump(kind: IronKind): MeshData {
  return cached(`warship-funnel-stump-${kind}`, () => {
    const b = new MeshBuilder({ ink: 'warship-stump' }), r = STEELS[kind].funnels[0]!.r;
    stump(b, r * 1.15, r * 1.15, BUFF, 5);
    return b.build();
  });
}
export function bridgeStump(kind: IronKind): MeshData {
  return cached(`warship-bridge-stump-${kind}`, () => {
    const b = new MeshBuilder({ ink: 'warship-stump' }), t = STEELS[kind].bridge[0]!, h = (t.y1 - t.y0) * 0.62, liv = paintOf('iron'), burnt = mixColor(liv.upper, PALETTE.ink, 0.4), ring = cut(0, t.l, t.w, t.w * 0.3), n = ring.length;
    plateHouse(b, ring, ring, 0, h, burnt, CHAR, 'bridge-left');
    b.with({ color: burnt, ink: 'bridge-torn' }, () => {
      for (let i = 0; i < n; i++) {
        const p = ring[i]!, q = ring[(i + 1) % n]!, cells = Math.max(1, Math.round(Math.hypot(q[0] - p[0], q[1] - p[1]) / 0.35));
        for (let c = 0; c < cells; c++) {
          const f = (u: number): Vec3 => [p[0] + (q[0] - p[0]) * u, h, p[1] + (q[1] - p[1]) * u], a = f(c / cells), d = f((c + 1) / cells), up = 0.12 + 0.55 * rand(i, 'bt', c);
          plate(b, [a, d, [(a[0] + d[0]) * 0.54, h + up * (t.w / 0.9), (a[2] + d[2]) * 0.54]], [a[0] + d[0], 0, a[2] + d[2]]);
        }
      }
    });
    b.with({ color: EMBER, ink: 'bridge-fire', pattern: PATTERN.glow }, () => {
      for (let i = 0; i < 6; i++) {
        const x = (rand(i, 'bx') * 2 - 1) * t.w * 0.6, z = (rand(i, 'bz') * 2 - 1) * t.l * 0.6, q = 0.13 + 0.12 * rand(i, 'bq'), y = h + 0.015 + i * 0.004;
        flat(b, [[x - q, y, z], [x, y, z - q], [x + q * 1.2, y, z], [x, y, z + q * 0.8]], [0, 1, 0]);
      }
    });
    // A gallery's edge and a girder fallen across it.
    b.with({ color: liv.hull, ink: 'bridge-girder' }, () => {
      stick(b, [-t.w * 1.25, h * 0.5, -t.l * 0.4], [t.w * 0.7, h + 0.45, t.l * 0.5], 0.11);
      stick(b, [t.w * 1.2, h * 0.3, -t.l * 0.2], [t.w * 0.1, h + 0.7, -t.l * 0.5], 0.09);
    });
    return b.build();
  });
}
/** Where a mast stood: a few feet of it, split. Round its foot's axis, y = 0 the water. */
export function mastStump(i: number): MeshData {
  return cached(`warship-mast-stump${i}`, () => {
    const b = new MeshBuilder({ ink: 'warship-stump' }), r = MASTS[i]!.r, y = i === 3 ? 2.95 : i === 2 ? 2.3 : 1.62, wood = RAMPS.wood[5]!;
    b.with({ color: RAMPS.wood[7]!, ink: 'mast-left' }, () => b.lathe([[r, y - 0.05], [r * 0.95, y + 0.75]], { segments: 7 }));
    b.with({ color: wood, ink: 'mast-split' }, () => {
      for (let k = 0; k < 6; k++) {
        const a = (k / 6) * Math.PI * 2, c = ((k + 1) / 6) * Math.PI * 2, tip = y + 0.95 + 0.7 * rand(i, 'ms', k);
        plate(b, [[Math.cos(a) * r, y + 0.72, Math.sin(a) * r], [Math.cos(c) * r, y + 0.72, Math.sin(c) * r], [Math.cos((a + c) / 2) * r * 0.7, tip, Math.sin((a + c) / 2) * r * 0.7]], [Math.cos((a + c) / 2), 0, Math.sin((a + c) / 2)]);
      }
      b.at(compose(translation(0.1, y + 0.1, -0.3), rotationY(0.8), rotationX(0.12)), () => b.boxAt([0, 0, 0], [0.1, 0.1, 1.9]));
    });
    return b.build();
  });
}

/** Holes shot in her sides and burns on her decks: `stage` 0 the first, 1 those that come when she is far gone. */
export function woundsMesh(kind: Exclude<WarshipKind, 'dart'>, stage: 0 | 1): MeshData {
  return cached(`warship-wounds-${kind}-${stage}`, () => {
    const b = new MeshBuilder({ ink: 'warship-wounds' }), { hull, mid } = shaped(kind), k = Math.max(0.34, WARSHIPS[kind].beam / 4.3), n = kind === 'gunboat' ? 2 : 4;
    b.at(translation(0, 0, -mid), () => {
      for (let i = 0; i < n; i++) for (const s of [1, -1]) {
        const seed = i * 2 + (s > 0 ? 1 : 0) + stage * 31, t = 0.16 + 0.66 * ((i + 0.25 + 0.5 * rand(seed, 'wt')) / n), top = hull.rail(t), y = top * (0.42 + 0.3 * rand(seed, 'wy')), r = (0.34 + 0.22 * rand(seed, 'wr')) * k, z = hull.z(t, y), pts = 11;
        const star = (rr: number, out: number, tall: number): Vec3[] => Array.from({ length: pts }, (_, j): Vec3 => {
          const a = (j / pts) * Math.PI * 2, q = rr * (j % 2 ? 1 : 0.62) * (0.85 + 0.3 * rand(seed, 'wp', j)), yy = Math.min(top - 0.02, y + Math.sin(a) * q * tall);
          return [s * (hull.outer(hull.t(z + Math.cos(a) * q), yy) + out), yy, z + Math.cos(a) * q];
        });
        b.with({ color: SOOT, ink: 'burn', pattern: PATTERN.none }, () => flat(b, star(r * 1.5, 0.055, 1.25), [s, 0, 0]));
        b.with({ color: CHAR, ink: 'hole', pattern: PATTERN.none }, () => flat(b, star(r, 0.066, 1), [s, 0, 0]));
        b.with({ color: EMBER, ink: 'hole-fire', pattern: PATTERN.glow }, () => flat(b, star(r * 0.55, 0.075, 0.8).map(([x, yy, zz]): Vec3 => [x, yy - r * 0.12, zz]), [s, 0, 0]));
      }
    });
    return b.build();
  });
}

/** Her whole, coarse, in one piece: her hull's shape and paint, a box or a few for what stands on it. For far off. */
export function coarseMesh(kind: WarshipKind, side: WarshipSide): MeshData {
  return cached(`warship-coarse-${kind}-${side}`, () => {
    const b = new MeshBuilder({ ink: `warship-coarse-${kind}` }), liv = paintOf(side), spec = specOf(kind), plan = WARSHIPS[kind], { mid } = shaped(kind);
    const stations = spec.stations.filter((t, i, all) => i === 0 || i === all.length - 1 || (kind === 'firstrate' ? [0.15, 0.18, 0.33, 0.37, 0.61, 0.82, 0.87, 0.94].includes(t) : i % 3 === 0 || t > 0.95));
    const small = kind === 'dart' || kind === 'gunboat', bands = kind === 'firstrate' ? { boot: 0.12, wale: [0.76, 1.1] } : small ? { boot: 0.05, wale: [0.27, 0.305] } : { boot: 0.16 * (plan.beam / 4.3), wale: STEELS[kind].wale };
    b.at(translation(0, 0, -mid), () => drawShipHull(b, { ...spec, stations }, { ...liv, ...(small ? { hull: liv.upper } : {}), ...(kind === 'firstrate' ? { wale: liv.trim } : { deck: RAMPS.wood[5]!, rail: liv.hull }) },
      { boot: bands.boot, wale: [bands.wale[0]!, bands.wale[1]!], waleOut: 0.03, flush: kind !== 'firstrate' && kind !== 'dart' }));
    const house = (z: number, l: number, w: number, y0: number, y1: number, colour: ColorInput, ink: string): void => void b.with({ color: colour, ink }, () => b.box([-w, y0, z - l], [w, y1, z + l], { skip: ['bottom'] }));
    if (kind === 'cruiser' || kind === 'battleship') {
      const s = STEELS[kind], k = s.drum / 0.98, [z0, z1, w, roof] = s.house;
      house((z0 + z1) / 2, (z1 - z0) / 2, w, s.spec.rail(0.5) - 0.1, roof, liv.upper, 'house');
      s.bridge.forEach((t, i) => {
        house(t.z, t.l, t.w, t.y0, t.y1, liv.upper, `bridge${i}`);
        if (t.gallery) house(t.z, t.l + t.gallery * 0.6, t.w + t.gallery, t.y0 - 0.02, t.y0 + 0.18, '#ece5d6', `gallery${i}`);
      });
      b.with({ color: '#ffd98a', ink: 'panes', pattern: PATTERN.glow }, () => {
        for (const t of s.bridge) for (const d of [1, -1]) flat(b, [[d * (t.w + 0.01), t.y0 + (t.y1 - t.y0) * 0.5, t.z - t.l * 0.6], [d * (t.w + 0.01), t.y0 + (t.y1 - t.y0) * 0.5, t.z + t.l * 0.6], [d * (t.w + 0.01), t.y0 + (t.y1 - t.y0) * 0.74, t.z + t.l * 0.6], [d * (t.w + 0.01), t.y0 + (t.y1 - t.y0) * 0.74, t.z - t.l * 0.6]], [d, 0, 0]);
      });
      s.funnels.forEach((f, i) => b.at(compose(translation(0, roof, f.z), rotationX(-f.rake)), () => {
        b.with({ color: BUFF, ink: `funnel${i}` }, () => b.lathe([[f.r, 0], [f.r, f.h * 0.78]], { segments: 7 }));
        b.with({ color: '#2f2c30', ink: `funnel-top${i}` }, () => b.lathe([[f.r * 1.05, f.h * 0.78], [f.r * 1.16, f.h], [0, f.h - 0.05]], { segments: 7 }));
      }));
      b.with({ color: '#3b3942', ink: 'masts' }, () => {
        stick(b, [0, s.finder[0], s.bridge.at(-1)!.z], [0, plan.top, s.bridge.at(-1)!.z], 0.08 * k);
        stick(b, [0, roof, s.mast.z], [0, s.mast.head, s.mast.z], 0.09 * k);
      });
      for (const g of plan.guns) {
        const q = g.at[0] ? 0.38 : k, d = Math.cos(g.faces), x = Math.sin(g.faces);
        b.with({ color: liv.upper, ink: g.part }, () => b.boxAt([g.at[0], g.at[1] - 0.62 * q, g.at[2]], [2 * q, 1.02 * q, 2.3 * q], { skip: ['bottom'] }));
        b.with({ color: '#3b3942', ink: `${g.part}-guns` }, () => stick(b, [g.at[0], g.at[1], g.at[2]], [g.at[0] + x * g.long, g.at[1] + 0.05, g.at[2] + d * g.long], g.at[0] ? 0.2 : g.gap * (g.barrels - 0.4), g.tube * 0.09));
      }
    } else if (kind === 'firstrate') {
      MASTS.forEach((m, i) => {
        const z = plan.hits[i]!.at[2];
        b.with({ color: liv.spar, ink: `mast${i}` }, () => stick(b, [0, 1.6, z], [0, m.head, z], m.r * 1.5));
        m.sails.forEach(([y, head, foot, drop, belly], j) => {
          for (let c = 0; c < 3; c++) {
            const u = (e: number): number => (c + e) / 3 - 0.5, at = (e: number, v: number): Vec3 => [u(e) * (head + (foot - head) * v), y - drop * v, z + 0.15 + belly * (1 - (2 * u(e)) ** 2) * (v ? 1 : 0.3)];
            b.with({ color: c === 1 ? liv.emblem : liv.cloth, ink: `sail${i}-${j}` }, () => plate(b, [at(0, 0), at(1, 0), at(1, 1), at(0, 1)], [0, 0, 1]));
          }
        });
      });
    } else {
      const g = kind === 'gunboat';
      house(g ? 0.02 : -0.27, g ? 0.4 : 0.22, g ? 0.27 : 0.16, g ? 0.36 : 0.1, g ? 0.94 : 0.42, side === 'red' ? RAMPS.wood[3]! : liv.trim, 'house');
      b.at(compose(translation(0, g ? 0.5 : 0.3, g ? -0.52 : -0.22), rotationX(-0.32)), () => b.with({ color: '#2f2c30', ink: 'stack' }, () => b.lathe([[g ? 0.17 : 0.07, 0], [g ? 0.19 : 0.08, g ? 1.12 : 0.62], [0, g ? 1.1 : 0.6]], { segments: 6 })));
      const gun = plan.guns[0]!;
      b.with({ color: '#3b3942', ink: 'gun' }, () => stick(b, [0, gun.at[1], gun.at[2] - 0.1], [0, gun.at[1] + 0.03, gun.at[2] + gun.long], g ? 0.16 : 0.1));
    }
    return b.build();
  });
}
