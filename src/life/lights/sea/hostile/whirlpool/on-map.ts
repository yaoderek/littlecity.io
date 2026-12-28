// The whirlpools she has found, for the maps (Look 12b): drawn by the map itself (src/render/map-whirls.ts), named by whoever
// writes a map's names. Found as an island is: once she has explored the water of one, and then for good. Owner: Look.

import { seenNear } from '@/render/maplabels';
import lines from './whirlpool.lines';
import { WHIRLPOOLS, type Whirlpool } from './whirlpool.rules';

export const whirlName = (id: string): string => lines.line(`whirlpool.name.${id}` as 'whirlpool.name.maw');

/** `seen`: the light field's explored ground (columns). */
export const whirlsFound = (seen: (x: number, z: number) => boolean): Whirlpool[] => WHIRLPOOLS.filter((p) => seenNear(seen, p.x, p.z, p.r));
