// A cog of the player's on a friendly town's route (design 12; CONTRACTS Stage 4), as a plain model. Owner:
// Ships. Pure: no stage, no clock; the shell steps it with the rules' word (her `state`: 'route' or 'idle').
//
//   joining  sent from where she lay off the yard: she sails to the player's quay first, touches, and goes on
//   out      quay → their pier along the route over open water, at her cruising pace, easing out and in
//   there    lying at their pier, loading (THERE seconds); then home
//   back     their pier → the quay
//   home     lying at the quay, her crew carrying the crates ashore (at least HOME seconds, until they are all
//            ashore); then out again while she is on the route
//   idle     called home: she finishes at the quay (comes about if she was outward bound) and lies there
//   walled   (Sea 19c) her route is built across from shore to shore (no way round anywhere on the sea): she does
//            not cast off from the quay, and outward bound she comes about and comes home
//
// `p` is how far along the leg she is sailing: the join leg (her mooring → the quay), or the route (0 the quay, 1
// their pier). Nothing jumps: she eases out of a berth and into one, and comes about at sea when called home.

/** Her cruising pace, columns a second (the towns' trader's), and seconds to get under way or come to rest. */
export const CRUISE = 1.8;
export const EASE = 2.5;
/** Seconds she lies at their pier loading, and at least at the quay unloading. */
export const THERE = 10;
export const HOME = 12;
/** Crates she brings home on each run. */
export const CARGO = 4;

export type PlyState = 'joining' | 'out' | 'there' | 'back' | 'home' | 'idle';

export interface PlyStep {
  /** She came in to the quay (her crates to carry ashore). */
  home: boolean;
  /** She came in to their pier. */
  there: boolean;
  /** She cast off from the quay outward bound. */
  out: boolean;
}

export class Ply {
  state: PlyState;
  /** 0 … 1 along the leg she sails (the join leg, or the route). */
  p: number;
  /** Columns a second (signed along the leg: + toward its far end). */
  speed = 0;
  /** Seconds lying where she is. */
  lie = 0;
  /** Crates on her deck. */
  deck = 0;

  constructor(
    public routeLength: number,
    /** The join leg's length (her mooring off the yard → the quay), or 0: she lies at the quay already. */
    public joinLength = 0,
  ) {
    this.state = joinLength > 0 ? 'joining' : 'home';
    this.p = 0;
    this.lie = joinLength > 0 ? 0 : HOME;
  }

  /** Lying (not under way). */
  get lying(): boolean {
    return this.state === 'home' || this.state === 'there' || this.state === 'idle';
  }

  /**
   * One step. `route`: the rules have her on the route (false: called home). `unloading`: crates still going
   * ashore at the quay (she waits for her crew). `walled`: her route is built across (she stays at the quay).
   */
  step(dt: number, route: boolean, unloading = false, walled = false): PlyStep {
    const out: PlyStep = { home: false, there: false, out: false };
    const L = Math.max(1, this.routeLength);
    switch (this.state) {
      case 'joining': {
        this.move(dt, Math.max(1, this.joinLength), 1);
        if (this.p >= 1) {
          this.p = 0;
          this.speed = 0;
          this.joinLength = 0;
          this.state = route && !walled ? 'out' : 'idle';
          this.lie = 0;
          if (route && !walled) out.out = true;
        }
        break;
      }
      case 'out': {
        if (!route || walled) {
          // Called home on her way out (or her way built across): she comes about and sails back.
          this.state = 'back';
          break;
        }
        this.move(dt, L, 1);
        if (this.p >= 1) {
          this.p = 1;
          this.speed = 0;
          this.state = 'there';
          this.lie = 0;
          out.there = true;
        }
        break;
      }
      case 'there': {
        this.lie += dt;
        this.speed = 0;
        if (this.lie >= THERE || !route) {
          this.deck = CARGO;
          this.state = 'back';
          this.lie = 0;
        }
        break;
      }
      case 'back': {
        if (route && this.deck === 0 && !walled) {
          // Sent out again while coming home empty (recalled, then sent): about again.
          this.state = 'out';
          break;
        }
        this.move(dt, L, -1);
        if (this.p <= 0) {
          this.p = 0;
          this.speed = 0;
          this.state = 'home';
          this.lie = 0;
          out.home = true;
        }
        break;
      }
      case 'home': {
        this.lie += dt;
        this.speed = 0;
        if (!route && !unloading && this.deck === 0) {
          this.state = 'idle';
          break;
        }
        if (route && !walled && this.lie >= HOME && !unloading && this.deck === 0) {
          this.state = 'out';
          this.lie = 0;
          out.out = true;
        }
        break;
      }
      case 'idle': {
        this.lie += dt;
        this.speed = 0;
        if (route && !walled) {
          this.state = 'out';
          this.lie = 0;
          out.out = true;
        }
        break;
      }
    }
    return out;
  }

  /** Moves toward `dir`'s end of a leg `L` long at her cruising pace, easing up from rest and down into the berth. */
  private move(dt: number, L: number, dir: 1 | -1): void {
    const left = dir > 0 ? (1 - this.p) * L : this.p * L;
    const stopping = Math.max(0.35, Math.sqrt(2 * (CRUISE / EASE) * Math.max(0, left)));
    const target = Math.min(CRUISE, stopping);
    const now = Math.sign(this.speed) === dir ? Math.abs(this.speed) : -Math.abs(this.speed);
    // Coming about: her way falls off first, then builds the other way.
    const next = now < target ? Math.min(target, now + (CRUISE / EASE) * dt) : target;
    this.speed = dir * next;
    this.p = Math.max(0, Math.min(1, this.p + (dir * next * dt) / L));
  }
}
