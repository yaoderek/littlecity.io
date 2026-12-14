// `?empire=new&ready=take-on-creek`: take-on's load (Sea 16d), the boat five columns off her pier where the water is
// tightest round it (seed 12: up the creek), her bow toward it (Sea 16g). E: she finds her way in and lies alongside.

import { defineScene } from '@/app/ready/scene';
import { headingOf, hullFits } from '@/empire/voyage/sailing';
import takeOn from './take-on.scene';
import { pierLie } from './take-on-berth.scene';

export default defineScene({
  id: 'take-on-creek',
  name: 'A load taken on, from up the creek',
  sees: 'Chapter 4 at the helm, five columns off Home\'s pier where the water is tightest (seed 12: up the creek), the first survivor town asking for apples. Her pier wears "Take on 10 apples"; E: she finds her way in and the crates are carried into her.',
  from: 'trader',
  make(kit) {
    const look = takeOn.make(kit);
    const lie = pierLie(kit);
    if (!lie) return look;
    const pb = lie.place, solid = lie.solid;
    // Five columns off, her bow toward the pier: of the spots where her hull lies so, the one with the least room
    // to come round (the fewest headings her hull fits at).
    let best: { x: number; z: number; heading: number; room: number } | null = null;
    for (let a = 0; a < 360; a += 10) {
      const x = pb.x + Math.cos((a * Math.PI) / 180) * 5, z = pb.z + Math.sin((a * Math.PI) / 180) * 5;
      const heading = headingOf(pb.x - x, pb.z - z);
      if (!hullFits(solid, x, z, heading)) continue;
      let room = 0;
      for (let h = 0; h < 360; h += 15) if (hullFits(solid, x, z, h)) room++;
      if (!best || room < best.room) best = { x, z, heading, room };
    }
    if (!best) return look;
    kit.state.voyage = { x: best.x, z: best.z, heading: best.heading };
    return { x: (best.x + pb.x) / 2, z: (best.z + pb.z) / 2, zoom: 2.4, on: 'boat' };
  },
  up: (lc) => void lc.sea?.takeHelm(),
});
