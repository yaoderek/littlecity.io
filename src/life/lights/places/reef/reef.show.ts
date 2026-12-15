// A reef met (World card K1): the first time a reef's rock holds her boat at the helm, its name and one plain line
// pass over the sea (../../tag/passing.ts), once a reef a page. Nothing is drawn: the reef is land, and the sea draws
// its shallows and foam (./reef.place.ts). Reads her boat four times a second; the places' list once.

import { contentOf } from '@/empire/lights/shared/content';
import places from '@/empire/lights/places/places.rules';
import { defineSystem, type LifeStage } from '@/life/api';
import type { WorldPlace } from '@/world/big/places';
import { empireOf } from '../../empire';
import { placeName } from '../../sea/acts/place.act';
import { seaOf } from '../../sea/show';
import { passLine } from '../../tag/passing';
import lines from './reef.lines';

/** Seconds between two looks at her boat. */
const LOOK = 0.25;
/** How hard a shore holds her before the reef has her (voyage.held: 0 free, 1 at rest against it). */
const HELD = 0.5;

interface State {
  stage: LifeStage;
  reefs: WorldPlace[] | null;
  said: Set<string>;
  in: number;
}

const cap = (s: string): string => s.charAt(0).toUpperCase() + s.slice(1);

export default defineSystem<State>({
  id: 'lights.reef',
  create: (ctx) => ({ stage: ctx.stage, reefs: null, said: new Set(), in: 0 }),
  update(st, dt) {
    if ((st.in -= dt) > 0) return;
    st.in = LOOK;
    if (!st.reefs) {
      const empire = empireOf(st.stage);
      const api = empire ? contentOf(empire, places) : null;
      if (!api) return;
      st.reefs = api.all().filter((p) => p.kind === 'reef');
    }
    const v = seaOf(st.stage)?.voyage;
    if (!v?.helm || v.held < HELD) return;
    const { x, z } = v.boat;
    const r = st.reefs.find((p) => !st.said.has(p.id) && x >= p.box[0] - 3 && x < p.box[2] + 3 && z >= p.box[1] - 3 && z < p.box[3] + 3);
    if (!r) return;
    st.said.add(r.id);
    passLine(st.stage, { key: `reef:${r.id}`, text: cap(lines.line('reef.aground', { name: placeName(r) })), life: 6 });
  },
});
