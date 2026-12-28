// `?empire=new&ready=war-darts` (Fighting 47): the fast boats alone. `squadronScene` is every squadron scene's (./war-*.scene.ts).
import { defineScene, type SceneKit } from '@/app/ready/scene';
import { contentOf } from '@/empire/lights/shared/content';
import deck from '../../../sea/met/deck/deck.rules';
import { atSea } from '../../harpooners/harpooner.scene';
import { type Ups } from '../grey-navy/grey-patrol.scene';
import squadrons, { type WarPrep } from './squadrons.rules';

/** Her ships at the helm on open water by day, and a squadron dealt to her at once, off her bow. */
export function squadronScene(kit: SceneKit, prep: WarPrep, kinds: readonly string[], up: Ups): SceneKit['look'] {
  const look = atSea(kit, null, kinds, up);
  contentOf(kit.st.e, squadrons)?.prepare(prep);
  contentOf(kit.st.e, deck)?.prepare('warships', { x: look.x, z: look.z });
  return look;
}

export default defineScene({
  id: 'war-darts',
  name: 'Fast red boats',
  sees: 'At the helm of her frigate, a cog astern: three small red boats come in on her swinging from side to side, spit a shot along their bows into a round on the water, and are off again. One or two good hits sink one, fired where it will be.',
  from: 'voyage',
  make: (kit) => squadronScene(kit, 'darts', ['frigate', 'cog'], { hull: 1, guns: 1, sails: 0 }),
  up: (lc) => void lc.sea?.takeHelm(),
});
