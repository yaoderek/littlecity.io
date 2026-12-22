// `?empire=new&ready=red-pair` (Fighting 16): her early fleet meets a pair of Red Sails brigs. In the channel of the
// West Shallows (the chart's `west` pair's water), by day: she at the helm of her frigate, a cog of hers astern (each
// with Hull 1 and Guns 1, as bought at a dock), and the Red Sails' pair coming up the channel at her, about
// PAIRS.sight + 6 columns off her bow. They close fast and make for her quarters, where her guns do not bear.
//
// `pairScene` is both red scenes' (./red-pair-lone.scene.ts): her ship at the helm there (the Grey Court scenes' own
// `helmScene`), and the pair laid by the rules' own `lay`, the chart's `west` pair's route and cove.

import { defineScene, type SceneKit } from '@/app/ready/scene';
import { contentOf } from '@/empire/lights/shared/content';
import { directionOf } from '@/empire/voyage/sailing';
import { openOf } from '../../fleet/scenes';
import { helmScene, type Ups } from '../grey-navy/grey-patrol.scene';
import pairs, { PAIRS, type BrigMode } from './red-pair.rules';

/** Where she lies (columns of the chart: the West Shallows' channel) and where her bow points. */
export const PAIR_SCENE = { at: { x: 256, z: 430 }, toward: { x: 254, z: 520 }, ahead: PAIRS.sight + 6 } as const;
const WEST = PAIRS.pairs.find((p) => p.id === 'west')!;

/** The pair `ahead` columns off her bow, coming at her: the leader there, its mate on its quarter. */
export function layPairAhead(kit: SceneKit, her: { x: number; z: number; heading: number }, ahead: number, brigs: { taken?: number; mode?: BrigMode }[] = [{}, {}]): void {
  const { st } = kit;
  const open = openOf(st);
  const [fx, fz] = directionOf(her.heading);
  const back = (her.heading + 180) % 360;
  const [bx, bz] = directionOf(back);
  const spots = [
    { along: 0, across: 0 },
    { along: -7, across: 5 },
  ].map(({ along, across }) => {
    let x = her.x + fx * ahead + bx * along - bz * across, z = her.z + fz * ahead + bz * along + bx * across;
    for (const k of [0, 2, -2, 4, -4, 6, -6]) {
      if (open(x + bx * k, z + bz * k)) {
        [x, z] = [Math.floor(x + bx * k) + 0.5, Math.floor(z + bz * k) + 0.5];
        break;
      }
    }
    return { x, z };
  });
  contentOf(st.e, pairs)?.lay('west', {
    route: WEST.route.map(([x, z]) => ({ x, z })),
    cove: { x: WEST.cove[0], z: WEST.cove[1] },
    brigs: spots.map((p, i) => ({ ...p, heading: back, ...(brigs[i]?.taken ? { taken: brigs[i]!.taken } : {}), ...(brigs[i]?.mode ? { mode: brigs[i]!.mode } : {}) })),
  });
}

/** Her at the helm in the channel, `kinds` her ships (none: her first boat, its long gun fitted), the pair ahead. */
export function pairScene(kit: SceneKit, kinds: readonly string[], up: Ups): SceneKit['look'] {
  const r = helmScene(kit, 'red-pair', kinds, PAIR_SCENE.at, PAIR_SCENE.toward, up);
  if (!r) return kit.look;
  layPairAhead(kit, r.her, PAIR_SCENE.ahead);
  return r.look;
}

export default defineScene({
  id: 'red-pair',
  name: 'A Red Sails pair against her early fleet',
  sees: 'At the helm of her frigate in the West Shallows’ channel by day, a cog of hers astern (Hull and Guns upgraded once); a pair of Red Sails brigs, red sails striped cream, coming up the channel at her. "Red Sails raiders!", pins with a "!", the pair’s health bar and a Missions line at the helm; they close fast and rake her stern: turn her side to them.',
  from: 'launch',
  make: (kit) => pairScene(kit, ['frigate', 'cog'], { hull: 1, guns: 1, sails: 0 }),
  up: (lc) => void lc.sea?.takeHelm(),
});
