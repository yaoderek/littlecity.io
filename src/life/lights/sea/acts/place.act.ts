// (World 07) Call at a place of the chart: a fishing village's pier, a trading post's chart, a hermit's door, a
// wrecked barge, a small island's chest, a ruin's relic, a ring of stones, a fallen watchtower, Greenhaven's quay,
// (World 08) Red Harbour's harbourmaster, shut to her till the Red Gate is hers
// (@/empire/lights/places/places.rules.ts says what each pays, once). The ring lies at the place's pier, or on the
// wreck; the word above it is the place's name and what E does there; what is found is said as it is done.
// Owner: World (its rules), in Sea's folder by the act slot's rule.

import { hash } from '@/core/rand';
import { t } from '@/i18n';
import { contentOf } from '@/empire/lights/shared/content';
import places, { HARBOUR_GATE, type Places } from '@/empire/lights/places/places.rules';
import { CHART_PRICE, PLACE_REACH } from '@/empire/lights/places/tuning';
import type { WorldPlace } from '@/world/big/places';
import { defineAct, type ActWorld } from './act';

const ID = 'place:';
const of = (w: ActWorld): Places | null => contentOf(w.empire, places) ?? null;
/** A place's name, from its region's lines (`<region>.<id>`). */
export const placeName = (p: Pick<WorldPlace, 'region' | 'id'>): string => t(`${p.region}.${p.id}`);
/** Her boat comes to a place's pier; to a wreck itself. */
const berth = (p: WorldPlace): { x: number; z: number } => {
  const m = p.marks.find((q) => q.kind === (p.kind === 'wreck' ? 'find' : 'pier')) ?? p.marks.find((q) => q.kind === 'pier');
  return m ? { x: m.x + 0.5, z: m.z + 0.5 } : { x: p.x + 0.5, z: p.z + 0.5 };
};
/** One of a speaker's two or three lines, picked by the place. */
const pick = (p: WorldPlace, n: number): number => 1 + ((hash(0x7ace, p.id) >>> 0) % n);

export default defineAct({
  name: 'place',
  targets(w) {
    const api = of(w);
    if (!api) return [];
    const boat = w.voyage.boat;
    return api
      .all()
      .filter((p) => api.deal(p.id) !== null && (!boat || Math.hypot(boat.x - p.x, boat.z - p.z) < 60))
      .map((p) => ({ id: ID + p.id, ...berth(p), reach: PLACE_REACH, r: p.kind === 'wreck' ? 2.4 : 1.6 }));
  },
  word(w, target) {
    const api = of(w), p = api?.all().find((q) => ID + q.id === target.id);
    if (!api || !p) return '';
    const what = p.kind === 'small-island' ? 'small-island.tag' : `${p.kind}.tag`;
    return `${placeName(p)} · ${t(what, { gold: CHART_PRICE })}`;
  },
  can: (w, target) => {
    const api = of(w);
    return !!api && api.lack(target.id.slice(ID.length)) === null;
  },
  do(w, target) {
    const api = of(w), id = target.id.slice(ID.length);
    const p = api?.all().find((q) => q.id === id);
    if (!api || !p) return false;
    if (api.lack(id)) {
      w.tell(t('trading-post.offer', { gold: CHART_PRICE }));
      return false;
    }
    const v = api.visit(id);
    if (!v) return false;
    const named = v.named ? api.all().find((q) => q.id === v.named) : null;
    const line =
      v.deal === 'village' ? t(`fishing-village.headman-${pick(p, 3)}`)
      : v.deal === 'chart' ? t('trading-post.bought', { region: t(`${p.region}.name`) })
      : v.deal === 'hermit' ? (named ? t(`lone-house.hermit-${pick(named, 3)}`, { place: placeName(named) }) : t('lone-house.none'))
      : v.deal === 'wreck' ? t('wreck.said')
      : v.deal === 'chest' ? t('small-island.chest')
      : v.deal === 'relic' ? t('ruin.relic')
      : v.deal === 'stones' ? t('shrine.stones')
      : v.deal === 'tower' ? t('watchtower.said')
      : v.deal === 'harbour' ? (api.taken(HARBOUR_GATE) ? t(`red-harbour.open-${pick(p, 3)}`) : t('red-harbour.shut'))
      : t(`greenhaven.reeve-${pick(p, 3)}`);
    w.tell(line);
    return true;
  },
});
