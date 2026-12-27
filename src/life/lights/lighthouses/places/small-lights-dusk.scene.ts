// `?empire=new&ready=small-lights-dusk` (World 22): Wreckers' Rock lit, at dusk.
import { defineScene } from '@/app/ready/scene';
import { before } from './scenes';

export default defineScene({
  id: 'small-lights-dusk',
  name: 'The small lights: Wreckers’ Rock at dusk',
  sees: 'At dusk, at the helm off Wreckers’ Rock, lit: the tower high on its needle, its beam turning over the water, the stair cut up the rock, the lamp at the landing, the cottage’s windows warm and the keeper out.',
  from: 'voyage',
  make: (kit) => before(kit, 4, 'dusk', 0.35, [1, 3, 4], { off: 22, round: -0.35 }),
  up: (lc) => void lc.sea?.takeHelm(),
});
