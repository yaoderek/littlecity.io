// Her ship as a film sees her (Slice 06): her hull as it is drawn now, whatever she sails, and her crew on its deck.
// Owner: Slice.

import type { LifeStage } from '@/life/api';
import type { Voyage } from '@/empire/voyage/voyage';
import { place } from '@/life/motion/pose';
import type { PoseName } from '@/parts/people/pose';
import { WRECK_SCALE } from '@/parts/lights/landfall';
import { hopeSpec } from '@/parts/lights/hope';
import { hullShape } from '@/parts/actors/boats/hull';
import { hullOf } from '../sea/boat.system';
import { RIG } from '../sea/meshes';
import { drawnHull } from '../ships/fleet.system';
import { Walker } from '../walker';
import { setCrewActs } from './hold';

type V3 = readonly [number, number, number];

export interface HerShape {
  /** Her length and, at `z` along her (her own frame, + to her bow), her half beam and her rail over the water (columns). */
  long: number;
  half(z: number): number;
  rail(z: number): number;
  /** Where an arm would lie across her deck: clear of her masts, before the mainmast. */
  clear: number;
  /** Where three of her crew stand, in her own frame. */
  crew: readonly V3[];
}

const frame = new Array<number>(16).fill(0);
/** Her hull's frame as drawn (its scale in it), or null: not drawn yet. */
export function herFrame(stage: LifeStage, v: Voyage): readonly number[] | null {
  if (v.craft.ship !== null) return (drawnHull(stage, v.craft.ship)?.m as readonly number[] | undefined) ?? null;
  // (Its matrix is its drawing's own scratch: her frame is made from where she lies.)
  const h = hullOf(stage);
  return h ? place(h.x, h.y, h.z, h.yaw, 1, 1, 1, frame) : null;
}

/** Her shape, in columns. */
export function herShape(stage: LifeStage, v: Voyage): HerShape {
  const d = v.craft.ship !== null ? drawnHull(stage, v.craft.ship) : null;
  if (d) {
    const { rig } = d, h = rig.hull, k = Math.hypot(d.m[0]!, d.m[1]!, d.m[2]!) || 1, t = (z: number): number => Math.max(0.02, Math.min(0.98, h.t(z / k)));
    // (The widest gap between what stands on her deck, from her mainmast forward.)
    const at = [...rig.masts.map((m) => m.z), rig.bow * 0.8].sort((a, b) => a - b);
    let clear = 0, wide = 0;
    for (let i = 1; i < at.length; i++) if (at[i]! - at[i - 1]! > wide) [clear, wide] = [(at[i]! + at[i - 1]!) / 2, at[i]! - at[i - 1]!];
    return {
      long: (rig.bow - rig.stern) * k,
      half: (z) => h.outer(t(z), h.rail(t(z))) * k,
      rail: (z) => h.rail(t(z)) * k,
      clear: clear * k,
      crew: rig.crew.slice(0, 3).map((p) => [p[0], p[1], p[2]] as const),
    };
  }
  const h = hullShape(hopeSpec()), S = WRECK_SCALE, t = (z: number): number => Math.max(0.02, Math.min(0.98, h.t(z / S)));
  return {
    long: RIG.bow - RIG.stern,
    half: (z) => h.outer(t(z), h.sheer(t(z))) * S,
    rail: (z) => h.sheer(t(z)) * S,
    clear: RIG.mastZ + (RIG.bow - RIG.mastZ) * 0.42,
    crew: [[0.2, RIG.seat.y - 0.04, RIG.mastZ - 0.74], [-0.06, RIG.seat.y - 0.04, RIG.mastZ - 1.02]],
  };
}

/** Some of her crew, on her deck for as long as a film shows them (in place of her gunners: ./hold.ts). */
export class Crew {
  private t = 0;
  private readonly who: { w: Walker; at: V3 }[];
  constructor(stage: LifeStage, spots: readonly V3[]) {
    setCrewActs(true);
    this.who = spots.map((at, i) => ({ w: new Walker(stage, 0xf11a + i * 53, i + 31), at }));
  }
  /** Each in its pose, turned to (x, z); cheering, they jump, and every other one turns round to the rest. */
  step(m: readonly number[] | null, poses: readonly PoseName[], x: number, z: number, dt: number): void {
    this.t += dt;
    if (!m) return;
    this.who.forEach(({ w, at: p }, i) => {
      const at = { x: m[0]! * p[0] + m[4]! * p[1] + m[8]! * p[2] + m[12]!, y: m[1]! * p[0] + m[5]! * p[1] + m[9]! * p[2] + m[13]!, z: m[2]! * p[0] + m[6]! * p[1] + m[10]! * p[2] + m[14]! };
      const pose = poses[i % poses.length]!, cheers = pose === 'cheer', u = (this.t * 1.55 + i * 0.41) % 1, up = cheers && u < 0.55;
      w.still = up ? 'hop' : pose;
      w.lift = up ? 0.17 * Math.sin((u / 0.55) * Math.PI) : 0;
      w.at(at, Math.atan2(x - at.x, z - at.z) + (cheers && i % 2 === 0 ? 2.2 : 0));
      w.update(dt);
    });
  }
  release(): void {
    setCrewActs(false);
    for (const { w } of this.who) w.release();
  }
}
