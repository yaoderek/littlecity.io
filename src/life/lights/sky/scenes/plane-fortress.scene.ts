// `?empire=new&ready=plane-fortress` (Fighting 49): her carrier off the Star Fortress, her planes on the deck and its guns ahead.
import { defineScene } from '@/app/ready/scene';
import { carrierAtSea } from './carrier-deck.scene';

/** How far off the fortress's middle she lies (columns): past its guns' reach of a plane. */
const OFF = 74;

export default defineScene({
  id: 'plane-fortress',
  name: 'Planes over the Star Fortress',
  sees: 'At the helm of her aircraft carrier by day, the Star Fortress ahead: J, K and L fly her planes at it. Near it its cannons turn to her, glint, and lay curtains of five bursts, red rings closing where each will go off: fly between them. A straight line lasts about ten seconds; the blimp crosses it once from high up and drops its bombs.',
  from: 'launch',
  make(kit) {
    const w = (kit.st.g.plan.wonders ?? []).find((v) => v.id === 'star-fortress' && v.built);
    if (!w) return kit.look;
    // (On home's side of it.)
    const { fire } = kit.st.g.plan.landing, a = Math.atan2(fire.z - w.z, fire.x - w.x);
    return carrierAtSea(kit, 'plane-fortress', [], { x: Math.round(w.x + Math.cos(a) * OFF), z: Math.round(w.z + Math.sin(a) * OFF) }, { x: w.x, z: w.z }, 110);
  },
  up: (lc) => void lc.sea?.takeHelm(),
});
