// The wreckers' sloop as it is seen (Fighting, order 05b), drawn from her rules (./sloop.rules.ts) and nothing
// else: a low tarred hull with one bone-pale strake, a single raked mast with a black gaff mainsail and a black
// jib to a long bowsprit, a red pennant at the masthead and a lit lantern on an iron crook at her stern. Told from
// a longship (a square striped sail, shields, oars), a cog (a square pale sail, a tubby hull) and the hulk (no
// sail at all) by her two black fore-and-aft sails and the one warm light astern.
//
// Each hit shows on her: a pale torn hole in her side and a rent in her canvas, one more at each. At the sixth
// she strikes: mainsail and jib down in bundles, the pennant gone, lying still and a little down by the head, her
// two hands sitting on deck. Taken, she is no longer drawn here (she is one of the player's ships: Sea's berths).
// Her name is said once as she first comes in reach of the helm.
// Caps: four sloops; each seven drawings made ahead (0 to 5 hits, struck), two hands.

import { SEA_Y } from '@/core/grid';
import { scaling, type Mat4Like, type Vec3 } from '@/core/mat4';
import { contentOf } from '@/empire/lights/shared/content';
import { directionOf } from '@/empire/voyage/sailing';
import { MeshBuilder, PATTERN, type MeshData } from '@/gen/mesh';
import { defineSystem, type InstanceHandle, type LifeStage } from '@/life/api';
import { shipWake } from '@/life/lights/sea/wake.show';
import { empireOf } from '@/life/lights/empire';
import gun from '@/life/lights/sea/acts/gun.rules';
import { sayAtSea, seaOf } from '@/life/lights/sea/show';
import { Walker } from '@/life/lights/walker';
import { fly, mulInto } from '@/life/motion/pose';
import { canvasShape, newCanvas, trimCanvas, type Canvas } from '@/life/lights/sea/canvas';
import { deck, drawHull, flat, hullShape, spar, stick, type HullSpec } from '@/parts/actors/boats/hull';
import { cached } from '@/parts/lights/art';
import lines from './sloop.lines';
import sloop, { SLOOP, SLOOP_DRAWN, SLOOP_MIDDLE } from './sloop.rules';
import { joltOf } from '@/life/lights/fighting/blast/hit';
import { canWait } from '@/life/lights/late';

/** (Fighting 19) Her shake, read afresh each frame into one object. */
const JOLT_SWELL = { heave: 0, roll: 0, pitch: 0 };
/** (Look 02) Her canvas's shape, read afresh each frame. */
const SHAPE = { belly: 1, swing: 0 };
const JOLTED = (): typeof JOLT_SWELL => ((JOLT_SWELL.heave = 0), (JOLT_SWELL.roll = 0), (JOLT_SWELL.pitch = 0), JOLT_SWELL);

const HIDDEN: Mat4Like = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, -60, 0, 1];
/** She is built small and drawn this many times the size (as the first boat is: her own is 2.9). */
const S = 3.0;
/** Tarred wood and black canvas: warm and dark, never grey. The wreckers' red; raw wood where a ball has torn her. */
const TAR = '#2f2421', TAR_DEEP = '#211917', OX = '#6a2f29', BONE = '#d9c59a', DECK = '#7a5c40', SPAR = '#5a4332';
/** (Fighting 52) A sloop out of the last ring's prison: white canvas, a gold cloth at its head, a gold pennant. */
const FREED = ['#f4ecd8', '#f2b632', '#f2b632'] as const;
const CANVAS = '#191314', CANVAS_LIT = '#261d1f', RED = '#c8362f', RAW = '#e2c597', GLASS = '#ffc04d', IRON = '#3b3632';

const SPEC: HullSpec = {
  length: 1.16, beam: 0.37, freeboard: 0.125, bowRise: 0.13, sternRise: 0.07, draft: 0.11, widest: 0.42, transom: 0.58, bowPoint: 1.2,
  stemRake: 0.6, transomRake: 0.22, round: 0.36, vee: 0.85, skin: 0.028, strake: 0.045, boot: 0.024, sole: 0.085, stations: 11,
};
/** Where along her the balls tear her (stations, stern 0 to bow 1), the first to the fifth (the sixth strikes her). */
const HOLES = [0.6, 0.34, 0.78, 0.47, 0.22] as const;
/** The rents in her canvas at each hit: cells of the mainsail's grid ([along the boom, up]) and of the jib's. */
const RENTS: readonly { main: readonly (readonly [number, number])[]; jib: readonly (readonly [number, number])[] }[] = [
  { main: [[2, 3], [3, 3]], jib: [] },
  { main: [[4, 1]], jib: [[1, 1]] },
  { main: [[1, 1], [2, 1], [4, 3]], jib: [[2, 0]] },
  { main: [[0, 2], [5, 2]], jib: [[0, 1]] },
  { main: [[3, 0], [1, 4]], jib: [[1, 2]] },
];
/** What the drawing says of itself (world units, her own frame: bow +Z): filled in as she is first built. */
export const SLOOP_RIG = { deckY: SPEC.sole * S, mastZ: 0, headY: 0, beam: (SPEC.beam / 2) * S, bow: 0, stern: 0 };

/** Drawings with holes: 0 to the hits before she strikes (the struck one comes after). */
const UNSTRUCK = SLOOP.hits;
/** Columns between her wake's strokes (some each 0.55 s at the first boat's 0.8, as first drawn). */
const WAKE_EVERY = 1.15;

const lerp = (a: Vec3, c: Vec3, t: number): Vec3 => [a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t, a[2] + (c[2] - a[2]) * t];

/** (Look 02) Her mainsail's swing off the centreline (radians, to port): it is drawn on a plane at this angle. */
const SWING = 0.2;

/**
 * The sloop with `hits` balls' holes in her (bow +Z, y = 0 the waterline); `struck`: her canvas and her pennant down.
 * `part` (Look 02): all of her, her hull and rig without her two sails, or one sail alone (each its own instance, so
 * the drawing fills and luffs it: `poseSloopSails`). `freed`: under white canvas (../../last-battle).
 */
export function sloopMesh(hits: number, struck: boolean, part: 'all' | 'hull' | 'main' | 'jib' = 'all', freed = false): MeshData {
  const [cloth, clothLit, flag] = freed ? FREED : [CANVAS, CANVAS_LIT, RED];
  return cached(`fighting-sloop:${hits}:${struck ? 1 : 0}${part === 'all' ? '' : `:${part}`}${freed ? ':freed' : ''}`, () => {
    const b = new MeshBuilder({ ink: `sloop-${hits}-${struck ? 1 : 0}${part === 'all' ? '' : `-${part}`}` });
    const has = (what: 'main' | 'jib' | 'rest'): boolean => part === 'all' || (what === 'rest' ? part === 'hull' : part === what);
    b.at(scaling(S), () => {
      const hull = has('rest') ? drawHull(b, SPEC, { bottom: OX, topsides: TAR, strake: BONE, rail: TAR_DEEP, inside: '#4a372d', sole: DECK }) : hullShape(SPEC);
      const deckY = SPEC.sole;
      // Decked at her bow and her stern, open amidships.
      if (has('rest')) b.with({ color: DECK, ink: 'decks', pattern: PATTERN.planks }, () => {
        deck(b, hull, 0.74, 1);
        deck(b, hull, 0, 0.16);
      });
      const mz = hull.z(0.6, deckY), head = deckY + 1.04;
      const stem = hull.stemHead, stern = hull.sternHead;
      Object.assign(SLOOP_RIG, { mastZ: mz * S, headY: head * S, bow: (stem[2] + 0.3) * S, stern: stern[2] * S });
      // Her mast, raked a little aft, and her long bowsprit.
      if (has('rest')) b.with({ color: SPAR, ink: 'mast', pattern: PATTERN.planks }, () => {
        spar(b, 0, mz, deckY, head, 0.022, 0.012);
        stick(b, [0, stem[1] - 0.015, stem[2] - 0.14], [0, stem[1] + 0.06, stem[2] + 0.3], 0.02);
      });
      const tip: Vec3 = [0, stem[1] + 0.065, stem[2] + 0.29];
      // The mainsail's corners: the boom and the gaff swung a little to port, the cloth bellied the same way.
      const SW = SWING, sx = -Math.sin(SW), cz = -Math.cos(SW);
      const boomY = deckY + 0.15;
      const tack: Vec3 = [0, boomY, mz - 0.025], clew: Vec3 = [sx * 0.6, boomY + 0.015, mz + cz * 0.6];
      const throat: Vec3 = [0, deckY + 0.7, mz - 0.025], peak: Vec3 = [sx * 0.4, deckY + 0.99, mz + cz * 0.4];
      const jibHead: Vec3 = [0, deckY + 0.9, mz + 0.03], jibClew: Vec3 = [-0.03, deckY + 0.17, mz + 0.08];
      if (has('rest')) b.with({ color: SPAR, ink: 'spars', pattern: PATTERN.planks }, () => {
        if (!struck) {
          stick(b, lerp(tack, clew, -0.03), lerp(tack, clew, 1.06), 0.02);
          stick(b, lerp(throat, peak, -0.03), lerp(throat, peak, 1.05), 0.017);
        } else {
          // Struck: the gaff lowered onto the boom.
          stick(b, lerp(tack, clew, -0.03), lerp(tack, clew, 1.06), 0.02);
          stick(b, [tack[0], tack[1] + 0.07, tack[2]], [clew[0] * 0.7, clew[1] + 0.085, tack[2] + (clew[2] - tack[2]) * 0.7], 0.017);
        }
      });
      if (!struck) {
        const torn = RENTS.slice(0, hits);
        const gone = (which: 'main' | 'jib', i: number, j: number): boolean => torn.some((r) => r[which].some(([a, c]) => a === i && c === j));
        // The mainsail: black canvas, a lighter cloth at its head; both faces.
        const U = 6, V = 5;
        const main = (u: number, v: number, sheet: number): Vec3 => {
          const p = lerp(lerp(tack, clew, u), lerp(throat, peak, u), v);
          const belly = Math.sin(u * Math.PI) * Math.sin(Math.min(1, v * 1.1 + 0.08) * Math.PI) * 0.055;
          return [p[0] - belly + sheet * 0.003, p[1], p[2]];
        };
        if (has('main')) b.with({ ink: 'main', pattern: PATTERN.none }, () => {
          for (let j = 0; j < V; j++) {
            b.setColor(j === V - 1 ? clothLit : cloth);
            for (let i = 0; i < U; i++) {
              if (gone('main', i, j)) continue;
              const u0 = i / U, u1 = (i + 1) / U, v0 = j / V, v1 = (j + 1) / V;
              b.quad(main(u0, v0, 1), main(u1, v0, 1), main(u1, v1, 1), main(u0, v1, 1));
              b.quad(main(u0, v1, -1), main(u1, v1, -1), main(u1, v0, -1), main(u0, v0, -1));
            }
          }
        });
        // A rent's edge: a few threads of the torn cloth hanging in it, paler.
        if (has('main')) b.with({ color: '#6b5a58', ink: 'rents', pattern: PATTERN.none }, () => {
          for (const r of torn)
            for (const [i, j] of r.main) {
              const a = main((i + 0.15) / U, (j + 1) / V, 0), c = main((i + 0.3) / U, (j + 0.45) / V, 0);
              stick(b, a, c, 0.008);
              stick(b, main((i + 0.8) / U, (j + 1) / V, 0), main((i + 0.7) / U, (j + 0.6) / V, 0), 0.008);
            }
        });
        // The jib: a black triangle from the bowsprit's end to the masthead.
        const J = 4;
        const jib = (u: number, v: number, sheet: number): Vec3 => {
          const p = lerp(lerp(tip, jibClew, u), jibHead, v);
          return [p[0] - Math.sin(u * Math.PI) * Math.sin(v * Math.PI) * 0.04 + sheet * 0.003, p[1], p[2]];
        };
        if (has('jib')) b.with({ color: cloth, ink: 'jib', pattern: PATTERN.none }, () => {
          for (let j = 0; j < J; j++)
            for (let i = 0; i < J; i++) {
              if (gone('jib', i, j)) continue;
              const u0 = i / J, u1 = (i + 1) / J, v0 = j / J, v1 = (j + 1) / J;
              if (j === J - 1) {
                b.tri(jib(u0, v0, 1), jib(u1, v0, 1), jib(0.5, 1, 1));
                b.tri(jib(0.5, 1, -1), jib(u1, v0, -1), jib(u0, v0, -1));
                continue;
              }
              b.quad(jib(u0, v0, 1), jib(u1, v0, 1), jib(u1, v1, 1), jib(u0, v1, 1));
              b.quad(jib(u0, v1, -1), jib(u1, v1, -1), jib(u1, v0, -1), jib(u0, v0, -1));
            }
        });
        // The wreckers' pennant at the masthead: red, swallow-tailed, streaming aft.
        if (has('rest')) b.with({ color: flag, ink: 'pennant', pattern: PATTERN.none }, () => {
          const at = (k: number, up: number): Vec3 => [Math.sin(k * 2.4) * 0.012, head - 0.01 - up, mz - k * 0.26];
          for (let i = 0; i < 3; i++) {
            const k0 = i / 3, k1 = (i + 1) / 3, h0 = 0.085 * (1 - k0 * 0.45), h1 = 0.085 * (1 - k1 * 0.45);
            b.quad(at(k0, 0), at(k0, h0), at(k1, h1), at(k1, 0));
            b.quad(at(k1, 0), at(k1, h1), at(k0, h0), at(k0, 0));
          }
        });
      } else {
        // Struck: the mainsail a black bundle along the boom, the jib a heap on the bowsprit; no pennant.
        b.with({ color: cloth, ink: 'furled', pattern: PATTERN.none }, () => {
          stick(b, [tack[0], tack[1] + 0.035, tack[2]], [clew[0] * 0.92, clew[1] + 0.04, tack[2] + (clew[2] - tack[2]) * 0.92], 0.06, 0.055);
          stick(b, [0, stem[1] + 0.03, stem[2] - 0.1], [0, tip[1] + 0.01, tip[2] - 0.06], 0.05, 0.04);
        });
      }
      // The lantern on its iron crook over her stern: the one warm light on her.
      if (has('rest')) b.with({ color: IRON, ink: 'crook', pattern: PATTERN.none }, () => {
        stick(b, [0, stern[1] - 0.02, stern[2] + 0.02], [0, stern[1] + 0.25, stern[2] - 0.02], 0.014);
        stick(b, [0, stern[1] + 0.25, stern[2] - 0.02], [0, stern[1] + 0.27, stern[2] - 0.1], 0.012);
        b.boxAt([0, stern[1] + 0.235, stern[2] - 0.1], [0.05, 0.012, 0.05]);
        b.boxAt([0, stern[1] + 0.145, stern[2] - 0.1], [0.05, 0.012, 0.05]);
      });
      if (has('rest')) b.with({ color: GLASS, ink: 'lantern', pattern: PATTERN.glass }, () => b.boxAt([0, stern[1] + 0.155, stern[2] - 0.1], [0.062, 0.082, 0.062]));
      // Her two guns, one a side: short dark barrels over the rail amidships.
      if (has('rest')) b.with({ color: IRON, ink: 'guns', pattern: PATTERN.none }, () => {
        const t = 0.44, y = hull.sheer(t) + 0.012, z = hull.z(t, y), w = hull.outer(t, y);
        for (const side of [1, -1]) stick(b, [side * (w - 0.1), y + 0.005, z], [side * (w + 0.035), y + 0.012, z], 0.03);
      });
      // A tiller, and a hatch on her deck.
      if (has('rest')) b.with({ color: SPAR, ink: 'fittings', pattern: PATTERN.planks }, () => {
        stick(b, [0, stern[1] + 0.005, stern[2] + 0.01], [0, stern[1] + 0.05, stern[2] + 0.3], 0.012);
        b.boxAt([0, deckY, hull.z(0.36, deckY)], [0.1, 0.02, 0.12]);
      });
      // The balls' holes in her sides: raw wood round a dark middle, broken planks standing out of it.
      for (let k = 0; k < (has('rest') ? Math.min(hits, HOLES.length) : 0); k++) {
        const t = HOLES[k]!;
        for (const side of [1, -1]) {
          const yc = hull.sheer(t) * (0.5 + (k % 2) * 0.12);
          const at = (dt: number, dy: number, out: number): Vec3 => {
            const y = yc + dy;
            return [side * (hull.outer(t + dt, y) + out), y, hull.z(t + dt, y)];
          };
          const rim: (readonly [number, number])[] = [[-0.05, 0], [-0.022, 0.036], [0.022, 0.042], [0.054, 0.012], [0.03, -0.034], [-0.024, -0.03]];
          b.with({ color: RAW, ink: `hole${k}${side}`, pattern: PATTERN.none }, () => {
            flat(b, rim.map(([dt, dy]) => at(dt, dy, 0.003)), [side, 0.15, 0]);
            stick(b, at(-0.03, 0.03, 0), at(-0.045, 0.075, 0.03), 0.014, 0.008);
            stick(b, at(0.03, 0.035, 0), at(0.05, 0.07, 0.035), 0.014, 0.008);
            stick(b, at(0.045, -0.01, 0), at(0.08, -0.03, 0.03), 0.012, 0.008);
          });
          b.with({ color: '#241a18', ink: `dark${k}${side}`, pattern: PATTERN.none }, () => flat(b, rim.map(([dt, dy]) => at(dt * 0.55, dy * 0.55, 0.006)), [side, 0.15, 0]));
        }
      }
    });
    return b.build();
  });
}

/**
 * (Look 02) Poses her two sails (meshes `sloopMesh(k, false, 'main' | 'jib')`) on her drawn hull `m` (her own frame at
 * SLOOP_DRAWN), filled by `belly` (the canvas's, 0 … 1): each sail's depth scaled along its plane's normal, about its
 * luff, so its edges stay on their spars while its belly swells and empties.
 */
export function poseSloopSails(main: InstanceHandle, jib: InstanceHandle, m: Mat4Like, belly: number, out: number[], tmp: number[]): void {
  const f = 0.25 + 0.95 * Math.max(0, belly);
  const pose = (h: InstanceHandle, nx: number, nz: number, px: number, pz: number): void => {
    // T(p) · (I + (f − 1) n nᵀ) · T(−p), n in the XZ plane.
    const k = f - 1;
    tmp.fill(0);
    tmp[0] = 1 + k * nx * nx; tmp[2] = k * nx * nz; tmp[8] = k * nx * nz; tmp[10] = 1 + k * nz * nz; tmp[5] = 1; tmp[15] = 1;
    tmp[12] = px - (tmp[0]! * px + tmp[8]! * pz);
    tmp[14] = pz - (tmp[2]! * px + tmp[10]! * pz);
    h.setMatrix(mulInto(out, m, tmp));
  };
  pose(main, Math.cos(SWING), -Math.sin(SWING), 0, SLOOP_RIG.mastZ - 0.025 * S);
  pose(jib, 1, 0, 0, 0);
}

/** One sloop as it is drawn: a drawing for each count of holes (0 to 5) and one struck; her two hands. */
interface Drawn {
  hulls: InstanceHandle[];
  /** (Look 02) Her mainsail and jib for each count of holes (unstruck), and how full they are. */
  mains: InstanceHandle[];
  jibs: InstanceHandle[];
  canvas: Canvas;
  crew: [Walker, Walker];
  /** Where she was last drawn, and her way (columns a second, smoothed). */
  was: { x: number; z: number } | null;
  way: number;
  /** How far she has settled, struck (0 to 1). */
  down: number;
  wake: number;
}

interface State {
  stage: LifeStage;
  ships: Map<string, Drawn>;
  named: Set<string>;
  back: (() => void)[];
  time: number;
  m: number[];
  m2: number[];
  m3: number[];
}

export default defineSystem<State>({
  id: 'lights.fighting.sloop',
  order: 44,
  create: (ctx) => ({ stage: ctx.stage, ships: new Map(), named: new Set(), back: [], time: 0, m: new Array<number>(16).fill(0), m2: new Array<number>(16).fill(0), m3: new Array<number>(16).fill(0) }),
  update(st, dt, signals) {
    const empire = empireOf(st.stage);
    const sl = empire ? contentOf(empire, sloop) : null;
    st.time += dt;
    const live = new Set<string>();
    if (sl) {
      const g = empire ? contentOf(empire, gun) : null;
      const helm = seaOf(st.stage)?.voyage.helm ?? false;
      for (const [id, s] of Object.entries(sl.ships)) {
        if (s.won || live.size >= 4) continue;
        live.add(id);
        let d = st.ships.get(id);
        if (!d && canWait(s.x, s.z)) continue;
        if (!d) {
          // (Every drawing made as she is first seen: a drawing's first use costs a long frame, not spent at a hit.)
          const hulls = Array.from({ length: UNSTRUCK }, (_, k) => st.stage.spawnMesh(sloopMesh(k, false, 'hull'), HIDDEN));
          hulls.push(st.stage.spawnMesh(sloopMesh(UNSTRUCK, true), HIDDEN));
          const mains = Array.from({ length: UNSTRUCK }, (_, k) => st.stage.spawnMesh(sloopMesh(k, false, 'main'), HIDDEN));
          const jibs = Array.from({ length: UNSTRUCK }, (_, k) => st.stage.spawnMesh(sloopMesh(k, false, 'jib'), HIDDEN));
          const n = st.ships.size * 2;
          st.ships.set(id, (d = { hulls, mains, jibs, canvas: newCanvas(n + 5), crew: [new Walker(st.stage, 0x5100, n + 21), new Walker(st.stage, 0x5100, n + 22)], was: null, way: 0, down: s.struck ? 1 : 0, wake: 0 }));
        }
        const [fx, fz] = directionOf(s.heading);
        const yaw = Math.atan2(fx, fz);
        const moved = d.was && dt > 0 ? Math.hypot(s.x - d.was.x, s.z - d.was.z) / dt : 0;
        d.was = { x: s.x, z: s.z };
        d.way += (Math.min(1, moved / SLOOP.speed) - d.way) * Math.min(1, dt * 2.5);
        d.down = Math.max(0, Math.min(1, d.down + (s.struck ? dt : -dt) / 1.6));
        const t = st.time + id.length * 1.7;
        const which = s.struck ? UNSTRUCK : Math.max(0, Math.min(UNSTRUCK - 1, s.taken));
        // Under way she heels a little to her boom's side and lifts her bow; struck she lies lower, down by the head.
        const y = SEA_Y - 0.03 + 0.03 * Math.sin(t * 1.05) - 0.07 * d.down;
        const pitch = 0.02 * Math.sin(t * 0.8) + 0.025 * d.way - 0.05 * d.down;
        const roll = 0.03 * Math.sin(t * 0.9) - 0.05 * d.way + 0.05 * d.down;
        // (Fighting 19) A hit shakes her.
        const jolt = joltOf(st.stage, s.x, s.z, signals.time.seconds, JOLTED());
        // (Fighting 06c) Drawn at SLOOP_DRAWN, laid SLOOP_MIDDLE astern: her drawn hull is her rectangle.
        const m = fly(s.x - Math.sin(yaw) * SLOOP_MIDDLE, y + jolt.heave, s.z - Math.cos(yaw) * SLOOP_MIDDLE, yaw, pitch + jolt.pitch, roll + jolt.roll, SLOOP_DRAWN, st.m);
        d.hulls.forEach((h, k) => h.setMatrix(k === which ? m : HIDDEN));
        // (Look 02) Her canvas fills with the wind on her quarter and her way, and luffs headed up or losing way.
        const w = signals.wind(s.x, s.z);
        trimCanvas(d.canvas, dt, w.dirX * Math.sin(yaw) + w.dirZ * Math.cos(yaw), w.strength, d.way);
        const belly = canvasShape(d.canvas, signals.time.seconds, SHAPE).belly;
        for (let k = 0; k < UNSTRUCK; k++) {
          if (k === which) poseSloopSails(d.mains[k]!, d.jibs[k]!, m, belly, st.m2, st.m3);
          else {
            d.mains[k]!.setMatrix(HIDDEN);
            d.jibs[k]!.setMatrix(HIDDEN);
          }
        }
        // Her wake astern while she has way on: strokes each WAKE_EVERY columns she makes, at any speed.
        d.wake -= moved * dt;
        if (d.wake <= 0 && d.way > 0.25) {
          d.wake = WAKE_EVERY;
          shipWake(st.stage, s.x, s.z, Math.atan2(fx, fz), SLOOP_RIG.bow - SLOOP_RIG.stern, d.way);
        }
        // Her two hands: one at the tiller, one by the mast; struck, they sit.
        const sn = Math.sin(yaw), cs = Math.cos(yaw);
        d.crew.forEach((w, i) => {
          const along = i === 0 ? SLOOP_RIG.stern + 1.0 : SLOOP_RIG.mastZ + 0.55, off = i === 0 ? 0.12 : -0.3;
          w.still = s.struck ? 'sit' : 'stand';
          w.at({ x: s.x + sn * along + cs * off, y: y + SLOOP_RIG.deckY + 0.02, z: s.z + cs * along - sn * off }, i === 0 ? yaw : yaw + (s.struck ? Math.PI : 0.5));
          w.update(dt);
        });
        // Her name, once, as she comes within the gun's reach at the helm.
        if (!s.struck && helm && !st.named.has(id) && g && g.state(`sloop-${id}`) !== 'far') {
          st.named.add(id);
          st.back.push(sayAtSea({ ui: 'sloop-name', text: lines.line('sloop.name'), x: s.x, y: SEA_Y + SLOOP_RIG.headY + 0.5, z: s.z, life: 4, name: true }, st.stage));
        }
      }
    }
    for (const [id, d] of st.ships) {
      if (live.has(id)) continue;
      for (const h of [...d.hulls, ...d.mains, ...d.jibs]) h.release();
      for (const w of d.crew) w.release();
      st.ships.delete(id);
    }
  },
  dispose(st) {
    for (const d of st.ships.values()) {
      for (const h of [...d.hulls, ...d.mains, ...d.jibs]) h.release();
      for (const w of d.crew) w.release();
    }
    st.ships.clear();
    for (const b of st.back) b();
  },
});
