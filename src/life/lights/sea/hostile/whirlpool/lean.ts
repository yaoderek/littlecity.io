// (Look 12) A ship in a whirlpool rides the slope of its wall: how far she is let down there and how she leans, from the
// water under her bow, her stern and her two sides (src/render/whirl.ts whirlDrop). For the ships' drawings
// (../../../fighting/wonder-fights/swell.ts waveSwellOf). Only seen: what the current does to her is ./whirlpool.rules.ts.

import type { Swell } from '@/life/boats/afloat';
import { WHIRL, whirlDrop } from '@/render/whirl';
import { throatNow } from '../wild';
import { WHIRLPOOLS } from './whirlpool.rules';

/** Half a hull's length and beam as the wall is felt (columns). */
const LONG = 1.7, BEAM = 0.7;

export function leanInWhirl(x: number, z: number, yaw: number, out: Swell): void {
  const throat = throatNow();
  for (const p of throat ? [throat, ...WHIRLPOOLS] : WHIRLPOOLS) {
    const dx = x - p.x, dz = z - p.z, reach = p.r * WHIRL.out + LONG;
    if (Math.abs(dx) > reach || Math.abs(dz) > reach) continue;
    const s = Math.sin(yaw), c = Math.cos(yaw), at = (on: number, side: number): number => whirlDrop(Math.hypot(dx + s * on + c * side, dz + c * on - s * side), p.r);
    const bow = at(LONG, 0), stern = at(-LONG, 0), left = at(0, BEAM), right = at(0, -BEAM);
    out.heave += (bow + stern + left + right) / 4;
    out.pitch += Math.atan2(bow - stern, 2 * LONG);
    out.roll += Math.atan2(left - right, 2 * BEAM);
    return;
  }
}
