// A hostile sea at her helm (Sea 30): what the water does to her own ship, handed to the voyage by the sea
// (../start.ts, once a frame, after the deck's set). Owner: Sea.
//
//   a whirlpool  its current (./whirlpool/whirlpool.rules.ts `flowAt`) carries her round and in and turns her bow with
//                it; the rules take her at its eye.
//   rough water  (./rough-sea/rough-sea.rules.ts `roughAt`) her way slower (ROUGH.slow at the worst), and the seas yaw
//                her bow about (CARRY.yaw degrees a second at the worst, two uneven beats), so her helm is heavier.
//   a storm's wind, a great sea  (Sea 51) shove her and swing her bow (`shoveAt`).
//   a wonder's fight  (Fighting 25: ../../fighting/wonder-fights) its wave or its current carries her (`push`).
// Moved only where her hull fits and lies no deeper in another hull than she does now (Sea 14), as the deck's set is.

import { boatOf } from '@/empire/lights/sea/boats';
import type { Empire } from '@/empire/lights-api';
import { contentOf } from '@/empire/lights/shared/content';
import { heldByKite } from '../treasure/items.rules';
import { deepestIn, HULL_GAP, hullFits, hullOf as craftHull, type Boat, type HullBox } from '@/empire/voyage/sailing';
import type { Voyage } from '@/empire/voyage/voyage';
import wonderFights from '../../fighting/wonder-fights/wonder-fights.rules';
import roughSea, { ROUGH } from './rough-sea/rough-sea.rules';
import whirlpool, { throwOut } from './whirlpool/whirlpool.rules';

export const CARRY = {
  /** Degrees a second the seas yaw her bow at the worst of rough water. */
  yaw: 15,
} as const;

/** How the sea is at her ship now (for the drawing and the aim): 0 to 1 rough, and the whirlpool's pull (0 to 1). */
export interface SeaAtHer {
  rough: number;
  pull: number;
}

/** The share of her pace rough water leaves her at a point (1 on calm water). */
export function roughPace(empire: Empire, x: number, z: number, kind = '', keel = 1, ship: number | null = null): number {
  if (heldByKite(empire, { kind, ship })) return 1;
  const r = (contentOf(empire, roughSea)?.roughAt(x, z) ?? 0) * (empire.lightPower('calm') ?? 1) * (boatOf(kind)?.steady ?? 1) * keel;
  return 1 - (1 - ROUGH.slow) * r;
}

/** One frame of the sea on her ship at the helm; `clock` seconds (its own, for the yaw's beats). */
export function carryHer(empire: Empire, voyage: Voyage, dt: number, clock: number, keel = 1): SeaAtHer {
  const b = voyage.boat as Boat;
  const out: SeaAtHer = { rough: 0, pull: 0 };
  if (!voyage.helm || voyage.course || voyage.sailingIn || !(dt > 0)) return out;
  // (Fighting 60) In a giant's hand: she is where it has her, her bow as it was.
  const held = contentOf(empire, wonderFights)?.held;
  if (held) {
    Object.assign(b, { x: held.x, z: held.z, speed: 0 });
    return out;
  }
  // (Lighthouses 10) With the Upside-Down City's light lit, both take her with a share of their strength.
  // (Sea 43) So does a paddle steamer, whoever's light is lit.
  const calm = (empire.lightPower('calm') ?? 1) * (boatOf(voyage.craft.kind)?.steady ?? 1) * keel * (heldByKite(empire, voyage.craft) ? 0 : 1);
  const rough = (contentOf(empire, roughSea)?.roughAt(b.x, b.z) ?? 0) * calm;
  const swirl = contentOf(empire, whirlpool)?.flowAt(b.x, b.z) ?? null;
  const flow = swirl && calm < 1 ? { ...swirl, u: swirl.u * calm, vx: swirl.vx * calm, vz: swirl.vz * calm, turn: swirl.turn * calm } : swirl;
  // (Sea 51) Too light to be swallowed: the first boat is spun round and thrown out again.
  if (flow && voyage.craft.kind === 'first') throwOut(flow, b.x, b.z, contentOf(empire, whirlpool)?.nearest(b.x, b.z)?.pool);
  out.rough = rough;
  out.pull = flow?.u ?? 0;
  let heading = b.heading;
  if (rough > 0.01) heading += (Math.sin(clock * 0.71) * 0.7 + Math.sin(clock * 1.37 + 1.3) * 0.3) * CARRY.yaw * rough * dt;
  if (flow) heading += flow.turn * dt;
  const blown = calm > 0 ? contentOf(empire, roughSea)?.shoveAt(b.x, b.z) : undefined;
  if (blown) heading += blown.turn * calm * dt;
  heading = ((heading % 360) + 360) % 360;
  const push = contentOf(empire, wonderFights)?.push;
  const nx = b.x + ((flow?.vx ?? 0) + (push?.x ?? 0) + (blown?.vx ?? 0) * calm) * dt, nz = b.z + ((flow?.vz ?? 0) + (push?.z ?? 0) + (blown?.vz ?? 0) * calm) * dt;
  if (nx === b.x && nz === b.z && heading === b.heading) return out;
  const [hl, hb] = craftHull(voyage.craft.kind);
  const at = (x: number, z: number, h: number): HullBox => ({ x, z, heading: h, long: hl + 2 * HULL_GAP, beam: hb + 2 * HULL_GAP });
  const others = voyage.hulls();
  const now = deepestIn(at(b.x, b.z, b.heading), others) + 1e-9;
  if (hullFits(voyage.solid, nx, nz, heading) && deepestIn(at(nx, nz, heading), others) <= now) Object.assign(b, { x: nx, z: nz, heading });
  else if (hullFits(voyage.solid, b.x, b.z, heading) && deepestIn(at(b.x, b.z, heading), others) <= now) b.heading = heading;
  return out;
}
