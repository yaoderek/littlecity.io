// (Look 07) The missile's blast: what of it is where, and how hot, at every moment. Pure: worked out from where it went off,
// which way it was flying and what it struck; the same blast is always the same. Owner: Look.
//
//   0 to 0.3 s   the flash: a small star, a dark blink, a great one
//   to 1 s       the burst: a ball of fire swelling to every side from the point, further back the way it came and out along
//                the wall it struck; a shell of shocked air; stones, beams and sparks thrown
//   to 4 s       its weight: the fire rolls up into itself and darkens; its lower half falls as smoke, down the wall, and
//                spreads wide and low where it lands (dust on land, spray at sea); then the stem draws up out of that,
//                through where it burst, and the mushroom opens over it
//   after        it leans with the wind, pales, thins and tears; embers and a black mark where it struck

import { rand } from '@/core/rand';
import { DUST, LOBE, PIECE, SMOKE, SPRAY, type BlastPicture } from '@/render/blasts';

export interface Ground {
  /** The height of the land (or the sea) under a point, and whether it is water. */
  at(x: number, z: number): { y: number; water: boolean };
  /** Something stands at this point. */
  solid(x: number, y: number, z: number): boolean;
}

export interface Struck {
  id: number;
  x: number;
  y: number;
  z: number;
  /** The way it flew, level, a unit long. */
  dir: readonly [number, number];
  /** It struck something that stands. */
  wall: boolean;
  /** The colours of what it struck (0 to 1 each). */
  colours: readonly (readonly [number, number, number])[];
  /** Where it will be watched from: a few stones come by there. Null: none do. */
  eye: readonly [number, number, number] | null;
  /** (Fighting 41) It struck timber: as many splinters as lumps. */
  timber?: boolean;
  /** A phone: fewer of everything. */
  few: boolean;
  /** Less moves (the system's reduced motion). */
  calm?: boolean;
}

/** Seconds. */
export const BEAT = { star: 0.035, dark: 0.07, flash: 0.32, roll: 0.95, thin: 17, gone: 38, mark: 80 } as const;
/** How many of each there may be at most. */
export const ROOM = { big: 230, small: 620, pieces: 125 } as const;

const R = 9.8, RISE = 23;
const clamp = (v: number): number => Math.min(1, Math.max(0, v));
const smooth = (v: number): number => { const k = clamp(v); return k * k * (3 - 2 * k); };
const out3 = (v: number): number => 1 - (1 - clamp(v)) ** 3;
const mix = (a: number, b: number, k: number): number => a + (b - a) * k;

/** One thrown thing's way, worked out as it goes off: where it is every `STEP` seconds, until it lies still. */
const STEP = 1 / 24;
interface Thrown {
  way: Float32Array;
  steps: number;
  /** It fell into the sea at this step (Infinity: not). */
  sunk: number;
  size: number;
  long: number;
  colour: readonly [number, number, number];
  axis: readonly [number, number, number];
  spin: number;
  /** Trails smoke, and how much. */
  smoke: number;
  look: number;
  hot: number;
}

interface Plan {
  s: Struck;
  ground: { y: number; water: boolean };
  high: number;
  thrown: Thrown[];
  /** When the falling smoke lands, and the foot the stem grows from. */
  lands: number;
  foot: readonly [number, number, number];
}

function throwOne(s: Struck, g: Ground, v: [number, number, number], heavy: number, life: number): Pick<Thrown, 'way' | 'steps' | 'sunk'> {
  const most = Math.ceil(life / STEP), way = new Float32Array((most + 1) * 3);
  let x = s.x - s.dir[0] * 0.8, y = s.y, z = s.z - s.dir[1] * 0.8, steps = 0, sunk = Infinity;
  let [vx, vy, vz] = v;
  way.set([x, y, z]);
  for (let i = 1; i <= most; i++) {
    vy -= heavy * STEP;
    const nx = x + vx * STEP, ny = y + vy * STEP, nz = z + vz * STEP, f = g.at(nx, nz);
    // (What it struck is breaking about it as it leaves.)
    const inside = i > 9 && g.solid(nx, ny, nz);
    if (ny <= f.y + 0.12 || inside) {
      if (f.water && !inside) {
        sunk = i;
        way.set([nx, f.y - 0.1, nz], i * 3);
        steps = i;
        break;
      }
      const side = inside && g.solid(nx, y, nz);
      if (side) [vx, vz] = [-vx * 0.3, -vz * 0.3];
      else [vx, vy, vz] = [vx * 0.55, Math.abs(vy) * 0.34, vz * 0.55];
      if (!side && vy < 1.3) {
        way.set([x, y, z], i * 3);
        steps = i;
        break;
      }
    } else [x, y, z] = [nx, ny, nz];
    way.set([x, y, z], i * 3);
    steps = i;
  }
  return { way, steps, sunk };
}

export function planBlast(s: Struck, g: Ground): Plan {
  const ground = g.at(s.x, s.z), high = Math.max(0, s.y - ground.y), r = (...k: (string | number)[]): number => rand(s.id, ...k);
  const thrown: Thrown[] = [], n = s.few ? 14 : 30, sparks = s.few ? 26 : 70, back: [number, number] = [-s.dir[0], -s.dir[1]];
  for (let i = 0; i < n + sparks; i++) {
    const spark = i >= n, a = r('a', i) * Math.PI * 2, up = s.wall ? r('u', i) * 1.5 - 0.35 : high > 6 ? r('u', i) * 2 - 0.8 : r('u', i) * 1.1 + 0.25;
    // Off a wall: back the way it came, and out along it.
    const bias = s.wall ? 0.75 : 0;
    let d = [Math.cos(a) + back[0] * bias, up, Math.sin(a) + back[1] * bias];
    const l = Math.hypot(d[0]!, d[1]!, d[2]!) || 1, fast = spark ? 24 + 30 * r('f', i) : 13 + 17 * r('f', i);
    d = d.map((q) => (q / l) * fast);
    const heavy = spark ? 16 : 13;
    // A few come at the eye, and by it.
    if (!spark && s.eye && i < (s.few ? 2 : 5)) {
      const t = 0.85 + 0.3 * i, aside = (i % 2 ? 1 : -1) * (1.6 + 1.5 * r('by', i)), y = s.eye[1] - s.y - 1.2 + 2.2 * r('over', i);
      d = [(s.eye[0] - s.x - s.dir[1] * aside) / t, y / t + heavy * t * 0.5, (s.eye[2] - s.z + s.dir[0] * aside) / t];
    }
    const beam = !spark && (s.timber ? i % 3 > 0 : i % 4 === 3), c = s.colours[Math.floor(r('c', i) * s.colours.length)] ?? [0.86, 0.82, 0.76];
    const ax = [r('x', i) - 0.5, r('y', i) - 0.5, r('z', i) - 0.5], al = Math.hypot(ax[0]!, ax[1]!, ax[2]!) || 1;
    thrown.push({
      ...throwOne(s, g, d as [number, number, number], heavy, spark ? 0.35 + 0.75 * r('l', i) : 7),
      size: spark ? 0.1 + 0.12 * r('s', i) : beam ? 0.7 + 0.45 * r('s', i) : 0.55 + 1.15 * r('s', i) ** 2,
      long: spark ? 1 : beam ? 5.5 : 1.15,
      colour: beam ? [0.55, 0.39, 0.26] : c,
      axis: [ax[0]! / al, ax[1]! / al, ax[2]! / al],
      spin: 3 + 9 * r('spin', i),
      smoke: spark ? 0 : i % 5 < 3 ? 1 : 0,
      look: i % 60,
      hot: spark ? 3 : 0.6 + 0.6 * r('hot', i),
    });
  }
  // (Its smoke falls faster the further it has to: nobody waits for it.)
  const lands = high < 3 ? 0.55 : 0.95 + Math.min(2.1, high / 15);
  const lean = s.wall ? 3.2 : 0, fx = s.x + back[0] * lean, fz = s.z + back[1] * lean, f = g.at(fx, fz);
  return { s, ground, high, thrown, lands, foot: [fx, f.y, fz] };
}

let into: BlastPicture;
function lobe(small: boolean, x: number, y: number, z: number, r: number, o: { tall?: number; heat?: number; shade?: number; kind?: number; lean?: readonly [number, number, number]; warm?: number; turn?: number; roll?: number; torn?: number; look: number }): void {
  if (r <= 0.02 || (o.torn ?? 0) >= 1) return;
  const a = small ? into.small : into.big, n = small ? into.smalls : into.bigs;
  if ((n + 1) * LOBE > a.length) return;
  const i = n * LOBE;
  a[i] = x; a[i + 1] = y; a[i + 2] = z; a[i + 3] = r;
  a[i + 4] = o.tall ?? 1; a[i + 5] = o.heat ?? 0; a[i + 6] = o.shade ?? 0; a[i + 7] = o.kind ?? SMOKE;
  a[i + 8] = o.lean?.[0] ?? 0; a[i + 9] = o.lean?.[1] ?? 0; a[i + 10] = o.lean?.[2] ?? 0; a[i + 11] = o.warm ?? 0;
  a[i + 12] = o.turn ?? 0; a[i + 13] = o.roll ?? 0; a[i + 14] = o.torn ?? 0; a[i + 15] = o.look;
  if (small) into.smalls++;
  else into.bigs++;
}

/** The whole of it at `t` seconds, into the picture the renderer reads. `way`: where the wind takes it, and how hard. */
export function layBlast(p: Plan, t: number, g: Ground, wind: { dirX: number; dirZ: number; strength: number }, to: BlastPicture): void {
  into = to;
  to.bigs = to.smalls = to.thrown = 0;
  to.fresh = true;
  const { s, high } = p, r = (...k: (string | number)[]): number => rand(s.id, ...k), back = [-s.dir[0], -s.dir[1]] as const;
  const cool = clamp((t - 0.25) / 7), shade = 0.14 * smooth((t - 1) / 3) + 0.86 * smooth((t - 6) / 12), thin = clamp((t - BEAT.thin) / (BEAT.gone - BEAT.thin));
  const drift = Math.max(0, t - 3) * (0.22 + 0.3 * wind.strength), leanX = wind.dirX * drift, leanZ = wind.dirZ * drift;
  const torn = (i: number, k = 1): number => (thin <= 0 ? 0 : clamp(thin * 1.25 * k - 0.25 * r('torn', i)));
  const warm = t < 0.2 ? 0 : clamp(1.35 - t / 6);
  // The heat of a lobe: white at first, then down through orange and red; its own share of it.
  const heatOf = (i: number, more = 0): number => {
    const own = (r('heat', i) - 0.5) * 0.36 + more;
    // (Quickly out of white, slowly out of red.)
    const h = t < 0.3 ? 1.1 - t * 0.7 : t < 1.6 ? mix(0.89, 0.62, smooth((t - 0.3) / 1.3)) : mix(0.62, 0, clamp((t - 1.6) / 6.2) ** 0.85);
    return Math.max(0, h + own * clamp(t * 2.2) * (1 - cool * 0.5));
  };
  const cx = s.x + back[0] * (s.wall ? 1.6 : 0), cy = s.y, cz = s.z + back[1] * (s.wall ? 1.6 : 0);

  // ── the burst, and what of it goes up ──
  const up = RISE * (1 - (1 - clamp((t - BEAT.roll) / 6.5)) ** 3) + Math.max(0, t - 7.4) * 0.05;
  const cap = smooth((t - BEAT.roll) / 2.6), roll = 4.6 * out3((t - 0.7) / 5) + 0.1 * t;
  const ring = 1.8 + 7.2 * out3((t - 1.4) / 5.5) + Math.max(0, Math.min(3.4, (t - 7) * 0.22)), tube = 3.5 + 1 * out3((t - 2) / 6), flat = 1 - 0.3 * smooth((t - 6) / 7);
  const capX = cx + back[0] * (s.wall ? 1.6 : 0) * cap + leanX, capY = cy + up + 1.5 * cap, capZ = cz + back[1] * (s.wall ? 1.6 : 0) * cap + leanZ;
  const N = s.few ? 44 : 78;
  let nUp = 0;
  for (let i = 0; i < N; i++) {
    const y0 = 1 - (2 * (i + 0.5)) / N, a0 = i * 2.399963 + r('ang') * 6, e = Math.sqrt(1 - y0 * y0);
    const ux = Math.cos(a0) * e, uz = Math.sin(a0) * e, uy = y0 + (r('uy', i) - 0.5) * 0.25;
    const along = ux * s.dir[0] + uz * s.dir[1];
    // Uneven: each at its own time and reach; the late ones push past the rest. Off a wall more goes back, and out along it.
    const late = r('late', i) < 0.3 ? 0.1 + 0.22 * r('late2', i) : 0, inner = i % 5 === 0;
    let far = (0.72 + 0.42 * r('far', i)) * (late ? 1.26 : 1) * (inner ? 0.45 : 1);
    if (s.wall) far *= along > 0.25 ? 0.62 : 1 + 0.42 * Math.max(0, -along) + 0.24 * (1 - Math.abs(along));
    const q = Math.max(0, t - late), grown = R * (1 - Math.exp(-q * 6)) * (1 + 0.1 * Math.min(1, q)) * far;
    let x = cx + ux * grown, y = cy + uy * grown * (high < 3 ? 0.9 : 1), z = cz + uz * grown;
    let size = R * (0.19 + 0.25 * r('size', i) ** 1.6) * (1 - Math.exp(-q * 8)) * (inner ? 1.35 : 1);
    if (q <= 0) continue;
    const gy = g.at(x, z).y;
    if (y < gy + size * 0.35) y = gy + size * 0.35;
    const spin = a0 + t * (0.5 + 0.5 * r('spin', i));
    if (uy > -0.3 || high < 3) {
      // Up, and over into the cap.
      const k = nUp++, th = k * 2.399963, ph = roll + k * 1.7 + r('ph', i) * 0.9, dome = k % 3 === 0;
      const rr = dome ? ring * (0.08 + 0.62 * Math.sqrt(((k / 3) % 9) / 9)) : ring + Math.cos(ph) * tube * 0.72;
      const tx = capX + Math.cos(th) * rr, ty = capY + (dome ? tube * (0.95 - 0.35 * (rr / ring)) : Math.sin(ph) * tube * 0.72) * flat, tz = capZ + Math.sin(th) * rr;
      const own = smooth((t - BEAT.roll - 0.35 * r('turn', i)) / 2.3), full = tube * (dome ? 1.02 : 0.86) * (0.72 + 0.5 * r('fat', i)) * (1 + thin * 0.35);
      const lift = up * Math.min(1, cap * 1.2 + 0.25);
      x = mix(x, tx, own);
      y = mix(y + lift * (1 - own), ty, own);
      z = mix(z, tz, own);
      size = mix(size, full, own);
      const under = own * (dome ? -0.14 : Math.sin(ph) < 0 ? 0.13 : -0.05);
      const lx = x - capX, ly = (y - capY) * 1.4 + 1.2, lz = z - capZ, ll = Math.hypot(lx, ly, lz) || 1;
      const hl = [ux, uy, uz], m = own;
      lobe(false, x, y, z, size, { tall: mix(1, 0.88 * flat, own), heat: heatOf(i, under), shade, lean: [mix(hl[0]!, lx / ll, m), mix(hl[1]!, ly / ll, m), mix(hl[2]!, lz / ll, m)], warm, turn: spin, roll: own * ph * 0.8, torn: torn(i), look: i });
    } else {
      // Down: its foot falls as smoke, along the wall, and spreads where it lands.
      fall(p, g, t, i, x, y, z, size, heatOf(i, -0.05), [ux, uy, uz], spin, warm, shade, torn(i, 1.25));
    }
  }
  // ── more smoke pouring down after it ──
  if (high >= 3) {
    const M = s.few ? 14 : 34;
    for (let i = 0; i < M; i++) {
      const born = BEAT.roll - 0.25 + 2.6 * (i / M), a = r('pa', i) * Math.PI * 2, q = t - born;
      if (q <= 0) continue;
      const w = 2.6 + 3.2 * r('pw', i), x = cx + Math.cos(a) * w + back[0] * (s.wall ? 2 : 0), z = cz + Math.sin(a) * w + back[1] * (s.wall ? 2 : 0);
      fall(p, g, t, 100 + i, x, cy - 1 - 3 * r('py', i), z, R * (0.23 + 0.14 * r('ps', i)) * smooth(q * 2.4), Math.max(0, heatOf(i, -0.12)), [Math.cos(a), -0.1, Math.sin(a)], a + t * 0.6, warm, shade, torn(i, 1.35), born);
    }
  }
  // ── the skirt: wide and low, over the ground or the sea ──
  const q0 = t - p.lands;
  if (q0 > 0) {
    const M = s.few ? 26 : 60, [fx, , fz] = p.foot;
    for (let i = 0; i < M; i++) {
      // Three rounds of it: a thick heap at the stem's foot, then ever wider and lower ones.
      const round = i % 6 === 0 ? 0 : i % 6 < 3 ? 1 : 2, a = i * 2.399963 + 0.4 * r('sa', i), q = Math.max(0, q0 - 0.25 * r('sl', i));
      const reach = [1.6, 6.6, 12.6][round]! * (0.75 + 0.4 * r('sr', i)) * (high > 20 ? 0.85 : 1), w = reach * (0.12 + 0.88 * (1 - Math.exp(-q * 1.3))) + (round ? Math.min(3, q * 0.14) : 0);
      const x = fx + Math.cos(a) * w + leanX * 0.25, z = fz + Math.sin(a) * w + leanZ * 0.25, f = g.at(x, z);
      const gone = clamp((t - 10 - 4 * r('sg', i) + round * 1.2) / 9);
      const size = [3.6, 4.2, 3.7][round]! * (0.75 + 0.5 * r('ss', i)) * smooth(q * 2.2) * (1 - 0.35 * gone);
      const low = [0.8, 0.62, 0.5][round]!;
      lobe(false, x, f.y + size * low * (0.12 + 0.3 * Math.sin(Math.min(1, q) * Math.PI)), z, size, { tall: low, kind: f.water ? SPRAY : DUST, shade, lean: [Math.cos(a) * 0.5, 0.86, Math.sin(a) * 0.5], warm: warm * 0.5, turn: a - q * 0.2, roll: 0.5 * Math.sin(q * 0.7), torn: gone, look: i });
    }
  }
  // ── the stem: drawn up out of the skirt, through where it burst, into the cap ──
  // (Set off in the air it reaches down instead, thinner, out of the ball.)
  const hangs = high >= 8 && !s.wall, q1 = hangs ? t - BEAT.roll - 0.5 : t - p.lands - 0.25;
  if (q1 > 0) {
    const M = s.few ? 20 : 44, grown = hangs ? smooth(q1 / Math.max(1.2, p.lands)) : out3(q1 / (1.3 + high / 40)), [fx, fy, fz] = p.foot, slim = hangs ? 0.8 : 1;
    const topY = capY - tube * 0.55, climbs = 0.34 * q1 - 0.012 * Math.min(12, q1) ** 2;
    for (let i = 0; i < M; i++) {
      const v = (((i + r('st', i) * 0.6) / M + climbs * (0.5 + 0.5 * r('sv', i))) % 1) * 1, f = hangs ? 1 - (1 - v) * grown : v * grown;
      const y = mix(fy + 0.6, topY, f), x = mix(fx, capX, smooth(f)), z = mix(fz, capZ, smooth(f)), a = i * 2.4 + t * 0.7;
      const flare = 1 + 1.15 * (1 - f) ** 5 + 0.55 * f ** 6, wide = 2.45 * slim * flare * (1 - 0.32 * smooth((t - 7) / 10)) * (0.8 + 0.4 * r('sw', i));
      const ends = smooth(v * 9) * smooth((1 - v) * 9 + 0.35), off = wide * 0.62;
      const fire = i % 3 === 0 ? heatOf(i, -0.05 + 0.12 * f) * smooth(f * 1.6) : heatOf(i, -0.3) * smooth(f * 1.4);
      lobe(false, x + Math.cos(a) * off, y, z + Math.sin(a) * off, wide * ends, { tall: 1.12, heat: fire, shade, lean: [Math.cos(a), 0.1, Math.sin(a)], warm, turn: a, roll: -t * 1.1, torn: torn(i, 1.15), look: i });
    }
  }
  thrownAt(p, t, g);
  lightsAt(p, t, capX, capY, capZ);
}

/** A lobe that falls: from where it was as the ball stood, down and a little out, faster; then along the ground. */
function fall(p: Plan, g: Ground, t: number, i: number, x0: number, y0: number, z0: number, size: number, heat: number, u: readonly [number, number, number], spin: number, warm: number, shade: number, torn: number, from: number = BEAT.roll - 0.35): void {
  const s = p.s, q = Math.max(0, t - from - 0.35 * rand(s.id, 'fl', i)), ground = g.at(x0, z0).y, h = Math.max(0.5, y0 - ground), takes = Math.max(0.55, (p.lands - 0.7) * (0.9 + 0.35 * rand(s.id, 'ft', i)));
  const k = clamp(q / takes), y = y0 - h * k ** 1.7, after = Math.max(0, q - takes), side = Math.hypot(u[0], u[2]) || 1;
  const wide = 1.4 * k + 9 * (1 - Math.exp(-after * 0.95)) * (0.7 + 0.6 * rand(s.id, 'fw', i)), x = x0 + (u[0] / side) * wide, z = z0 + (u[2] / side) * wide;
  const low = clamp(after * 1.6), f = low > 0 ? g.at(x, z).y : ground, r = size * (1 + 0.25 * k) * (1 - 0.3 * low * smooth((t - 7) / 9));
  // (Drawn long while it falls, low once it lies.)
  lobe(false, x, Math.max(f + r * 0.32, y), z, r, { tall: 1 + 0.35 * Math.sin(k * Math.PI) - 0.32 * low, heat: heat * (1 - 0.75 * k), shade: Math.max(shade, 0.35 * low), lean: [u[0] * 0.9, mix(u[1], 0.6, low), u[2] * 0.9], warm: warm * (1 - 0.5 * k), turn: spin, roll: q * 1.3, torn, look: i });
}

/** The stones, beams and sparks, with the smoke behind them. */
function thrownAt(p: Plan, t: number, g: Ground): void {
  const s = p.s, a = into.pieces;
  if (t < BEAT.star) return;
  const at = (w: Thrown, q: number): [number, number, number] => {
    const k = Math.min(w.steps, Math.max(0, q / STEP)), i = Math.floor(k), j = Math.min(w.steps, i + 1), f = k - i;
    return [0, 1, 2].map((n) => mix(w.way[i * 3 + n]!, w.way[j * 3 + n]!, f)) as [number, number, number];
  };
  p.thrown.forEach((w, n) => {
    const spark = w.hot > 2, q = t - BEAT.star, k = q / STEP, still = k >= w.steps, over = q - w.steps * STEP;
    if (spark && still) return;
    const [x, y, z] = at(w, q);
    // Into the sea: a jump of spray, and it is gone.
    if (still && w.sunk < Infinity) {
      if (over < 1.1) for (let i = 0; i < 4; i++) {
        const u = over / 1.1, b = i * 1.7 + n;
        lobe(true, x + Math.cos(b) * (0.3 + 1.1 * u), p.ground.y + (i ? 0.2 : 0) + 4 * (i ? 0.45 : 0.9) * u * (1 - u) * (1 + w.size), z + Math.sin(b) * (0.3 + 1.1 * u), (0.3 + 0.35 * w.size) * smooth(u * 8) * (1 - u), { tall: 1.5, kind: SPRAY, look: 0, turn: b });
      }
    } else {
      const shrinks = spark ? 1 - (k / w.steps) ** 3 : 1 - smooth((t - 11 - (n % 5)) / 2.5), i = into.thrown * PIECE;
      if (shrinks > 0 && i + PIECE <= a.length) {
        let qx: number, qy: number, qz: number, qw: number, long = w.long;
        if (spark) {
          // Laid along its way, as long as it is fast.
          const [bx, by, bz] = at(w, q + STEP), dx = bx - x, dy = by - y, dz = bz - z, l = Math.hypot(dx, dy, dz) || 1;
          long = Math.max(1, l * 5.5);
          [qx, qy, qz, qw] = [-dy / l, dx / l, 0, 1 + dz / l];
          const m = Math.hypot(qx, qy, qw) || 1;
          [qx, qy, qw] = [qx / m, qy / m, qw / m];
        } else {
          const turn = (w.spin * Math.min(k, w.steps) * STEP + n) * 0.5, c = Math.sin(turn);
          [qx, qy, qz, qw] = [w.axis[0] * c, w.axis[1] * c, w.axis[2] * c, Math.cos(turn)];
        }
        const heat = spark ? (k / w.steps < 0.35 ? 3 : k / w.steps < 0.7 ? 2 : 1.6) : Math.max(0, w.hot * (1 - t / 6.5));
        a.set([x, y, z, w.size * (spark ? shrinks * Math.sqrt(long) : shrinks), qx, qy, qz, qw, long, w.colour[0], w.colour[1], w.colour[2], heat, w.look, 0, 0], i);
        into.thrown++;
      }
    }
    if (!w.smoke) return;
    // The smoke it leaves on its way, thickest behind it; where it lies it smokes on a while.
    const last = Math.min(Math.floor(k), w.steps), life = 1.05 + 0.35 * (n % 3) / 2;
    for (let j = last; j > 0; j -= s.few ? 2 : 1) {
      const age = q - j * STEP;
      if (age > life) break;
      const u = age / life, i = j * 3, wx = w.way[i]!, wy = w.way[i + 1]!, wz = w.way[i + 2]!;
      // (Thin at the stone, opening behind it, torn away at its end.)
      const rag = 0.72 + 0.56 * rand(s.id, n, j);
      const grow = (0.17 + 0.3 * w.size) * (0.5 + 1.25 * out3(u * 1.4)) * (1 - 0.5 * u ** 3) * rag;
      // Laid along its way, as long as the step it fills: one ragged streak, no string of beads.
      const wob = (rand(s.id, n, j, 'x') - 0.5) * grow * 0.7, flip = j % 2 ? 1 : -1, dx = (wx - w.way[i - 3]!) * flip, dy = (wy - w.way[i - 2]!) * flip, dz = (wz - w.way[i - 1]!) * flip, l = Math.hypot(dx, dy, dz) || 1;
      lobe(true, wx + wob, wy + u * 0.5 + wob * 0.6, wz - wob, grow, { tall: -Math.min(5, Math.max(1, ((s.few ? 1.7 : 0.95) * l) / Math.max(0.05, grow))), heat: age < 0.22 ? 0.86 - age * 2.6 : 0, shade: 0.3 + 0.55 * u, torn: clamp((u - 0.4) * 1.5), look: 0, turn: Math.atan2(dx, dz), roll: Math.acos(Math.max(-1, Math.min(1, dy / l))), warm: 0.4 * clamp(1 - t / 1.6) });
    }
    if (still && w.sunk === Infinity && t < 13) {
      for (let i = 0; i < 3; i++) {
        const u = (over * 0.42 + i / 3) % 1;
        if (over * 0.42 + i / 3 < 1 && i > 0 && over < u) continue;
        const kk = clamp((13 - t) / 4);
        lobe(true, x + Math.sin(u * 5 + n) * 0.15, y + 0.2 + u * 2.3, z, (0.2 + 0.4 * u) * w.size * 1.1 * smooth(u * 6) * smooth((1 - u) * 3) * kk, { shade: 0.35 + 0.4 * u, look: 0, turn: n + i, roll: u * 2 });
      }
    }
  });
  // Embers carried up and off where it struck.
  if (t > 0.8 && t < 13 && !s.few) for (let i = 0; i < 22; i++) {
    const life = 2.4 + 1.6 * rand(s.id, 'em', i), u = ((t + i * 0.37) % life) / life, m = Math.floor((t + i * 0.37) / life), b = rand(s.id, 'eb', i, m) * 6.3, w = 1 + 6 * rand(s.id, 'ew', i, m), k = into.thrown * PIECE;
    if (k + PIECE > a.length) break;
    const size = 0.17 * smooth(u * 5) * smooth((1 - u) * 3) * clamp((13 - t) / 3);
    const x = s.x + Math.cos(b) * w + Math.sin(u * 6 + i) * 0.6, z = s.z + Math.sin(b) * w;
    a.set([x, Math.max(g.at(x, z).y + 0.2, s.y - 2) + u * 9, z, size, 0, Math.sin(i), 0, Math.cos(i), 1.4, 1, 0.6, 0.3, u < 0.5 ? 2 : 1.6, 0, 0, 0], k);
    into.thrown++;
  }
}

/** The flash, the shell of air, the fire's light and the mark. */
function lightsAt(p: Plan, t: number, x: number, y: number, z: number): void {
  const s = p.s, back = s.wall ? 1.4 : 0, f = into.flash;
  f.x = s.x - s.dir[0] * back;
  f.y = s.y + (p.high < 1 ? 0.8 : 0);
  f.z = s.z - s.dir[1] * back;
  const u = (t - BEAT.dark) / (BEAT.flash - BEAT.dark);
  f.star = t < BEAT.star ? 9 : t < BEAT.dark || u > 0.62 ? 0 : 44 * (1 - smooth(u / 0.62) * 0.75);
  f.turn = t < BEAT.dark ? 0.4 : 1.3;
  f.white = t < BEAT.star ? 0.8 : t < BEAT.dark ? 0 : Math.max(0, 1.25 * (1 - u) ** 1.4 * (u < 1 ? 1 : 0));
  f.dark = t >= BEAT.star && t < BEAT.dark ? 0.72 : 0;
  into.shell.r = t < BEAT.dark || t > 0.75 ? 0 : 3 + 62 * (1 - (1 - (t - BEAT.dark) / 0.68) ** 1.9);
  into.shell.k = clamp(1 - (t - BEAT.dark) / 0.62);
  // (Less moves: one soft light, no dark frame, no second flash.)
  if (s.calm) [f.dark, f.white, f.star] = [0, 0.35 * clamp(1 - t / 0.6), t < 0.2 ? 16 * (1 - t / 0.2) : 0];
  const h = clamp((t - 0.8) / 2.5), k = into.fire;
  k.x = mix(s.x - s.dir[0] * back * 2, x, h);
  k.y = mix(s.y, y, h);
  k.z = mix(s.z - s.dir[1] * back * 2, z, h);
  k.k = t < BEAT.dark ? 0 : clamp(1.5 - t / 3.6) * (0.96 + 0.04 * Math.sin(t * 31));
  k.reach = 44;
  const m = into.scorch;
  m.x = s.x;
  m.y = s.y;
  m.z = s.z;
  m.r = p.ground.water && !s.wall && p.high < 1 ? 0 : 9.5;
  m.k = clamp((t - 0.12) * 5) * clamp((BEAT.mark - t) / 30);
  m.glow = clamp(1 - (t - 2) / 26);
  into.clock = t;
}
