// (Fighting 28) The kraken's body as it is drawn: one creature, alive. Its rules (./kraken.rules.ts) say what it does; this
// says how a heavy soft animal does it.
//
//   arms      each a chain with weight (./limb.ts) pulled toward its pose (./arm.ts), skinned in one smooth piece. Its root is
//             seen: thick, out of the head's side over the water and down into it; from there the dark of it lies under
//             the surface to where it rises. Under, that dark slides to where the arm comes up next.
//   mantle    a chain of its own on its head: it breathes, sways, and lags behind whatever its head does.
//   face      eyes that follow her, lids that narrow, a beak. All eased by springs: no pose is ever jumped to.
//   hurt      a ball knocks the arm away where it struck and the shock runs along it; the bruise spreads from the wound piece by
//             piece. Severed, what was cut off falls, writhes on the water and sinks, both ends raw.
//
// Nothing is made a frame but its pieces' meshes, a few at a time, as it first comes and where its look changes.

import { SEA_Y } from '@/core/grid';
import type { Mat4Like } from '@/core/mat4';
import type { MeshData } from '@/gen/mesh';
import { drawnHullOf } from '@/empire/voyage/sailing';
import type { InstanceHandle, LifeStage } from '@/life/api';
import { clamp01, easeIn, easeInOut, easeOut } from '@/life/motion/ease';
import { fly, mulInto, place } from '@/life/motion/pose';
import { collarMesh } from '../serpent/serpent.meshes';
import { rayOnSpine, spine, wrap, writhe, writheOf, type Spine, type Writhe } from './arm';
import type { Acting } from './acting';
import type { FleshHit } from './flesh';
import { along, chain, CUTS, cutOff, fall, follow, girth, knock, LIMB, loose, onWater, pin, settle, Skin, type Chain, type Loose, type Pull } from './limb';
import { eyeMesh, EYES, headMesh, HIP, JAW, jawMesh, lidMesh, MANTLE, pieceMesh, rawMesh, ROOT, rootGirth, rootMesh, sack, sackMesh, shadeMesh, underMesh, woundMesh, type Look } from './kraken.meshes';
import { armStands, footOf, headUp, KRAKEN, signOf, type Arm, type Head, type KrakenNow } from './kraken.rules';

const HIDDEN: Mat4Like = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, -60, 0, 1];
const N = LIMB.joints, P = LIMB.pieces, TAU = Math.PI * 2;
/** Its head's size (its mesh is about 3.4 across). */
export const HEAD = 1.5;
/** Its roots round its head (its arms' own, and the rest of eight going down by themselves). */
const ROOTS = 8;
/** (Fighting 48) How much of its dark has come up under the water, 0 to 1, while it boils (`omen`): the body's first, then its arms'. */
const bornOf = (k: KrakenNow): number => (k.omen ? clamp01(k.t / k.omen) : 1);
/** Lengths of the dark of an arm under the water, each side of its middle. */
const STRIPS = 9;
/** No root goes straight at its front (radians either side): its beak is seen between them. */
const FACE = 0.66;
const WOUNDS = 6;
/** Meshes made a frame, at most. */
const MAKE = 6;

const hash = (a: number, b: number): number => {
  const x = Math.sin(a * 91.7 + b * 47.3) * 43758.5453;
  return x - Math.floor(x);
};
const wrapA = (a: number): number => a - TAU * Math.round(a / TAU);
const toward = (a: number, b: number, rate: number, dt: number): number => a + (b - a) * (1 - Math.exp(-rate * dt));
/** How hurt a part is drawn: 0 whole, 1, 2 (near its end). */
const levelOf = (taken: number, of: number): number => (taken <= 0 ? 0 : taken >= of * 0.6 ? 2 : 1);

/** What its body does to the water and the air round it (the show's). */
export interface Doings {
  splash(x: number, z: number, size: number): void;
  ring(x: number, z: number, r: number, grow: number, life: number): void;
  /** Its dark drops and pale water thrown off (x, y, z). */
  spray(x: number, y: number, z: number, n: number): void;
  ink(x: number, z: number, r: number, life: number, drift: number): void;
  /** One drop of water falling from (x, y, z). */
  drip(x: number, y: number, z: number): void;
  /** A sound: an arm comes down, it calls. */
  blow(x: number, z: number): void;
  call(x: number, z: number, low: boolean): void;
}

/** A number on a spring. */
class Sprung {
  v = 0;
  constructor(public x: number) {}
  to(want: number, rate: number, damp: number, dt: number): number {
    const steps = Math.max(1, Math.ceil(dt * 90)), h = Math.min(0.1, dt) / steps;
    for (let i = 0; i < steps; i++) {
      this.v += (rate * rate * (want - this.x) - 2 * damp * rate * this.v) * h;
      this.x += this.v * h;
    }
    return this.x;
  }
}

/** One made piece: its handle, and the look it was made in. */
class Made {
  h: InstanceHandle | null = null;
  look = -1;
  /** Drawn now (put away once, not every frame). */
  on = false;
  at(m: Mat4Like | null): void {
    if (!this.h || (!m && !this.on)) return;
    this.on = m !== null;
    this.h.setMatrix(m ?? HIDDEN);
  }
}
const made = (n: number): Made[] => Array.from({ length: n }, () => new Made());

interface Wound {
  h: InstanceHandle;
  piece: number;
  ang: number;
  size: number;
}

class Limb {
  readonly pieces = made(P);
  readonly root = made(ROOT.pieces);
  readonly c: Chain = chain();
  readonly pose: Spine = spine();
  readonly wrapped: Spine = spine();
  readonly cut: Loose = loose();
  /** The piece it was cut at (P: whole). */
  at: number = P;
  readonly w: Writhe = writheOf();
  clock = 0;
  phase = '';
  taken = 0;
  /** Its foot as drawn (the dark of it slides there). */
  x = 0;
  z = 0;
  put = false;
  /** Laid flat on the water by this much (0 to 1), pinned to a hull by this much. */
  flat = 0;
  held = 0;
  /** Seconds since it came out of the water (it drips), and to its next drop. */
  wet = 9;
  drip = 0;
  foam = 0;
  landed = false;
  yaw = 0;
  /** How much of its root is left (1: all; its arm gone, a stump). */
  short = 1;
  /** Its root's way out of its head (radians). */
  way = 0;
  readonly wounds: Wound[] = [];
  readonly raws: InstanceHandle[] = [];
  /** The raw end of its root, its arm gone. */
  stump: InstanceHandle | null = null;
  collar: InstanceHandle | null = null;
  readonly strips: InstanceHandle[] = [];
  /** Where a new bruise spreads from (a piece). */
  sore = 8;
  shown = false;
  /** It streams out behind its head as it swims (the dark of it comes to a point). */
  trails = 1;
  /** The dark of it is drawn. */
  dark = false;
  len: number;
  r: number;
  constructor(readonly i: number) {
    this.len = LIMB.length * (0.93 + ((i * 37) % 10) / 60);
    this.r = LIMB.r * (0.95 + (i % 3) * 0.05);
    this.clock = i * 3.1;
  }
}

/** Lying along the water: its bend from upright past level, its tip turned up. */
const LIE = { lean: 0.42, bend: 4.4, curl: -0.8, cap: 1.6 } as const;
const PULL: Readonly<Record<'idle' | 'rise' | 'rear' | 'slam' | 'limp' | 'sweep' | 'hold' | 'die', Pull>> = {
  idle: { root: 9, tip: 5, damp: 0.5 },
  rise: { root: 13, tip: 5, damp: 0.42 },
  rear: { root: 8.5, tip: 6, damp: 0.6 },
  slam: { root: 34, tip: 17, damp: 0.75 },
  limp: { root: 9, tip: 4, damp: 0.38 },
  sweep: { root: 24, tip: 9, damp: 0.6 },
  hold: { root: 20, tip: 14, damp: 0.8 },
  die: { root: 7, tip: 4.5, damp: 0.35 },
};

export class Body {
  readonly limbs: Limb[] = [];
  private n = 0;
  private readonly head = made(1);
  private readonly sack = made(MANTLE.slices);
  private readonly eyes = made(2);
  private readonly lids = made(4);
  private jaw: InstanceHandle | null = null;
  private shade: InstanceHandle | null = null;
  private halo: InstanceHandle | null = null;
  private readonly faceWounds: { h: InstanceHandle; local: number[] }[] = [];
  private headTaken = 0;
  private headPhase = '';
  /** Its mantle's chain, and its pose. */
  private readonly mc = chain(MANTLE.slices);
  private readonly mp = new Float64Array((MANTLE.slices + 1) * 3);
  private readonly skin = new Skin(P);
  private readonly msk = new Skin(MANTLE.slices);
  // Its head's bearing, each on its spring.
  private readonly up = new Sprung(0);
  private readonly lean = new Sprung(0);
  private readonly roll = new Sprung(0);
  private readonly open = new Sprung(0.15);
  private readonly swell = new Sprung(0);
  private readonly lid = new Sprung(0.7);
  private readonly gazeX = new Sprung(0);
  private readonly gazeY = new Sprung(0);
  private readonly look = new Float64Array(2);
  private vx = 0;
  private vz = 0;
  private lx = 0;
  private lz = 0;
  private lurchIn = 5;
  private lurch = -1;
  private blinkIn = 3;
  private foam = 0;
  private budget = 0;
  private frame = 0;
  private hidden = true;
  private slapping: Limb | null = null;
  /** (Slice 06) A film's: what its head does, and the arm that lies over a ship (./acting.ts). */
  private act: Acting | null = null;
  /** Everything it is now has been made. */
  whole = false;
  /** Its head's frame, where it is drawn, its size as drawn. */
  readonly m: number[] = new Array<number>(16).fill(0);
  x = 0;
  y = 0;
  z = 0;
  scale = HEAD;
  shown = false;
  private readonly m1: number[] = new Array<number>(16).fill(0);
  private readonly m2: number[] = new Array<number>(16).fill(0);
  private readonly foot = { dir: 0, long: 0 };
  private readonly ways = new Float64Array(ROOTS);

  constructor(private readonly stage: LifeStage, private readonly out: Doings) {}

  // ── made, a few at a time ──

  private make(m: Made, look: number, mesh: () => MeshData): boolean {
    if (m.look === look) return true;
    if (this.budget <= 0) return m.h !== null;
    this.budget--;
    m.h?.release();
    m.h = this.stage.spawnMesh(mesh(), HIDDEN);
    m.look = look;
    m.on = false;
    return true;
  }
  /** Its meshes for what it is now, those of what shows first. */
  private prepare(k: KrakenNow): void {
    this.budget = this.act?.hurry ? MAKE * 4 : MAKE;
    const angry = k.angry !== null || (k.turning !== null && k.t - k.turning > 1);
    const hl: Look = { hurt: levelOf(k.head.taken, k.head.of), angry }, hk = hl.hurt + (angry ? 10 : 0);
    this.make(this.head[0]!, hk, () => headMesh(hl));
    for (let i = 0; i < this.sack.length; i++) this.make(this.sack[i]!, hk, () => sackMesh(i, hl));
    for (let i = 0; i < 2; i++) this.make(this.eyes[i]!, angry ? 1 : 0, () => eyeMesh(i === 0 ? -1 : 1, angry));
    for (let i = 0; i < 4; i++) this.make(this.lids[i]!, hk, () => lidMesh(i >= 2, hl));
    this.jaw ??= this.stage.spawnMesh(jawMesh(), HIDDEN);
    this.shade ??= this.stage.spawnMesh(shadeMesh(), HIDDEN);
    this.halo ??= this.stage.spawnMesh(collarMesh(0), HIDDEN);
    for (const fresh of [false, true]) for (const a of k.arms) {
      if (a.fresh !== fresh) continue;
      const v = this.limbs[a.i]!, hurt = levelOf(a.taken, k.armOf), look = hurt + (angry ? 10 : 0);
      const l: Look = { hurt, angry };
      // (From where it was struck outward, so the bruise is seen to spread.)
      for (let q = 0; q < P && this.budget > 0; q++) {
        const o = v.sore + (q % 2 ? 1 : -1) * Math.ceil(q / 2);
        if (o >= 0 && o < P) this.make(v.pieces[o]!, look, () => pieceMesh(a.i, o, l));
      }
      for (let o = v.sore > P / 2 ? 0 : P - 1; this.budget > 0 && o >= 0 && o < P; o += v.sore > P / 2 ? 1 : -1) this.make(v.pieces[o]!, look, () => pieceMesh(a.i, o, l));
    }
    for (let i = 0; i < ROOTS && this.budget > 0; i++) for (let o = 0; o < ROOT.pieces; o++) this.make(this.limbs[i]!.root[o]!, angry ? 10 : 0, () => rootMesh(i, o, { hurt: 0, angry }));
    this.whole = this.budget > 0;
  }

  /** A new kraken: everything whole, at rest. */
  private begin(k: KrakenNow): void {
    this.n = k.n;
    while (this.limbs.length < ROOTS) this.limbs.push(new Limb(this.limbs.length));
    for (const v of this.limbs) {
      for (const w of v.wounds.splice(0)) w.h.release();
      v.c.laid = false;
      v.at = P;
      v.phase = '';
      v.taken = 0;
      v.put = false;
      v.flat = v.held = 0;
      v.sore = 8;
      v.wet = 9;
      v.short = 1;
    }
    for (const w of this.faceWounds.splice(0)) w.h.release();
    this.headTaken = 0;
    this.headPhase = '';
    this.mc.laid = false;
    this.up.x = -3;
    this.up.v = this.lean.x = this.lean.v = this.roll.x = this.roll.v = 0;
    this.x = k.head.x;
    this.z = k.head.z;
    this.vx = this.vz = 0;
    this.slapping = null;
    for (let i = 0; i < ROOTS; i++) this.ways[i] = k.head.yaw + (i / ROOTS) * TAU;
  }

  hide(): void {
    if (this.hidden) return;
    this.hidden = true;
    this.shown = false;
    for (const h of this.all()) h.setMatrix(HIDDEN);
    for (const set of [this.head, this.sack, this.eyes, this.lids, ...this.limbs.map((v) => v.pieces), ...this.limbs.map((v) => v.root)]) for (const m of set) m.on = false;
    for (const v of this.limbs) v.shown = v.dark = false;
  }
  private *all(): Generator<InstanceHandle> {
    for (const set of [this.head, this.sack, this.eyes, this.lids, ...this.limbs.map((v) => v.pieces), ...this.limbs.map((v) => v.root)]) for (const m of set) if (m.h) yield m.h;
    for (const v of this.limbs) {
      for (const w of v.wounds) yield w.h;
      yield* v.raws;
      yield* v.strips;
      if (v.collar) yield v.collar;
      if (v.stump) yield v.stump;
    }
    for (const w of this.faceWounds) yield w.h;
    for (const h of [this.jaw, this.shade, this.halo]) if (h) yield h;
  }
  release(): void {
    this.shown = false;
    for (const h of [...this.all()]) h.release();
    this.limbs.length = 0;
    this.n = 0;
  }

  /** Draws it as its rules say it is now, `dt` on from the last. */
  step(k: KrakenNow, her: Readonly<{ x: number; z: number }>, t: number, dt: number, act: Acting | null = null): void {
    this.act = act;
    if (this.n !== k.n) this.begin(k);
    this.hidden = false;
    this.frame++;
    this.prepare(k);
    this.drawHead(k, k.head, her, t, dt);
    this.roots(k, t, dt);
    for (const a of k.arms) this.drawArm(this.limbs[a.i]!, a, k, t, dt);
    for (let i = k.arms.length; i < ROOTS; i++) this.stub(this.limbs[i]!);
  }

  // ── its arms ──

  private drawArm(v: Limb, a: Arm, k: KrakenNow, t: number, dt: number): void {
    const z = k.size, hurt = Math.min(1, a.taken / Math.max(1, k.armOf)), angry = k.angry !== null;
    v.clock += dt * (1 - 0.3 * hurt) * (angry ? 1.45 : 1);
    const c = v.clock, ph = a.i * 1.7 + k.n, p = a.pt, sign = signOf(k), len0 = v.len * z, r = v.r * z;
    const w = v.w;
    // Its foot, where the rules have it; under, the dark of it slides there (and while its head circles her, it trails after).
    const under = a.phase === 'under' || a.phase === 'wait' || a.phase === 'gone';
    let fx = a.x, fz = a.z;
    // (Its stump gone under, the dark of it draws back to its head.)
    const draws = (a.phase === 'beaten' && p > 1.9) || (a.phase === 'dive' && k.ending === 'won' && p > KRAKEN.dying * 0.62);
    // (Under, the dark of it runs to a point; it fills out to its foot as the arm comes up.)
    v.trails += ((k.turning !== null || draws || under ? 1 : 0) - v.trails) * Math.min(1, dt * 3.5);
    if (draws) [fx, fz] = [k.head.x, k.head.z];
    if (!draws && (k.turning !== null || (under && a.fresh))) {
      const g = v.way, o = (k.turning !== null ? 6.4 - 0.5 * Math.abs(((a.i * 3) % ROOTS) - 3.5) : 2.6) * z;
      fx = k.head.x + Math.sin(g) * o;
      fz = k.head.z + Math.cos(g) * o;
    }
    if (!v.put || (!under && !draws && a.phase !== 'dive')) [v.x, v.z, v.put] = [fx, fz, true];
    else {
      const swift = k.turning !== null ? 9 : 3.4;
      v.x = toward(v.x, fx, swift, dt);
      v.z = toward(v.z, fz, swift, dt);
    }
    // At rest: rooted leaning away, arched over toward her, its tip coiling and uncoiling; two waves run up it.
    w.t = c;
    w.lean = -0.34 + hurt * 0.2 + 0.13 * Math.sin(c * 0.55 + ph);
    w.bend = 0.95 + hurt * 0.3 + 0.32 * Math.sin(c * 0.43 + ph * 1.3);
    w.curl = 0.9 + 2.5 * Math.sin(c * 0.37 + ph * 0.8);
    w.sharp = 2.4;
    w.wave = 0.3;
    w.waves = 1.1;
    w.speed = 1.9;
    w.phase = ph;
    w.side = 0.55;
    w.sides = 0.8;
    w.sideSpeed = 1.25;
    w.sidePhase = ph * 0.7;
    w.across = 0.24 * Math.sin(c * 0.33 + ph);
    w.bow = 0;
    w.cap = 9;
    let pull: Pull = PULL.idle, yaw = a.yaw, lift = -0.35 - 0.3 * (0.5 + 0.5 * Math.sin(c * 0.5 + ph)) - 0.3 * hurt, len = len0, flat = 0, held = 0, shown = true;
    const tremble = 0.05 * Math.sin(t * 33 + ph);
    switch (a.phase) {
      case 'wait':
      case 'under':
      case 'gone':
        shown = false;
        break;
      case 'rise': {
        // Out of the water tip first, coiled tight, unfurling as it stands.
        const e = clamp01(p / KRAKEN.rise);
        this.bend(w, 0.02, 0.15, 4.6 * (1 - easeInOut(clamp01((e - 0.35) / 0.65))) + 0.6, 0.12, 2.6);
        lift -= (1 - easeOut(clamp01(e * 1.25))) * (len + 0.5);
        pull = PULL.rise;
        break;
      }
      case 'up':
        // Now and then it slaps the water beside itself (one at a time, never while a sign is drawn).
        if (!this.slapping && !k.attack && k.t > 6 && hash(a.i, Math.floor(t * 2)) > 0.985) {
          this.slapping = v;
          v.landed = false;
          v.foam = 0;
        }
        if (this.slapping === v) {
          const u = (v.foam += dt);
          if (k.attack || u > 1.7) this.slapping = null;
          else if (u < 0.5) this.bend(w, -0.6, 0.4, 2.8, 0.05, 2.4);
          else {
            this.bend(w, LIE.lean, LIE.bend, LIE.curl, 0.08, 3, LIE.cap);
            pull = u < 0.95 ? PULL.slam : PULL.limp;
            flat = 1;
          }
          yaw = a.yaw + (a.i % 2 ? -1.1 : 1.1);
        }
        break;
      case 'rear': {
        // Reared back and tall over its lane, coiled, shuddering harder as its time runs out.
        const e = clamp01(p / (KRAKEN.rear * sign));
        this.bend(w, -0.55 - 0.35 * easeInOut(e) + tremble * e, 0.25, 2.2 + 2.2 * e, 0.05, 2.2);
        lift += 0.6 * easeInOut(clamp01(e * 1.6));
        len *= 1 + 0.07 * e;
        pull = PULL.rear;
        break;
      }
      case 'slam':
        this.bend(w, LIE.lean, LIE.bend, LIE.curl, 0, 3, LIE.cap);
        yaw = this.lies(a, z);
        flat = easeIn(clamp01(p / KRAKEN.slam));
        len *= 1.07;
        pull = PULL.slam;
        break;
      case 'lie':
        // Spent: it lies along the water, its tip feeling about.
        this.bend(w, LIE.lean, LIE.bend, LIE.curl + 0.5 * Math.sin(c * 2.6), 0.05, 3, LIE.cap);
        w.side = 0.16;
        yaw = this.lies(a, z);
        flat = 1;
        len *= 1.05;
        pull = p < 0.25 ? PULL.slam : PULL.limp;
        break;
      case 'lift': {
        const e = clamp01(p / KRAKEN.lift);
        yaw = a.aim ? a.yaw + wrapA(this.lies(a, z) - a.yaw) * (1 - easeInOut(e)) : a.yaw;
        if (e < 0.35) this.bend(w, 0.5, 1.9, 0.6, 0.12, 3, 1.75);
        flat = 1 - clamp01(e * 2.2);
        break;
      }
      case 'coil': {
        // Drawn back low over the water to where its sweep begins, wound like a spring.
        const sw = a.sweep, e = clamp01(p / (KRAKEN.coil * sign)), from = sw?.from ?? a.yaw, turn = Math.sign((sw?.to ?? 0) - (sw?.from ?? 0)) || 1;
        this.bend(w, 0.75 + tremble * e, 0.95, 1.6 + 1.6 * e, 0.04, 2, 1.42);
        w.bow = -turn * (0.5 + 0.9 * e);
        yaw = a.yaw + wrapA(from - turn * 0.25 * e - a.yaw) * easeInOut(clamp01(e * 1.8));
        lift += 0.45;
        flat = 0.8 * clamp01(e * 2);
        pull = PULL.rear;
        break;
      }
      case 'sweep': {
        const sw = a.sweep;
        this.bend(w, 1.12, 1.2, -0.2, 0.02, 3, 1.55);
        yaw = sw ? sw.at + 0.35 * Math.sign(sw.to - sw.from) * (1 - clamp01(p / KRAKEN.sweep)) : a.yaw;
        lift += 0.5;
        flat = 1;
        len *= 1.03;
        pull = PULL.sweep;
        if (Math.floor((p - dt) * 14) !== Math.floor(p * 14)) {
          const j = (9 + (Math.floor(p * 14) % 3) * 4) * 3;
          this.out.splash(v.c.p[j]!, v.c.p[j + 2]!, 0.6);
        }
        break;
      }
      case 'reach': {
        // Tall, leaning out over her, its tip opening like a hand.
        const e = clamp01(p / (KRAKEN.reachOut * sign));
        footOf(a, this.foot, z);
        this.bend(w, -0.3 + 0.75 * easeInOut(e) + tremble * e, 0.7, 1.2 - 3.2 * easeInOut(e), 0.1, 2);
        yaw = this.foot.dir;
        lift += 0.5 * e;
        len *= 1.04;
        pull = PULL.rear;
        break;
      }
      case 'lash':
      case 'hold': {
        const hd = a.holds, at = a.aim ?? a;
        const [long, beam] = drawnHullOf((hd?.craft.kind ?? 'first') as Parameters<typeof drawnHullOf>[0]);
        const heading = hd?.heading ?? (Math.atan2(-(at.x - a.x), -(at.z - a.z)) * 180) / Math.PI + 90;
        const sq = hd ? Math.max(0, 1 - Math.abs(hd.next - k.t - 0.15) / 0.5) : 0;
        wrap(v.wrapped, a.x, a.z, SEA_Y, at.x, at.z, heading, long, beam, len * 1.05, sq, c);
        held = a.phase === 'hold' ? 1 : 0;
        yaw = Math.atan2(at.x - a.x, at.z - a.z);
        pull = PULL.hold;
        if (a.phase === 'lash') {
          // Whipped out over her.
          this.bend(w, 0.9, 1.0, 0.8, 0, 2, 1.7);
          pull = PULL.slam;
        }
        break;
      }
      case 'dive': {
        if (k.ending === 'won') {
          // Dying: flung straight up, then it falls along the water, limp, and slips under.
          const e = clamp01((p - a.i * 0.12) / (KRAKEN.dying * (k.speared ? KRAKEN.spear.end : 1) - 0.8));
          if (e < 0.3) {
            this.bend(w, -0.1 + 0.18 * Math.sin(t * 13 + ph), 0.2, -0.8, 0.5, 2);
            lift += 0.7 * easeOut(e / 0.3);
            pull = PULL.rear;
          } else {
            this.bend(w, 0.9, 2.4, -0.5, 0.06, 3, 1.6);
            // (Away from her, never across her deck.)
            yaw = a.yaw + (a.i % 2 ? 2.4 : -2.4) * easeInOut(clamp01((e - 0.3) / 0.12));
            flat = 1 - clamp01((e - 0.62) / 0.12);
            pull = PULL.die;
            lift -= easeIn(clamp01((e - 0.58) / 0.42)) * 2.6 * z;
          }
        } else {
          const e = easeIn(clamp01(p / KRAKEN.dive));
          this.bend(w, 0.1, 0.4, 3.4, 0.1, 2.2);
          lift -= e * (len + 0.6);
        }
        break;
      }
      case 'beaten': {
        // The stump lashes about and draws back under.
        const e = clamp01(p / (KRAKEN.beaten * 0.72));
        this.bend(w, -0.2 + 0.5 * Math.sin(p * 9) * (1 - e), 0.7, 2.4, 0.2, 1.6);
        lift -= easeIn(e) * (len * 0.45 + 1);
        pull = PULL.sweep;
        break;
      }
    }
    // (A film's last arm comes up whole, whichever of them was cut.)
    if (this.act?.arm === a.i && a.phase === 'rise') v.at = P;
    if (a.phase !== v.phase) this.turned(v, a, k);
    v.flat = flat;
    v.held = toward(v.held, held, held ? 16 : 5, dt);
    v.yaw = yaw;
    if (!shown) {
      if (v.shown) {
        v.shown = false;
        for (const m of v.pieces) m.at(null);
        for (const q of v.wounds) q.h.setMatrix(HIDDEN);
        for (const h of v.raws) h.setMatrix(HIDDEN);
        v.collar?.setMatrix(HIDDEN);
      }
      this.link(v, a.phase !== 'gone', (a.phase === 'gone' ? 0 : a.fresh && k.turning === null ? 0.4 : 1) * clamp01(bornOf(k) * 2 - 1), z, t);
      return;
    }
    writhe(v.pose, a.x, SEA_Y + lift, a.z, yaw, len, w);
    // (What of it is still under the water comes straight up.)
    if (!v.shown) settle(v.c, v.pose, len);
    v.shown = true;
    follow(v.c, v.pose, len, pull, dt);
    if (v.held > 0.01) pin(v.c, v.wrapped, easeInOut(v.held));
    if (this.act?.arm === a.i) {
      this.act.lay(v.wrapped, len);
      pin(v.c, v.wrapped, this.act.hold ?? 1);
    }
    if (flat > 0) onWater(v.c, SEA_Y, r, 3, flat);
    // The shock of a ball, a wave along it.
    if (a.taken > v.taken) this.struck(v, a, k);
    v.taken = a.taken;
    if (a.phase === 'beaten') {
      if (v.at === P) {
        v.at = 13 + Math.floor(hash(a.i, k.n) * 5);
        const j = CUTS[v.at]! * N;
        cutOff(v.cut, v.c, Math.floor(j), 3.2);
        this.out.spray(v.c.p[Math.floor(j) * 3]!, v.c.p[Math.floor(j) * 3 + 1]!, v.c.p[Math.floor(j) * 3 + 2]!, 14);
        this.out.ink(v.x, v.z, 1.6, 3.4, 0.9);
        while (v.raws.length < 2) v.raws.push(this.stage.spawnMesh(rawMesh(a.i), HIDDEN));
      }
      const s = clamp01((p - 1.7) / (KRAKEN.beaten - 1.8));
      fall(v.cut, len, SEA_Y, -0.18 * z + easeIn(s) * 2, 1 - clamp01(p / 2.6), t, dt);
      if (p >= 0.62 && p - dt < 0.62) {
        const j = N * 3 - 9;
        this.out.splash(v.cut.p[j]!, v.cut.p[j + 2]!, 1.2);
        this.out.splash(v.cut.p[v.cut.from * 3 + 3]!, v.cut.p[v.cut.from * 3 + 5]!, 1);
        this.out.ring(v.cut.p[j]!, v.cut.p[j + 2]!, 0.8, 3.2, 2.2);
      }
    }
    this.lay(v, a, k, r);
    // ── the water ──
    v.wet += dt;
    if (v.wet < 1.6 && (v.drip -= dt) <= 0) {
      v.drip = 0.05 + v.wet * 0.09;
      const j = (3 + Math.floor(hash(t * 7, a.i) * (N - 5))) * 3;
      if (v.c.p[j + 1]! > SEA_Y + 0.7) this.out.drip(v.c.p[j]!, v.c.p[j + 1]! - r * 0.5, v.c.p[j + 2]!);
    }
    if (this.slapping !== v && (v.foam += dt) > 1.5) {
      v.foam = hash(a.i, t) * 0.5;
      this.out.ring(a.x, a.z, 0.75 * z, 2.2, 1.9);
    }
    // It lands with its weight: the sea leaps all along it, once.
    if ((a.phase === 'slam' || a.phase === 'lie' || this.slapping === v) && !v.landed && v.c.p[N * 3 - 14]! < SEA_Y + 0.75 && (a.phase !== 'up' || v.foam > 0.5)) {
      v.landed = true;
      const big = a.phase !== 'up' ? 1 : 0.6;
      for (const j of [5, 9, 13, 17]) this.out.splash(v.c.p[j * 3]!, v.c.p[j * 3 + 2]!, (1.35 - j * 0.03) * big);
      this.out.ring(v.c.p[8 * 3]!, v.c.p[8 * 3 + 2]!, 1.1, 3.6 * big, 2.2);
      this.out.ring(v.c.p[15 * 3]!, v.c.p[15 * 3 + 2]!, 0.8, 3 * big, 2);
      this.out.blow(v.c.p[10 * 3]!, v.c.p[10 * 3 + 2]!);
    }
    this.link(v, true, 1, z, t);
  }

  private bend(w: Writhe, lean: number, bend: number, curl: number, wave: number, sharp: number, cap = 9): void {
    w.lean = lean;
    w.bend = bend;
    w.curl = curl;
    w.wave = wave;
    w.side = wave;
    w.across = 0;
    w.sharp = sharp;
    w.cap = cap;
  }
  /** The way it lies when it has come down. */
  private lies(a: Arm, z: number): number {
    footOf(a, this.foot, z);
    return this.foot.dir;
  }

  /** It has just begun something else. */
  private turned(v: Limb, a: Arm, k: KrakenNow): void {
    const z = k.size;
    if (a.phase === 'rise') {
      this.out.splash(a.x, a.z, 1.4);
      this.out.ring(a.x, a.z, 0.9 * z, 3.4, 2.4);
      v.wet = 0;
    }
    if (a.phase === 'dive' && v.phase !== '') {
      this.out.splash(a.x, a.z, 1.0);
      this.out.ring(a.x, a.z, 0.8 * z, 3, 2.2);
    }
    if (a.phase === 'lift') v.wet = 0;
    if (a.phase === 'rear' || a.phase === 'slam') v.landed = false;
    if (this.slapping === v) this.slapping = null;
    v.phase = a.phase;
  }

  /** A ball struck it: knocked away, the shock running along it, a wound there, its bruise spreading. */
  private struck(v: Limb, a: Arm, k: KrakenNow): void {
    const j = 4 + Math.floor(hash(a.taken, a.i) * 9), at = Math.min(v.at - 1, CUTS.findIndex((u) => u * N >= j)), o = j * 3;
    const dx = Math.sin(a.yaw), dz = Math.cos(a.yaw), f = 9 / Math.sqrt(k.size);
    knock(v.c, j, -dx * f, 1.5, -dz * f);
    this.out.spray(v.c.p[o]!, v.c.p[o + 1]!, v.c.p[o + 2]!, 9);
    this.out.ink(a.x, a.z, 1.1, 2.2, 0.6);
    v.sore = Math.max(0, at);
    const every = Math.max(1, Math.ceil(k.armOf / WOUNDS));
    if (v.wounds.length < WOUNDS && a.taken % every === 0 && at > 0) v.wounds.push({ h: this.stage.spawnMesh(woundMesh(v.wounds.length % 3), HIDDEN), piece: at, ang: (hash(at, a.taken) - 0.5) * 1.9, size: 1.05 });
  }

  /** Its skin laid along its chain (and along what was cut off it). */
  private lay(v: Limb, a: Arm, k: KrakenNow, r: number): void {
    const s = this.skin, n = N;
    for (let part = 0; part < (v.at < P ? 2 : 1); part++) {
      const loosed = part === 1, from = loosed ? v.at : 0, to = loosed ? P : v.at, p = loosed ? v.cut.p : v.c.p, j0 = loosed ? v.cut.from : 0;
      for (let i = from; i <= to; i++) along(p, n, CUTS[i]! * n, s.q, i * 3, j0);
      // (Its underside is toward what it reaches for, at its foot; from there it turns with the arm.)
      if (!loosed) s.face(Math.sin(v.yaw), 0.0001, Math.cos(v.yaw));
      for (let i = from; i < to; i++) {
        const m = v.pieces[i]!, o = i * 3, rr = r * girth(CUTS[i]!);
        const f = s.piece(i, rr);
        const wet = s.q[o + 1]! < SEA_Y - rr - 0.05 && s.q[o + 4]! < SEA_Y - rr - 0.05;
        m.at(wet ? null : f);
        for (const w of v.wounds) if (w.piece === i) w.h.setMatrix(wet ? HIDDEN : woundFrame(this.m2, f, w, rr));
        if (loosed && i === from) v.raws[1]?.setMatrix(capFrame(this.m1, f, rr, -1));
        if (!loosed && v.at < P && i === to - 1) v.raws[0]?.setMatrix(wet ? HIDDEN : capFrame(this.m1, f, r * girth(CUTS[to]!), 1));
      }
    }
    // Foam where it comes out of the water.
    v.collar ??= this.stage.spawnMesh(collarMesh(a.i % 3), HIDDEN);
    let i = 0;
    while (i < N && v.c.p[i * 3 + 4]! < SEA_Y) i++;
    if (i >= N) v.collar.setMatrix(HIDDEN);
    else {
      const y0 = v.c.p[i * 3 + 1]!, y1 = v.c.p[i * 3 + 4]!, u = y1 > y0 ? clamp01((SEA_Y - y0) / (y1 - y0)) : 0, x = v.c.p[i * 3]! + (v.c.p[i * 3 + 3]! - v.c.p[i * 3]!) * u, zz = v.c.p[i * 3 + 2]! + (v.c.p[i * 3 + 5]! - v.c.p[i * 3 + 2]!) * u;
      const q = r * girth((i + u) / N) * (1.04 + 0.06 * Math.sin(v.clock * 2.4));
      v.collar.setMatrix(place(x, SEA_Y + 0.03, zz, v.clock * 0.13, q, 1, q, this.m1));
    }
  }

  // ── its roots, and the dark of it ──

  /** Its roots round its head: each arm's toward its foot, the rest between, none on another. */
  private roots(k: KrakenNow, t: number, dt: number): void {
    const { ways } = this, h = k.head;
    for (let i = 0; i < ROOTS; i++) {
      const v = this.limbs[i]!, a = k.arms[i];
      // (An arm still kept under, and the ones that are not its arms, keep their own places round it.)
      const own = h.yaw + ((i * 5) % ROOTS) * (TAU / ROOTS) + 0.3;
      const want = a && !a.fresh && v.put && k.turning === null && a.phase !== 'wait' && a.phase !== 'gone' ? Math.atan2(v.x - h.x, v.z - h.z) : own;
      // (Circling her, it swims: every arm streams out behind it.)
      const goes = Math.hypot(this.vx, this.vz) > 1;
      if (k.turning !== null && goes) {
        const back = Math.atan2(-this.vx, -this.vz) + (((i * 3) % ROOTS) - 3.5) * 0.17;
        ways[i] = v.way = v.way + wrapA(back - v.way) * (1 - Math.exp(-6 * dt));
        continue;
      }
      ways[i] = v.way + wrapA(want - v.way) * (1 - Math.exp(-2.6 * dt));
    }
    for (let q = 0; q < 6 && k.turning === null; q++)
      for (let i = 0; i < ROOTS; i++) for (let j = i + 1; j < ROOTS; j++) {
        const d = wrapA(ways[j]! - ways[i]!), gap = 0.62 - Math.abs(d);
        if (gap <= 0) continue;
        const s = d >= 0 ? 1 : -1;
        ways[i] = ways[i]! - s * gap * 0.35;
        ways[j] = ways[j]! + s * gap * 0.35;
      }
    if (k.turning === null) for (let i = 0; i < ROOTS; i++) {
      const d = wrapA(ways[i]! - h.yaw), face = FACE * (1 - 0.3 * clamp01((this.y - SEA_Y) / (2.2 * k.size)));
      if (Math.abs(d) < face) ways[i] = h.yaw + (d >= 0 ? face : -face);
    }
    const z = k.size, s = this.skin, n = ROOT.pieces, hip = HIP.r * HEAD * z, dead = !this.shown;
    for (let i = 0; i < ROOTS; i++) {
      const v = this.limbs[i]!;
      v.way = wrapA(ways[i]!);
      const fx = Math.sin(v.way), fz = Math.cos(v.way), ph = i * 1.9, hy = this.y - SEA_Y;
      if (dead) {
        for (const m of v.root) m.at(null);
        v.stump?.setMatrix(HIDDEN);
        continue;
      }
      const gone = k.arms[i] && (k.arms[i]!.phase === 'gone' || (k.arms[i]!.phase === 'beaten' && k.arms[i]!.pt > 1));
      // (Reared up, they hang from it and flare out over the sea.)
      const reach = ROOT.len * z, short = (v.short = toward(v.short, gone ? 0.36 + 0.22 * hash(i, k.n) : 1, 3, dt)), high = clamp01(hy / (2.4 * z));
      for (let q = 0; q <= n; q++) {
        const u = (q / n) * short, l = (u ** (1 + 0.55 * high) - 0.16 * (1 - u) ** 2) * reach * (1 + 0.3 * high), o = q * 3;
        const side = 0.34 * z * u * Math.sin(t * 1.25 - u * 2.6 + ph), wave = 0.2 * z * Math.sin(t * 1.7 - u * 3.4 + ph) * u;
        s.q[o] = this.x + fx * (hip + l) + fz * side;
        s.q[o + 1] = SEA_Y + HIP.y * HEAD * z + hy * (1 - u) ** (1.6 + 0.3 * high) + z * (0.42 * Math.sin(Math.min(1, u * 1.7) * Math.PI * 0.62) - 2.5 * u * u) + wave;
        s.q[o + 2] = this.z + fz * (hip + l) - fx * side;
      }
      s.face(-fx * 0.2, -1, -fz * 0.2);
      for (let q = 0; q < n; q++) {
        const r = ROOT.r * z * rootGirth((q / n) * short), f = s.piece(q, r);
        v.root[q]!.at(s.q[q * 3 + 1]! < SEA_Y - r - 0.05 && s.q[q * 3 + 4]! < SEA_Y - r - 0.05 ? null : f);
        if (gone && q === n - 1) (v.stump ??= this.stage.spawnMesh(rawMesh(i), HIDDEN)).setMatrix(capFrame(this.m1, f, r * 0.99, 1));
      }
      if (!gone) v.stump?.setMatrix(HIDDEN);
    }
  }

  /** The dark of an arm under the water, from its root's end to its foot. */
  private link(v: Limb, on: boolean, much: number, z: number, t: number): void {
    // (It wavers slowly: each is laid again every other frame.)
    if (v.dark && on && (this.frame + v.i) % 2 === 1) return;
    while (v.strips.length < STRIPS * 4) v.strips.push(this.stage.spawnMesh(underMesh(v.strips.length % 2 === 0), HIDDEN));
    const s = (HIP.r * HEAD + ROOT.len * 0.42) * z, x0 = this.x + Math.sin(v.way) * s, z0 = this.z + Math.cos(v.way) * s;
    const dx = v.x - x0, dz = v.z - z0, d = Math.hypot(dx, dz);
    if (!on || d < 0.6 * z) {
      if (v.dark) for (const h of v.strips) h.setMatrix(HIDDEN);
      v.dark = false;
      return;
    }
    v.dark = true;
    // (A slow bend: it leaves its head the way its root goes, and wavers.)
    const cx = x0 + Math.sin(v.way) * d * 0.42, cz = z0 + Math.cos(v.way) * d * 0.42, q = this.q;
    for (let i = 0; i <= STRIPS; i++) {
      const u = i / STRIPS, a = (1 - u) * (1 - u), b = 2 * u * (1 - u), c = u * u;
      const sway = 0.34 * z * Math.sin(u * Math.PI) * Math.sin(t * 1.1 + v.i * 1.9 - u * 3);
      q[i * 2] = a * x0 + b * cx + c * v.x + (dz / d) * sway;
      q[i * 2 + 1] = a * z0 + b * cz + c * v.z - (dx / d) * sway;
    }
    let n = 0;
    // (Look 09) Whole along its middle and gone at its rim: it was two plain ribbons, one in the other, with ruled sides.
    for (const side of [1, -1]) {
      let ax = 0, az = 0, mx = 0, mz = 0;
      for (let i = 0; i <= STRIPS; i++) {
        const j = Math.max(0, i - 1) * 2, l = Math.min(STRIPS, i + 1) * 2, ex = q[l]! - q[j]!, ez = q[l + 1]! - q[j + 1]!, e = Math.hypot(ex, ez) || 1e-4;
        const w = side * v.r * z * (1.35 - 0.05 * v.trails - (0.35 + 0.87 * v.trails) * (i / STRIPS)) * 1.5 * (i === 0 ? 0.8 : 1);
        const cx1 = q[i * 2]!, cz1 = q[i * 2 + 1]!, dx1 = cx1 - (ez / e) * w, dz1 = cz1 + (ex / e) * w;
        if (i > 0) {
          // (Its two corners that are alike change places on the far side, or it would lie face down.)
          if (side > 0) this.corner(v.strips[n++]!, ax, az, mx, mz, dx1, dz1, 0.55 * much, v.i * 0.0008);
          else this.corner(v.strips[n++]!, dx1, dz1, mx, mz, ax, az, 0.55 * much, v.i * 0.0008);
          if (side > 0) this.corner(v.strips[n++]!, cx1, cz1, dx1, dz1, mx, mz, 0.55 * much, v.i * 0.0008);
          else this.corner(v.strips[n++]!, mx, mz, dx1, dz1, cx1, cz1, 0.55 * much, v.i * 0.0008);
        }
        [ax, az, mx, mz] = [dx1, dz1, cx1, cz1];
      }
    }
  }
  private readonly q = new Float64Array((STRIPS + 1) * 2);
  /** One corner of a ribbon on the water: a, b, c. */
  private corner(h: InstanceHandle, ax: number, az: number, bx: number, bz: number, cx: number, cz: number, much: number, lift: number): void {
    const m = this.m1;
    m.fill(0);
    m[0] = bx - ax;
    m[2] = bz - az;
    m[5] = m[15] = 1;
    m[8] = cx - ax;
    m[10] = cz - az;
    m[12] = ax;
    m[13] = SEA_Y + 0.016 + lift;
    m[14] = az;
    h.setMatrix(m);
    h.setParams(much);
  }
  /** One of its eight that is no arm of this fight: its root only. */
  private stub(v: Limb): void {
    v.put = false;
    if (v.dark) for (const h of v.strips) h.setMatrix(HIDDEN);
    v.dark = false;
  }

  // ── its head ──

  private drawHead(k: KrakenNow, h: Head, her: Readonly<{ x: number; z: number }>, t: number, dt: number): void {
    const z = k.size, size = HEAD * z, p = h.pt, sign = signOf(k), angry = k.angry !== null;
    // Where it means to be: up out of the water, leaning back (− forward), its beak open, its mantle swelled, its lids.
    let up = 0.05, lean = 0.02, roll = 0.06 * Math.sin(t * 0.6 + k.n), open = 0.12, swell = 0, lid = angry ? 0.6 : 0.72, rate = 7, damp = 0.55, shown = true, shade = 0.5;
    const pace = h.phase === 'after' ? 5.2 : angry ? 2.6 : 1.6, breath = Math.sin(t * pace + k.n);
    switch (h.phase) {
      case 'lurk':
        this.lurchIn -= dt;
        if (this.lurch < 0 && this.lurchIn <= 0) this.lurch = 0;
        if (this.lurch >= 0) {
          // Now and then it heaves itself at her a little, and settles.
          this.lurch += dt;
          const u = this.lurch / 1.1;
          up = u < 0.45 ? 0.7 : 0.05;
          lean = u < 0.45 ? 0.3 : -0.25;
          open = u < 0.6 ? 0.8 : 0.2;
          if (u >= 1) {
            this.lurch = -1;
            this.lurchIn = 4 + hash(k.n, Math.floor(t)) * 5;
          }
        }
        break;
      case 'surface':
        up = 0.35;
        open = 0.3;
        lean = 0.12;
        rate = 6;
        break;
      case 'burst': {
        // Up out of the sea all at once, roaring over her, then down among its arms.
        const e = p / KRAKEN.burst;
        up = e < 0.72 ? 2.25 : 0.4;
        lean = e < 0.72 ? 0.5 + 0.05 * Math.sin(t * 31) : -0.1;
        roll = 0.16 * Math.sin(t * 5);
        open = e < 0.75 ? 1.15 + 0.1 * Math.sin(t * 26) : 0.3;
        swell = e < 0.7 ? 0.14 : 0;
        lid = e < 0.75 ? 1 : 0.55;
        rate = e < 0.72 ? 9 : 6;
        damp = 0.42;
        break;
      }
      case 'dive':
        up = -3.6;
        lean = -0.3;
        rate = 4.2;
        damp = 0.9;
        shown = p < 1.4;
        break;
      case 'under':
      case 'gone':
        up = -3.6;
        shown = false;
        shade = h.phase === 'gone' ? 0 : 0.95;
        break;
      case 'duck': {
        const back = p < 0.32;
        up = back ? 0.4 : -3.6;
        lean = back ? 0.62 : -0.1;
        open = back ? 1 : 0.2;
        lid = back ? 0.05 : 0.3;
        rate = back ? 13 : 5;
        damp = back ? 0.6 : 0.9;
        shown = p < 1.5;
        break;
      }
      case 'spit': {
        // Rearing back, swelling with it; then thrown forward.
        const e = clamp01(p / KRAKEN.spit);
        up = 0.3 + 1.3 * easeOut(e);
        lean = 0.55 * easeInOut(e);
        swell = 0.26 * easeIn(e);
        open = 0.15 + 0.4 * e;
        lid = 0.5;
        break;
      }
      case 'gather': {
        const e = clamp01(p / (KRAKEN.gather * sign));
        up = -0.5 - 0.15 * e;
        lean = -0.2 + 0.03 * Math.sin(t * 34) * e;
        open = 0.2 + 0.4 * e;
        lid = 0.32;
        swell = 0.08 * e;
        break;
      }
      case 'lunge':
        up = 0.75;
        lean = 0.16;
        open = 1.25;
        lid = 0.9;
        swell = -0.12;
        rate = 16;
        damp = 0.7;
        break;
      case 'after':
        if (h.sated) {
          open = 0.3 + 0.35 * Math.max(0, Math.sin(t * 9));
          lid = 0.5;
        } else {
          // Spent: heaving for breath, its beak hanging, its eyes heavy.
          up = 0.28 + 0.16 * breath;
          lean = 0.14 + 0.05 * breath;
          roll = 0.17 * Math.sin(t * 1.9);
          open = 0.62 + 0.18 * breath;
          lid = 0.36;
        }
        break;
      case 'rise':
      case 'up':
        up = 1.75 + 0.14 * breath;
        lean = 0.24;
        open = 0.45 + 0.35 * Math.max(0, Math.sin(t * 2.1));
        rate = h.phase === 'rise' ? 4 : 6;
        lid = 0.62;
        break;
      case 'sink': {
        const e = p / (KRAKEN.headSink * (k.speared ? KRAKEN.spear.end : 1));
        if (e < 0.3) {
          // It throws itself up with a last roar …
          up = 2.1;
          lean = 0.7;
          roll = 0.3 * Math.sin(t * 9);
          open = 1.3;
          lid = 1.05;
          swell = 0.16;
          rate = 8;
          damp = 0.4;
        } else {
          // … hangs, topples to its side, its eyes closing, and goes down.
          up = e < 0.36 ? 1.3 : e < 0.55 ? 0.1 : 0.1 - 4.8 * easeIn(clamp01((e - 0.55) / 0.45));
          lean = 0.35;
          roll = (k.n % 2 ? 1 : -1) * 0.85 * easeInOut(clamp01((e - 0.34) / 0.4));
          open = 0.5 * (1 - e);
          lid = 0.55 - 0.9 * clamp01((e - 0.35) / 0.3);
          swell = -0.16;
          rate = 4;
          damp = 0.8;
        }
        shade = 0.5 * (1 - clamp01((e - 0.8) / 0.2));
        break;
      }
      case 'away':
        up = -0.3;
        lean = -0.15;
        lid = 0.4;
        break;
    }
    const act = this.act?.head;
    if (act) {
      ({ up, lean, roll, open, swell, lid, rate, damp, shade } = act);
      shown = true;
    }
    const y = this.up.to(up, rate, damp, dt) * z + 0.09 * z * Math.sin(t * 1.25 + k.n);
    this.lean.to(lean, rate, damp, dt);
    this.roll.to(roll, 5, 0.6, dt);
    this.open.to(open, 14, 0.7, dt);
    this.swell.to(swell, 9, 0.5, dt);
    // A ball on it: thrown back, its eyes screwed shut.
    if (h.taken > this.headTaken) {
      const ball = k.t - h.hitAt < 0.2;
      if (ball) {
        this.lean.v += 4.5;
        this.roll.v += (hash(h.taken, k.n) - 0.5) * 7;
        const c = this.mc;
        for (let i = 0; i < c.n; i++) {
          c.w[i * 3] = c.w[i * 3]! - Math.sin(h.yaw) * 4 * (0.4 + i / c.n);
          c.w[i * 3 + 2] = c.w[i * 3 + 2]! - Math.cos(h.yaw) * 4 * (0.4 + i / c.n);
        }
        if (this.shown) {
          this.out.spray(this.x + Math.sin(h.yaw) * size, this.y + 1.1 * size, this.z + Math.cos(h.yaw) * size, 12);
          this.scar(h, k);
        }
        this.blinkIn = 0;
      }
    }
    this.headTaken = h.taken;
    // (Its place is its rules'; how fast it goes is felt by its mantle.)
    const nvx = dt > 0 ? (h.x - this.lx) / dt : 0, nvz = dt > 0 ? (h.z - this.lz) / dt : 0;
    [this.lx, this.lz] = [h.x, h.z];
    const jump = Math.hypot(nvx, nvz) > 40;
    const ax = jump ? 0 : nvx - this.vx, az = jump ? 0 : nvz - this.vz;
    if (!jump) [this.vx, this.vz] = [nvx, nvz];
    [this.x, this.y, this.z, this.scale] = [h.x, SEA_Y + y, h.z, size];
    shown = shown && y > -2.9 * z;
    if (h.phase !== this.headPhase) this.headTurned(k, h);
    // The dark of its body under the water (come up in her sight, it grows from nothing).
    shade *= bornOf(k);
    if (shade > 0.01) {
      const deep = clamp01(-y / (2.6 * z)), swims = k.turning !== null && Math.hypot(this.vx, this.vz) > 1, r = (3.15 - 0.55 * (swims ? 1 : 0) * deep) * z * (0.2 + 0.8 * bornOf(k));
      this.shade!.setMatrix(place(h.x, SEA_Y + 0.006, h.z, swims ? Math.atan2(-this.vx, -this.vz) : h.yaw, r, 1, r * (swims ? 1.25 : 1), this.m1));
      this.shade!.setParams(1 - (1 - Math.min(0.92, shade)) ** 0.2);
    } else this.shade!.setMatrix(HIDDEN);
    if (!shown) {
      if (this.shown) {
        for (const set of [this.head, this.sack, this.eyes, this.lids]) for (const m of set) m.at(null);
        for (const w of this.faceWounds) w.h.setMatrix(HIDDEN);
        this.jaw!.setMatrix(HIDDEN);
        this.halo!.setMatrix(HIDDEN);
        this.mc.laid = false;
      }
      this.shown = false;
      return;
    }
    this.shown = true;
    const m = fly(h.x, SEA_Y + y, h.z, h.yaw, this.lean.x, this.roll.x, size, this.m);
    this.head[0]!.at(m);
    this.drawSack(k, t, dt, ax, az, breath);
    this.jaw!.setMatrix(mulInto(this.m2, m, fly(0, JAW.y, JAW.z, 0, -Math.max(0, this.open.x) * 0.34, 0, 1, this.m1)));
    // Foam round it at the water.
    const wide = 1.2 * size * (1 + 0.02 * Math.sin(t * 2)) * Math.max(0.55, 1 - Math.max(0, y) * 0.09);
    if (y < -1.2 * size) this.halo!.setMatrix(HIDDEN);
    else this.halo!.setMatrix(place(h.x, SEA_Y + 0.028, h.z, h.yaw + 0.1 * Math.sin(t * 0.5), wide, 1, wide * 0.86, this.m1));
    this.drawEyes(k, h, her, lid, t, dt);
    for (const w of this.faceWounds) w.h.setMatrix(mulInto(this.m2, m, w.local));
    // The swell it pushes out before it.
    if ((this.foam += dt) > (h.phase === 'lunge' ? 0.07 : 1.6)) {
      this.foam = 0;
      this.out.ring(h.x, h.z, 1.9 * z, 2.4, 2.4);
      if (h.phase === 'lunge') for (const s of [-1, 1]) this.out.splash(h.x + Math.sin(h.yaw + s * 0.7) * 2.2 * z, h.z + Math.cos(h.yaw + s * 0.7) * 2.2 * z, 1.1);
    }
  }

  /** Its mantle: a chain on its head, leaning back and curling over at its crown, breathing in a slow wave. */
  private drawSack(k: KrakenNow, t: number, dt: number, ax: number, az: number, breath: number): void {
    const { m, mp, mc, msk } = this, n = MANTLE.slices, seg = MANTLE.len / n;
    let y = MANTLE.y, z = MANTLE.z, x = 0;
    for (let i = 0; i <= n; i++) {
      const j = i * 3;
      mp[j] = m[0]! * x + m[4]! * y + m[8]! * z + m[12]!;
      mp[j + 1] = m[1]! * x + m[5]! * y + m[9]! * z + m[13]!;
      mp[j + 2] = m[2]! * x + m[6]! * y + m[10]! * z + m[14]!;
      const u = i / n, th = MANTLE.lean + 0.1 * breath * u + 0.34 * u * u, side = 0.12 * u * Math.sin(t * 0.8 + k.n);
      y += Math.cos(th) * seg;
      z -= Math.sin(th) * seg;
      x += side * seg;
    }
    // (What its head does, its sack is late for.)
    if (mc.laid) for (let i = 0; i < n; i++) {
      const u = (i + 1) / n;
      mc.w[i * 3] = mc.w[i * 3]! - ax * 0.3 * u;
      mc.w[i * 3 + 2] = mc.w[i * 3 + 2]! - az * 0.3 * u;
      mc.w[i * 3 + 1] = mc.w[i * 3 + 1]! - this.up.v * dt * 1.6 * u;
    }
    follow(mc, mp, MANTLE.len * this.scale, { root: 15, tip: 6.5, damp: 0.34 }, dt);
    msk.q.set(mc.p);
    msk.face(m[8]!, m[9]!, m[10]!);
    for (let i = 0; i < n; i++) {
      const u = i / n, b = 1 + (0.035 + (k.head.phase === 'after' ? 0.03 : 0)) * Math.sin(t * (k.head.phase === 'after' ? 5.2 : 1.6) - i * 0.3) + this.swell.x * Math.sin(Math.min(1, u * 1.15) * Math.PI);
      this.sack[i]!.at(msk.piece(i, sackR(i) * this.scale * b));
    }
  }

  private drawEyes(k: KrakenNow, h: Head, her: Readonly<{ x: number; z: number }>, lid: number, t: number, dt: number): void {
    const m = this.m;
    // Where she lies, from its head: how far round, how far down (a little over her, where she who looks is).
    const dx = her.x - h.x, dz = her.z - h.z, off = wrapA(Math.atan2(dx, dz) - h.yaw);
    const down = Math.atan2(2.6 - this.y - EYES.y * this.scale, Math.hypot(dx, dz) || 1) - this.lean.x;
    const act = this.act?.head, dying = h.phase === 'sink' && !act;
    if (act) {
      // (A film's: at what it is told to look at, by as much as it means to; else away and up under its lids.)
      const ax = act.at[0] - h.x, az = act.at[2] - h.z, g = act.gaze;
      const turn = wrapA(Math.atan2(ax, az) - h.yaw), fall = Math.atan2(act.at[1] - this.y - EYES.y * this.scale, Math.hypot(ax, az) || 1);
      this.look[0] = Math.max(-0.7, Math.min(0.7, turn)) * g + act.away * (1 - g);
      this.look[1] = Math.max(-0.5, Math.min(0.55, -fall - this.lean.x * 0.5)) * g - 0.3 * (1 - g);
      this.blinkIn = 9;
    }
    const gx = this.gazeX.to(act ? this.look[0]! : dying ? 0.5 * Math.sin(t * 7) : Math.max(-0.62, Math.min(0.62, off)), act ? 5 : 15, act ? 1 : 0.75, dt);
    const gy = this.gazeY.to(act ? this.look[1]! : dying ? 0.5 : Math.max(-0.55, Math.min(0.5, down)), act ? 5 : 13, act ? 1 : 0.75, dt);
    this.blinkIn -= dt;
    if (this.blinkIn < -0.15) this.blinkIn = 2.2 + hash(k.n, Math.floor(t)) * 3.6;
    const o = this.lid.to(this.blinkIn < 0 && !dying ? -0.35 : lid, this.blinkIn < 0 ? 34 : act ? 7 : 15, 0.8, dt);
    const glare = act ? act.glare : (k.angry !== null ? 0.44 : 0.27) * (1 - clamp01((o - 0.8) * 4));
    for (let i = 0; i < 2; i++) {
      const s = i === 0 ? -1 : 1, X = s * EYES.x;
      this.eyes[i]!.at(mulInto(this.m2, m, fly(X, EYES.y, EYES.z, s * 0.16 + gx, 0.3 + gy, 0, 1, this.m1)));
      this.eyes[i]!.h?.setParams(1, 0, 0, k.angry !== null ? 2 : 0);
      // (Its upper lid's edge from over the ball down to its middle and past it; its lower comes up to meet it. Low at its nose: a glare.)
      this.lids[i]!.at(mulInto(this.m2, m, fly(X, EYES.y, EYES.z, s * EYES.out, EYES.up - 0.42 + 1.2 * o, s * glare, 1, this.m1)));
      this.lids[i + 2]!.at(mulInto(this.m2, m, fly(X, EYES.y, EYES.z, s * EYES.out, EYES.up - 0.5 - 0.62 * Math.max(0, o), Math.PI + s * glare * 0.4, 1, this.m1)));
    }
  }

  private headTurned(k: KrakenNow, h: Head): void {
    const z = k.size, o = this.out, was = this.headPhase;
    if (h.phase === 'surface' || h.phase === 'rise') {
      o.splash(h.x, h.z, 1.9);
      o.ring(h.x, h.z, 1.9 * z, 3.2, 2.8);
    }
    if (h.phase === 'burst') {
      for (let i = 0; i < 9; i++) o.splash(h.x + Math.sin(i * 0.7) * 2.4 * z, h.z + Math.cos(i * 0.7) * 2.4 * z, 2.1);
      o.ring(h.x, h.z, 2.2 * z, 5.5, 3.4);
      o.ring(h.x, h.z, 1.2 * z, 4, 2.6);
      o.spray(h.x, SEA_Y + 1.5, h.z, 16);
      o.call(h.x, h.z, false);
    }
    if (h.phase === 'duck' || h.phase === 'dive') {
      o.splash(h.x, h.z, 1.5);
      o.ink(h.x, h.z, 2, 2.8, 0.7);
    }
    if (h.phase === 'sink') {
      for (let i = 0; i < 5; i++) o.ink(h.x + Math.sin(i * 1.26) * 1.8, h.z + Math.cos(i * 1.26) * 1.8, 2.2, 4.6, 1);
      o.splash(h.x, h.z, 2);
      o.ring(h.x, h.z, 1.9 * z, 4, 3);
    }
    if (h.phase === 'gone' && was === 'sink') {
      // The sea closes over it.
      o.ring(h.x, h.z, 1.2 * z, 5, 4);
      o.ring(h.x, h.z, 0.5 * z, 3, 3);
    }
    this.headPhase = h.phase;
  }

  /** A wound on its brow or its cheek, laid on its skin. */
  private scar(h: Head, k: KrakenNow): void {
    const every = Math.max(1, Math.floor(k.head.of / (WOUNDS + 2)));
    if (this.faceWounds.length >= WOUNDS || (this.faceWounds.length + 1) * every > h.taken) return;
    const n = this.faceWounds.length, a = [0.16, -0.95, 1.0, -0.3, 1.5, -1.6][n]!, e = [0.75, 0.05, 0.1, 0.35, 0.5, 0.4][n]!;
    // (Laid on the skin that lies that way from its middle, out of its own drawing.)
    const mesh = headMesh({ hurt: 0, angry: false }), px = Math.sin(a) * Math.cos(e), py = Math.sin(e), pz = Math.cos(a) * Math.cos(e);
    let far = 0, best = -Infinity;
    for (let i = 0; i < mesh.inkId.length; i++) {
      const x = mesh.position[i * 3]!, y = mesh.position[i * 3 + 1]! - 0.4, z = mesh.position[i * 3 + 2]!, l = Math.hypot(x, y, z) || 1, d = (x * px + y * py + z * pz) / l + l * 0.02;
      if (d > best) [best, far] = [d, i];
    }
    const j = far * 3, nx = mesh.normal[j]!, ny = mesh.normal[j + 1]!, nz = mesh.normal[j + 2]!;
    const bl = Math.hypot(nz, nx) || 1, bx = nz / bl, bz = -nx / bl, ux = ny * bz, uy = nz * bx - nx * bz, uz = -ny * bx, s = 0.42;
    this.faceWounds.push({ h: this.stage.spawnMesh(woundMesh(n % 3), HIDDEN), local: [bx * s, 0, bz * s, 0, ux * s, uy * s, uz * s, 0, nx * s, ny * s, nz * s, 0, mesh.position[j]! + nx * 0.1, mesh.position[j + 1]! + ny * 0.1, mesh.position[j + 2]! + nz * 0.1, 1] });
  }

  // ── where a ball or her aim meets it ──

  /** Where a ray from the eye first meets an arm or its head as drawn, nearer than `far`. */
  ray(k: KrakenNow, ox: number, oy: number, oz: number, dx: number, dy: number, dz: number, far: number, out: FleshHit): boolean {
    let best = far, found = false;
    for (const a of k.arms) {
      const v = this.limbs[a.i];
      if (!v || !v.shown || !armStands(a)) continue;
      this.rayR = v.r * k.size;
      if (!rayOnSpine(v.c.p, 0, N, this.radius, ox, oy, oz, dx, dy, dz, best, this.hit)) continue;
      best = this.hit.t;
      [out.x, out.y, out.z, out.t] = [this.hit.x, this.hit.y, this.hit.z, this.hit.t];
      found = true;
    }
    if (this.shown && headUp(k.head)) {
      // Its head and its mantle: a ball round each.
      const c = this.mc.p, mid = 6 * 3;
      for (let q = 0; q < 2; q++) {
        const cx = q ? c[mid]! : this.x, cy = q ? c[mid + 1]! : this.y + 0.5 * this.scale, cz = q ? c[mid + 2]! : this.z, r = 1.6 * this.scale;
        const wx = ox - cx, wy = oy - cy, wz = oz - cz, A = dx * dx + dy * dy + dz * dz, B = 2 * (wx * dx + wy * dy + wz * dz), C = wx * wx + wy * wy + wz * wz - r * r, disc = B * B - 4 * A * C;
        if (disc < 0) continue;
        const t = (-B - Math.sqrt(disc)) / (2 * A);
        if (t <= 0 || t >= best) continue;
        best = t;
        // (Her circle stands over its head, where a ball counts.)
        [out.x, out.y, out.z, out.t] = [this.x + (ox + dx * t - this.x) * 0.35, oy + dy * t, this.z + (oz + dz * t - this.z) * 0.35, t];
        found = true;
      }
    }
    return found;
  }
  private rayR = 0;
  private readonly hit: FleshHit = { x: 0, y: 0, z: 0, t: 0 };
  private readonly radius = (i: number): number => this.rayR * girth(i / N) * 1.3 + 0.12;
}

const sackR = (i: number): number => SACKS[i]!;
const SACKS = Array.from({ length: MANTLE.slices }, (_, i) => sack(i / MANTLE.slices));

/** A wound laid on a piece's frame `f` (radius r): on its skin half way along, `ang` round from its back, facing out. */
function woundFrame(out: number[], f: readonly number[], w: Wound, r: number): number[] {
  const yl = Math.hypot(f[4]!, f[5]!, f[6]!) || 1, s = Math.sin(w.ang) / r, c = -Math.cos(w.ang) / r;
  const nx = f[0]! * s + f[8]! * c, ny = f[1]! * s + f[9]! * c, nz = f[2]! * s + f[10]! * c;
  const ax = f[4]! / yl, ay = f[5]! / yl, az = f[6]! / yl;
  const bx = ay * nz - az * ny, by = az * nx - ax * nz, bz = ax * ny - ay * nx, k = r * w.size;
  out[0] = bx * k; out[1] = by * k; out[2] = bz * k; out[3] = 0;
  out[4] = ax * k; out[5] = ay * k; out[6] = az * k; out[7] = 0;
  out[8] = nx * k; out[9] = ny * k; out[10] = nz * k; out[11] = 0;
  out[12] = f[12]! + f[4]! * 0.5 + nx * r * 0.99;
  out[13] = f[13]! + f[5]! * 0.5 + ny * r * 0.99;
  out[14] = f[14]! + f[6]! * 0.5 + nz * r * 0.99;
  out[15] = 1;
  return out;
}

/** A raw end on a piece's frame `f`: at its top (`way` 1) or its foot (−1), facing out, `r` big. */
function capFrame(out: number[], f: readonly number[], r: number, way: 1 | -1): number[] {
  const fr = Math.hypot(f[0]!, f[1]!, f[2]!) || 1, yl = Math.hypot(f[4]!, f[5]!, f[6]!) || 1, x = r / fr, y = (r * way) / yl;
  for (let i = 0; i < 3; i++) {
    out[i] = f[i]! * x;
    out[4 + i] = f[4 + i]! * y;
    out[8 + i] = f[8 + i]! * x * way;
    out[12 + i] = f[12 + i]! + (way === 1 ? f[4 + i]! : 0);
  }
  out[3] = out[7] = out[11] = 0;
  out[15] = 1;
  return out;
}
