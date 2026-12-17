// (Fighting 14) Where a ball strikes flesh, not timber: the kraken's drawing (./kraken.show.ts) says where its arms and
// head stand, so the guns' drawings (her gun's, sea/acts/gun.show.ts; the fleet's, ../fleet/fleet.show.ts) leave out
// their splinters there and the kraken draws its own hit (a spray and a puff of ink). Owner: Fighting.
//
// (Fighting 18: "every part should be shootable") Her aim meets the kraken where it stands: the drawing says where a
// ray from the eye first meets an arm or its head as drawn (`claimFleshRay`), and the helm's aim (sea/start.ts
// `aimTarget`) stops there, as on a wall, so the crosshair over an arm's top aims at that arm, not the sea behind it.

/** Each stage's answer: is (x, z) on the kraken now? */
const asked = new WeakMap<object, (x: number, z: number) => boolean>();

/** Where a ray first meets the kraken as drawn: its point and how far along the ray (in the ray's own steps). */
export interface FleshHit {
  x: number;
  y: number;
  z: number;
  t: number;
}

/** Each stage's ray test: origin, direction (not of length 1), the farthest step; the hit written into `out`. */
type RayTest = (ox: number, oy: number, oz: number, dx: number, dy: number, dz: number, far: number, out: FleshHit) => boolean;
const rays = new WeakMap<object, RayTest>();

/** The kraken's drawing says where it stands (null: it stands nowhere). */
export function claimFlesh(stage: object, at: ((x: number, z: number) => boolean) | null, ray: RayTest | null = null): void {
  if (at) asked.set(stage, at);
  else asked.delete(stage);
  if (ray) rays.set(stage, ray);
  else rays.delete(stage);
}

/** A ball falling at (x, z) strikes the kraken, not a hull: no splinters. */
export function fleshAt(stage: object, x: number, z: number): boolean {
  return asked.get(stage)?.(x, z) === true;
}

const hit: FleshHit = { x: 0, y: 0, z: 0, t: 0 };
/**
 * Where a ray from the eye (origin o, direction d) first meets the kraken as drawn, within `far` of the ray's steps,
 * or null. The answer is one object, written again at each ask: read it at once.
 */
export function fleshOnRay(stage: object, o: readonly number[], d: readonly number[], far: number): Readonly<FleshHit> | null {
  const r = rays.get(stage);
  return r && r(o[0]!, o[1]!, o[2]!, d[0]!, d[1]!, d[2]!, far, hit) ? hit : null;
}
