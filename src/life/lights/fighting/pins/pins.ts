// Which guns wear a red pin (Fighting 13, Derek's note: "when you go to a fight, the firing cannons should be
// highlighted with a red pin"). Pure: read from the rules, drawn by ./pins.show.ts.
//
// Near a guarded place, every gun of it that stands is pinned: a guarded wonder's guns of blocks
// (../wonder-guns; World 08: a guarded place's too) while she is within its half-width and PIN.near columns of its middle; the Red Fort's longships
// afloat (../../lighthouses/red-fort) while the Red Sails are not beaten and she is within their home water and
// PIN.near columns more. A gun lost (its tower in rubble, its longship sunk) is no longer pinned; a place
// conquered has none left.
// (Fighting 15) The Grey Court's warships afloat within NAVY.sight and PIN.near columns of her, over their mainmast's
// head: a ship sunk is no longer pinned. (Fighting 16) The Red Sails' brigs the same, within PAIRS.sight and PIN.near.
// (World 13) The Iron Fleet's ships the same, within FLEET.sight and PIN.near.

import { CELL_H, SEA_Y } from '@/core/grid';
import type { Foe } from '@/empire/lights/fighting/foes';
import { contentOf } from '@/empire/lights/shared/content';
import redFort, { BAND } from '../../lighthouses/red-fort/red-fort.rules';
import wonderGuns from '../wonder-guns/wonder-guns.rules';
import navy, { NAVY, NAVY_PREFIX } from '../foes/grey-navy/grey-navy.rules';
import redPairs, { PAIR_PREFIX, PAIRS } from '../foes/red-pair/red-pair.rules';
import wonderFights from '../wonder-fights/wonder-fights.rules';
import ironFleet, { FLEET, IRON_PREFIX } from '../foes/iron-fleet/iron-fleet.rules';

export const PIN = {
  /** Columns past a wonder's half-width, or the fort's home water, within which its guns are pinned. */
  near: 40,
  /** A pin's tip stands this far over a gun's muzzle (world units): just over the cannon block. */
  overGun: CELL_H * 0.75,
  /** A pin's tip over the water by a longship (world units): over its masthead. */
  overShip: 3.4,
  /** (Fighting 15) A pin's tip over the water by a Grey Court warship (world units, at its scale): over its mainmast's head. */
  overWarship: 6.4,
  /** (Fighting 16) Over a Red Sails brig's mainmast head (world units). */
  overBrig: 5.0,
  /** Pointers at the screen's edge closer than this (CSS pixels) are one. */
  apart: 22,
} as const;

/** A gun pinned: its foe id (the duel's: its balls are told by it) and where its pin's tip stands (world units). */
export interface Pinned {
  id: string;
  x: number;
  y: number;
  z: number;
  /** (World 11) A gun of blocks (Fighting 16: a brig too): how near she comes before it shows its "!" (columns). */
  sight?: number;
}

/** What the pins read: the Empire's rules (by `contentOf`) and its foes. */
export type PinSource = object & { foes(): readonly Foe[] };

const longshipOf = (id: string): boolean => id.startsWith(`longship-${BAND}-`);

/** The guns pinned now, with her at (x, z). */
export function pinsOf(e: PinSource, her: { x: number; z: number }): Pinned[] {
  const out: Pinned[] = [];
  const guns = contentOf(e, wonderGuns);
  if (guns) {
    // (World 13) By its `near` (a wonder's guns share one; the Iron City's each have their own).
    const near = new Map<object, boolean>();
    for (const g of guns.standing()) {
      let close = near.get(g.near);
      if (close === undefined) {
        close = Math.hypot(g.near.x - her.x, g.near.z - her.z) <= g.near.r + PIN.near;
        near.set(g.near, close);
      }
      if (close) out.push({ id: g.id, x: g.x, y: g.muzzle + PIN.overGun, z: g.z, sight: g.sight });
    }
  }
  const fort = contentOf(e, redFort);
  const home = fort && !fort.beaten() ? fort.site()?.home : null;
  if (home && Math.hypot(home.x - her.x, home.z - her.z) <= home.r + PIN.near) {
    for (const f of e.foes()) if (longshipOf(f.id) && f.afloat) out.push({ id: f.id, x: f.x, y: SEA_Y + PIN.overShip, z: f.z });
  }
  const nv = contentOf(e, navy);
  if (nv) {
    for (const sh of nv.ships()) {
      if (sh.sunk || Math.hypot(sh.x - her.x, sh.z - her.z) > NAVY.sight + PIN.near) continue;
      out.push({ id: NAVY_PREFIX + sh.id, x: sh.x, y: SEA_Y + PIN.overWarship * NAVY.kinds[sh.kind].scale, z: sh.z });
    }
  }
  const rp = contentOf(e, redPairs);
  if (rp) {
    for (const b of rp.brigs()) {
      if (b.sunk || Math.hypot(b.x - her.x, b.z - her.z) > PAIRS.sight + PIN.near) continue;
      out.push({ id: PAIR_PREFIX + b.id, x: b.x, y: SEA_Y + PIN.overBrig, z: b.z, sight: PAIRS.sight });
    }
  }
  // (World 13) The Iron Fleet's ships afloat within FLEET.sight and PIN.near of her, over their funnels.
  const iron = contentOf(e, ironFleet);
  if (iron) {
    for (const sh of iron.ships()) {
      if (sh.sunk || Math.hypot(sh.x - her.x, sh.z - her.z) > FLEET.sight + PIN.near) continue;
      out.push({ id: IRON_PREFIX + sh.id, x: sh.x, y: SEA_Y + PIN.overBrig, z: sh.z, sight: FLEET.sight });
    }
  }
  // (Fighting 25) What to shoot of a wonder fighting her: the Colossus's chains.
  for (const t of contentOf(e, wonderFights)?.targets ?? []) out.push({ ...t });
  return out;
}

/** A pointer at the screen's edge (CSS pixels, its turn in degrees: 0 points right). */
export interface Pointer {
  x: number;
  y: number;
  turn: number;
}

/** Pointers closer than PIN.apart to one before them are dropped, and any within PIN.apart of `taken` (the sea's own edge mark). */
export function spread(ps: readonly Pointer[], taken: readonly { x: number; y: number }[] = []): Pointer[] {
  const out: Pointer[] = [];
  for (const p of ps) if (![...taken, ...out].some((q) => Math.hypot(q.x - p.x, q.y - p.y) < PIN.apart)) out.push(p);
  return out;
}
