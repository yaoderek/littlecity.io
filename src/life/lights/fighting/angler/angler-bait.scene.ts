// `?empire=new&ready=angler-bait` (Fighting 50): a small light nobody has claimed, off her bow, in the evening.
//
// `atSea` is every Angler scene's (./angler.scene.ts, ./angler-late.scene.ts).
import { defineScene, type SceneKit } from '@/app/ready/scene';
import { contentOf } from '@/empire/lights/shared/content';
import { helmScene } from '../foes/grey-navy/grey-patrol.scene';
import angler, { type Prep, type Shape } from './angler.rules';

export const ANGLER_SCENE = { at: { x: 636, z: 750 }, toward: { x: 622, z: 778 } } as const;

/** Her frigate at the helm there, a galleon and a second frigate with her; `prep` as ./angler.rules.ts's `prepare`. */
export function atSea(kit: SceneKit, prep: Prep, shape?: Shape): SceneKit['look'] {
  const s = kit.st.e.snapshot() as Record<string, unknown> & { content?: Record<string, unknown> };
  s.content = { ...s.content, kraken: { ...(s.content?.kraken as object | undefined), warned: true } };
  kit.st.e = kit.st.fresh(s);
  kit.st.look();
  const r = helmScene(kit, 'angler', ['frigate', 'galleon', 'frigate'], ANGLER_SCENE.at, ANGLER_SCENE.toward, { hull: 2, guns: 2, sails: 1 });
  if (!r) return kit.look;
  contentOf(kit.st.e, angler)?.prepare(prep, shape);
  // (Out here with three ships she has long set sail: her Missions hold nothing back.)
  const guide = kit.state.guide as { taught?: string[] } | undefined;
  kit.state.guide = { v: 1, off: false, ...guide, taught: [...new Set([...(guide?.taught ?? []), 'set-sail'])] };
  return r.look;
}

export default defineScene({
  id: 'angler-bait',
  name: 'A light nobody has claimed',
  sees: 'At the helm of her frigate, a galleon and a frigate with her. Off her bow on a little rock stands a small lighthouse, lit, crates and gold afloat round it; it is on the map, and in the Missions with its gold. Pick the gold up, fire at it, run into it: it is a lighthouse on a rock. The word is on it a few seconds off: press E.',
  from: 'voyage',
  make: (kit) => atSea(kit, 'bait'),
  up: (lc) => void lc.sea?.takeHelm(),
});
