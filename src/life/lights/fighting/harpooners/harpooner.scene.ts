// `?empire=new&ready=harpooner` (Fighting 27): one Harpooner coming at her. Her cog at the helm on open water by day; the
// black ship off her bow has seen her.
//
// `atSea` is every Harpooner scene's (./harpooner-drag, -pack, -won, ./harpoon-hers).

import { defineScene, type SceneKit } from '@/app/ready/scene';
import { contentOf } from '@/empire/lights/shared/content';
import deck from '../../sea/met/deck/deck.rules';
import { helmScene, type Ups } from '../foes/grey-navy/grey-patrol.scene';
import harpooners, { type Prep } from './harpooners.rules';

/** Where she lies (columns of the chart: deep open water, no pier, wonder or lighthouse near), and where her bow points. */
export const HARPOONER_SCENE = { at: { x: 508, z: 566 }, toward: { x: 460, z: 570 } } as const;

/** Her ships at the helm there and the Harpooners dealt to her at once (`prep`: ./harpooners.rules.ts's `prepare`; null: none). */
export function atSea(kit: SceneKit, prep: Prep | null, kinds: readonly string[] = ['cog'], up: Ups = { hull: 1, guns: 1, sails: 0 }): SceneKit['look'] {
  // (The kraken's once-ever line is behind her: nothing talks over the hunt.)
  const s = kit.st.e.snapshot() as Record<string, unknown> & { content?: Record<string, unknown> };
  // (Sea 56) These waters are known to her: no area's name comes up over it.
  const areas = s.content?.areas as { found?: string[] } | undefined;
  s.content = { ...s.content, kraken: { ...(s.content?.kraken as object | undefined), warned: true }, areas: { ...areas, found: [...(areas?.found ?? []), 'red-sails-waters'] } };
  kit.st.e = kit.st.fresh(s);
  kit.st.look();
  const r = helmScene(kit, 'harpooners', kinds, HARPOONER_SCENE.at, HARPOONER_SCENE.toward, up);
  if (!r) return kit.look;
  if (prep) {
    contentOf(kit.st.e, harpooners)?.prepare(prep);
    contentOf(kit.st.e, deck)?.prepare('harpooners', { x: r.her.x, z: r.her.z });
  }
  return r.look;
}

export default defineScene({
  id: 'harpooner',
  name: 'A Harpooner hunts her',
  sees: 'At the helm of her cog on open water by day: a black ship off her bow turns on her with a low horn and comes. The day goes dark round it, black cloud travels with it, its lanterns burn red, the music dies to a drum. In range its harpoon gun swings and a line shows on the water: turn out of it. Hit, she is hauled in by a rope: sail hard away and shoot the winch or the rope. Alongside they hook on, fire and board: fire to cut loose. Beaten, it leaves gold and, the first time, its harpoon.',
  from: 'voyage',
  make: (kit) => atSea(kit, 'near'),
  up: (lc) => void lc.sea?.takeHelm(),
});
