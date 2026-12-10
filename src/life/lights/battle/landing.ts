// The landing and the fight to the fort, as a model (design 11.4; CONTRACTS Stage 5a). Owner: Battle. Pure:
// time through `step`, every figure's place worked out here so the drawing only draws.
//
//   boats     the squads' boats pull in from the anchorage to the beach (LAND.row s)
//   form      they come ashore and form up under their banner
//   advance   up from the beach to the gate, in step; the garrison mans the palisade
//   gate      the gate is shut: they set to breaking it (LAND.breakGate s), unless the flagship's balls throw it
//             open first (LAND.gateHits). A ball on the palisade sends the defenders there tumbling (they sit down)
//   storm     the gate open, the garrison comes out: brawls in pairs (the base game's scuffles), the loser of each
//             sits down; the side that is the stronger wins more of them (the rules' model: soldier for soldier,
//             a squad's drill worth a little more)
//   won       the banner goes in; a soldier climbs to the dark beacon (LAND.climb s)
//   relight   waiting on the player's press ("Relight"): then lit
//   lost      none of theirs left standing: the survivors go back to the boats
//
// No one dies: beaten soldiers sit down where they were beaten, or walk off and sit.

import { headingOf } from '@/empire/voyage/sailing';
import type { FortSite } from './fort';
import { LAND } from './tuning';

export type LandPhase = 'boats' | 'form' | 'advance' | 'gate' | 'storm' | 'won' | 'climb' | 'relight' | 'lit' | 'lost' | 'away';

export interface Fighter {
  side: 'ours' | 'theirs';
  x: number;
  z: number;
  heading: number;
  /** What he is doing: in a boat, marching, standing, in a brawl, beaten (sitting), going back. */
  doing: 'boat' | 'march' | 'stand' | 'brawl' | 'down' | 'back' | 'climb' | 'in';
  /** The banner-bearer (ours: the first). */
  banner: boolean;
  /** Seconds in what he is doing. */
  t: number;
  /** The brawl he is in (both sides share the id), or −1. */
  brawl: number;
}

export interface LandEvent {
  type: 'ashore' | 'gate-hit' | 'gate-open' | 'tumble' | 'brawl' | 'beaten' | 'won' | 'lost' | 'climbed' | 'lit';
  x?: number;
  z?: number;
  side?: 'ours' | 'theirs';
}

/** The stronger side's edge in a brawl: a squad's drill. */
const DRILL = 1.15;

export class LandFight {
  phase: LandPhase = 'boats';
  /** Seconds in this phase. */
  t = 0;
  readonly fighters: Fighter[] = [];
  /** Hits on the gate, and whether it stands open. */
  gateHits = 0;
  gateOpen = false;
  /** How far the gate is broken by the squads (0–1). */
  broken = 0;
  events: LandEvent[] = [];
  /** Counted but not drawn (beyond LAND.drawn a side): standing. */
  private extra = { ours: 0, theirs: 0 };
  private nextBrawl = 0;
  private acc = 0.5;
  private out: { x: number; z: number };
  private side: { x: number; z: number };

  constructor(
    readonly fort: FortSite,
    soldiers: number,
    garrison: number,
    private ground: (x: number, z: number) => boolean,
  ) {
    const g = fort.gate;
    const ox = fort.beach.x - g.x, oz = fort.beach.z - g.z;
    const l = Math.hypot(ox, oz) || 1;
    this.out = { x: ox / l, z: oz / l };
    this.side = { x: -this.out.z, z: this.out.x };
    const ours = Math.min(LAND.drawn, soldiers), theirs = Math.min(LAND.drawn, garrison);
    this.extra = { ours: soldiers - ours, theirs: garrison - theirs };
    for (let i = 0; i < ours; i++) {
      const p = this.boatSeat(i);
      this.fighters.push({ side: 'ours', x: p.x, z: p.z, heading: headingOf(-this.out.x, -this.out.z), doing: 'boat', banner: i === 0, t: 0, brawl: -1 });
    }
    for (let i = 0; i < theirs; i++) {
      const p = this.post(i);
      this.fighters.push({ side: 'theirs', x: p.x, z: p.z, heading: p.heading, doing: 'stand', banner: false, t: 0, brawl: -1 });
    }
  }

  /** Standing on each side (drawn and counted). */
  standing(side: 'ours' | 'theirs'): number {
    let n = this.extra[side];
    for (const f of this.fighters) if (f.side === side && f.doing !== 'down' && f.doing !== 'back' && f.doing !== 'in') n++;
    return n;
  }

  /** The two boats: where each lies now (0 at the anchorage side, 1 on the beach). */
  boats(): { x: number; z: number; heading: number; k: number }[] {
    const k = this.phase === 'boats' ? Math.min(1, this.t / LAND.row) : this.phase === 'lost' || this.phase === 'away' ? Math.max(0, 1 - this.t / LAND.row) : 1;
    const e = k * k * (3 - 2 * k);
    const heading = headingOf(-this.out.x, -this.out.z);
    return [-1, 1].map((s) => {
      const bx = this.fort.beach.x + this.side.x * s * 1.6 + this.out.x * 0.9, bz = this.fort.beach.z + this.side.z * s * 1.6 + this.out.z * 0.9;
      const off = LAND.boatOff * (1 - e);
      return { x: bx + this.out.x * off, z: bz + this.out.z * off, heading: this.phase === 'lost' || this.phase === 'away' ? (heading + 180) % 360 : heading, k: e };
    });
  }

  /** A soldier's seat in a boat (i: 0…). */
  private boatSeat(i: number): { x: number; z: number } {
    const b = this.boats()[i % 2]!;
    const row = Math.floor(i / 2) % 8;
    return { x: b.x - this.out.x * (row * 0.32 - 1.1), z: b.z - this.out.z * (row * 0.32 - 1.1) };
  }
  /** A defender's post (the palisade's front first). */
  private post(i: number): { x: number; z: number; heading: number } {
    const p = this.fort.posts[i % this.fort.posts.length]!;
    const ring = Math.floor(i / this.fort.posts.length);
    return { x: p.x - this.out.x * ring * 0.7, z: p.z - this.out.z * ring * 0.7, heading: p.heading };
  }
  /** A place in the column (rank and file), with its head at (hx, hz) facing the gate. */
  private inColumn(i: number, hx: number, hz: number): { x: number; z: number } {
    const rank = Math.floor(i / 4), file = (i % 4) - 1.5;
    return { x: hx + this.out.x * rank * 0.55 + this.side.x * file * 0.5, z: hz + this.out.z * rank * 0.55 + this.side.z * file * 0.5 };
  }
  /** The column's head now: from the beach up to before the gate. */
  private head(k: number): { x: number; z: number } {
    const g = this.fort.gate, b = this.fort.beach;
    const fx = g.x + this.out.x * 1.6, fz = g.z + this.out.z * 1.6;
    const sx = b.x - this.out.x * 1.5, sz = b.z - this.out.z * 1.5;
    return { x: sx + (fx - sx) * k, z: sz + (fz - sz) * k };
  }
  private marchSeconds(): number {
    const g = this.fort.gate, b = this.fort.beach;
    return Math.max(4, (Math.hypot(g.x - b.x, g.z - b.z) - 3.1) / LAND.pace);
  }

  /** A ball from the flagship came down ashore: on the gate, or among the defenders on the palisade. */
  ball(x: number, z: number): void {
    if (this.phase === 'won' || this.phase === 'climb' || this.phase === 'relight' || this.phase === 'lit' || this.phase === 'lost' || this.phase === 'away') return;
    const g = this.fort.gate;
    if (!this.gateOpen && Math.hypot(x - g.x, z - g.z) < 1.2) {
      this.gateHits++;
      this.events.push({ type: 'gate-hit', x, z });
      if (this.gateHits >= LAND.gateHits) this.open();
      return;
    }
    let n = 0;
    for (const f of this.fighters) {
      if (f.side !== 'theirs' || f.doing !== 'stand' || n >= 2) continue;
      if (Math.hypot(f.x - x, f.z - z) > LAND.ballReach) continue;
      f.doing = 'down';
      f.t = 0;
      n++;
      this.events.push({ type: 'tumble', x: f.x, z: f.z, side: 'theirs' });
    }
  }

  private open(): void {
    if (this.gateOpen) return;
    this.gateOpen = true;
    this.events.push({ type: 'gate-open', x: this.fort.gate.x, z: this.fort.gate.z });
  }

  /**
   * Laid out as it stands at a later moment (a prepared scene): `relight`, the gate open, the garrison sitting
   * beaten about it, the squads before the gate, the banner-bearer up at the dark beacon.
   */
  prepare(phase: 'relight'): void {
    const g = this.fort.gate;
    this.gateOpen = true;
    this.broken = 1;
    let i = 0, k = 0;
    for (const f of this.fighters) {
      if (f.side === 'theirs') {
        const a = (k++ / 8) * Math.PI * 2;
        f.x = g.x - this.out.x * 1.2 + Math.cos(a) * 1.6;
        f.z = g.z - this.out.z * 1.2 + Math.sin(a) * 1.6;
        f.doing = 'down';
        f.t = 10;
      } else {
        const p = this.inColumn(i++, g.x + this.out.x * 1.6, g.z + this.out.z * 1.6);
        f.x = p.x;
        f.z = p.z;
        f.heading = headingOf(-this.out.x, -this.out.z);
        f.doing = 'stand';
      }
    }
    this.extra.theirs = 0;
    const bearer = this.fighters.find((f) => f.side === 'ours' && f.banner);
    if (bearer) {
      bearer.x = this.fort.beacon.x + this.out.x * 0.6;
      bearer.z = this.fort.beacon.z + this.out.z * 0.6;
      bearer.doing = 'climb';
    }
    this.phase = phase;
    this.t = LAND.climb;
  }

  /** "Relight": the soldier at the beacon lights it. */
  relight(): boolean {
    if (this.phase !== 'relight') return false;
    this.go('lit');
    this.events.push({ type: 'lit', x: this.fort.beacon.x, z: this.fort.beacon.z });
    return true;
  }

  private go(p: LandPhase): void {
    this.phase = p;
    this.t = 0;
  }

  step(dt: number): void {
    this.t += dt;
    for (const f of this.fighters) f.t += dt;
    const ours = this.fighters.filter((f) => f.side === 'ours');
    switch (this.phase) {
      case 'boats':
        ours.forEach((f, i) => Object.assign(f, this.boatSeat(i)));
        if (this.t >= LAND.row) {
          this.go('form');
          this.events.push({ type: 'ashore', x: this.fort.beach.x, z: this.fort.beach.z });
        }
        break;
      case 'form': {
        // Off the boats and into ranks on the sand, a few at a time.
        const head = this.head(0);
        ours.forEach((f, i) => this.walk(f, this.inColumn(i, head.x, head.z), dt, i * 0.15 < this.t));
        if (this.t > 3.5) this.go('advance');
        break;
      }
      case 'advance': {
        const k = Math.min(1, this.t / this.marchSeconds());
        const head = this.head(k);
        ours.forEach((f, i) => {
          if (f.doing === 'down') return;
          const p = this.inColumn(i, head.x, head.z);
          f.x = p.x;
          f.z = p.z;
          f.heading = headingOf(-this.out.x, -this.out.z);
          f.doing = k < 1 ? 'march' : 'stand';
        });
        if (k >= 1) this.go(this.gateOpen ? 'storm' : 'gate');
        break;
      }
      case 'gate':
        // At the gate: the front rank at it with axes, the rest waiting in ranks.
        this.broken = Math.min(1, this.broken + dt / LAND.breakGate);
        if (this.broken >= 1) this.open();
        if (this.gateOpen) this.go('storm');
        break;
      case 'storm':
        this.storm(dt);
        break;
      case 'won': {
        // The banner goes in: the bearer walks through the gate to the beacon's foot.
        const bearer = ours.find((f) => f.banner && f.doing !== 'down') ?? ours.find((f) => f.doing !== 'down');
        if (bearer) {
          const b = this.fort.beacon;
          const there = this.walk(bearer, { x: b.x + this.out.x * 0.6, z: b.z + this.out.z * 0.6 }, dt, true, [this.fort.gate]);
          if (there) {
            bearer.doing = 'climb';
            this.go('climb');
          }
        } else this.go('climb');
        break;
      }
      case 'climb':
        if (this.t >= LAND.climb) {
          this.go('relight');
          this.events.push({ type: 'climbed', x: this.fort.beacon.x, z: this.fort.beacon.z });
        }
        break;
      case 'lost':
        // The survivors walk back down to the boats and row off.
        for (const f of ours) if (f.doing !== 'down') this.walk(f, { x: this.fort.beach.x, z: this.fort.beach.z }, dt, true);
        if (this.t > 8) this.go('away');
        break;
      default:
        break;
    }
  }

  /** Pairs meet, brawl, and one of each pair sits down; the stronger side wins more. */
  private storm(dt: number): void {
    const ours = this.fighters.filter((f) => f.side === 'ours' && (f.doing === 'stand' || f.doing === 'march' || f.doing === 'brawl'));
    const theirs = this.fighters.filter((f) => f.side === 'theirs' && (f.doing === 'stand' || f.doing === 'march' || f.doing === 'brawl'));
    // Counted ones step up to replace the drawn when they sit down.
    for (const side of ['ours', 'theirs'] as const) {
      const drawn = side === 'ours' ? ours : theirs;
      if (drawn.length < LAND.drawn && this.extra[side] > 0) {
        const down = this.fighters.find((f) => f.side === side && f.doing === 'down' && f.t > 4);
        if (down) {
          // (A fresh one comes up from the rear: the beaten one is let be where he sat.)
          this.extra[side]--;
          const p = side === 'ours' ? this.head(0.6) : this.fort.beacon;
          this.fighters.push({ side, x: p.x, z: p.z, heading: down.heading, doing: 'march', banner: false, t: 0, brawl: -1 });
        }
      }
    }
    // Free fighters pair up: at most four brawls at once, at the gate.
    const free = (list: Fighter[]): Fighter[] => list.filter((f) => f.brawl < 0);
    const fo = free(ours), ft = free(theirs);
    const live = new Set(this.fighters.filter((f) => f.brawl >= 0).map((f) => f.brawl)).size;
    for (let k = 0; k < Math.min(fo.length, ft.length, 4 - live); k++) {
      const a = fo[k]!, b = ft[k]!;
      const id = this.nextBrawl++;
      a.brawl = b.brawl = id;
      a.t = b.t = 0;
      a.doing = b.doing = 'march';
    }
    // Brawls: walk together, scuffle, one sits down.
    const byId = new Map<number, Fighter[]>();
    for (const f of this.fighters) if (f.brawl >= 0) byId.set(f.brawl, [...(byId.get(f.brawl) ?? []), f]);
    const g = this.fort.gate;
    for (const [id, pair] of byId) {
      const [a, b] = pair[0]!.side === 'ours' ? [pair[0]!, pair[1]!] : [pair[1]!, pair[0]!];
      if (!a || !b) {
        for (const f of pair) f.brawl = -1;
        continue;
      }
      const slot = id % 4;
      const meet = { x: g.x + this.out.x * (1.2 + (slot % 2) * 0.8) + this.side.x * (slot - 1.5) * 0.9, z: g.z + this.out.z * (1.2 + (slot % 2) * 0.8) + this.side.z * (slot - 1.5) * 0.9 };
      const ia = this.walk(a, { x: meet.x + this.out.x * 0.3, z: meet.z + this.out.z * 0.3 }, dt, true);
      const ib = this.walk(b, { x: meet.x - this.out.x * 0.3, z: meet.z - this.out.z * 0.3 }, dt, true, [g]);
      if (!ia || !ib) continue;
      if (a.doing !== 'brawl') {
        a.doing = b.doing = 'brawl';
        a.t = b.t = 0;
        this.events.push({ type: 'brawl', x: meet.x, z: meet.z });
        continue;
      }
      if (a.t < LAND.brawl) continue;
      // Who wins: the stronger side wins its share of brawls (an even hand, not a dice: a fair fight is fair).
      const so = this.standing('ours') * DRILL, st = this.standing('theirs');
      this.acc += so / (so + st);
      const oursWin = this.acc >= 1;
      if (oursWin) this.acc -= 1;
      const loser = oursWin ? b : a, winner = oursWin ? a : b;
      loser.doing = 'down';
      loser.t = 0;
      loser.brawl = -1;
      winner.doing = 'stand';
      winner.brawl = -1;
      this.events.push({ type: 'beaten', x: loser.x, z: loser.z, side: loser.side });
    }
    if (this.standing('theirs') === 0) {
      for (const f of this.fighters) if (f.brawl >= 0) [f.brawl, f.doing] = [-1, 'stand'];
      this.go('won');
      this.events.push({ type: 'won' });
    } else if (this.standing('ours') === 0) {
      this.go('lost');
      this.events.push({ type: 'lost' });
    }
  }

  /** Walks a fighter toward a point; true once there. Through `via` (the gate) if the line crosses the palisade. */
  private walk(f: Fighter, to: { x: number; z: number }, dt: number, go: boolean, via: { x: number; z: number }[] = []): boolean {
    if (!go) return false;
    let target = to;
    for (const v of via) {
      // Inside the ring and the target outside it (or the other way): by the gate first.
      const inF = Math.hypot(f.x - this.fort.beacon.x, f.z - this.fort.beacon.z) < 4.2, inT = Math.hypot(to.x - this.fort.beacon.x, to.z - this.fort.beacon.z) < 4.2;
      if (inF !== inT && Math.hypot(f.x - v.x, f.z - v.z) > 0.5) target = v;
    }
    const dx = target.x - f.x, dz = target.z - f.z;
    const d = Math.hypot(dx, dz);
    if (d < 0.08) {
      if (target === to) return true;
      return false;
    }
    const s = Math.min(d, LAND.pace * 1.3 * dt);
    const nx = f.x + (dx / d) * s, nz = f.z + (dz / d) * s;
    if (this.ground(nx, nz) || !this.ground(f.x, f.z)) {
      f.x = nx;
      f.z = nz;
    }
    f.heading = headingOf(dx, dz);
    if (f.doing !== 'brawl') f.doing = f.doing === 'climb' ? 'climb' : 'march';
    return false;
  }
}
