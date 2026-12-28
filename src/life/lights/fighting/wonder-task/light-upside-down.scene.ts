// `?empire=new&ready=light-upside-down` (Wonders 02): Derek could not find how the Upside-Down City is won. Her ship comes at
// it from the side of its landing stage, a third of the way round from where its light used to be lit; its film, then
// what to do; E anywhere close.
import { defineScene } from '@/app/ready/scene';
import { slotOf } from '@/world/big/chart';
import { offWonder } from '../../wonders/world-tree.scene';

/** Columns from its middle she begins: a few seconds' sail from where it may be lit. */
const OFF = 60;

export default defineScene({
  id: 'light-upside-down',
  name: 'Light the Upside-Down City',
  sees: 'Coming up to the Upside-Down City’s landing stage by day. Its film, then the Missions’ first row, “Light The Upside-Down City”, with what it gives, and a gold arrow over its light. Sail on: “E Light it” comes up from anywhere close round it. Press E: it lights, then “The Upside-Down City conquered”.',
  from: 'launch',
  make(kit) {
    const s = slotOf('upside-down')!, fire = kit.st.g.plan.landing.fire;
    // (Its landing stage looks south, +z.)
    return offWonder(kit, 'upside-down', OFF, 90 - (Math.atan2(fire.z - s.z, fire.x - s.x) * 180) / Math.PI) ?? kit.look;
  },
  up: (lc) => void lc.sea?.takeHelm(),
});
