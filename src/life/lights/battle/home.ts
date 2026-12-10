// Their assault met at sea (CONTRACTS Stage 5a, deliverable 5). Owner: Battle.
//
// When their longships come for the town (the Defence owner's raid plays them: src/life/lights/raid/), the
// player's warships at home (a cog's gun, a galleon's broadsides; not those away with the fleet) put out from
// where they lie and fight them by themselves: the sea fight's own tactics (./fight.ts), the raid's longships
// as puppets (the raid moves and draws them; a ball that strikes one is the raid's hit, as a gun's is). The
// player may take the flagship's helm (or the first warship's) and fight there with the same job. When no
// longship is left afloat, they sail back to where they lay and the Ships owner's drawing takes them again.

import type { Empire } from '@/empire/lights-api';
import type { SeaWind, Solid } from '@/empire/voyage/sailing';
import type { LifeStage } from '@/life/api';
import { hitLongship } from '@/life/cannon/hit';
import { raidsOf } from '@/life/raid/raids';
import { SeaFight, type Hull } from './fight';

export interface HomeHost {
  stage: LifeStage;
  rules: Pick<Empire, 'ships' | 'flagship' | 'expedition'>;
  solid: Solid;
  lying(id: number): { x: number; z: number; heading: number } | null;
  /** An expedition is out (its ships are not at home). */
  busy(): boolean;
  wind(x: number, z: number): SeaWind;
}

/** Seconds a longship must be about before the warships put out (they are seen coming). */
const PUT_OUT = 2;

export class HomeWaters {
  sea: SeaFight | null = null;
  helm: { steer: number; throttle: number } | null = null;
  /** Where each ship lay (they sail back there). */
  private from = new Map<number, { x: number; z: number }>();
  private seen = 0;
  private back = 0;
  private puppets = new Map<object, Hull>();
  private n = 0;

  constructor(private host: HomeHost) {}

  /** The raid's longships still afloat (and the raid they belong to). */
  private longships(): { raid: ReturnType<typeof raidsOf>['list'][number]; v: NonNullable<ReturnType<typeof raidsOf>['list'][number]['ship']> }[] {
    const out = [];
    for (const raid of raidsOf(this.host.stage).list) {
      const v = raid.ship;
      if (!v || raid.ended || v.hurt >= 3 || v.sink > 0.2 || raid.shipState === 'gone' || raid.shipState === 'sunk') continue;
      out.push({ raid, v });
    }
    return out;
  }

  step(dt: number): void {
    const ships = this.longships();
    if (!this.sea) {
      this.seen = ships.length ? this.seen + dt : 0;
      if (this.seen < PUT_OUT || this.host.busy()) return;
      const flag = this.host.rules.flagship;
      const war = this.host.rules.ships().filter((s) => (s.kind === 'cog' || s.kind === 'galleon') && s.state !== 'building' && (s.guns ?? 0) > 0);
      war.sort((a, b) => (a.id === flag ? -1 : b.id === flag ? 1 : a.id - b.id));
      const ours = war
        .map((s) => {
          const at = this.host.lying(s.id);
          return at ? { id: s.id, kind: s.kind as 'cog' | 'galleon', x: at.x, z: at.z, heading: at.heading, squads: s.aboard?.length ?? 0 } : null;
        })
        .filter((o): o is NonNullable<typeof o> => o !== null);
      if (!ours.length) return;
      this.from = new Map(ours.map((o) => [o.id, { x: o.x, z: o.z }]));
      this.sea = new SeaFight({ solid: this.host.solid, seed: 77 + this.n++, ours });
      this.puppets.clear();
      this.back = 0;
    }
    const sea = this.sea;
    // The raid's longships: new ones joined, each placed where the raid has her; gone ones out of the fight.
    const live = new Set<object>();
    for (const { raid, v } of ships) {
      live.add(v);
      let h = this.puppets.get(v);
      if (!h) {
        h = sea.addPuppet(-1000 - this.puppets.size, v.x, v.z, headingOfYaw(v.yaw), { hit: () => void hitLongship(raid, v) });
        this.puppets.set(v, h);
      }
      const was = { x: h.boat.x, z: h.boat.z };
      h.boat.x = v.x;
      h.boat.z = v.z;
      h.boat.heading = headingOfYaw(v.yaw);
      h.boat.speed = dt > 0 ? Math.hypot(v.x - was.x, v.z - was.z) / dt : 0;
    }
    for (const [v, h] of this.puppets) if (!live.has(v) && h.state === 'fighting') h.state = 'sunk';
    const w = this.host.wind(sea.flagship?.boat.x ?? 0, sea.flagship?.boat.z ?? 0);
    sea.step(dt, w, this.helm);
    // None of theirs left: home to where they lay; then the ships' own drawing takes them.
    if (!ships.length) {
      if (this.back === 0) {
        const f = sea.flagship;
        const home = f ? this.from.get(f.id) : null;
        sea.course = home ? [home] : [];
        sea.result ??= { won: true, theirsLost: this.puppets.size, oursLost: [], prizes: 0 };
      }
      this.back += dt;
      const f = sea.flagship;
      const home = f ? this.from.get(f.id) : null;
      if (!f || !home || Math.hypot(f.boat.x - home.x, f.boat.z - home.z) < 2.5 || this.back > 60) this.sea = null;
    }
  }

  dispose(): void {
    this.sea = null;
  }
}

/** A drawn vessel's yaw (bow +Z turned by yaw) as the boat's heading in degrees. */
function headingOfYaw(yaw: number): number {
  return ((((yaw - Math.PI) * 180) / Math.PI) % 360 + 360) % 360;
}
