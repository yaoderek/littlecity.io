// `?empire=new&ready=film-ironclad` (Slice 06): the Iron Fleet squadron of `iron-fleet`, seen for the first time.
import { defineScene } from '@/app/ready/scene';
import squadron from '../../fighting/iron-city/iron-fleet.scene';

export default defineScene({
  id: 'film-ironclad',
  name: 'Film: the first ironclad met',
  sees: 'At the helm of her frigate, west of the Iron City. The Iron Fleet’s squadron comes into sight and its film plays before a gun is fired: smoke on the sea, three iron hulls under it; the first one’s ram, close; then over its funnels, her own ship ahead of it. Any key skips. Then the helm as it was, the squadron coming on.',
  from: 'launch',
  make: (kit) => squadron.make(kit),
  up: (lc) => void lc.sea?.takeHelm(),
});
