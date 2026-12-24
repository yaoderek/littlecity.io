// The kraken against her upgraded fleet, its prepared scene: `?empire=new&ready=kraken-fleet`. Out at sea well past
// home's lit water, by day, the mist cleared round her: at the helm of her galleon, a frigate and a cog of hers
// astern (Hull, Guns and Sails upgraded), the kraken dealt at once: six arms rise round her (one more for each ship),
// its head and arms tougher for her guns (their health grows with them), its attacks coming quicker and going round
// her ships.

import { defineScene, type SceneKit } from '@/app/ready/scene';
import { contentOf } from '@/empire/lights/shared/content';
import { directionOf } from '@/empire/voyage/sailing';
import { seaSpot } from '@/life/lights/sea/scenes';
import deck from '../../sea/met/deck/deck.rules';
import { helmScene, type Ups } from '../foes/grey-navy/grey-patrol.scene';
import { KRAKEN_SCENE } from './kraken.scene';

/** Her fleet at sea, `kinds` (the first at her helm) upgraded `up`, the kraken prepared to rise at once round her; her ships' ids. */
export function fleetAtSea(kit: SceneKit, kinds: readonly string[], up: Ups): { look: SceneKit['look']; her: { x: number; z: number; heading: number }; ids: number[] } | null {
  const at = seaSpot(kit.st, kit.seed, KRAKEN_SCENE.dark, 'out', KRAKEN_SCENE.ahead);
  if (!at) return null;
  const [fx, fz] = directionOf(at.heading);
  const r = helmScene(kit, 'kraken', kinds, at, { x: at.x + fx * 20, z: at.z + fz * 20 }, up);
  if (!r) return null;
  contentOf(kit.st.e, deck)?.prepare('kraken', { x: r.her.x, z: r.her.z });
  const ships = (kit.st.e.snapshot() as { ships?: { id: number }[] }).ships ?? [];
  return { look: r.look, her: r.her, ids: ships.map((s) => s.id) };
}

export default defineScene({
  id: 'kraken-fleet',
  name: 'The kraken against her fleet',
  sees: 'At the helm of her galleon out at sea by day, a frigate and a cog of hers astern (all upgraded): "Kraken!", six arms rise round her ships writhing, its head off her bow. Her broadside (six balls a click) severs an arm in a few clicks; its head takes many more. Half way it goes under and bursts up angry. Its attacks go round her ships: a grab on the frigate, a sweep across the cog.',
  from: 'launch',
  make: (kit) => fleetAtSea(kit, ['galleon', 'frigate', 'cog'], { hull: 2, guns: 2, sails: 1 })?.look ?? kit.look,
  up: (lc) => void lc.sea?.takeHelm(),
});
