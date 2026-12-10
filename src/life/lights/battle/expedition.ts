// An expedition from "Send the fleet" to the fort's beacon (design 11.4; CONTRACTS Stage 5a). Owner: Battle.
// Pure of the page: the rules (src/empire/lights-api.ts) and the world come in through `ExpeditionHost`; the
// shell (./start.ts) steps it, the drawing (./battle.system.ts) shows it, the flagship's helm
// (src/empire/jobs/flagship.ts) steers and fires.
//
//   sail      the rules' `fleetSailed`: the ships with the flagship gather where they lie and set out for the
//             fort's anchorage in loose line astern, the flagship along the course by herself until the player
//             takes her helm (then she is theirs). "Sail on" passes the voyage at once (a long one)
//   battle    the flagship within SEA.sighted of their harbour: `battleBegun` (how many of theirs come out),
//             the horn; the sea fight (./fight.ts). Over: `battleOver` once
//   approach  won, with squads aboard: the fleet sails on to the anchorage off the landing beach
//   landing   `landing`; the boats, the march, the gate, the brawls (./landing.ts); the flagship's balls ashore
//             go to the gate and the palisade. At the beacon "Relight": `fortTaken` (the great light, to the
//             field), or beaten ashore: `fortLost`
//   home      the survivors sail home to where they gathered; then `done` (the ships' own drawing takes them)
//
// After a reload `expedition()` says where it stood: `sailing` starts the voyage again from home, `battle` the
// fight again just short of their harbour (their ships coming out at once), `landing` the landing again with the
// fleet at the anchorage.

import type { Light } from '@/empire/light';
import type { BattleResult, Empire, NationId } from '@/empire/lights-api';
import { headingOf, type SeaWind, type Solid } from '@/empire/voyage/sailing';
import type { FortSite } from './fort';
import { SeaFight, type FightEvent } from './fight';
import { LandFight } from './landing';
import { courseTo, sailOn, voyageSeconds, type Pt } from './passage';
import { SEA } from './tuning';

/** The rules the expedition calls (the real Empire has them all). */
export type BattleRules = Pick<Empire, 'on' | 'ships' | 'squads' | 'nations' | 'expedition' | 'battleBegun' | 'battleOver' | 'landing' | 'fortTaken' | 'fortLost'>;

export interface ExpeditionHost {
  rules: BattleRules;
  fort(nation: NationId): FortSite | null;
  solid: Solid;
  height: Uint8Array;
  size: number;
  /** Land a soldier may stand on (the terrain above the sea). */
  ground(x: number, z: number): boolean;
  /** Where a ship of the player's lies now (the ships' own drawing), or null. */
  lying(id: number): { x: number; z: number; heading: number } | null;
  /** Where the fleet gathers when a ship's place is not known (off the player's pier). */
  gather(): Pt;
  wind(x: number, z: number): SeaWind;
}

export type ExpeditionPhase = 'sail' | 'battle' | 'approach' | 'landing' | 'home' | 'done';

export type ExpeditionEvent =
  | { type: 'sailed'; seconds: number }
  | { type: 'sighted'; ships: number }
  | { type: 'over'; won: boolean; result: BattleResult }
  | { type: 'landed' }
  | { type: 'relit'; light: Light | null }
  | { type: 'fort-lost' }
  | { type: 'home' };

export class Expedition {
  phase: ExpeditionPhase = 'sail';
  readonly sea: SeaFight;
  land: LandFight | null = null;
  readonly fort: FortSite;
  /** Where they set out from (home again at the end). */
  readonly from: Pt;
  /** Seconds of the voyage left to the sighting at the start (for "Sail on"). */
  readonly voyage: number;
  /** The player's steer and throttle at the flagship's helm (null: she sails by herself). */
  helm: { steer: number; throttle: number } | null = null;
  /** The player took her off her course (she is theirs until the next phase). */
  private steered = false;
  events: ExpeditionEvent[] = [];
  /** Seconds in this phase. */
  t = 0;
  private reported = false;

  constructor(
    private host: ExpeditionHost,
    readonly nation: NationId,
    ships: readonly number[],
    resume: 'sailing' | 'battle' | 'landing' | null = null,
    seed = 1,
  ) {
    const fort = host.fort(nation);
    if (!fort) throw new Error('battle: no fort for ' + nation);
    this.fort = fort;
    const rules = host.rules;
    const all = rules.ships();
    const flagFirst = [...ships].sort((a, b) => (a === ships[0] ? -1 : b === ships[0] ? 1 : 0));
    const g = host.gather();
    const ours = flagFirst
      .map((id, i) => {
        const s = all.find((x) => x.id === id);
        if (!s || (s.kind !== 'cog' && s.kind !== 'galleon')) return null;
        const at = host.lying(id) ?? { x: g.x + i * 2.5, z: g.z + i * 2.5, heading: headingOf(fort.anchorage.x - g.x, fort.anchorage.z - g.z) };
        return { id, kind: s.kind, x: at.x, z: at.z, heading: at.heading, squads: s.aboard?.length ?? 0 };
      })
      .map((o, i, all) => {
        // Two lying in the same place (a drawing not yet settled): the later eased off a ship's length, on open water.
        if (!o) return o;
        for (let k = 0; k < i; k++) {
          const p = all[k];
          if (!p || Math.hypot(p.x - o.x, p.z - o.z) > 2) continue;
          for (const [dx, dz] of [[3, 0], [-3, 0], [0, 3], [0, -3], [4, 4], [-4, -4]] as const) {
            if (host.solid(o.x + dx, o.z + dz)) continue;
            o.x += dx;
            o.z += dz;
            break;
          }
        }
        return o;
      })
      .filter((x): x is NonNullable<typeof x> => x !== null);
    this.sea = new SeaFight({ solid: host.solid, seed, ours, route: (a, b) => courseTo(host.height, host.size, a, b, 2, 4) });
    this.sea.home = fort.harbour;
    const flag = this.sea.flagship;
    this.from = flag ? { x: flag.boat.x, z: flag.boat.z } : g;
    const course = (flag && courseTo(host.height, host.size, this.from, fort.anchorage)) || [fort.anchorage];
    this.sea.course = course;
    this.voyage = voyageSeconds(this.from, course, fort.harbour);
    this.sea.onShore = (x, z) => this.land?.ball(x, z);
    if (resume === 'battle') {
      this.place(sailOn(this.from, course, fort.harbour, SEA.sighted, 2));
      const n = rules.nations().find((x) => x.id === nation)?.strength ?? 4;
      this.sight(n);
    } else if (resume === 'landing') {
      this.anchor();
      this.toLanding();
    } else this.events.push({ type: 'sailed', seconds: this.voyage });
  }

  /** "Sail on": the voyage passes at once, to just short of their ships coming out (`short` columns short). */
  sailOn(short = 3): boolean {
    if (this.phase !== 'sail' || this.sea.begun) return false;
    const f = this.sea.flagship;
    if (!f) return false;
    this.place(sailOn({ x: f.boat.x, z: f.boat.z }, this.sea.course, this.fort.harbour, SEA.sighted, short));
    this.t = Math.max(this.t, 3);
    return true;
  }

  /** The fleet laid down at a point of its course: the flagship there, the rest astern of her in line. */
  private place(p: { at: Pt; heading: Pt; left: Pt[] }): void {
    const h = headingOf(p.heading.x, p.heading.z);
    const dx = p.heading.x, dz = p.heading.z;
    const l = Math.hypot(dx, dz) || 1;
    this.sea.trail = [];
    let i = 0;
    for (const s of this.sea.hulls) {
      if (s.side !== 'ours' || s.state !== 'fighting') continue;
      let x = p.at.x - (dx / l) * i * 6, z = p.at.z - (dz / l) * i * 6;
      for (let k = 0; k < 8 && this.host.solid(x, z); k++) [x, z] = [x + (p.at.x - x) * 0.3, z + (p.at.z - z) * 0.3];
      Object.assign(s.boat, { x, z, heading: h, speed: 1.5 });
      i++;
    }
    for (let k = 20; k >= 0; k--) this.sea.trail.push({ x: p.at.x - (dx / l) * k, z: p.at.z - (dz / l) * k });
    if (p.left.length) this.sea.course = p.left;
  }

  /** The fleet at anchor off the beach: the flagship at the anchorage, the rest abreast of her along the coast. */
  private anchor(): void {
    const a = this.fort.anchorage, b = this.fort.beach;
    const ox = a.x - b.x, oz = a.z - b.z, l = Math.hypot(ox, oz) || 1;
    const sx = -oz / l, sz = ox / l;
    const h = headingOf(sx, sz);
    let i = 0;
    for (const s of this.sea.hulls) {
      if (s.side !== 'ours' || s.state !== 'fighting') continue;
      const k = i === 0 ? 0 : (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 5.5;
      let x = a.x + sx * k, z = a.z + sz * k;
      for (let n = 0; n < 8 && this.host.solid(x, z); n++) [x, z] = [x + (ox / l) * 1.5, z + (oz / l) * 1.5];
      Object.assign(s.boat, { x, z, heading: h, speed: 0 });
      i++;
    }
    this.sea.trail = [{ x: a.x, z: a.z }];
    this.sea.course = [];
  }

  /** Their ships come out. */
  private sight(n: number): void {
    const f = this.sea.flagship;
    this.sea.sortie(n, this.fort.harbour, f ? { x: f.boat.x, z: f.boat.z } : this.fort.anchorage);
    this.go('battle');
    this.events.push({ type: 'sighted', ships: n });
  }

  private go(p: ExpeditionPhase): void {
    this.phase = p;
    this.t = 0;
    this.steered = false;
  }

  private toLanding(): void {
    const rules = this.host.rules;
    rules.landing(this.nation);
    const ex = rules.expedition();
    const squads = rules.squads().filter((q) => ex?.squads.includes(q.id) && q.state === 'ashore').length;
    const garrison = rules.nations().find((x) => x.id === this.nation)?.garrison ?? 16;
    this.sea.anchored = true;
    this.land = new LandFight(this.fort, squads * 8, garrison, this.host.ground);
    this.go('landing');
    this.events.push({ type: 'landed' });
  }

  /** E or the pill: "Relight" at the beacon. */
  relight(): Light | null {
    if (!this.land || !this.land.relight()) return null;
    const light = this.host.rules.fortTaken(this.nation);
    this.events.push({ type: 'relit', light });
    return light;
  }

  /** Once a frame. */
  step(dt: number): void {
    this.t += dt;
    const sea = this.sea;
    const f = sea.flagship;
    // The player steering takes her off her course for this phase; a still helm lets her sail on by herself.
    if (this.helm && (Math.abs(this.helm.steer) > 0.05 || Math.abs(this.helm.throttle) > 0.05)) this.steered = true;
    const helm = this.helm && (this.steered || this.phase === 'battle') ? this.helm : null;
    const w = f ? this.host.wind(f.boat.x, f.boat.z) : { dirX: 1, dirZ: 0, strength: 0.5 };
    // A moment to gather before setting out.
    if (this.phase === 'sail' && this.t < 3 && !this.steered) for (const h of sea.hulls) h.boat.throttle = 0;
    sea.step(dt, w, this.phase === 'sail' && this.t < 3 && !this.steered ? { steer: 0, throttle: 0 } : helm);
    this.land?.step(dt);
    switch (this.phase) {
      case 'sail':
        if (f && Math.hypot(f.boat.x - this.fort.harbour.x, f.boat.z - this.fort.harbour.z) < SEA.sighted) this.sight(this.host.rules.battleBegun(this.nation));
        break;
      case 'battle':
        if (sea.result && !this.reported) {
          this.reported = true;
          const r: BattleResult = { theirsLost: sea.result.theirsLost, oursLost: sea.result.oursLost, won: sea.result.won };
          this.host.rules.battleOver(this.nation, r);
          this.events.push({ type: 'over', won: r.won, result: r });
          const ex = this.host.rules.expedition();
          if (ex && ex.phase === 'landing') {
            sea.course = courseTo(this.host.height, this.host.size, f ? { x: f.boat.x, z: f.boat.z } : this.fort.anchorage, this.fort.anchorage) ?? [this.fort.anchorage];
            this.go('approach');
          } else this.goHome();
        }
        break;
      case 'approach':
        if (f && Math.hypot(f.boat.x - this.fort.anchorage.x, f.boat.z - this.fort.anchorage.z) < 3.5) this.toLanding();
        else if (this.t > 90) {
          // (Never stuck: she is put at the anchorage after a minute and a half.)
          this.anchor();
          this.toLanding();
        }
        break;
      case 'landing': {
        const land = this.land!;
        if (land.phase === 'away') {
          this.host.rules.fortLost(this.nation);
          this.events.push({ type: 'fort-lost' });
          this.goHome();
        } else if (land.phase === 'lit' && land.t > 6) this.goHome();
        break;
      }
      case 'home':
        if (!f || (sea.course.length === 0 && Math.hypot(f.boat.x - this.from.x, f.boat.z - this.from.z) < 4) || this.t > 150) {
          this.go('done');
          this.events.push({ type: 'home' });
        }
        break;
      default:
        break;
    }
  }

  private goHome(): void {
    const f = this.sea.flagship;
    this.sea.anchored = false;
    this.sea.course = f ? (courseTo(this.host.height, this.host.size, { x: f.boat.x, z: f.boat.z }, this.from) ?? [this.from]) : [];
    this.go('home');
  }

  /** What happened at sea since the last look (the drawing's, the sounds'). */
  drain(): FightEvent[] {
    const e = this.sea.events;
    this.sea.events = [];
    return e;
  }
}
