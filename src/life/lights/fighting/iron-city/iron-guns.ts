// The Iron City's guns (World 13): which of its cannons is which, and what each fires. Pure data, read by the guns of
// blocks' rules (../wonder-guns/wonder-guns.rules.ts `guardedBoxes`) and by the siege's (./iron-city.rules.ts).
//
// The city's slot is split into three guarded boxes by where a cannon stands (../../wonders/iron-city.ts `ironRing`):
//   iron-city-gate   the two gate towers' guns either side of the harbour mouth: while one stands, the boom holds;
//   iron-city-wall   the eleven bastions' guns round the outer wall;
//   iron-city        the inner ring's eight heavier guns: the wonder's own, so its light waits for them alone (as every
//                    guarded wonder's light waits for its guns) and the city is conquered when they are silenced.
// They outrange, outpace and outhit every other gun in the world (WGUN: reach 18, reload 6, a hit a ball), and are
// armoured as the far lookouts are (Fighting 16): each takes `armour` strikes, each a chip off its bastion's face, before
// the strike that brings it down; what she has struck stays struck across sorties (the guns' own bag).

import type { FoeArms } from '@/empire/lights/fighting/foes';
import { slotBox, slotOf } from '@/world/big/chart';
import { ironRing } from '../../wonders/iron-city.plan';

export type IronPart = 'gate' | 'wall' | 'inner';

/** Each part's guarded box id. */
export const IRON_IDS: Record<IronPart, string> = { gate: 'iron-city-gate', wall: 'iron-city-wall', inner: 'iron-city' };
export const isIronBox = (id: string): boolean => id === 'iron-city' || id.startsWith('iron-city-');

export interface IronGunDef {
  /** Its gun (the duel's arms; `power`: hits a ball that strikes her). */
  arms: FoeArms;
  /** How near she comes before it turns to her and shows its "!" (columns). */
  sight: number;
  /** Strikes it takes before the one that brings it down. */
  armour: number;
  /** Its hull as a foe (columns): a ball on its bastion strikes it (a bastion is four or five columns across). */
  r: number;
}

/**
 * Tuned in the built game (World 13's Result): her best fleet of four (Hull 3, Guns 3) breaks the gate in one sortie at a
 * cost, the wall's guns one or two at a time, and the inner ring over several. (Fighting 29: twice the armour, and drilled
 * crews: their shots come one after another.)
 */
export const IRON_GUNS: Record<IronPart, IronGunDef> = {
  gate: { arms: { reach: 28.75, lay: 2.2, wait: 3.6, reload: 4.6, power: 2, drilled: true, turns: 'iron' }, sight: 36, armour: 14, r: 1.6 },
  wall: { arms: { reach: 27.5, lay: 2.2, wait: 3.6, reload: 5, power: 2, drilled: true, turns: 'iron' }, sight: 34, armour: 8, r: 1.4 },
  inner: { arms: { reach: 32.5, lay: 2.6, wait: 4.4, reload: 5.6, power: 3, drilled: true, turns: 'iron' }, sight: 39, armour: 14, r: 1.6 },
};

/** The city's three guarded boxes (each the whole slot, its cannons told apart by where they stand); none if no slot. */
export function ironBoxes(): { id: string; part: IronPart; box: [number, number, number, number]; x: number; z: number; pick: (x: number, z: number) => boolean }[] {
  const s = slotOf('iron-city');
  if (!s) return [];
  const box = slotBox(s);
  return (['inner', 'wall', 'gate'] as const).map((part) => ({ id: IRON_IDS[part], part, box, x: s.x, z: s.z, pick: (x: number, z: number) => ironRing(x - box[0], z - box[1]) === part }));
}
