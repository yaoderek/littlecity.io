// `?empire=new&ready=war-battleship` (Fighting 47).
import { defineScene } from '@/app/ready/scene';
import { squadronScene } from './war-darts.scene';

export default defineScene({
  id: 'war-battleship',
  name: 'The battleship',
  sees: 'At the helm of her galleon with four frigates: a battleship with two gunboats. Its great turrets turn on her for all to see; three wide rounds close about her and nine shells fall in them. Close by its small guns fire too. Each turret, its bridge and its funnels can be shot away.',
  from: 'voyage',
  make: (kit) => squadronScene(kit, 'battleship', ['galleon', 'frigate', 'frigate', 'frigate', 'frigate'], { hull: 3, guns: 3, sails: 2 }),
  up: (lc) => void lc.sea?.takeHelm(),
});
