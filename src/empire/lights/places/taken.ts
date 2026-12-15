// (World 08) The guarded places she has taken, as the town's own rules read them: their land is lit (the great
// lights, ../shared/light.ts), their buildings are hers (the `joined` points, ../shared/look.ts and own.ts), and each
// pays a steady rate shown in her gold a second (../home/rules.ts). The places rules (./places.rules.ts) hand the
// list in by the context; with no places rules installed, nothing is taken. Owner: World. Pure.

import type { Light } from '../../light';
import type { Ctx } from '../shared/context';
import { TAKEN } from './tuning';

/** A place she has taken: its id and middle (columns). */
export interface TakenPlace {
  id: string;
  x: number;
  z: number;
}

const by = new WeakMap<object, () => readonly TakenPlace[]>();

/** The places rules hand in what is taken (asked whenever it is wanted). */
export function setTaken(ctx: Ctx, list: () => readonly TakenPlace[]): void {
  by.set(ctx, list);
}

/** The places taken on this context (none without the places rules). */
export const takenOf = (ctx: Ctx): readonly TakenPlace[] => by.get(ctx)?.() ?? [];

/** A taken place's great light: TAKEN.light columns of her land round it. */
export const takenLight = (p: TakenPlace): Light => ({ id: `place:${p.id}`, x: p.x, z: p.z, great: true, reach: TAKEN.light });
