// `?empire=new&ready=goldacre` (World 26): off Goldacre's sandbar, the whole hillside of wheat before her.

import { defineScene } from '@/app/ready/scene';
import { before } from '../scenes';

export default defineScene({
  id: 'goldacre',
  name: 'Sailing in to Goldacre',
  sees: 'Her boat at the helm off a sandbar and its pier: a whole hillside of wheat in terraces, a timber village down its middle, mills and barns to both sides, a dark wood along the ridge.',
  from: 'voyage',
  make: (kit) => before(kit, 'goldacre', [90, 77], [56, 50]),
  up: (lc) => void lc.sea?.takeHelm(),
});
