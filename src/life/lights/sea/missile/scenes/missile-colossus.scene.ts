// `?empire=new&ready=missile-colossus` (Fighting 38): the submersible off the Colossus, free and lit, her missile aboard.
import { defineScene } from '@/app/ready/scene';
import { writeLit } from '@/life/lights/lighthouses/scenes';
import { offMonument } from './missile-great.scene';
import { helmLookingOut } from './missile.scene';

export default defineScene({
  id: 'missile-colossus',
  name: 'The Colossus, and your missile',
  sees: 'At the helm of the submersible off the Colossus, free of its chains and lit, her missile aboard. Click to fire and fly it into a leg, the chest or the arm that holds the light: it breaks where you hit it and the giant goes over the way you were flying, its lighthouse with it. About three minutes later it stands again.',
  from: 'voyage',
  make(kit) {
    writeLit(kit, kit.st.e.lighthouses().filter((l) => l.id === 'wonder-colossus').map((l) => l.n));
    return offMonument(kit, 'colossus', 110);
  },
  up: (lc) => helmLookingOut(lc, 26),
});
