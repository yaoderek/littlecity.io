// (Sea 17b) A wreck's rocks as they are drawn, and as discs on the water for what must keep off them. Owner: Finds.
//
//   placed     where each piece of the reef is drawn (./finds.system.ts draws from this, so the two never part):
//              the reef under her (`reefMesh`, at the lay's reef spot, 1.6 wide), and on each of the voyage's rock
//              columns the heaped cap (`reefCapMesh`, where the column stands above the water) and the foot of
//              rocks, weed and foam round it (`reefFootMesh`)
//   rocks      every stone of those as a disc (its middle and the radius its two mounds keep within): the salvage
//              boat's road (./road.ts) keeps half its beam of water from each, as it does from land

import { rand } from '@/core/rand';
import { REEF_ROCKS, reefCapRocks, reefFootRocks, STONE_REACH } from '@/parts/lights/finds';
import type { WreckLay } from './layout';

/** A drawn rock on the water: its middle and radius (columns). */
export interface Rock {
  x: number;
  z: number;
  r: number;
}

/** One drawn piece: where, turned how, how wide (horizontal scale), and its look. */
export interface ReefPiece {
  x: number;
  z: number;
  yaw: number;
  wide: number;
  look: number;
}

export interface ReefPlaces {
  /** The reef under her. */
  main: ReefPiece;
  /** On each rock column standing above the water (its top), the heaped rocks. */
  caps: (ReefPiece & { top: number })[];
  /** Round each rock column, at the waterline. */
  feet: ReefPiece[];
}

/** Where the reef's pieces are drawn. `top(x, z)` is a column's ground height; `sea` the water's. */
export function reefPlaces(lay: WreckLay, reef: readonly { x: number; z: number }[], seed: number, top: (x: number, z: number) => number, sea: number): ReefPlaces {
  const caps: ReefPlaces['caps'] = [];
  const feet: ReefPiece[] = [];
  reef.forEach((c, i) => {
    const y = top(c.x, c.z);
    if (y > sea) caps.push({ x: c.x + 0.5, z: c.z + 0.5, yaw: rand(seed, 'cap', c.x, c.z) * 6.28, wide: 1.2, look: i + c.x, top: y });
    feet.push({ x: c.x + 0.5, z: c.z + 0.5, yaw: rand(seed, 'foot', c.x, c.z) * 6.28, wide: 1, look: i });
  });
  return { main: { x: lay.reef.x, z: lay.reef.z, yaw: lay.reef.yaw, wide: 1.6, look: 0 }, caps, feet };
}

/** A piece's own (x, z, r) carried to the world as `place` turns and scales it. */
function carry(p: ReefPiece, list: readonly (readonly number[])[]): Rock[] {
  const c = Math.cos(p.yaw), s = Math.sin(p.yaw);
  return list.map(([x, z, r]) => ({ x: p.x + (x! * c + z! * s) * p.wide, z: p.z + (-x! * s + z! * c) * p.wide, r: r! * STONE_REACH * p.wide }));
}

/** Every stone drawn on a wreck's reef, as discs on the water. */
export function rocksOf(places: ReefPlaces): Rock[] {
  return [
    ...carry(places.main, REEF_ROCKS),
    ...places.caps.flatMap((p) => carry(p, reefCapRocks(p.look))),
    ...places.feet.flatMap((p) => carry(p, reefFootRocks(p.look))),
  ];
}
