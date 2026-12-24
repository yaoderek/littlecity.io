// `?empire=new&ready=film-floating-isles` (Slice 06): The Floating Isles first met, its film as the helm is taken.
import { defineScene } from '@/app/ready/scene';
import { metScene } from './met';

export default defineScene({
  id: 'film-floating-isles',
  name: 'Film: the Floating Isles, first met',
  sees: 'At the helm of her frigate by day, just come within sight of the Floating Isles: its film plays: each isle in turn leans slow as a cloud and rights itself, birds going up from them; its name; then the helm as it was. Any key skips.',
  from: 'launch',
  make: (kit) => metScene(kit, 'floating-isles'),
  up: (lc) => void lc.sea?.takeHelm(),
});
