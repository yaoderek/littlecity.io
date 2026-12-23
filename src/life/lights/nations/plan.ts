// What the Red Sails show, worked out from the rules (CONTRACTS Stage 5a). Owner: Nations. Pure: tested in Node.
//
//   harbour   how many longships lie at their berths (the rules' `strength`, less those out on an assault or
//             taken out by the Battle owner's sea fight), how many are hauled out on the shore for repair (while
//             weakened), how many lookouts walk the palisade (by the garrison), guards at the gate, crews at work
//   noticed   whether the player's light or an explored swath lies within the notice reach of their waters
//   voyage    an assault's longships from their harbour's mouth along a way over open water to where the
//             Defence owner's raid takes them over (a point well inside its plan box round the town): line
//             abreast as the raid's fleet comes out of the mist, so the hand-over does not show

import type { Nation } from '@/empire/lights-api';
import { Keeper, type Lane } from '@/empire/voyage/keepoff';
import type { HullBox } from '@/empire/voyage/sailing';
import { LONGSHIP } from '@/parts/raid/longship';

/** What the fort and harbour show now. */
export interface HarbourShow {
  /** Longships lying at their berths (the best berths first). */
  ships: number;
  /** Ships hauled out on the shore on their cradles, crews at work on them (weakened). */
  hauled: number;
  /** Lookouts walking the palisade's walk; guards at the gate; crews at work in the harbour. */
  lookouts: number;
  guards: number;
  crews: number;
  /** Their banners fly (else hauled down: beaten). */
  flying: boolean;
}

/**
 * The fort's show from the rules' state. `out`: ships away (an assault, or the sea fight's); `berths` and `hauls`:
 * the places the world has; `kept`: the ships shown when it was beaten (they lie on as the fisherfolk's).
 */
export function harbourShow(n: Pick<Nation, 'strength' | 'garrison' | 'weakenedFor' | 'beaten'> | null, berths: number, hauls: number, out: number, kept = 2): HarbourShow {
  if (!n) return { ships: Math.min(berths, 5), hauled: 0, lookouts: 4, guards: 2, crews: 3, flying: true };
  if (n.beaten) return { ships: Math.max(0, Math.min(berths, kept)), hauled: 0, lookouts: 0, guards: 0, crews: 0, flying: false };
  const weak = n.weakenedFor > 0;
  const ships = Math.max(0, Math.min(berths, Math.round(n.strength) - Math.max(0, out)));
  return {
    ships,
    hauled: weak ? Math.min(hauls, 2) : 0,
    lookouts: Math.max(1, Math.min(4, Math.round(n.garrison / 5))),
    guards: weak ? 1 : 2,
    crews: Math.min(3, ships + (weak ? 1 : 0)),
    flying: true,
  };
}

/**
 * Whether the player has come within `reach` columns of their waters (a disc): any column the light field has
 * seen or cleared (`bytes`: 0 unknown, 1 seen, 2 clear) that near. Scans only the box round the disc.
 */
export function withinNotice(bytes: Uint8Array, size: number, waters: { x: number; z: number; r: number }, reach: number): boolean {
  const R = waters.r + reach;
  const x0 = Math.max(0, Math.floor(waters.x - R)), x1 = Math.min(size - 1, Math.ceil(waters.x + R));
  const z0 = Math.max(0, Math.floor(waters.z - R)), z1 = Math.min(size - 1, Math.ceil(waters.z + R));
  const R2 = R * R;
  for (let z = z0; z <= z1; z++) {
    const dz = z - waters.z;
    const row = z * size;
    for (let x = x0; x <= x1; x++) {
      const dx = x - waters.x;
      if (dx * dx + dz * dz <= R2 && bytes[row + x]! > 0) return true;
    }
  }
  return false;
}

export interface Pt {
  x: number;
  z: number;
}

/** A way of points (world units) with its running lengths. */
export class Way {
  readonly cum: number[] = [0];
  constructor(readonly pts: readonly Pt[]) {
    for (let i = 1; i < pts.length; i++) this.cum.push(this.cum[i - 1]! + Math.hypot(pts[i]!.x - pts[i - 1]!.x, pts[i]!.z - pts[i - 1]!.z));
  }
  get length(): number {
    return this.cum[this.cum.length - 1]!;
  }
  /** The point `s` along it (clamped), and the heading there (a unit vector). */
  at(s: number): { x: number; z: number; dx: number; dz: number } {
    const L = this.length;
    const t = Math.max(0, Math.min(L, s));
    let i = 1;
    while (i < this.cum.length - 1 && this.cum[i]! < t) i++;
    const a = this.pts[i - 1]!, b = this.pts[i] ?? a;
    const seg = this.cum[i]! - this.cum[i - 1]!;
    const k = seg > 0 ? (t - this.cum[i - 1]!) / seg : 0;
    const dx = b.x - a.x, dz = b.z - a.z, l = Math.hypot(dx, dz) || 1;
    return { x: a.x + dx * k, z: a.z + dz * k, dx: dx / l, dz: dz / l };
  }
}

/** Rounds a way's corners (Chaikin, twice), keeping its ends. */
export function smooth(pts: readonly Pt[], times = 2): Pt[] {
  let p = pts.slice();
  for (let n = 0; n < times && p.length > 2; n++) {
    const q: Pt[] = [p[0]!];
    for (let i = 0; i < p.length - 1; i++) {
      const a = p[i]!, b = p[i + 1]!;
      q.push({ x: a.x * 0.75 + b.x * 0.25, z: a.z * 0.75 + b.z * 0.25 }, { x: a.x * 0.25 + b.x * 0.75, z: a.z * 0.25 + b.z * 0.75 });
    }
    q.push(p[p.length - 1]!);
    p = q;
  }
  return p;
}

/** (Sea 37) Held this near her way's end (columns) for this long (seconds), she lies to where she is. */
const LIE_TO = 10, LIE_FOR = 6;
const headingOfYaw = (yaw: number): number => ((((yaw * 180) / Math.PI + 180) % 360) + 360) % 360;

/** How far apart the raid's fleet comes out of the mist (src/life/lights/raid/raid.system.ts FLEET_GAP). */
export const ABREAST = 5;

/** Ship `k`'s place across the fleet's way, as the raid's `fleetFrom` lays them (0, +5, −5, +10, −10). */
export function abreast(k: number): number {
  if (k === 0) return 0;
  return (k % 2 === 1 ? 1 : -1) * ABREAST * Math.ceil(k / 2);
}

/**
 * An assault's longships on their way. Each casts off from her berth in turn (`delay` apart) and rows out to the
 * harbour's mouth along her own short way (`exits[k]`), sets her sail and follows the common way (`way`, from
 * the mouth to the hand-over), drawing abreast of the others once well out (`opening` says how far they may
 * spread at a point: 0 in the narrows, 1 in open sea). The lead lies to at the way's end and the others come up
 * level with her, as the raid's fleet comes out of the mist. Turned back (`goHome`), they sail home the same way
 * to their berths. (Sea 37) Given `hulls`, each keeps off every other hull on the water by the Keeper every ship on a
 * lane has, round it or waiting for it, and comes up to the others later.
 */
export class Voyage {
  /** Seconds since she was told to sail. */
  t = 0;
  /** How far each has gone along her own way (her exit, then the common way). */
  readonly d: number[];
  /** Sailing home to their berths. */
  home = false;
  private readonly full: Way[];
  /** (Sea 37) Every hull on the water but ship `k`'s own (null: she keeps off none). */
  hulls: ((k: number) => readonly HullBox[]) | null = null;
  private readonly kept: (Keeper | undefined)[] = [];
  constructor(
    readonly way: Way,
    readonly exits: readonly Way[],
    readonly speed: number,
    readonly opts: { row?: number; delay?: number; opening?: (s: number) => number } = {},
  ) {
    this.d = exits.map(() => 0);
    this.full = exits.map((e) => new Way([...e.pts, ...way.pts.slice(1)]));
  }

  get ships(): number {
    return this.exits.length;
  }

  /** Every one lies at the way's end. */
  get arrived(): boolean {
    return !this.home && this.full.every((f, k) => this.d[k]! >= f.length - 1e-6 || (this.d[k]! > f.length - LIE_TO && (this.kept[k]?.waited ?? 0) > LIE_FOR));
  }

  /** Every one is back at her berth. */
  get docked(): boolean {
    return this.home && this.d.every((d) => d <= 0);
  }

  /** Seconds the whole voyage takes (the last to leave, rowing out and sailing the way). */
  get seconds(): number {
    const row = this.opts.row ?? 0.9, delay = this.opts.delay ?? 5;
    return Math.max(...this.exits.map((e, k) => k * delay + e.length / row + this.way.length / this.speed));
  }

  goHome(): void {
    this.home = true;
    this.kept.length = 0;
  }

  step(dt: number): void {
    this.t += dt;
    const row = this.opts.row ?? 0.9, delay = this.opts.delay ?? 5;
    for (let k = 0; k < this.d.length; k++) {
      const e = this.exits[k]!.length, L = this.full[k]!.length;
      if (this.home) {
        const v = this.d[k]! > e ? this.speed : row;
        this.d[k] = this.sail(k, Math.max(0, this.d[k]! - v * dt), dt);
      } else if (this.t >= k * delay) {
        const v = this.d[k]! < e ? row : this.speed;
        this.d[k] = this.sail(k, Math.min(L, this.d[k]! + v * dt), dt);
      }
    }
  }

  /** (Sea 37) How far along ship `k` comes toward `want`, round whatever hull is in her way. */
  private sail(k: number, want: number, dt: number): number {
    if (!this.hulls) return want;
    const lane: Lane = (s) => {
      const p = this.lies(k, s);
      return { x: p.x, z: p.z, heading: headingOfYaw(p.yaw) };
    };
    const at = (this.kept[k] ??= new Keeper(LONGSHIP.bow - LONGSHIP.stern, 2 * LONGSHIP.halfBeam, lane, this.d[k]!));
    return at.step(lane, this.full[k]!.length, want, dt, this.hulls(k), null, 2).s;
  }

  /**
   * Ship `k`'s place and heading (yaw as the raid's vessels: 0 faces +z) and whether she is under sail (out of
   * her exit, not yet lying to at the end) or rowing; at her berth before she casts off and once she is back.
   */
  ship(k: number): { x: number; z: number; yaw: number; under: boolean; rowing: boolean } {
    const at = this.lies(k, this.d[k]!), kept = this.kept[k];
    // (Where the Keeper has her: off her way, round a hull.)
    return kept ? { ...at, x: kept.x, z: kept.z, yaw: ((kept.heading - 180) * Math.PI) / 180 } : at;
  }

  /** Ship `k`'s place and heading `d` along her own way. */
  private lies(k: number, d: number): { x: number; z: number; yaw: number; under: boolean; rowing: boolean } {
    const e = this.exits[k]!.length, full = this.full[k]!;
    const p0 = full.at(d);
    // The heading over a few columns either side (a way's corners would swing a ship abreast across it).
    const a = full.at(d - 2), b = full.at(d + 2);
    const hl = Math.hypot(b.x - a.x, b.z - a.z);
    const p = hl > 1e-6 ? { x: p0.x, z: p0.z, dx: (b.x - a.x) / hl, dz: (b.z - a.z) / hl } : p0;
    // Across the common way: opening out once well out of the harbour.
    const sc = d - e;
    const open = sc <= 0 ? 0 : Math.max(0, Math.min(1, (sc - 10) / 20)) * (this.opts.opening?.(sc) ?? 1);
    const side = abreast(k) * open;
    const x = p.x - p.dz * side, z = p.z + p.dx * side;
    const yaw = this.home ? Math.atan2(-p.dx, -p.dz) : Math.atan2(p.dx, p.dz);
    const end = d >= full.length - 1e-6;
    return { x, z, yaw, under: sc > 0 && !(end && !this.home), rowing: d > 0 && (sc <= 0 || (end && !this.home)) };
  }
}
