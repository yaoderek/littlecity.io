// `?empire=new&ready=war-cruiser` (Fighting 47).
import { defineScene } from '@/app/ready/scene';
import { squadronScene } from './war-darts.scene';

export default defineScene({
  id: 'war-cruiser',
  name: 'An iron cruiser',
  sees: 'At the helm of her galleon with two frigates: an iron cruiser, two gunboats beside it, turns its three turrets on her and lays three rounds about her. Its turrets, bridge and funnels can be shot away.',
  from: 'voyage',
  make: (kit) => squadronScene(kit, 'cruiser', ['galleon', 'frigate', 'frigate'], { hull: 2, guns: 2, sails: 1 }),
  up: (lc) => void lc.sea?.takeHelm(),
});
