// The last ring's guns (Fighting 52): which of its cannons is whose (../../wonders/great-lighthouse.plan.ts says where each
// stands), and what each fires. Pure data, read by the guns of blocks' rules (../wonder-guns `guardedBoxes`) and by the
// battle's (./last-battle.rules.ts).
//
// Each work of the ring (a citadel, a bastion, an outpost) is a guarded box of its own, `great-lighthouse-<its id>`. They
// sleep till a ship of hers is near (`sight`), and all their crews take turns at one ship of hers, so that one shot at a
// time is told. The nearer the tower, the harder: the citadels hold the gates, the inner bastions are the hardest guns there are.

import type { FoeArms } from '@/empire/lights/fighting/foes';
import { slotBox, slotOf } from '@/world/big/chart';
import { WALLED } from '../../wonders/walled-city/plan';
import { ALL_TOWERS, POSTS } from '../../wonders/walled-city/whole';
import { BASTIONS, CITADELS, INNER_BASTIONS, ORIGIN, OUTPOSTS, placeOf, type Spot } from '../../wonders/great-lighthouse.plan';

export const LAST = 'great-lighthouse';
const START = `${LAST}-`;
export const isLastBox = (id: string): boolean => id.startsWith(START);
export const lastBox = (work: string): string => START + work;

/**
 * What of the ring holds its fire now (told by the battle's rules, asked by the siege's): the outer wall's guns while she is inside it, for
 * they look out to sea; the inner ring's till the field is hers.
 */
const quiet = new WeakMap<object, { wall: boolean; inner: boolean }>();
export const quietGuns = (ctx: object, q: { wall: boolean; inner: boolean }): void => void quiet.set(ctx, q);
export function gunQuiet(ctx: object, gun: string): boolean {
  const q = quiet.get(ctx), of = `wgun-${START}`;
  return !!q && ((q.wall && (gun.startsWith(`${of}citadel`) || gun.startsWith(`${of}bastion`))) || (q.inner && gun.startsWith(`${of}inner`)));
}

export type LastPart = 'tower' | 'keep' | 'citadel' | 'bastion' | 'inner' | 'flak' | 'mortar' | 'prison';
export interface LastGunDef {
  arms: FoeArms;
  /** How near she comes before it turns to her (columns); strikes before the one that brings it down; its hull as a foe. */
  sight: number;
  armour: number;
  r: number;
}
const turns = 'last';
export const LAST_GUNS: Record<LastPart, LastGunDef> = {
  // (World 25) A tower of the walled city's: no armour, a ball that strikes it is a blast there as anywhere on the wall.
  tower: { arms: { reach: 24, lay: 2.4, wait: 4, reload: 6, power: 1, drilled: true, turns }, sight: 32, armour: 0, r: 1.2 },
  // (World 27) One of the inner wall's, round the lighthouse's hill: the light is held till these are silent.
  keep: { arms: { reach: 27, lay: 2.4, wait: 4, reload: 5.4, power: 2, drilled: true, turns }, sight: 34, armour: 0, r: 1.2 },
  citadel: { arms: { reach: 31, lay: 2.4, wait: 3.8, reload: 5, volley: 2, power: 2, drilled: true, turns }, sight: 40, armour: 28, r: 1.6 },
  bastion: { arms: { reach: 28, lay: 2.2, wait: 3.6, reload: 5, power: 2, drilled: true, turns }, sight: 36, armour: 28, r: 1.5 },
  inner: { arms: { reach: 32, lay: 2.2, wait: 3.6, reload: 4.4, volley: 2, power: 3, drilled: true, turns }, sight: 40, armour: 40, r: 1.6 },
  flak: { arms: { reach: 23, lay: 2.4, wait: 4, reload: 9, power: 1, drilled: true, turns }, sight: 32, armour: 26, r: 1.4 },
  mortar: { arms: { reach: 23, lay: 2.6, wait: 4.4, reload: 9, power: 2, drilled: true, turns }, sight: 34, armour: 30, r: 1.4 },
  prison: { arms: { reach: 23, lay: 2.4, wait: 4, reload: 7, power: 2, drilled: true, turns }, sight: 32, armour: 30, r: 1.4 },
};

export interface LastWork {
  id: string;
  part: LastPart;
  x: number;
  z: number;
  /** The columns its cannons stand in. */
  guns: readonly { x: number; z: number }[];
}
const cell = (s: Spot): { x: number; z: number } => {
  const p = placeOf(s);
  return { x: Math.floor(p.x), z: Math.floor(p.z) };
};
const work = (id: string, part: LastPart, at: Spot, guns: readonly Spot[]): LastWork => ({ id, part, ...placeOf(at), guns: guns.map(cell) });
/** (World 27) One of the walled city's, in its slot's own columns. */
const cityWork = (id: string, part: LastPart, at: { x: number; z: number }, guns: readonly { x: number; z: number }[]): LastWork => ({ id, part, x: ORIGIN.x + at.x + 0.5, z: ORIGIN.z + at.z + 0.5, guns: guns.map((g) => ({ x: ORIGIN.x + g.x, z: ORIGIN.z + g.z })) });
/** Every work with guns, the outer wall's first. */
export const LAST_WORKS: readonly LastWork[] = !slotOf(LAST)
  ? []
  : WALLED
  ? [
      ...ALL_TOWERS.map((t) => cityWork(t.id, t.ring === 'inner' ? 'keep' : 'tower', t, [t])),
      ...POSTS.filter((p) => p.guns.length).map((p) => cityWork(p.id, p.kind as LastPart, p, p.guns)),
    ]
  : [
      ...CITADELS.map((c) => work(c.id, 'citadel', c, c.guns)),
      ...BASTIONS.map((b) => work(b.id, 'bastion', b, b.guns)),
      ...OUTPOSTS.filter((o) => o.guns.length).map((o) => work(o.id, o.kind as LastPart, o, o.guns)),
      ...INNER_BASTIONS.map((b) => work(b.id, 'inner', b, b.guns)),
    ];

export interface LastBox {
  id: string;
  part: LastPart;
  box: [number, number, number, number];
  x: number;
  z: number;
  r: number;
  pick(x: number, z: number): boolean;
}
export function lastBoxes(): LastBox[] {
  const s = slotOf(LAST);
  if (!s) return [];
  const box = slotBox(s);
  return LAST_WORKS.map((w) => ({ id: lastBox(w.id), part: w.part, box, x: w.x, z: w.z, r: 4, pick: (x, z) => w.guns.some((g) => g.x === x && g.z === z) }));
}
