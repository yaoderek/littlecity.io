// `?empire=new&ready=pathfinder` (Sea 22): at a pathfinder's helm in the open sea. Chapter 5's yard of docks, a
// pathfinder built there as a player builds her, then out (WRITTEN: where she lies, as the voyage keeps a ship
// taken) in open water past the lit water, her bow outward, her long lamp opening the mist round her. (Sea 22b) By
// day: the yard's building and her 45 s on the slip run the stage's sky into the night, where her lamp is a purple
// haze; the sky is put at mid-morning as the page comes up, so her wide clearing shows against the warm mist.
import { defineScene } from '@/app/ready/scene';
import { homeBerth, seaSpot } from '@/life/lights/sea/scenes';
import { built, clearSlip, byDay } from './yard-kit';

export default defineScene({
  id: 'pathfinder',
  name: 'At a pathfinder’s helm',
  sees: 'By day, at the helm of a pathfinder (a long light hull, one tall mast, a lantern at her bow) out in the open sea past the lit water, her bow outward; her lamp opens a wide clearing in the mist round her.',
  from: 'launch',
  make({ st, state, seed, look }) {
    clearSlip(st);
    const id = built(st, 'pathfinder');
    const at = seaSpot(st, seed, 6, 'out', 20);
    if (id === null || !at) return look;
    const berth = homeBerth(st, seed);
    state.voyage = { x: berth.x, z: berth.z, heading: berth.heading, craft: id, ships: { [id]: { x: at.x, z: at.z, heading: at.heading } } };
    return { x: at.x, z: at.z, zoom: 2.4, on: 'boat' };
  },
  up: (lc) => {
    byDay(lc);
    lc.sea?.takeHelm();
  },
});
