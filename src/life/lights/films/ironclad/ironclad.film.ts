// The first ironclad met (Slice 06): the first ships that need no wind. Owner: Slice.
//
//   0 to 2.9 s    over her own rail: far off, smoke stands on the sea, and under it three dark hulls come on in line
//   2.9 to 5.8 s  low on the water before the first of them, its ram in the middle of the picture; and down its side
//   5.8 to 8.4 s  over its quarter: the armoured battery, its funnels, and its steam cries once
//
// Told from her ship, ahead being the way they lie. The ships are the very squadron she has met, where it is (Slice 08: one
// camera, that goes to them, down the side of one, and home); seen again they are the film's own. It plays before a gun is fired.

import { SEA_Y } from '@/core/grid';
import type { Mat4 } from '@/core/mat4';
import { contentOf } from '@/empire/lights/shared/content';
import { directionOf, headingOf } from '@/empire/voyage/sailing';
import type { LifeStage, Signals } from '@/life/api';
import { swellAt, type Swell } from '@/life/boats/afloat';
import { wakeRing } from '@/life/lights/sea/wake.show';
import { fly } from '@/life/motion/pose';
import { ShipBody } from '@/life/ships/body';
import type { PoseName } from '@/parts/people/pose';
import { ironFunnels } from '@/parts/actors/ships/rig';
import { stageIron } from '../../fighting/foes/iron-fleet/acting';
import ironFleet, { FLEET, hullOfIron, type IronKind } from '../../fighting/foes/iron-fleet/iron-fleet.rules';
import { funnelSmoke } from '../../fighting/foes/iron-fleet/iron-fleet.show';
import { billowSails } from '../../ships/billow';
import { soundAt } from '../../sound/hooks';
import { appView } from '../../view';
import { quiet } from '../calm';
import { defineFilm, type FilmKit, type Place } from '../film';
import lines from '../films.lines';
import { Crew, herFrame, herShape } from '../her';
import { pointOf, type Frame, type Shot, type V3 } from '../shots';
import { fleetOf } from '../../ships/fleet.system';
import { clearest, roomBefore, SIDES } from '../wonders/wonder';

const CUT = { ram: 2.9, deck: 5.8, end: 8.4 } as const;
/** Seen again: how far ahead of her the first of them is (columns). */
const LEAD = 24;
const HIDDEN: Mat4 = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, -60, 0, 1];
/** The three: the ironclad leads, a turret ship on either quarter. */
const LINE: readonly { kind: IronKind; across: number; behind: number }[] = [
  { kind: 'ironclad', across: 0, behind: 0 },
  { kind: 'turret', across: -6.5, behind: 4.5 },
  { kind: 'turret', across: 7, behind: 6 },
];

/** One of them as the film finds it: its middle, and the way it heads (unit). */
interface Seen {
  x: number;
  z: number;
  dx: number;
  dz: number;
  kind: IronKind;
}
/** The one of the squadron the view goes to: an ironclad before a turret ship, the nearest first. (Seen again: the film's own.) */
function leader(k: FilmKit, at: Place): Seen {
  const b = k.voyage.boat, here = Math.hypot(b.x - at.x, b.z - at.z) < 1;
  let best: Seen | null = null, least = Infinity;
  for (const s of here ? (contentOf(k.empire, ironFleet)?.ships() ?? []) : []) {
    const d = Math.hypot(s.x - at.x, s.z - at.z) - (s.kind === 'ironclad' ? 14 : 0);
    if (s.sunk || s.mode !== 'line' || Math.hypot(s.x - at.x, s.z - at.z) > SOON || d >= least) continue;
    const [dx, dz] = directionOf(s.heading);
    [best, least] = [{ x: s.x, z: s.z, dx, dz, kind: s.kind }, d];
  }
  if (best) return best;
  const [x, , z] = pointOf({ ...at, side: 1 }, [0, 0, LEAD]), [fx, fz] = directionOf(at.heading);
  return { x, z, dx: -fx, dz: -fz, kind: 'ironclad' };
}

function shots(k: FilmKit, at: Place): readonly Shot[] {
  const her = herShape(k.stage, k.voyage), half = her.long / 2, up = her.rail(0), z = Math.max(1, her.long / 4);
  const s = leader(k, at), long = hullOfIron(s.kind).long, [fx, fz] = directionOf(at.heading);
  /** By the ship: `on` before its middle, `out` to the side the eye goes by on, `u` over the sea. */
  const by = (on: number, out: number, u: number, side: number): V3 => {
    const x = s.x + s.dx * on - s.dz * out * side - at.x, y = s.z + s.dz * on + s.dx * out * side - at.z;
    return [y * fx - x * fz, u, x * fx + y * fz];
  };
  // (Down the side of it where there is open water, and none of the others.)
  const others = (contentOf(k.empire, ironFleet)?.ships() ?? []).filter((o) => !o.sunk && Math.hypot(o.x - s.x, o.z - s.z) > 0.5);
  const shut = (side: number): number => [9, 5, 1, -3, -7].reduce((n, on) => {
    const [x, , w] = pointOf({ ...at, side: 1 }, by(on, 4, 0, side));
    return n + (k.voyage.solid(x, w) ? 1 : 0) + (others.some((o) => Math.hypot(o.x - x, o.z - w) < 5) ? 1 : 0);
  }, 0);
  const side = shut(1) <= shut(-1) ? 1 : -1, look = by(0, 0, 1.5, side);
  // (Over her rail from where none of her other ships stands before the eye.)
  const hers = fleetOf(k.stage).filter((o) => o.id !== k.voyage.craft.ship);
  const eyes = (m: number): V3[] => [pointOf({ ...at, side: 1 }, [2.1 * z * m, 0, -half - 2.6 * z]), pointOf({ ...at, side: 1 }, [2 * z * m, 0, -half - 2 * z])];
  const m = clearest(SIDES, (q) => eyes(q).filter((e) => k.voyage.solid(e[0], e[2])).length, (q) => roomBefore(eyes(q), s, hers));
  return [
    {
      till: CUT.ram,
      from: { eye: [2.1 * z * m, up + 1.7 * z, -half - 2.6 * z], at: look, fov: 34 },
      to: { eye: [2 * z * m, up + 1.55 * z, -half - 2.0 * z], at: look, fov: 31 },
    },
    {
      till: CUT.deck,
      into: 1.5,
      from: { eye: by(long / 2 + 8.4, 2.9, 0.7, side), at: by(long / 2, 0, 1.25, side), fov: 42 },
      to: { eye: by(long / 2 + 5.4, 3.3, 0.9, side), at: by(long / 2 - 1, 0, 1.3, side), fov: 42 },
    },
    {
      till: CUT.end,
      into: 1.5,
      move: 'rest',
      from: { eye: by(-long / 2 - 2.6, 5.2, 3.9, side), at: by(2.5, 0.3, 1.0, side), fov: 44 },
      to: { eye: by(-long / 2 - 3.8, 5.0, 4.3, side), at: by(3.5, 0.3, 0.9, side), fov: 44 },
    },
  ];
}

/** One of them, under steam. */
class Steamer {
  private readonly body: ShipBody;
  private readonly m: Mat4 = new Array<number>(16).fill(0);
  private readonly swell: Swell = { heave: 0, roll: 0, pitch: 0 };
  private readonly tops: readonly (readonly number[])[];
  private smoke: number;
  private wake = 0;
  private spray = 0;
  private n = 0;
  private side = 1;
  constructor(private readonly stage: LifeStage, readonly kind: IronKind, private readonly i: number) {
    this.body = new ShipBody(stage, 'frigate', FLEET.kinds[kind].look, HIDDEN, 1);
    this.body.setAll(1);
    this.tops = ironFunnels(FLEET.kinds[kind].look);
    this.smoke = 0.1 * i;
  }
  step(x: number, z: number, yaw: number, dt: number, signals: Signals): void {
    const { stage, body, m, swell: s } = this, h = hullOfIron(this.kind), scale = FLEET.kinds[this.kind].scale, now = signals.time.seconds;
    const sin = Math.sin(yaw), cos = Math.cos(yaw), w = signals.wind(x, z), along = w.dirX * sin + w.dirZ * cos;
    body.trim(dt, { lee: w.dirX * cos - w.dirZ * sin, along, strength: w.strength }, 1.2);
    swellAt(now, this.i * 0.31, h.long * 0.35, w.strength * 2, s);
    const ox = x - sin * h.mid, oz = z - cos * h.mid;
    fly(ox, SEA_Y + s.heave * 0.5, oz, yaw, s.pitch * 0.5, s.roll * 0.5, scale, m);
    body.pose(m, Math.atan2(w.dirX, w.dirZ), scale);
    billowSails(body, m, 1, along, w.strength, 1, dt, now, 41 + this.i);
    this.smoke -= dt;
    this.wake -= dt;
    this.spray -= dt;
    if (this.smoke <= 0) {
      this.smoke = 0.34;
      for (const f of this.tops) funnelSmoke(stage, ox + (f[0]! * cos + f[2]! * sin) * scale, SEA_Y + f[1]! * scale, oz + (f[2]! * cos - f[0]! * sin) * scale, w, this.i * 40 + this.n++);
    }
    if (this.wake <= 0) {
      this.wake = 0.5;
      wakeRing(stage, x - sin * h.long * 0.45, z - cos * h.long * 0.45, 0.45, 2.8, 1.7);
    }
    // (Its ram throws the sea aside, one side and the other.)
    if (this.spray <= 0) {
      this.spray = 0.3;
      const side = (this.side = -this.side) * 0.3, at = h.long * 0.47;
      wakeRing(stage, x + sin * at + cos * side, z + cos * at - sin * side, 0.3, 1.7, 1.1);
    }
  }
  release(): void {
    this.body.release();
  }
}

/** What will stand behind them is asked for from SOON off, so nothing comes into the picture late; whether it is all there. BY this near it begins as it is (columns). */
const SOON = 70, BY = 29;
/** In sight of her this far off, as the health bar has it (iron-fleet.rules.ts `inSight`). */
const MET = FLEET.sight + 12;
const ask = { x: -1e6, z: -1e6 };
function built(at: Place): boolean {
  const view = appView() as { aheadAt?(x: number, z: number, reach?: number): void; aheadWhole?(): boolean } | undefined;
  if (!view?.aheadAt) return true;
  const [x, , z] = pointOf({ ...at, side: 1 }, [0, 0, LEAD + 12]);
  // (One place asked for while they come on: a new one each frame would never be all there.)
  if (Math.hypot(x - ask.x, z - ask.z) > 14) [ask.x, ask.z] = [x, z];
  view.aheadAt(ask.x, ask.z, 36);
  return view.aheadWhole?.() ?? true;
}

/** Open water from her to them, wide enough for the three. */
function clear(k: FilmKit, f: Frame): boolean {
  for (let h = 6; h <= LEAD + 9; h += 3)
    for (const a of [-8.5, -4, 0, 4, 8.5]) {
      const [x, , z] = pointOf(f, [a, 0, h]);
      if ((h > 14 || Math.abs(a) < 5) && k.voyage.solid(x, z)) return false;
    }
  return true;
}

export default defineFilm({
  id: 'ironclad',
  name: () => lines.line('films.iron-fleet'),
  seconds: CUT.end,
  named: 6.4,
  still: 4.8,
  sided: false,
  due(k) {
    const f = contentOf(k.empire, ironFleet), b = k.voyage.boat;
    if (!f || !quiet(k)) return null;
    // (Before their guns reach her: it is the sight of them, not the fight.)
    let near: { x: number; z: number } | null = null, least = Infinity;
    for (const s of f.ships()) {
      if (s.sunk || s.mode !== 'line') continue;
      const d = Math.hypot(s.x - b.x, s.z - b.z);
      if (d < least) [near, least] = [s, d];
    }
    if (!near || least < FLEET.kinds.turret.arms.reach || least > SOON) return null;
    const at = { x: b.x, z: b.z, heading: headingOf(near.x - b.x, near.z - b.z) }, whole = built(at);
    if (least > MET) return null;
    // (They came over open water; a little to either side of the way they lie will do, if an island is in it.)
    for (const turn of [0, 12, -12, 24, -24, 40, -40, 60, -60, 80, -80]) if (clear(k, { ...at, heading: at.heading + turn, side: 1 })) {
        const place = { ...at, heading: at.heading + turn };
        return whole || least < BY ? place : null;
      }
    return null;
  },
  shots,
  open(k, f, again) {
    const { stage, voyage } = k, her = herShape(stage, voyage), crew = new Crew(stage, her.crew), first = leader(k, f);
    if (again) stageIron(stage, true);
    const line = !again ? [] : LINE.map((l, i) => new Steamer(stage, l.kind, i));
    const o = pointOf(f, [0, 0, 0]), to = pointOf(f, [0, 0, -1]), yaw = Math.atan2(to[0] - o[0], to[2] - o[2]);
    let cried = 0;
    return {
      ready: () => built(f),
      step(t, dt, signals) {
        built(f);
        line.forEach((s, i) => {
          const [x, , z] = pointOf(f, [LINE[i]!.across, 0, LEAD + LINE[i]!.behind]);
          s.step(x, z, yaw, dt, signals);
        });
        const { x, z } = first;
        if (cried === 0 && t > 0.5) {
          cried = 1;
          soundAt(stage, 'horn', { x: f.x, z: f.z }, { gain: 0.35, rate: 0.62 });
        } else if (cried === 1 && t > CUT.deck + 0.25) {
          cried = 2;
          soundAt(stage, 'horn', { x, z }, { gain: 0.9, rate: 0.62 });
        }
        crew.step(herFrame(stage, voyage), t < 1.6 ? LOOK : STARE, x, z, dt);
      },
      leave: () => crew.leave(),
      after: () => !crew.gone,
      close() {
        for (const s of line) s.release();
        if (again) stageIron(stage, false);
        crew.release();
      },
    };
  },
});

const LOOK: readonly PoseName[] = ['look', 'stand', 'look'];
const STARE: readonly PoseName[] = ['hat', 'look', 'stand'];
