// Raiders after her gold as they are seen (Fighting 34), from the rules and nothing else (./thieves.ts, ./town-attack.rules.ts):
//
//   the boat      rows in from its ship, its men over the bow and up her streets, sacks on their backs on the way down, and out again
//   the chest     on the deck of the ship that has it, till it is hers again; then it bobs where that ship went down
//   the longship  a landing's, off the beach with it: the same hull and crew the landing drew (src/life/raid/vessel.ts)
//
// At most one of each at a time: a robbery is one boat, a chase one ship. Its hull is laid where the rules have it.

import { SEA_Y } from '@/core/grid';
import type { Mat4 } from '@/core/mat4';
import { directionOf } from '@/empire/voyage/sailing';
import type { InstanceHandle, LifeStage, Signals } from '@/life/api';
import { swellAt, type Swell } from '@/life/boats/afloat';
import { Paths } from '@/life/lights/paths';
import type { Pt } from '@/life/lights/walker';
import { chestShutMesh } from '@/life/lights/sea/treasure/meshes';
import { fly, mulInto, place } from '@/life/motion/pose';
import { Figure, rowing } from '@/life/raid/figure';
import { raidsOf } from '@/life/raid/raids';
import { Vessel } from '@/life/raid/vessel';
import { BARBARIANS } from '@/parts/people/barbarian';
import { soundAt } from '../../sound/hooks';
import { AWAY, DOWN, HIDDEN, type AttackShips } from './ships.draw';
import { CHASE, type RobBoat } from './thieves';
import type { Attack, Attacker } from './town-attack.rules';

/** Men who go ashore; the one who stays with the boat is the last. */
const MEN = 4;
/** Columns between two men on the way; how far to the side each keeps. */
const FILE = 0.75, ASIDE = 0.2;
/** The chest against a deck (its own drawing is a column long). */
const CHEST = { brig: 0.62, great: 0.95, sloop: 0.55, longship: 0.62 } as const;
/** Seconds the boat is seen after its part is over. */
const LINGER = 2.5;
const SEATS = [0, 1, 2, 3, 4, 5];

interface Way {
  key: string;
  pts: Pt[];
  /** Columns along to each point. */
  at: number[];
  long: number;
}
interface Longship {
  id: string;
  v: Vessel;
  crew: Figure[];
  stroke: number;
}

/** The man in front with a sack of her gold on his back, on each stage (null: none has one): the interface's mark goes with him. */
const carriers = new WeakMap<LifeStage, { x: number; y: number; z: number; on: boolean }>();
export const carrierOf = (stage: LifeStage): { x: number; y: number; z: number } | null => {
  const c = carriers.get(stage);
  return c?.on ? c : null;
};

export class RobberyDraw {
  private boat: Vessel | null = null;
  private men: Figure[] = [];
  private way: Way | null = null;
  private stroke = 0;
  private step = 0;
  /** The phase last heard, and seconds to the next armful of gold. */
  private heard: RobBoat['phase'] | null = null;
  private lootIn = 0;
  private gone = 0;
  private chest: InstanceHandle | null = null;
  private long: Longship | null = null;
  private sink = 0;
  private readonly paths = new Paths();
  private readonly swell: Swell = { heave: 0, roll: 0, pitch: 0 };
  private readonly m: Mat4 = new Array<number>(16).fill(0);
  private readonly m2: Mat4 = new Array<number>(16).fill(0);
  private readonly p = { x: 0, y: 0, z: 0, yaw: 0 };
  private readonly carrier = { x: 0, y: 0, z: 0, on: false };
  constructor(private readonly stage: LifeStage, private readonly ships: AttackShips) {
    carriers.set(stage, this.carrier);
  }

  /** `a`: the attack now, or the last while its ships are still seen; `after`: seconds since it was over. */
  frame(a: Readonly<Attack> | null, after: number, dt: number, signals: Signals): void {
    this.row(a?.boat ?? null, a, dt, signals);
    this.longship(a?.ships.find((s) => s.kind === 'longship') ?? null, a?.loot?.look ?? 0, after, dt, signals);
    this.hoard(a, after, signals);
  }

  // ── The boat and its men ──
  private row(b: Readonly<RobBoat> | null, a: Readonly<Attack> | null, dt: number, signals: Signals): void {
    this.carrier.on = false;
    if (b && b.phase === 'gone') this.gone += dt;
    else this.gone = 0;
    if (!b || !a || this.gone > (a.ships.some((s) => s.id === b.ship && s.mode === 'sunk') ? LINGER : 0)) return this.putAway();
    if (!this.boat) this.launch(a.id);
    const v = this.boat!, way = this.wayOf(b);
    const dx = b.shore.x - b.from.x, dz = b.shore.z - b.from.z, d = Math.hypot(dx, dz) || 1;
    const k = b.phase === 'out' ? Math.min(1, b.t / b.lasts) : b.phase === 'ashore' ? 1 : b.phase === 'back' ? Math.max(0, 1 - b.t / b.lasts) : -1;
    const moving = b.phase === 'out' || b.phase === 'back';
    this.hear(b, dt);
    if (k >= 0) {
      // (Its bow stops at the sand, not its middle.)
      const far = d - 0.8;
      v.x = b.from.x + (dx / d) * far * k;
      v.z = b.from.z + (dz / d) * far * k;
    }
    const want = Math.atan2(dx, dz) + (b.phase === 'back' || b.phase === 'gone' ? Math.PI : 0), turn = want - v.yaw;
    v.yaw += Math.atan2(Math.sin(turn), Math.cos(turn)) * Math.min(1, dt * 3);
    v.beach += ((b.phase === 'ashore' ? 0.7 : 0) - v.beach) * Math.min(1, dt * 3);
    v.sink = b.phase === 'gone' ? Math.min(1, this.gone / LINGER) : 0;
    if (b.phase === 'back' && !b.empty) this.mark(v.x, 1.4, v.z);
    v.heap = b.phase === 'back' && !b.empty ? 3 : 0;
    v.rowing += ((moving ? 1 : 0) - v.rowing) * Math.min(1, dt * 4);
    const pull = this.stroke + dt * 0.95;
    this.stroke = pull % 1;
    if (moving && pull >= 1) soundAt(this.stage, 'oars', v);
    v.stroke = this.stroke;
    v.draw(signals.time.seconds, signals.wind(v.x, v.z).strength);
    this.step += dt;
    this.men.forEach((f, i) => {
      if (b.phase === 'gone' && this.gone > 0.6) return f.setVisible(false);
      if (b.phase === 'ashore' && i < MEN) return this.ashore(f, i, b, way);
      const seat = v.seatAt(SEATS[i]!);
      const pulls = i > 0 && i < 5;
      f.pose(seat.x, seat.y, seat.z, seat.heading, pulls || i === 5 ? 'sit' : 'stand', this.step, { ...(pulls || i === 5 ? { seat: 0.12 } : {}), rigid: true, grow: false, gear: i === 0, ...(pulls && moving ? { tweak: rowing(this.stroke) } : {}) });
    });
  }
  /** Their keel in the sand and their axes on their shields as they land; her gold going into the sacks. */
  private hear(b: Readonly<RobBoat>, dt: number): void {
    if (b.phase !== 'ashore') {
      this.heard = b.phase;
      return;
    }
    if (this.heard !== 'ashore') {
      this.heard = 'ashore';
      this.lootIn = 2.4;
      soundAt(this.stage, 'landing', b.shore);
      soundAt(this.stage, 'arms', b.shore, { wait: 0.9 });
    }
    if ((this.lootIn -= dt) > 0) return;
    this.lootIn = 1.7;
    soundAt(this.stage, 'loot', b.gold);
  }
  private mark(x: number, y: number, z: number): void {
    [this.carrier.x, this.carrier.y, this.carrier.z, this.carrier.on] = [x, y, z, true];
  }
  private launch(id: number): void {
    this.boat = new Vessel(this.stage, 'boat', 1, id % 4, 0.3);
    this.boat.fx = this.stage;
    this.men = SEATS.map((_, i) => new Figure(this.stage, 260 + id * 5 + i, i === 0 ? 'chief' : BARBARIANS[(id + i) % 8]!, `robbers-${id}-${i}`));
    this.stroke = 0;
  }
  private putAway(): void {
    if (!this.boat) return;
    this.boat.release();
    for (const f of this.men) f.release();
    [this.boat, this.men, this.way] = [null, [], null];
  }
  /** Their way up from the boat to what they rob: her own streets. */
  private wayOf(b: Readonly<RobBoat>): Way {
    const id = `${b.shore.x},${b.shore.z},${b.gold.x},${b.gold.z}`;
    if (this.way?.key === id) return this.way;
    const raids = raidsOf(this.stage);
    if (raids.shape) this.paths.sync(raids.shape, raids.dressing ?? null);
    const pts = this.paths.way(b.shore, b.gold);
    // (They stop at its door, not in it.)
    while (pts.length > 2 && Math.hypot(pts.at(-1)!.x - b.gold.x, pts.at(-1)!.z - b.gold.z) < 0.8) pts.pop();
    const at = [0];
    for (let i = 1; i < pts.length; i++) at.push(at[i - 1]! + Math.hypot(pts[i]!.x - pts[i - 1]!.x, pts[i]!.z - pts[i - 1]!.z));
    return (this.way = { key: id, pts, at, long: at.at(-1)! });
  }
  private ashore(f: Figure, i: number, b: Readonly<RobBoat>, way: Way): void {
    const home = b.lasts - b.t, back = home < b.run || (b.folk && b.t > b.run * 0.85);
    // (Walls in the way: the same way in the longer time.)
    const up = b.run + (b.folk ? 0 : b.walled);
    const k = Math.max(0, Math.min(1, back ? home / b.run : b.t / up));
    const along = Math.max(0, Math.min(way.long, k * way.long - i * FILE * Math.min(1, k * 3)));
    const p = this.point(way, along, (i % 2 ? 1 : -1) * ASIDE);
    const there = !back && k >= 1;
    const pose = there ? 'tend' : 'run';
    if (i === 1 && !b.empty && !b.folk && (back || (there && b.t > up + 1.5))) this.mark(p.x, p.y + 1.3, p.z);
    f.pose(p.x, p.y, p.z, there ? Math.atan2(b.gold.x - p.x, b.gold.z - p.z) : p.yaw + (back ? Math.PI : 0), back && !b.empty && !b.folk ? 'carry' : pose, there ? this.step : (this.step * 1.9 + i * 0.23) % 1, { gear: !there, load: back && !b.empty && !b.folk ? 'gold' : null });
  }
  private point(w: Way, along: number, side: number): { x: number; y: number; z: number; yaw: number } {
    let i = 1;
    while (i < w.at.length - 1 && w.at[i]! < along) i++;
    const a = w.pts[i - 1] ?? w.pts[0]!, c = w.pts[i] ?? a, d = (w.at[i] ?? 0) - (w.at[i - 1] ?? 0) || 1, k = Math.max(0, Math.min(1, (along - (w.at[i - 1] ?? 0)) / d));
    const yaw = Math.atan2(c.x - a.x, c.z - a.z);
    this.p.x = a.x + (c.x - a.x) * k + Math.cos(yaw) * side;
    this.p.y = a.y + (c.y - a.y) * k;
    this.p.z = a.z + (c.z - a.z) * k - Math.sin(yaw) * side;
    this.p.yaw = yaw;
    return this.p;
  }

  // ── A landing's longship ──
  private longship(s: Attacker | null, look: number, after: number, dt: number, signals: Signals): void {
    if (this.long && this.long.id !== s?.id) {
      this.long.v.release();
      for (const f of this.long.crew) f.release();
      this.long = null;
    }
    if (!s) return;
    if (!this.long) {
      if (s.mode === 'sunk' && s.t > DOWN) return;
      const v = new Vessel(this.stage, 'ship', 1, look, 0.4);
      v.fx = this.stage;
      const [fx, fz] = directionOf(s.heading);
      v.yaw = Math.atan2(fx, fz);
      this.long = { id: s.id, v, stroke: 0, crew: [0, 1, 2, 3, 4, 5].map((i) => new Figure(this.stage, 330 + look * 7 + i, i === 0 ? 'chief' : BARBARIANS[(look + i) % 8]!, `runaway-${s.id}-${i}`)) };
    }
    const { v, crew } = this.long, [fx, fz] = directionOf(s.heading), t = signals.time.seconds;
    const on = s.mode === 'leaves' ? after * CHASE.pace.longship : 0, turn = Math.atan2(fx, fz) - v.yaw;
    v.x = s.x + fx * on;
    v.z = s.z + fz * on;
    v.yaw += Math.atan2(Math.sin(turn), Math.cos(turn)) * Math.min(1, dt * 4);
    this.sink = s.mode === 'sunk' ? Math.min(1, this.sink + dt / DOWN) : 0;
    v.sink = this.sink > 0 ? 0.1 + 0.9 * this.sink : (s.taken / s.hits) * 0.12;
    v.hurt = s.mode === 'sunk' ? 3 : s.taken / s.hits >= 0.6 ? 1 : 0;
    v.sail = s.mode === 'sunk' ? Math.max(0, v.sail - dt) : Math.min(1, v.sail + dt * 0.5);
    v.rowing = s.mode === 'sunk' ? 0 : 1;
    this.long.stroke = (this.long.stroke + dt * 0.95) % 1;
    v.stroke = this.long.stroke;
    v.draw(t, signals.wind(v.x, v.z).strength);
    crew.forEach((f, i) => {
      if (this.sink > 0.25 || after > AWAY) return f.setVisible(false);
      const seat = v.seatAt(i);
      if (i === 0) f.pose(seat.x, seat.y, seat.z, seat.heading, 'stand', t, { rigid: true, grow: false });
      else f.pose(seat.x, seat.y, seat.z, seat.heading, 'sit', t, { seat: 0.12, rigid: true, grow: false, gear: false, tweak: rowing(this.long!.stroke) });
    });
  }

  // ── The chest ──
  private hoard(a: Readonly<Attack> | null, after: number, signals: Signals): void {
    const l = a?.loot, s = a?.ships.find((q) => q.id === l?.ship);
    const none = !l || !s || (l.end === 'lost' && after > AWAY * 0.5) || (l.end === 'won' && after > 0);
    if (none) return void this.chest?.setMatrix(HIDDEN);
    const h = (this.chest ??= this.stage.spawnMesh(chestShutMesh(), HIDDEN)), size = CHEST[s.kind];
    if (l.end === 'won') {
      // It comes up where she went down, and rides the swell.
      const t = signals.time.seconds, w = swellAt(t, 0.2, 1.2, 0.5, this.swell), up = Math.min(1, l.since / 1.6);
      // (Hers again: at the last it is taken up.)
      const took = Math.max(0, Math.min(1, (l.since - (CHASE.after - 0.7)) / 0.7));
      h.setMatrix(fly(l.x, SEA_Y - 0.9 + 0.78 * up + w.heave * 0.4 + took * 1.6, l.z, t * 0.15, w.pitch, w.roll, 0.95 * (1 - 0.98 * took), this.m));
      return;
    }
    const deck = s.kind === 'longship' ? (this.long ? { m: this.long.v.m, x: 0, y: 0.12, z: -0.95 } : null) : this.ships.deckOf(s.id);
    h.setMatrix(deck ? mulInto(this.m, deck.m, place(deck.x, deck.y, deck.z, Math.PI / 2, size, size, size, this.m2)) : HIDDEN);
  }

  release(): void {
    this.putAway();
    this.chest?.release();
    this.chest = null;
    this.longship(null, 0, 0, 0, null as never);
  }
}
