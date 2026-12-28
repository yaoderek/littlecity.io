// `?empire=new&ready=war-firstrate` (Fighting 47).
import { defineScene } from '@/app/ready/scene';
import { squadronScene } from './war-darts.scene';

export default defineScene({
  id: 'war-firstrate',
  name: 'The Red Sails’ ship of the line',
  sees: 'At the helm of her galleon with a frigate: a great red ship of four masts lays its side to her; nine rounds lie in a row on the water and its guns go one after another. Its masts can be shot away. A gunboat and two fast boats run about it.',
  from: 'voyage',
  make: (kit) => squadronScene(kit, 'firstrate', ['galleon', 'frigate'], { hull: 2, guns: 2, sails: 1 }),
  up: (lc) => void lc.sea?.takeHelm(),
});
