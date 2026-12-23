// Men going over from one ship to another (Fighting 27b), drawn from how long they have been at it: planks drop from rail to
// rail, men run over them and swing across on ropes, axes up; they fight whoever is on that deck; and with the gold on
// their shoulders they come back the way they went, the planks swing up and it is done. The same for the Harpooners aboard
// her (./harpooners.show.ts) and for her crew aboard what her own harpoon has hauled in (./her-harpoon.show.ts). Let go
// before they are done, they leap for it: back over the gap if they can reach, else into the sea. Owner: Fighting.

import { SEA_Y } from '@/core/grid';
import type { Mat4 } from '@/core/mat4';
import { directionOf } from '@/empire/voyage/sailing';
import { MeshBuilder, type MeshData } from '@/gen/mesh';
import type { InstanceHandle, LifeStage } from '@/life/api';
import { hullOf as firstHull } from '@/life/lights/sea/boat.system';
import type { Fx } from '@/life/lights/sea/acts/gun.show';
import { splash } from '@/life/lights/sea/life/splash';
import { drawnHull } from '@/life/lights/ships/fleet.system';
import { fly, mulInto, place } from '@/life/motion/pose';
import { Figure } from '@/life/raid/figure';
import { cached } from '@/parts/lights/art';
import type { ShipHull } from '@/parts/actors/ships/hull';
import { BARBARIANS } from '@/parts/people/barbarian';
import { TOOL_PIECE, toolMesh } from '@/parts/people/extras';
import { applyHold } from '@/parts/people/hands';
import { carriedMesh, HOLD_OF, holdAnchor } from '@/parts/people/loads';
import { buildPerson, lookOf, PIECES, rigOf } from '@/parts/people/person';
import { poseOf, rigMatrices, type Pose, type PoseName } from '@/parts/people/pose';
import { flicker, useWarmLight } from '@/render/warmlight';
import { RAMPS } from '@/style/palette';
import { soundAt } from '../../sound/hooks';
import { starAt } from '../blast/hit';
import type { Point, Ropes } from './ropes.draw';

const HIDDEN: Mat4 = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, -60, 0, 1];

// ── a deck to stand on ──

/** A ship as men stand on it. `at`: along −1 (stern) to 1 (bow) of its open deck, across −1 to 1 (its rails), `up` over the deck. */
export interface Deck {
  at(along: number, across: number, up: number): Point;
  /** Its bow's way (atan2 of x and z). */
  yaw: number;
  x: number;
  z: number;
}
const through = (m: readonly number[], x: number, y: number, z: number): Point => ({ x: m[0]! * x + m[4]! * y + m[8]! * z + m[12]!, y: m[1]! * x + m[5]! * y + m[9]! * z + m[13]!, z: m[2]! * x + m[6]! * y + m[10]! * z + m[14]! });

/** The deck of a ship drawn from its hull's shape by the matrix `m`. */
export function deckOfHull(hull: ShipHull, m: readonly number[], yaw: number): Deck {
  return {
    at(along, across, up) {
      const t = 0.47 + along * 0.27, y = hull.deck(t), half = Math.max(0.1, hull.outer(t, hull.rail(t)));
      return through(m, across * half, y + up, hull.z(t, y));
    },
    yaw, x: m[12]!, z: m[14]!,
  };
}
/** The deck of a ship of hers as drawn now (`ship` null: her first boat); null: not drawn. */
export function deckOfHers(stage: LifeStage, ship: number | null): Deck | null {
  if (ship === null) {
    const h = firstHull(stage);
    return h ? { at: (a, c, up) => through(h.m, c * 0.42, 0.36 + up, a * 0.75), yaw: h.yaw, x: h.x, z: h.z } : null;
  }
  const d = drawnHull(stage, ship);
  return d ? deckOfHull(d.rig.hull, d.m, Math.atan2(d.m[8]!, d.m[10]!)) : null;
}
/** A deck guessed from a hull's box, for a ship someone else draws. */
export function deckOfBox(b: { x: number; z: number; heading: number; long: number; beam: number }): Deck {
  const [fx, fz] = directionOf(b.heading), y = SEA_Y + 0.34 + 0.16 * b.beam;
  // (Local +x of a drawing whose bow is +z: (fz, −fx).)
  return { at: (a, c, up) => ({ x: b.x + fx * a * b.long * 0.27 + fz * c * b.beam * 0.46, y: y + up, z: b.z + fz * a * b.long * 0.27 - fx * c * b.beam * 0.46 }), yaw: Math.atan2(fx, fz), x: b.x, z: b.z };
}

// ── the men ──

/** Their size against a townsperson's: they are watched from her helm, across her whole deck. */
const MAN = 1.5;

type Mate = { pose(x: number, y: number, z: number, heading: number, name: PoseName, phase: number, o: { gold?: boolean; tweak?: (p: Pose) => void; tilt?: number }): void; hide(): void; release(): void };

const IDENTITY = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
const local = new Float32Array(96), world = new Float32Array(96);
/** One of her crew: a townsperson with a boarding axe. */
class Sailor implements Mate {
  private readonly look;
  private readonly rig;
  private readonly pieces: InstanceHandle[];
  private readonly axe: InstanceHandle;
  private gold: InstanceHandle | null = null;
  constructor(private readonly stage: LifeStage, seed: number) {
    this.look = lookOf(seed, false);
    this.rig = rigOf(this.look);
    const meshes = buildPerson(this.look, `boarder-${seed}`);
    this.pieces = PIECES.map((p) => stage.spawnMesh(meshes[p], IDENTITY));
    this.axe = stage.spawnMesh(cached('harpooners:axe', () => toolMesh('axe')), HIDDEN);
  }
  pose(x: number, y: number, z: number, heading: number, name: PoseName, phase: number, o: { gold?: boolean; tweak?: (p: Pose) => void; tilt?: number }): void {
    const pose = poseOf(name, phase, 0.3), { look, rig } = this;
    o.tweak?.(pose);
    applyHold(pose, rig, o.gold ? { load: 'gold', hold: HOLD_OF.gold, anchor: holdAnchor('gold'), tool: null } : { tool: 'axe', load: null, hold: null, anchor: null });
    rigMatrices(look, pose, local, 0, rig);
    const k0 = look.scale * MAN, c = Math.cos(heading) * k0, s = Math.sin(heading) * k0;
    for (let k = 0; k < 96; k += 4) {
      const lx = local[k]!, ly = local[k + 1]!, lz = local[k + 2]!, w = k % 16 === 12 ? 1 : 0;
      world[k] = c * lx + s * lz + w * x;
      world[k + 1] = k0 * ly + w * y;
      world[k + 2] = -s * lx + c * lz + w * z;
      world[k + 3] = w;
    }
    for (let i = 0; i < 5; i++) this.pieces[i]!.setMatrix(world.subarray(i * 16, i * 16 + 16));
    const at = TOOL_PIECE.axe * 16;
    this.axe.setMatrix(o.gold ? HIDDEN : world.subarray(at, at + 16));
    if (o.gold) {
      const [ax, ay, az] = holdAnchor('gold'), p = through(world as unknown as number[], ax, ay, az), m = Array.from(world.subarray(0, 16));
      [m[12], m[13], m[14]] = [p.x, p.y, p.z];
      (this.gold ??= this.stage.spawnMesh(carriedMesh('gold'), HIDDEN)).setMatrix(m);
    } else this.gold?.setMatrix(HIDDEN);
  }
  hide(): void {
    for (const h of this.pieces) h.setMatrix(HIDDEN);
    this.axe.setMatrix(HIDDEN);
    this.gold?.setMatrix(HIDDEN);
  }
  release(): void {
    for (const h of this.pieces) h.release();
    this.axe.release();
    this.gold?.release();
  }
}
/** One of theirs: a raider in furs, his own axe or club in hand. */
class Raider implements Mate {
  private readonly f: Figure;
  constructor(stage: LifeStage, seed: number) {
    this.f = new Figure(stage, 520 + seed, BARBARIANS[(seed * 2 + 3) % 8]!, `boarder-raider-${seed}`);
  }
  pose(x: number, y: number, z: number, heading: number, name: PoseName, phase: number, o: { gold?: boolean; tweak?: (p: Pose) => void; tilt?: number }): void {
    this.f.pose(x, y, z, heading, name, phase, { rigid: true, grow: false, size: MAN, gear: !o.gold, load: o.gold ? 'gold' : null, ...(o.tweak ? { tweak: o.tweak } : {}), ...(o.tilt ? { tilt: o.tilt } : {}) });
  }
  hide(): void {
    this.f.setVisible(false);
  }
  release(): void {
    this.f.release();
  }
}

/** A boarding plank, a unit long along +Z from its hinge: three boards on two battens, iron claws at its far end. */
function boardingPlankMesh(): MeshData {
  return cached('harpooners:plank', () => {
    const b = new MeshBuilder({ ink: 'boarding-plank' });
    for (const i of [-1, 0, 1]) b.with({ color: RAMPS.wood[i ? 2 : 3]!, ink: `board${i}` }, () => b.box([i * 0.115 - 0.054, 0, 0], [i * 0.115 + 0.054, 0.04, 1]));
    b.with({ color: RAMPS.wood[1]!, ink: 'batten' }, () => {
      for (const z of [0.12, 0.5, 0.88]) b.box([-0.18, 0.04, z - 0.02], [0.18, 0.065, z + 0.02]);
    });
    b.with({ color: '#4b464c', ink: 'claw' }, () => {
      for (const x of [-0.12, 0.12]) b.box([x - 0.022, -0.16, 0.965], [x + 0.022, 0.06, 1.0]);
    });
    return b.build();
  });
}

/** When things happen, seconds from the first hook: the planks drop, the first man goes, and each after him. */
export interface Timing {
  plank: number;
  first: number;
  each: number;
}
const CROSS = 0.8, DROP = 0.45, LEAP = 0.95;
const clamp = (v: number, a = 0, b = 1): number => Math.min(b, Math.max(a, v));
const mix = (a: Point, b: Point, u: number): Point => ({ x: a.x + (b.x - a.x) * u, y: a.y + (b.y - a.y) * u, z: a.z + (b.z - a.z) * u });
const toward = (a: Point, b: Point): number => Math.atan2(b.x - a.x, b.z - a.z);
const gapOf = (a: Point, b: Point): number => Math.hypot(b.x - a.x, b.z - a.z);

export class Boarding {
  private readonly men: { m: Mate; at: Point; over: boolean; wet: boolean }[] = [];
  private readonly guard: Mate[] = [];
  private readonly planks: InstanceHandle[];
  /** Where the rails lie nearest: along each deck, and the side of each. */
  private meet: { a: number; b: number; sa: number; sb: number; same: number } | null = null;
  private fled: number | null = null;
  private clashIn = 0;
  private clash = 0;
  private n = 0;
  private torch = 0;
  private readonly from1 = new Array<number>(16).fill(0);
  private readonly from2 = new Array<number>(16).fill(0);
  /** All of it is over (after `flee`, or once they are back). */
  done = false;

  constructor(private readonly stage: LifeStage, private readonly fx: Fx, whose: 'raiders' | 'hers', private readonly when: Timing, seed: number, count = 5, guards = 3, guardsAre: 'raiders' | 'hers' = whose === 'raiders' ? 'hers' : 'raiders') {
    const man = (who: 'raiders' | 'hers', i: number): Mate => (who === 'raiders' ? new Raider(stage, (seed % 50) * 9 + i) : new Sailor(stage, 0x5a11 + (seed % 50) * 9 + i));
    for (let i = 0; i < count; i++) this.men.push({ m: man(whose, i), at: { x: 0, y: -60, z: 0 }, over: false, wet: false });
    for (let i = 0; i < guards; i++) this.guard.push(man(guardsAre, 40 + i));
    this.planks = [0, 1].map(() => stage.spawnMesh(boardingPlankMesh(), HIDDEN));
  }

  /** Where the two rails lie nearest one another, looked for afresh when what was found has drifted apart. */
  private find(from: Deck, to: Deck): NonNullable<Boarding['meet']> {
    const side = (d: Deck, o: Deck): number => {
      const l = d.at(0, 1, 0), r = d.at(0, -1, 0);
      return gapOf(l, { x: o.x, y: 0, z: o.z }) < gapOf(r, { x: o.x, y: 0, z: o.z }) ? 1 : -1;
    };
    const old = this.meet;
    const sa = side(from, to), sb = side(to, from);
    let best = { a: 0, b: 0, d: Infinity };
    for (let i = -3; i <= 3; i++)
      for (let j = -3; j <= 3; j++) {
        const d = gapOf(from.at(i * 0.25, sa, 0), to.at(j * 0.25, sb, 0)) + 0.06 * (Math.abs(i) + Math.abs(j));
        if (d < best.d) best = { a: i * 0.25, b: j * 0.25, d };
      }
    if (old && gapOf(from.at(old.a, old.sa, 0), to.at(old.b, old.sb, 0)) < best.d + 0.5) return old;
    return (this.meet = { a: best.a, b: best.b, sa, sb, same: Math.cos(from.yaw - to.yaw) >= 0 ? 1 : -1 });
  }

  /** Let go before they were done: they leap for it. */
  flee(): void {
    this.fled ??= 0;
  }
  get fleeing(): boolean {
    return this.fled !== null;
  }

  /**
   * `t`: seconds since the hooks went over. `home`: seconds since they had what they came for (null: not yet).
   * `clock`: the drawings' seconds.
   */
  draw(o: { t: number; home: number | null; from: Deck; to: Deck; clock: number; dt: number; ropes: Ropes; /** How dark it is, 0 to 1: their brands show by it. */ dark: number }): void {
    const { t, home, from, to, clock } = o, q = this.find(from, to), n = this.men.length;
    if (this.fled !== null) this.fled += o.dt;
    const spread = (i: number): number => (i - (n - 1) / 2) * 0.34;
    const railA = (i: number): Point => from.at(clamp(q.a + spread(i), -1, 1), q.sa * 0.96, 0.22);
    const railB = (i: number): Point => to.at(clamp(q.b + spread(i) * q.same, -1, 1), q.sb * 0.96, 0.2);
    let fighting = 0, mid: Point | null = null;

    // The planks: up on end at their rail, dropped with a bounce; hauled up again behind the last man.
    this.planks.forEach((h, i) => {
      const a = railA(1 + i * 2), b = railB(1 + i * 2), down = clamp((t - this.when.plank - i * 0.16) / DROP), up = home === null ? 0 : clamp((home - 1.75 - i * 0.1) / 0.4);
      if (down <= 0 || up >= 1) return void h.setMatrix(HIDDEN);
      const long = Math.min(3.4, gapOf(a, b) + 0.5), flat = Math.atan2(b.y - a.y, long);
      const fall = down < 0.72 ? (down / 0.72) ** 2 : 1 - 0.09 * Math.sin(((down - 0.72) / 0.28) * Math.PI);
      const sink = this.fled !== null ? this.fled * 2.2 : 0;
      const pitch = 1.45 + (flat - 1.45) * fall * (1 - up) - Math.min(1.1, sink * 0.8);
      if (down >= 0.72 && !(this.n & (1 << i))) {
        this.n |= 1 << i;
        soundAt(this.stage, 'hit-wood', b, { gain: 0.7, rate: 0.75 + i * 0.1 });
      }
      mulInto(this.from1, fly(a.x, a.y - sink * sink * 0.4, a.z, toward(a, b), pitch, 0, 1, this.from2), place(0, 0, 0, 0, 1.15, 1.15, long, [...IDENTITY]));
      h.setMatrix(sink > 2.4 ? HIDDEN : this.from1);
    });

    this.men.forEach((k, i) => {
      const a = railA(i), b = railB(i);
      const go = clamp((t - this.when.first - i * this.when.each) / CROSS);
      const spot = to.at(clamp(q.b + spread(i) * q.same, -1, 1), q.sb * (i % 2 ? 0.02 : 0.42), 0);
      const facing = toward(a, b);
      if (this.fled !== null) return this.leaps(k, i, from.at(clamp(q.a + spread(i), -1, 1), q.sa * 0.5, 0), clock);
      const back = home === null ? 0 : clamp((home - 0.35 - i * 0.16) / CROSS);
      const plank = i % 2 === 1;
      if (go <= 0 || back >= 1) {
        // At their own rail, howling; back aboard, the gold still on their shoulders.
        const p = from.at(clamp(q.a + spread(i), -1, 1), q.sa * (back >= 1 ? 0.45 : 0.78), 0);
        k.over = false;
        k.at = p;
        return k.m.pose(p.x, p.y, p.z, facing, back >= 1 ? 'stand' : 'cheer', clock * 1.3 + i * 0.4, { gold: back >= 1 && i !== 2 });
      }
      if (go < 1 || back > 0) {
        const u = go < 1 ? go : 1 - back, gold = back > 0 && i !== 2;
        if (plank || back > 0) {
          // Over the planks at a run.
          const w = plank ? 0 : (i - 2) * 0.05, p = mix(a, b, clamp(u * 1.3 - 0.15));
          k.at = { x: p.x + w, y: p.y + 0.06, z: p.z + w };
          k.m.pose(k.at.x, k.at.y, k.at.z, facing + (back > 0 ? Math.PI : 0), 'run', u * 2.4, { gold });
        } else {
          // On a rope from their yards: out off the rail, low over the water, up and over hers.
          const p = mix(a, b, u), dip = Math.sin(u * Math.PI) * 0.22;
          k.at = { x: p.x, y: p.y + 0.55 * Math.sin(Math.min(1, u * 1.15) * Math.PI) + 0.25 * u * (1 - u) * 4 - dip, z: p.z };
          k.m.pose(k.at.x, k.at.y, k.at.z, facing, 'leap', clock, { tweak: (r) => void ((r.armL = 2.9), (r.armR = 2.8), (r.lean = -0.35 + 0.7 * u), (r.legL = 0.9 - u), (r.legR = 0.5)) });
          const top = mix(from.at(clamp(q.a + spread(i), -1, 1), 0, 3.1), to.at(q.b, 0, 3.1), 0.3);
          if (u < 0.92) o.ropes.lay(top, { x: k.at.x, y: k.at.y + 0.75, z: k.at.z }, 0, { n: 2, wide: 0.6 });
        }
        k.over = true;
        return;
      }
      // Aboard: down onto the deck, and at them.
      const land = clamp((t - this.when.first - i * this.when.each - CROSS) / 0.25), p = mix(b, spot, land);
      const beat = clock * 1.15 + i * 0.37, hop = Math.max(0, Math.sin(beat * Math.PI * 2)) * 0.05;
      k.over = true;
      k.at = { x: p.x, y: p.y + hop, z: p.z };
      fighting++;
      mid = k.at;
      k.m.pose(p.x, p.y + hop, p.z, facing + Math.sin(beat * 2.1) * 0.35, 'swing', (((beat % 1) + 1) % 1) * 0.55, {});
    });

    // Those whose deck it is: they stand to it, are driven back across it, and at the last throw up their hands.
    this.guard.forEach((g, i) => {
      if (this.done || (this.fled !== null && this.fled > 1.2)) return g.hide();
      const beaten = home !== null, push = clamp(fighting / this.men.length);
      const p = to.at(clamp(q.b + (i - 1) * 0.36 * q.same, -1, 1), -q.sb * (0.12 + 0.42 * push), 0), face = toward(p, from.at(q.a, 0, 0)), beat = clock * 1.05 + i * 0.41 + 0.2;
      if (beaten) g.pose(p.x, p.y, p.z, face, 'cheer', 0, {});
      else if (fighting > 0) g.pose(p.x, p.y + Math.max(0, Math.sin(beat * 6)) * 0.04, p.z, face + Math.sin(beat * 2) * 0.3, 'swing', (((beat % 1) + 1) % 1) * 0.55, {});
      else g.pose(p.x, p.y, p.z, face, 'stand', clock, {});
    });

    // Axe on axe: a spark and its ring, never twice in one place.
    this.clashIn -= o.dt;
    if (fighting > 0 && home === null && mid && this.clashIn <= 0) {
      this.clash++;
      this.clashIn = 0.32 + 0.3 * ((this.clash * 0.618) % 1);
      const p = to.at(clamp(q.b + ((this.clash % 4) - 1.5) * 0.24, -1, 1), q.sb * (0.2 - 0.12 * (this.clash % 3)), 0.42);
      starAt(this.fx, p.x, p.y, p.z, 0.34);
      soundAt(this.stage, 'clank', p, { gain: 0.5, rate: 2.1 + 0.5 * ((this.clash * 0.37) % 1) });
    }
    // Their brands light the deck they fight on.
    this.torch += ((fighting > 0 ? 1 : 0) - this.torch) * Math.min(1, o.dt * 3);
    const at = to.at(q.b, 0, 0.95);
    useWarmLight(1, this.torch * o.dark > 0.02 ? { x: at.x, y: at.y, z: at.z, reach: 5.5, strength: 0.95 * this.torch * o.dark * flicker(clock, 1) } : null);
    if ((this.fled !== null && this.fled > LEAP + 0.3) || (home !== null && home > 2.6)) this.done = true;
  }

  /** Cut loose: back over the gap if it can be leapt, else over the side. */
  private leaps(k: { m: Mate; at: Point; over: boolean; wet: boolean }, i: number, safe: Point, clock: number): void {
    const u = clamp((this.fled! - i * 0.05) / LEAP);
    if (!k.over) return void k.m.pose(safe.x, safe.y, safe.z, 0, 'stand', clock, {});
    const far = gapOf(k.at, safe), sea = far > 2.6 + i * 0.25, a = toward(k.at, safe), reach = Math.min(far, 1.7);
    const end = sea ? { x: k.at.x + Math.sin(a) * reach, y: SEA_Y - 0.5, z: k.at.z + Math.cos(a) * reach } : safe;
    if (u >= 1) {
      if (sea && !k.wet) {
        k.wet = true;
        splash(this.fx, this.stage, end.x, end.z, 0.6);
        soundAt(this.stage, 'splash', end);
      }
      return sea ? k.m.hide() : k.m.pose(safe.x, safe.y, safe.z, a + Math.PI, 'stand', clock, {});
    }
    const p = mix(k.at, end, u);
    k.m.pose(p.x, p.y + Math.sin(u * Math.PI) * 0.9, p.z, a, sea ? 'dive' : 'leap', clock, {});
  }

  release(): void {
    useWarmLight(1, null);
    for (const k of this.men) k.m.release();
    for (const g of this.guard) g.release();
    for (const h of this.planks) h.release();
  }
}
