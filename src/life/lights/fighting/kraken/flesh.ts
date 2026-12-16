// (Fighting 14) Where a ball strikes flesh, not timber: the kraken's drawing (./kraken.show.ts) says where its arms and
// head stand, so the guns' drawings (her gun's, sea/acts/gun.show.ts; the fleet's, ../fleet/fleet.show.ts) leave out
// their splinters there and the kraken draws its own hit (a spray and a puff of ink). Owner: Fighting.

/** Each stage's answer: is (x, z) on the kraken now? */
const asked = new WeakMap<object, (x: number, z: number) => boolean>();

/** The kraken's drawing says where it stands (null: it stands nowhere). */
export function claimFlesh(stage: object, at: ((x: number, z: number) => boolean) | null): void {
  if (at) asked.set(stage, at);
  else asked.delete(stage);
}

/** A ball falling at (x, z) strikes the kraken, not a hull: no splinters. */
export function fleshAt(stage: object, x: number, z: number): boolean {
  return asked.get(stage)?.(x, z) === true;
}
