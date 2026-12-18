// The great lights the rules give the town (design 6): the landing's fire, relit beacons, beaten forts' beacons.
// Owner: Platform.

import { BEACON_REACH, greatLighthouseReach, type Light } from '../../light';
import { CHAIN, GREAT } from '../lighthouses/tuning';
import { takenLight, takenOf } from '../places/taken';
import type { Empire, NationId } from '../../lights-api';
import { FIRE_LEVELS, FIRE_START_REACH, FORT_REACH } from '../tuning';
import type { Ctx } from './context';

/** A relit beacon's great light (design 6: reach 16; the Great one's clears greatLighthouseReach of the map). */
export const beaconLight = (id: string, x: number, z: number): Light => ({ id: `beacon:${id}`, x, z, great: true, reach: id === GREAT.id ? greatLighthouseReach(CHAIN.map) : BEACON_REACH });

/** (Sea 33) A content's own great lights (a hailed town's), asked whenever `lights()` is: `addLights(ctx, list)` at its install. */
const extra = new WeakMap<object, (() => readonly Light[])[]>();
export function addLights(ctx: Ctx, list: () => readonly Light[]): void {
  const had = extra.get(ctx);
  if (had) had.push(list);
  else extra.set(ctx, [list]);
}

export function installLight(ctx: Ctx): void {
  const s = ctx.s;
  function fortLight(f: { id: NationId; x: number; z: number }): Light {
    return { id: `fort:${f.id}`, x: f.x, z: f.z, great: true, reach: FORT_REACH };
  }
  function fireReach(): number {
    return s.fire.level > 0 ? FIRE_LEVELS[s.fire.level - 1]!.reach : FIRE_START_REACH;
  }
  /** The landing's fire as a great light, once it is known where it stands. */
  function fireLight(): Light | null {
    if (s.fire.x === null || s.fire.z === null) return null;
    return { id: 'fire', x: s.fire.x, z: s.fire.z, great: true, reach: fireReach() };
  }
  Object.assign(ctx, { fortLight, fireReach, fireLight });
}

export function lightApi(ctx: Ctx): Partial<Empire> {
  const s = ctx.s;
  return {
    lights() {
      const fire = s.fire.level > 0 ? ctx.fireLight() : null;
      return [
        ...(fire ? [fire] : []),
        // (A claim's `ground` is its light's reach, asked again on every reopening: a save keeps only where it stands.)
        ...s.relit.map((r) => {
          const light = beaconLight(r.id, r.x, r.z);
          const ground = ctx.lighthouseReach(r.id)?.light;
          return ground === undefined ? light : { ...light, reach: ground };
        }),
        ...s.forts.filter((f) => s.nations[f.id]?.beaten).map(ctx.fortLight),
        // (World 08) The guarded places she has taken.
        ...takenOf(ctx).map(takenLight),
        // (Sea 33) A content's own (the towns lit by a hail: src/life/lights/towns/hail-light).
        ...(extra.get(ctx) ?? []).flatMap((list) => list()),
      ];
    },
  };
}
