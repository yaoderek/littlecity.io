// The guns near her that shoot (Fighting 13's list; Fighting 35: they wear no pin now). Pure: read from the rules; drawn
// from by ./under-fire.show.ts for each gun's one "!" as it first sees her.
//
// Near a guarded place, every gun of it that stands (a guarded wonder's guns of blocks, ../wonder-guns, while she is
// within its half-width and NEAR.near columns of its middle); the Red Fort's longships afloat while the Red Sails are not
// beaten; the Grey Court's warships, the Red Sails' brigs and the Iron Fleet's ships afloat within their sight and
// NEAR.near columns; and what there is to shoot of a wonder fighting her. A gun lost or a ship sunk is not listed.

import { hyp } from '@/core/hyp';
import { CELL_H, SEA_Y } from '@/core/grid';
import type { Foe } from '@/empire/lights/fighting/foes';
import { contentOf } from '@/empire/lights/shared/content';
import redFort, { BAND } from '../../lighthouses/red-fort/red-fort.rules';
import wonderGuns, { isWonderGun, WGUN } from '../wonder-guns/wonder-guns.rules';
import navy, { isNavy, NAVY, NAVY_PREFIX } from '../foes/grey-navy/grey-navy.rules';
import redPairs, { PAIR_PREFIX, PAIRS } from '../foes/red-pair/red-pair.rules';
import wonderFights from '../wonder-fights/wonder-fights.rules';
import { GUARD } from '@/life/lights/towns/mood/garrison';
import mood, { MOOD } from '@/life/lights/towns/mood/mood.rules';
import ironFleet, { FLEET, IRON_PREFIX } from '../foes/iron-fleet/iron-fleet.rules';

export const NEAR = {
  /** Columns past a wonder's half-width, or the fort's home water, within which its guns are listed. */
  near: 40,
  /** Its "!" stands this far over a gun's muzzle (world units): just over the cannon block. */
  overGun: CELL_H * 0.75,
  /** Its "!" over the water by a longship (world units): over its masthead. */
  overShip: 3.4,
  /** (Fighting 15) Its "!" over the water by a Grey Court warship (world units, at its scale): over its mainmast's head. */
  overWarship: 6.4,
  /** (Fighting 16) Over a Red Sails brig's mainmast head (world units). */
  overBrig: 5.0,
} as const;

/** A gun near her: its foe id (the duel's: its balls are told by it) and where its "!" stands (world units). */
export interface GunNear {
  id: string;
  x: number;
  y: number;
  z: number;
  /** (World 11) A gun of blocks (Fighting 16: a brig too): how near she comes before it shows its "!" (columns). */
  sight?: number;
}

/** What is read: the Empire's rules (by `contentOf`) and its foes. */
export type GunSource = object & { foes(): readonly Foe[] };

const longshipOf = (id: string): boolean => id.startsWith(`longship-${BAND}-`);

/** The guns near her now, with her at (x, z). */
export function gunsNear(e: GunSource, her: { x: number; z: number }): GunNear[] {
  const out: GunNear[] = [];
  const guns = contentOf(e, wonderGuns);
  if (guns) {
    // (World 13) By its `near` (a wonder's guns share one; the Iron City's each have their own).
    const near = new Map<object, boolean>();
    for (const g of guns.standing()) {
      let close = near.get(g.near);
      if (close === undefined) {
        close = hyp(g.near.x - her.x, g.near.z - her.z) <= g.near.r + NEAR.near;
        near.set(g.near, close);
      }
      if (close) out.push({ id: g.id, x: g.x, y: g.muzzle + NEAR.overGun, z: g.z, sight: g.sight });
    }
  }
  const fort = contentOf(e, redFort);
  const home = fort && !fort.beaten() ? fort.site()?.home : null;
  if (home && hyp(home.x - her.x, home.z - her.z) <= home.r + NEAR.near) {
    for (const f of e.foes()) if (longshipOf(f.id) && f.afloat) out.push({ id: f.id, x: f.x, y: SEA_Y + NEAR.overShip, z: f.z });
  }
  const nv = contentOf(e, navy);
  if (nv) {
    for (const sh of nv.ships()) {
      if (sh.sunk || hyp(sh.x - her.x, sh.z - her.z) > NAVY.sight + NEAR.near) continue;
      out.push({ id: NAVY_PREFIX + sh.id, x: sh.x, y: SEA_Y + NEAR.overWarship * NAVY.kinds[sh.kind].scale, z: sh.z });
    }
  }
  const rp = contentOf(e, redPairs);
  if (rp) {
    for (const b of rp.brigs()) {
      if (b.sunk || hyp(b.x - her.x, b.z - her.z) > PAIRS.sight + NEAR.near) continue;
      out.push({ id: PAIR_PREFIX + b.id, x: b.x, y: SEA_Y + NEAR.overBrig, z: b.z, sight: PAIRS.sight });
    }
  }
  // (World 13) The Iron Fleet's ships afloat within FLEET.sight and NEAR.near of her, over their funnels.
  const iron = contentOf(e, ironFleet);
  if (iron) {
    for (const sh of iron.ships()) {
      if (sh.sunk || hyp(sh.x - her.x, sh.z - her.z) > FLEET.sight + NEAR.near) continue;
      out.push({ id: IRON_PREFIX + sh.id, x: sh.x, y: SEA_Y + NEAR.overBrig, z: sh.z, sight: FLEET.sight });
    }
  }
  // A town's cannon, once she has fired on it.
  for (const g of contentOf(e, mood)?.guns() ?? []) if (g.since !== null) out.push({ id: g.id, x: g.x, y: g.y + MOOD.high + MOOD.mouth + NEAR.overGun, z: g.z, sight: g.reach });
  // (World 30) ... and its ships.
  for (const g of contentOf(e, mood)?.ships() ?? []) if (g.since !== null && !g.sunk) out.push({ id: g.id, x: g.x, y: SEA_Y + (g.kind === 'cog' ? NEAR.overShip : NEAR.overBrig), z: g.z, sight: GUARD[g.kind].armed.reach });
  // (Fighting 25) What to shoot of a wonder fighting her: the Colossus's chains.
  for (const t of contentOf(e, wonderFights)?.targets ?? []) out.push({ ...t });
  return out;
}

/** How near she comes before this gun shows its "!" (columns; -1: it never does). */
export const sightOf = (g: GunNear): number => g.sight ?? (isWonderGun(g.id) ? WGUN.sight : isNavy(g.id) ? NAVY.sight : -1);
