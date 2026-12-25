// Acts 1 and 2 of the opening film (Slice 07): the world with its lights burning, flown through in one breath; and the lights
// going out. Owner: Slice.
//
// The places are the wonders themselves (./sets.worker.ts), brought together along one flight: they stand nearer each other here
// than on the chart, so that thirteen seconds see them all. Each is let go once it is behind the eye.

import { clamp, fly, hash, hue, lerp, mix3, mul, pose, smooth, type Eye, type Key, type M4, type V3, wander } from '../../films/ink/maths';
import { ball, gull } from '../../films/ink/shapes';
import type { InkStage, Look, Many, Thing } from '../../films/ink/stage';
import { Strokes } from '../../films/ink/strokes';
import { Puffs } from './clouds';
import { dim, EMBER, GOLD, LAMP, NIGHT } from './looks';
import type { Props } from './trailer';
import type { SetName, SetOut } from './sets.worker';

/** Where each stands in the film, how large, how it is turned; and when it is behind the eye for good. */
export const PLACES: Record<Exclude<SetName, 'giant'>, { at: V3; size: number; turn: number; gone: number }> = {
  great: { at: [0, -6, 0], size: 4.4, turn: 0, gone: 99 },
  colossus: { at: [70, 0, 470], size: 2, turn: 0.32, gone: 8 },
  village: { at: [-58, 0, 690], size: 1.7, turn: 0.4, gone: 9.6 },
  tree: { at: [62, 0, 900], size: 2, turn: 0, gone: 11.4 },
  isles: { at: [-36, 16, 1110], size: 1.7, turn: 0.5, gone: 12.4 },
};
export const BOAT_AT: V3 = [18, 0, 1560];
/** The stacks: x, z, how high, how wide, which. */
const STACKS = [[-34, 1268, 92, 120, 0], [30, 1290, 118, 140, 1], [-58, 1318, 70, 100, 2], [62, 1330, 84, 110, 3], [-22, 1356, 104, 120, 4], [44, 1392, 66, 96, 0], [-66, 1410, 96, 120, 1], [10, 1440, 30, 60, 2], [96, 1420, 110, 130, 4]] as const;

/** A point of a place, where the film has it. */
export function on(name: keyof typeof PLACES, p: V3): [number, number, number] {
  const q = PLACES[name], c = Math.cos(q.turn), s = Math.sin(q.turn);
  return [q.at[0] + (p[0] * c + p[2] * s) * q.size, q.at[1] + p[1] * q.size, q.at[2] + (-p[0] * s + p[2] * c) * q.size];
}

const L: V3 = on('great', [0.5, 51.2, 0.5]);
/** The flight: one unbroken curve. */
export const FLIGHT: readonly Key[] = [
  { t: 0, eye: [L[0] + 1.6, L[1] + 0.3, L[2] + 5.4], at: L, fov: 40, near: 0.1 },
  { t: 1.1, eye: [L[0] + 3, L[1] + 0.8, L[2] + 9], at: L, fov: 42, near: 0.1 },
  { t: 2.3, eye: [120, 176, 170], at: [0, 150, 0], fov: 52, roll: -4 },
  { t: 3.5, eye: [196, 118, 300], at: [-8, 92, 10], fov: 58, roll: -6 },
  { t: 4.5, eye: [150, 70, 372], at: [70, 60, 480], fov: 64, roll: 8 },
  { t: 5.6, eye: on('colossus', [19, 20, -25]), at: on('colossus', [2, 35, 4]), fov: 74, roll: -9 },
  { t: 6.3, eye: on('colossus', [15, 27, -3]), at: [-20, 66, 640], fov: 82, roll: 10 },
  { t: 7.2, eye: on('village', [10, 24, -31]), at: on('village', [0, 27, 0]), fov: 76, roll: 9 },
  { t: 7.9, eye: on('village', [3.5, 21, 0]), at: on('village', [8, 23, 40]), fov: 84, roll: -8 },
  { t: 8.8, eye: on('tree', [-34, 24, -14]), at: on('tree', [0, 34, 6]), fov: 72, roll: -14 },
  { t: 9.8, eye: on('tree', [-22, 40, 34]), at: on('isles', [8, 26, 0]), fov: 74, roll: 10 },
  { t: 10.7, eye: on('isles', [14, 33, -12]), at: [-6, 30, 1330], fov: 80, roll: -7 },
  { t: 11.5, eye: [-2, 34, 1292], at: [12, 16, 1480], fov: 82, roll: 9 },
  { t: 12.3, eye: [22, 9, 1476], at: [18, 4, 1560], fov: 62, roll: 0 },
  { t: 13.2, eye: [23.5, 3.1, 1571.5], at: [16, 3.6, 1552], fov: 50 },
  { t: 14.2, eye: [23.6, 3, 1572], at: [15.6, 4.4, 1550], fov: 50 },
];

const LIGHTS: readonly { at: V3; r: number }[] = [
  { at: L, r: 20 }, { at: [0, 0, 0], r: 11 }, { at: [0, 0, 0], r: 9 }, { at: [0, 0, 0], r: 10 }, { at: [0, 0, 0], r: 9 },
];

export class LitWorld {
  private readonly sets = new Map<SetName, { things: [Thing, M4][]; light: V3; marks: number[][] }>();
  private readonly near: Many;
  private readonly far: Many;
  private readonly gulls: Many;
  private readonly stacks: [Thing, M4][] = [];
  private readonly fleet: [Thing, M4][] = [];
  private readonly strokes = new Strokes();
  private readonly discs = new Strokes();

  constructor(private readonly ink: InkStage, private readonly props: Props) {
    const b3 = ball(3), b2 = ball(2), near = new Puffs(), far = new Puffs();
    // The sea of cloud: thick round the Great Lighthouse, in banks between the places, thinner as it comes to the boat's water.
    far.floor(-760, -620, 760, 1500, 58, (x, z) => {
      const d = Math.hypot(x, z), lane = Math.abs(x - 10) < 90 && z > 330 ? 0 : 1;
      const bank = 0.5 + 0.5 * Math.sin(x * 0.013 + 1.3 * Math.sin(z * 0.006)) * Math.cos(z * 0.011 + x * 0.004);
      return d < 96 ? 0 : Math.max(smooth(420, 160, d), lane * smooth(0.34, 0.75, bank) * smooth(1520, 1200, z));
    }, 6);
    near.floor(-230, -230, 230, 330, 34, (x, z) => (Math.hypot(x, z) < 118 ? 0 : 0.9), 13);
    const heaps: [number, number, number, number, number][] = [
      [-330, 0, 60, 120, 190], [-250, 0, 330, 90, 120], [330, 0, -40, 130, 210], [-150, 0, 520, 64, 78], [280, 0, 560, 110, 170], [-300, 0, 760, 120, 200], [230, 0, 780, 70, 90], [250, 0, 1010, 96, 150],
      [-230, 0, 1010, 84, 118], [-280, 0, 1290, 110, 170], [270, 0, 1270, 90, 130], [-420, 0, 1640, 150, 220], [390, 0, 1720, 170, 260], [60, 0, 2060, 190, 230], [-190, 0, 1900, 120, 120], [-140, 6, -170, 70, 74], [150, 6, -190, 80, 96],
    ];
    heaps.forEach(([x, y, z, w, h], i) => near.heap([x, y, z], w, h, 100 + i * 57, 44));
    this.near = ink.many(b3.position, null, 8);
    ink.place(this.near, new Float32Array(near.out), near.count);
    this.far = ink.many(b2.position, null, 8);
    ink.place(this.far, new Float32Array(far.out), far.count);
    const g = gull();
    this.gulls = ink.many(g.position, g.normal, 12);
    for (const [x, z, h, w, k] of STACKS) this.stacks.push([props.stacks[k]!, pose(x, -2, z, k * 1.3 + x, 0, 0, [w, h, w])]);
    for (let i = 0; i < 26; i++) {
      const z = 380 + i * 44 + hash(i, 3) * 30, x = (hash(i, 4) - 0.5) * 210 + 10;
      this.fleet.push([props.ship, pose(x, 0, z, 2.7 + (hash(i, 5) - 0.5) * 0.7, 0, 0.06, 2.1 + hash(i, 6))]);
    }
  }

  take(o: SetOut): void {
    const host = o.name === 'giant' ? 'colossus' : o.name, q = PLACES[host], m = pose(...q.at, q.turn, 0, 0, q.size);
    // (The giant stands where its recipe has its feet: its middle is a column and a half, and nine, off the map's.)
    const base = o.name === 'giant' ? mul(m, pose(0.5, 0, -8.5)) : m;
    this.sets.set(o.name, { things: o.parts.map((p) => [this.ink.thing(p.packed), mul(base, p.at)]), light: o.name === 'giant' ? on(host, [14.5, 53.4, -8.5]) : on(host, o.light), marks: (o.marks ?? []).map((k) => [...on(host, [k[0]!, k[1]!, k[2]!]), k[3]!, k[4]!]) });
  }
  has(n: SetName): boolean {
    return this.sets.has(n);
  }
  /** Lets go of what is behind the eye for good (played, not held). */
  letGo(t: number): void {
    for (const [n, s] of this.sets) if (t > PLACES[n === 'giant' ? 'colossus' : n].gone) {
      for (const [k] of s.things) this.ink.drop(k);
      this.sets.delete(n);
    }
  }

  /** `out`: how far the lights have gone out (0 all lit; each place its own share, far to near). */
  draw(t: number, eye: Eye, dark: number, o: { boat?: (look: Look) => void; night?: number } = {}): { look: Look } {
    const ink = this.ink, k = o.night ?? 0, base = dim(GOLD.look, NIGHT.look, k);
    const look: Look = { ...base, sun: GOLD.sun };
    ink.begin(eye, look, t);
    const at = eye.eye, inSight = (z: number, r: number): boolean => Math.abs(z - at[2]) < 1500 + r;
    const giant = this.sets.get('giant'), nearGiant = Math.hypot(at[0] - PLACES.colossus.at[0], at[2] - PLACES.colossus.at[2]) < 210;
    const solids = (): void => {
      for (const [n, s] of this.sets) {
        const lit = clamp(1 - dark * 6 + ['great', 'colossus', 'village', 'tree', 'isles', 'giant'].indexOf(n));
        if (inSight(PLACES[n === 'giant' ? 'colossus' : n].at[2], 0)) ink.things(s.things, { glowK: lit, glow: hue('#ffe08a'), sway: 1 });
      }
      ink.things(this.stacks);
    };
    const hero = nearGiant ? PLACES.colossus : Math.hypot(at[0], at[2]) < 430 ? PLACES.great : null;
    if (hero) ink.shadows([hero.at[0], hero === PLACES.great ? 90 : 46, hero.at[2]], hero === PLACES.great ? 170 : 74, solids);
    solids();
    ink.things(this.fleet, { ink: 0.8 });
    o.boat?.(look);
    ink.sea({ ...GOLD.sea, ...(k > 0 ? { uSeaC: GOLD.sea.uSeaC.map((c, i) => mix3(c, [hue('#070b26'), hue('#111a4a'), hue('#26357e'), hue('#a9b8ff')][i]!, k)), uSeaK: [1 - k, 0, 0, 1] } : {}), uWave: [[0.5, 0.86, 40, 0.5], [-0.3, 0.95, 17, 0.22], [0.9, 0.2, 9, 0.1]], uWaveM: [0.5, 0.4, 0, 0], uHill: [0, 0, 1, 0], uHillD: [0, 1, 1, 0] });
    ink.puffs(this.far, { ...GOLD.cloud, ...this.cloudAt(k), uCloudK: [18, 24, 1, 0], uDrift: [0, 0, 0] });
    ink.puffs(this.near, { ...GOLD.cloud, ...this.cloudAt(k), uCloudK: [34, 42, 1, 0], uDrift: [0, 0, 0] });
    this.birds(t, k);
    this.skyOf(k);
    this.lamps(t, eye, dark, giant?.light);
    return { look };
  }
  private cloudAt(k: number): Record<string, V3> {
    if (k <= 0) return {};
    const n = { uCloudLit: hue('#4a58b8'), uCloudMid: hue('#2b3684'), uCloudShade: hue('#1a2260'), uCloudDeep: hue('#0e133e') };
    return Object.fromEntries(Object.entries(n).map(([key, v]) => [key, mix3(GOLD.cloud[key as keyof typeof n], v, k)]));
  }
  private skyOf(k: number): void {
    const night = [hue('#2b3488'), hue('#1c2468'), hue('#121848'), hue('#0b0f32'), hue('#070921')];
    this.ink.sky(k > 0 ? { ...GOLD.sky, uSky: GOLD.sky.uSky.map((c, i) => mix3(c, night[i]!, k)), uDisc: [...GOLD.sky.uDisc.slice(0, 3), 0.052 * (1 - k)], uBankLit: mix3(GOLD.sky.uBankLit, hue('#3a479c'), k), uBankShade: mix3(GOLD.sky.uBankShade, hue('#161c52'), k), uStreakC: mix3(GOLD.sky.uStreakC, hue('#28327c'), k) } : GOLD.sky);
  }

  /** Gulls: a flock that goes up off the Tree as the eye comes round, and a few beside it all the way. */
  private birds(t: number, k: number): void {
    const n = 120, d = new Float32Array(n * 12), two = Math.floor(t * 12) / 12, up = Math.max(0, t - 8);
    for (let i = 0; i < n; i++) {
      const flock = i < 90, a = hash(i, 1) * 6.283 + t * (0.5 + 0.5 * hash(i, 2)), r = flock ? 14 + 54 * hash(i, 3) + up * 14 : 0;
      const c: V3 = flock ? on('tree', [0, 26 + 22 * hash(i, 4), 0]) : on('colossus', [24 - 40 * hash(i, 5), 24 + 26 * hash(i, 4), -18 - 26 * hash(i, 6)]);
      const x = flock ? c[0] + Math.cos(a) * r : c[0] + wander(t * 0.8, i) * 7 + t * 3 - 16, y = c[1] + (flock ? up * (6 + 10 * hash(i, 7)) : 0) + 2 * Math.sin(t * 2 + i), z = flock ? c[2] + Math.sin(a) * r : c[2] + wander(t * 0.7, i + 50) * 6;
      const yaw = flock ? -a : 0.6 + wander(t * 0.4, i) * 0.5, roll = 0.35 * Math.sin(t * 1.7 + i);
      const cy = Math.cos(yaw / 2), sy = Math.sin(yaw / 2), cr = Math.cos(roll / 2), sr = Math.sin(roll / 2);
      d.set([x, y, z, flock ? 3 + 2 * hash(i, 8) : 1.7 + 1.5 * hash(i, 8), -sy * 0 + cy * 0, sy * cr, cy * sr, cy * cr, 0, i % 3, 0.7 * Math.sin(two * (9 + 4 * hash(i, 9)) + i * 2), 0], i * 12);
    }
    this.ink.place(this.gulls, d, n, true);
    this.ink.crowd(this.gulls, { uManyC: mix3(hue('#fffaf0'), hue('#5360b0'), k), uManyShade: mix3(hue('#c98a9c'), hue('#1a2158'), k), uManyInk: 0.9 });
  }

  /** The lights: each lamp with its rings, and one beam from each to the next, so all of them make one chain across the world. */
  private lamps(t: number, eye: Eye, dark: number, giantLight: V3 | undefined): void {
    const s = this.strokes.clear(), d = this.discs.clear(), all: { at: V3; r: number; k: number }[] = [];
    const order = ['great', 'colossus', 'village', 'tree', 'isles'] as const;
    order.forEach((n, i) => {
      const set = this.sets.get(n), lit = clamp(1 - dark * 6 + i);
      const p = n === 'colossus' ? (giantLight ?? on('colossus', [14.5, 53.4, -8.5])) : set?.light ?? (n === 'great' ? L : null);
      if (p && lit > 0) all.push({ at: p, r: LIGHTS[i]!.r * (0.96 + 0.04 * Math.sin(t * 7 + i)), k: lit });
    });
    const wake = smooth(0.12, 1.0, t);
    for (const [i, l] of all.entries()) {
      const far = Math.hypot(l.at[0] - eye.eye[0], l.at[1] - eye.eye[1], l.at[2] - eye.eye[2]), grow = i === 0 ? wake : 1;
      const r = Math.min(l.r * lerp(0.35, 1, smooth(10, 160, far)), far * 0.32) * grow + far * 0.006;
      d.halo(l.at, r, LAMP, l.k, Math.min(4, far * 0.05));
      const b = all[i + 1];
      if (b && wake >= 1) s.line(l.at, [lerp(l.at[0], b.at[0], 0.96), lerp(l.at[1], b.at[1], 0.96), lerp(l.at[2], b.at[2], 0.96)], 1.4, 13, mix3(LAMP, EMBER, 0.25), 0.62 * l.k * smooth(1.6, 3, t), 0.02, 0.86);
    }
    this.ink.light(s.data, s.corners, { kind: 1 });
    this.ink.light(d.data, d.corners, { halo: true });
  }

  eye(t: number): Eye {
    return fly(FLIGHT, t);
  }
}
