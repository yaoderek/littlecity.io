// A town lit by hailing it (Sea 33, Derek 2026-12-18: "for a friendly town, unless you conquer it, you're not even able
// to have the area lit up; if you just talk to them it should auto-light that friendly town"). Pure.
//
// A survivor town she has hailed (Neighbours' `hailed`) that is not wary of her (neutral or friendly) lights the land
// and water round it, for good: a great light of hers, HAIL_LIGHT.land columns round the town's middle (as a lighthouse
// lights its shore), and its water lit HAIL_LIGHT.water round it (the sea's lights, saved with them). The town's own
// ground stays theirs (its own light, TOWN_REACH, says "This is their town."): what she may build on is the ring of lit
// land round it, by the rules for lit land as anywhere. A town wary of her lights when she has warmed it.
//
//   light(id)   the hail act asks it at once (src/life/lights/towns/hail.ts): true when it lit now
//   the tick    lights any hailed town not yet lit (a save from before Sea 33, a town warmed since)
//
// The light goes to the field as a lighthouse's does: the `relit` event (the shell adds it once its lamp has caught),
// and the rules' `lights()` at every boot (../../../../empire/lights/shared/light.ts `addLights`).
//
// Its bag (`state.content['hail-light']`): the towns lit, in the order they were, each with its middle (columns): the
// rules' lights are asked at boot before the world's towns are handed in.

import type { Light } from '@/empire/light';
import { townBag } from '@/empire/lights/neighbours/bag';
import { stanceOf } from '@/empire/lights/neighbours/towns';
import { defineRules } from '@/empire/lights/shared/content';
import { addLights } from '@/empire/lights/shared/light';

export const HAIL_LIGHT = {
  /** Columns of her land lit round the town's middle (its own ground, 12 round it, stays theirs). */
  land: 26,
  /** Columns of lit water round the town's middle. */
  water: 34,
} as const;

export interface HailLightBag {
  lit: { id: string; x: number; z: number }[];
}

export interface HailLight {
  /** Whether the town is lit by her hail. */
  lit(id: string): boolean;
  /** Lights a town she has hailed that is not wary of her, if not lit yet: true when it lit now. */
  light(id: string): boolean;
  /** Its great light (for a scene and the tests). */
  lightOf(id: string): Light | null;
}

/** The great light of a town lit by her hail. */
export const hailLightOf = (t: { id: string; x: number; z: number }): Light => ({ id: `hail:${t.id}`, x: t.x, z: t.z, great: true, reach: HAIL_LIGHT.land });

export default defineRules<HailLightBag, HailLight>({
  name: 'hail-light',
  read(saved) {
    const lit = (saved as { lit?: unknown } | null | undefined)?.lit;
    const ok = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
    const out: HailLightBag['lit'] = [];
    if (Array.isArray(lit))
      for (const q of lit as { id?: unknown; x?: unknown; z?: unknown }[])
        if (q && typeof q === 'object' && typeof q.id === 'string' && ok(q.x) && ok(q.z) && !out.some((o) => o.id === q.id)) out.push({ id: q.id, x: q.x, z: q.z });
    return { lit: out };
  },
  install({ ctx, bag }) {
    const s = ctx.s;
    const townAt = (id: string) => ctx.townList.find((t) => t.id === id) ?? null;
    const isLit = (id: string): boolean => bag.lit.some((q) => q.id === id);
    addLights(ctx, () => bag.lit.map(hailLightOf));
    const light = (id: string): boolean => {
      const t = townAt(id);
      if (!t || isLit(id)) return false;
      if (!townBag(s, id).hailed || stanceOf(ctx.townOf(id).standing) === 'wary') return false;
      bag.lit.push({ id, x: t.x, z: t.z });
      const sea = `hail:${id}`;
      s.sea.seaLights = s.sea.seaLights.filter((l) => l.id !== sea);
      s.sea.seaLights.push({ id: sea, x: Math.floor(t.x), z: Math.floor(t.z), reach: HAIL_LIGHT.water });
      ctx.emit('relit', { id: sea, light: hailLightOf(t) });
      ctx.emit('changed', null);
      return true;
    };
    return {
      tick() {
        let changed = false;
        for (const t of ctx.townList) if (!isLit(t.id) && light(t.id)) changed = true;
        return changed;
      },
      api: {
        lit: isLit,
        light,
        lightOf: (id) => {
          const q = bag.lit.find((o) => o.id === id);
          return q ? hailLightOf(q) : null;
        },
      },
    };
  },
});
