// `?empire=new&ready=serpent` (Fighting 24): the sea serpent. Her cog with its long gun, at the helm by day in the warm open
// sea of the south, well fed with nothing else about: it breaches off her bow at once.
//
// `atSea` is every serpent scene's (./serpent-coil.scene.ts, ./serpent-won.scene.ts).

import { defineScene, type SceneKit } from '@/app/ready/scene';
import { contentOf } from '@/empire/lights/shared/content';
import deck from '../../sea/met/deck/deck.rules';
import { helmScene } from '../foes/grey-navy/grey-patrol.scene';
import serpent, { type Serpent } from './serpent.rules';

/** Where she lies (columns of the chart: warm deep open water, far from home, any pier and any lighthouse), and where her bow points. */
export const SERPENT_SCENE = { at: { x: 508, z: 566 }, toward: { x: 460, z: 570 } } as const;

/** Her cog at the helm there, a serpent dealt to her at once (`prep`: as ./serpent.rules.ts's `prepare`). */
export function atSea(kit: SceneKit, prep?: Parameters<Serpent['prepare']>[0]): SceneKit['look'] {
  // (The kraken's once-ever line is behind her: nothing talks over the serpent.)
  const s = kit.st.e.snapshot() as Record<string, unknown> & { content?: Record<string, unknown> };
  s.content = { ...s.content, kraken: { ...(s.content?.kraken as object | undefined), warned: true } };
  kit.st.e = kit.st.fresh(s);
  kit.st.look();
  const r = helmScene(kit, 'serpent', ['cog'], SERPENT_SCENE.at, SERPENT_SCENE.toward, { hull: 0, guns: 0, sails: 0 });
  if (!r) return kit.look;
  if (prep) contentOf(kit.st.e, serpent)?.prepare(prep);
  contentOf(kit.st.e, deck)?.prepare('serpent', { x: r.her.x, z: r.her.z });
  return r.look;
}

export default defineScene({
  id: 'serpent',
  name: 'The sea serpent',
  sees: 'At the helm of her cog in the warm southern sea: "Sea serpent!", and it breaches off her bow and circles her, its loops arching in and out of the water. Each attack is drawn on the sea before it comes: a lane (turn out of it), a coiled shadow under her (keep moving), a ring with one gap (sail out through it), and from half its health its tail (sail clear). After a miss its head stays up, panting: click it then, each ball counts double.',
  from: 'voyage',
  make: (kit) => atSea(kit),
  up: (lc) => void lc.sea?.takeHelm(),
});
