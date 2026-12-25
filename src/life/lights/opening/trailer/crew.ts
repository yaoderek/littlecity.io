// Her boat and the two aboard, as the film draws them (Slice 07). Owner: Slice.

import { mul, pose, type M4, type V3 } from '../../films/ink/maths';
import type { InkStage, ThingOpts } from '../../films/ink/stage';
import type { Props } from './trailer';

export interface BoatPose {
  at: V3;
  yaw: number;
  pitch?: number;
  roll?: number;
  /** She is drawn the other way round (the film is seen in a mirror, and the game's own hull is about to be her). */
  mirror?: boolean;
  /** How full her sail is (1), and how far her mast has gone over (0 to 1). */
  fill?: number;
  fall?: number;
  /** The two on their feet, looking up. */
  up?: boolean;
  none?: boolean;
  /** Her lantern, 0 at the masthead to 1 held up in the hand of one of the two. */
  hand?: number;
}
export const boatM = (b: BoatPose): M4 => pose(b.at[0], b.at[1], b.at[2], b.yaw, b.pitch ?? 0, b.roll ?? 0, b.mirror ? [-1, 1, 1] : 1);
/** A point of her, in the film. */
export const ofBoat = (m: M4, p: V3): [number, number, number] => [m[0]! * p[0] + m[4]! * p[1] + m[8]! * p[2] + m[12]!, m[1]! * p[0] + m[5]! * p[1] + m[9]! * p[2] + m[13]!, m[2]! * p[0] + m[6]! * p[1] + m[10]! * p[2] + m[14]!];
const mastM = (b: BoatPose, props: Pick<Props, 'boat'>, m: M4): M4 => {
  const f = (b.fall ?? 0) ** 2, a = props.boat.at.mastAt;
  return mul(m, pose(a[0] + f * 0.3, a[1] - f * 0.35, a[2], 0, f * 0.5, -f * 1.85));
};
/** The hand that holds her lantern once the mast has gone. */
export const HELD: V3 = [0.2, 1.02, -0.32];
/** Where her lantern hangs from: the masthead; when the mast goes, up through the air and into a hand. */
export function hookOf(b: BoatPose, props: Pick<Props, 'boat'>): V3 {
  const B = props.boat.at, m = boatM(b), a = ofBoat(mastM(b, props, m), [0, B.lampAt[1] - B.mastAt[1], B.lampAt[2] - B.mastAt[2]]), k = b.hand ?? 0;
  if (k <= 0) return a;
  const h = ofBoat(m, HELD);
  return [a[0] + (h[0] - a[0]) * k, a[1] + (h[1] - a[1]) * k + Math.sin(Math.PI * k) * 0.5, a[2] + (h[2] - a[2]) * k];
}
/** Where its light is. */
export function lampOf(b: BoatPose, props: Pick<Props, 'boat'>): V3 {
  const h = hookOf(b, props);
  return [h[0], h[1] - 0.14, h[2]];
}
const lampM = (b: BoatPose, props: Props, mm: M4, fore: number): M4 => {
  if (!b.hand) return mul(mm, pose(0, props.boat.at.lampAt[1] - props.boat.at.mastAt[1], fore));
  const h = hookOf(b, props);
  return pose(h[0], h[1], h[2], b.yaw, 0, 0.12 * Math.sin(b.at[0] * 3));
};
export function drawBoat(ink: InkStage, props: Props, b: BoatPose, t: number, o: ThingOpts = {}): M4 {
  const m = boatM(b), B = props.boat, mm = mastM(b, props, m), fill = (b.fill ?? 1) * (1 + 0.07 * Math.sin(Math.floor(t * 12) * 1.9)), up = B.at.sailAt[1] - B.at.mastAt[1], fore = B.at.sailAt[2] - B.at.mastAt[2], fall = b.fall ?? 0;
  ink.things([[B.hull, m], [B.mast, mm], [B.sail, mul(mm, pose(0, up, fore, -fall * 1.25, 0, 0, [1, 1 - 0.45 * fall, Math.max(0.05, fill)]))], [B.lamp, lampM(b, props, mm, fore)]], { glow: [1, 0.86, 0.45], ...o });
  if (!b.none) (b.up ? props.up : props.two).forEach((p, i) => ink.things([[p, mul(m, pose(props.seats[i]![0], b.up ? 0.08 : props.seats[i]![1], props.seats[i]![2] + (b.up ? 0.25 : 0), b.up ? 0.2 * i : 0))]], { ...o, inkAdd: 700 + i * 90 }));
  return m;
}
