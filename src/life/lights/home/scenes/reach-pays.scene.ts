// The world buys what her town makes (Home 38): `?empire=new&ready=reach-pays`. The chapter 5 town with two towns joined and
// three lighthouses lit (WRITTEN): every building pays three and a half times its first pay, and its label says why.
import { defineScene } from '@/app/ready/scene';
import { reachOut, tillDay } from '@/app/ready/harbour-town';

export default defineScene({
  id: 'reach-pays',
  name: 'The world buys what your town makes',
  sees: 'The chapter 5 town with two towns joined and three lighthouses lit. Rest the pointer on the orchard, the stall or a shop: what it pays, and under it “×3.5 for 2 towns and 3 lighthouses”. Pick a Stall on the build bar: one more says what it would pay now.',
  from: 'shipyard-town',
  make({ st }) {
    tillDay(st);
    reachOut(st, 2, 3);
    return { x: st.fire.x, z: st.fire.z, zoom: 2.4 };
  },
});
