// `?empire=new&ready=sirens-call` (Sea 55): the song over the water, before they are near.
//
// `atSea` is every Sirens scene's (./sirens.scene.ts, ./sirens-last.scene.ts).
import { defineScene, type SceneKit } from '@/app/ready/scene';
import { contentOf } from '@/empire/lights/shared/content';
import { directionOf } from '@/empire/voyage/sailing';
import { helmScene } from '../../fighting/foes/grey-navy/grey-patrol.scene';
import sirens, { type Prep } from './sirens.rules';

/** Open water, one of their own places (./sirens.rules.ts SPOTS, 'far-south'). */
export const SIRENS_SCENE = { x: 412, z: 808 } as const;

/** Her frigate at the helm, a galleon and a second frigate with her, the rocks `off` columns ahead; `prep` as ./sirens.rules.ts's `prepare`. */
export function atSea(kit: SceneKit, prep: Prep, off: number): SceneKit['look'] {
  const s = kit.st.e.snapshot() as Record<string, unknown> & { content?: Record<string, unknown> };
  s.content = { ...s.content, kraken: { ...(s.content?.kraken as object | undefined), warned: true } };
  kit.st.e = kit.st.fresh(s);
  kit.st.look();
  const r = helmScene(kit, 'sirens', ['frigate', 'galleon', 'frigate'], { x: SIRENS_SCENE.x, z: SIRENS_SCENE.z - off }, SIRENS_SCENE, { hull: 2, guns: 2, sails: 1 });
  if (!r) return kit.look;
  const [fx, fz] = directionOf(r.her.heading);
  contentOf(kit.st.e, sirens)?.prepare(prep, r.her.x + fx * off, r.her.z + fz * off);
  const guide = kit.state.guide as { taught?: string[] } | undefined;
  kit.state.guide = { v: 1, off: false, ...guide, taught: [...new Set([...(guide?.taught ?? []), 'set-sail'])] };
  return r.look;
}

export default defineScene({
  id: 'sirens-call',
  name: 'The Sirens call',
  sees: 'At the helm of her frigate, a galleon and a frigate with her: a song, and notes of light drifting past her to a ring of black rocks in fog. One after another her ships turn out of the line for the rocks; fire beside one, or come alongside, and it wakes. Then her own helm is drawn. Turn away and the song fades; sail on, or fire at them, and they fight.',
  from: 'voyage',
  make: (kit) => atSea(kit, 'call', 60),
  up: (lc) => void lc.sea?.takeHelm(),
});
