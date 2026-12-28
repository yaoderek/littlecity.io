// A conquest as it is seen (Fighting 13), from ./conquest.rules.ts.
//
// The moment a place is conquered in play, its title is said at the top: "<its name> conquered" (its name the
// chain's own, ../../lighthouses/chain.ts), as the helm's own caption (the helm job's `announce`, where the wonder's
// name and "A hit!" are said), with a few notes of the piano (../../sound/moments.ts `won`). Off the
// helm it is the sea's passing line.
//
// On the maps a won place shows by its own mark there (its picture with a flag, its light lit, its dot gold:
// src/render/mapmarks.ts, ../../places/marks.show.ts), nothing round it. (Look 09; Derek, 2026-12-27: "What the fuck is
// the yellow outline?": a gold hatched wash with a gold rim lay over every place and region she had won.)

import type { Empire } from '@/empire/lights-api';
import { contentOf } from '@/empire/lights/shared/content';
import { defineSystem, type LifeStage } from '@/life/api';
import { empireOf } from '@/life/lights/empire';
import { lighthouseName, nameOf } from '@/life/lights/lighthouses/chain';
import { filmOf } from '@/life/lights/lighthouses/lighting.show';
import { sayAtSea, seaOf } from '@/life/lights/sea/show';
import { momentOf } from '@/life/lights/sound/hooks';
import { t } from '@/i18n';
import places from '@/empire/lights/places/places.rules';
import { SLOTS } from '@/world/big/chart';
import { REGIONS } from '@/world/big/regions';
import { WONDER_N } from '@/world/big/lighthouses';
import lines from './conquest.lines';
import wonderFights from '../wonder-fights/wonder-fights.rules';
import conquest, { isFort, isPlace, isRegion } from './conquest.rules';

interface State {
  stage: LifeStage;
  /** Conquests said (`id@at`). */
  said: Set<string>;
}

const CHAIN = SLOTS.filter((s) => s.id !== 'great-lighthouse');

const placeOf = (e: object, id: string) => contentOf(e, places)?.all().find((p) => p.id === id.slice('place:'.length)) ?? null;
const regionById = (id: string) => REGIONS.find((r) => r.id === id.slice('region:'.length)) ?? null;
const cap = (s: string): string => s.charAt(0).toUpperCase() + s.slice(1);

/** What is said at the top for a conquest: "<name> conquered", "<place> is yours.", or the region's own line. */
export function titleOf(e: Empire, id: string): string | null {
  if (isRegion(id)) {
    const r = regionById(id);
    return r ? t(`${r.id}.hers`) : null;
  }
  const name = placeName(e, id);
  if (!name) return null;
  return isPlace(id) ? cap(lines.line('conquest.place', { name })) : lines.line('conquest.title', { name });
}

/** A conquered place's name: the chain's (a wonder's, a fort's), a place's or a region's (its region's lines), or null. */
export function placeName(e: Pick<Empire, 'lighthouses'> | null, id: string): string | null {
  if (isPlace(id)) {
    const p = e ? placeOf(e, id) : null;
    return p ? t(`${p.region}.${p.id}`) : null;
  }
  if (isRegion(id)) {
    const r = regionById(id);
    return r ? t(`${r.id}.name`) : null;
  }
  if (isFort(id)) return lighthouseName(e, id) ?? (id === 'fort:red-sails' ? nameOf(6) : null);
  const i = CHAIN.findIndex((s) => s.id === id);
  return lighthouseName(e, `wonder-${id}`) ?? (i >= 0 ? nameOf(WONDER_N + i) || null : null);
}

export function say(stage: LifeStage, title: string): void {
  const helm = (globalThis as { __lc?: { sea?: { helm?: { announce?(t: string): void } } } }).__lc?.sea?.helm;
  if (seaOf(stage)?.voyage.helm && helm?.announce) helm.announce(title);
  else sayAtSea({ ui: 'conquest', text: title, x: 0, y: 0, z: 0, life: 4 }, stage);
}

export default defineSystem<State>({
  id: 'lights.fighting.conquest',
  order: 47,
  create: (ctx) => ({ stage: ctx.stage, said: new Set() }),
  update(st) {
    const e = empireOf(st.stage) as unknown as Empire | null;
    const c = e ? contentOf(e, conquest) : null;
    if (!e || !c) return;
    for (const f of c.fresh) {
      const k = `${f.id}@${f.at}`;
      // (Wonders 02) Lit and conquered at once: the light's own film first, its name on it.
      if (st.said.has(k) || filmOf(st.stage)) continue;
      st.said.add(k);
      // (Fighting 25: a wonder with a fight of its own says its own end.)
      const title = contentOf(e, wonderFights)?.has(f.id) ? null : titleOf(e, f.id);
      if (title) say(st.stage, title);
      momentOf(st.stage, 'won');
    }
  },
});
