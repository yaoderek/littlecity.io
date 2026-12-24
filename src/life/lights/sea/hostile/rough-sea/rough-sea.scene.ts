// Rough water's prepared scene: `?empire=new&ready=rough-sea`. Her frigate at the helm by day, a cog of hers astern, in
// the heart of a patch of heavy weather in the deep water south of the Sea Wall: the sea dark and heaving in long
// swells, whitecaps on their crests, the sky closed in to a warm dusk and a little rain; her ships pitch and roll, spray
// comes over her bow, her helm is heavy and her aim wobbles with the deck.

import { defineScene, type SceneKit } from '@/app/ready/scene';
import { contentOf } from '@/empire/lights/shared/content';
import { helmScene } from '@/life/lights/fighting/foes/grey-navy/grey-patrol.scene';
import roughSea, { ROUGH } from './rough-sea.rules';

/** The patch the scenes lie in (ROUGH.anchors), and where in it she is laid (columns off its middle). */
export const ROUGH_SCENE = { patch: 2, off: { x: -6, z: 4 } } as const;

/** Her ships at the helm in the heart of rough water, a patch held there at its fullest, her bow the way `bow` points: the look, or null. */
export function inRough(kit: SceneKit, id: string, kinds: readonly string[], bow = { x: 1, z: -0.55 }): { her: { x: number; z: number; heading: number }; look: SceneKit['look'] } | null {
  const a = ROUGH.anchors[ROUGH_SCENE.patch]!;
  const at = { x: a.x + ROUGH_SCENE.off.x, z: a.z + ROUGH_SCENE.off.z };
  const r = helmScene(kit, id, kinds, at, { x: at.x + bow.x * 40, z: at.z + bow.z * 40 }, { hull: 1, guns: 1, sails: 0 });
  if (!r) return null;
  contentOf(kit.st.e, roughSea)?.prepareRough(r.her.x, r.her.z);
  return r;
}

export default defineScene({
  id: 'rough-sea',
  name: 'Rough seas',
  sees: 'At the helm of her frigate by day, a cog astern, in the heart of heavy weather: the sea dark and heaving in long swells with whitecaps, the sky a warm dusk, a little rain. Her ships pitch and roll, spray over the bow; "Rough seas: she is heavy to steer". Her way is slower, her bow yaws about, her aim wobbles.',
  from: 'launch',
  make: (kit) => inRough(kit, 'rough-sea', ['frigate', 'cog'])?.look ?? kit.look,
  up: (lc) => void lc.sea?.takeHelm(),
});
