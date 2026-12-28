// `?empire=new&ready=carrier-deck` (Fighting 48): at the helm of her aircraft carrier at sea, her three planes on the deck.
import { defineScene, type SceneKit } from '@/app/ready/scene';
import { contentOf } from '@/empire/lights/shared/content';
import { helmScene } from '@/life/lights/fighting/foes/grey-navy/grey-patrol.scene';
import planesRules, { PLANE_LIST, type Planes } from '../planes.rules';

/** Her carrier at sea with her planes, `kinds` the ships with her; `at` where she lies, `toward` what her bow is on, `cleared` how far the mist is off. */
export function carrierAtSea(kit: SceneKit, id: string, kinds: readonly string[], at = { x: 508, z: 566 }, toward = { x: 486, z: 610 }, cleared?: number): SceneKit['look'] {
  const r = helmScene(kit, id, ['carrier', ...kinds], at, toward, { hull: 0, guns: 0, sails: 0 }, cleared);
  // (Asked anew each time: a grant makes the empire again.)
  const p = (): Planes => contentOf(kit.st.e, planesRules)!;
  for (const k of PLANE_LIST) {
    kit.st.grant({ gold: p().price(k).gold, blocks: p().price(k).blocks });
    if (!p().build(k)) throw new Error(`${id}: no ${k}`);
  }
  p().choose('biplane');
  p().learnt();
  return r?.look ?? kit.look;
}

export default defineScene({
  id: 'carrier-deck',
  name: 'The aircraft carrier',
  sees: 'At the helm of her aircraft carrier by day, an ironclad and a frigate of hers astern, her glider and biplane on the deck and the blimp at the mast: J, K and L fly them off it. Fly low over the deck to land.',
  from: 'launch',
  make: (kit) => carrierAtSea(kit, 'carrier-deck', ['ironclad', 'frigate']),
  up: (lc) => void lc.sea?.takeHelm(),
});
