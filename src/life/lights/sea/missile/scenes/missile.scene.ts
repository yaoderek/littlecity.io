// `?empire=new&ready=missile` (Fighting 36): the submersible off the Iron City, her missile aboard.
import { defineScene } from '@/app/ready/scene';
import { submersibleOffIron } from './kit';

export default defineScene({
  id: 'missile',
  name: 'The submarine’s missile, ready to fire',
  sees: 'By day at the helm of the submersible off the Iron City, her missile aboard. Click: it bursts out of the water and you fly it. W and S lift and drop its nose, A and D turn it, the mouse aims it too, Shift burns harder. Fly it into the city, or click to set it off.',
  from: 'voyage',
  make: (kit) => submersibleOffIron(kit, 'missile', 118, 204)?.look ?? kit.look,
  up: (lc) => void lc.sea?.takeHelm(),
});
