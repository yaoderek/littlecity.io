// `?empire=new&ready=glider` (Fighting 41): the glider off an enemy town. WRITTEN: her frigate off Red Gate (three guns ashore, a sloop on watch), a second
// astern, the gold for the glider and the Shop's own purchase of it.
import { defineScene, type SceneKit } from '@/app/ready/scene';
import { contentOf } from '@/empire/lights/shared/content';
import { GEAR } from '@/empire/lights/sea/gear';
import { helmScene } from '@/life/lights/fighting/foes/grey-navy/grey-patrol.scene';
import { offPlace } from '@/life/lights/places/place.scene';
import shop from '../../shop/shop.rules';

/** Hers, bought in the Shop. */
export function herGlider(kit: SceneKit): void {
  kit.st.grant({ gold: GEAR.glider.unlock });
  contentOf(kit.st.e, shop)?.unlock('glider');
}

/** Her frigate off a place of the chart, her bow to it. */
export function offTown(kit: SceneKit, id: string, place: string, region: string, off: number): SceneKit['look'] {
  const at = offPlace(kit, place, off, region), p = (kit.st.g.plan.places ?? []).find((q) => q.region === region && (q.id === place || q.kind === place));
  if (!at || !p) return kit.look;
  const r = helmScene(kit, id, ['frigate', 'frigate'], at, { x: p.x, z: p.z }, { hull: 2, guns: 2, sails: 1 });
  if (!r) return kit.look;
  herGlider(kit);
  return r.look;
}

export default defineScene({
  id: 'glider',
  name: 'The glider off an enemy town',
  sees: 'At the helm of her frigate by day off Red Gate, a second frigate astern, the glider hers (its button by the belt, L). L launches it over the rail; WASD or the mouse glide it, down for speed and up to climb; the red ring is where a bomb would come down, a click drops one of three. Its guns fire at it. Low over either frigate it lands.',
  from: 'launch',
  make: (kit) => offTown(kit, 'glider', 'red-gate', 'red-sails-waters', 40),
  up: (lc) => void lc.sea?.takeHelm(),
});
