// `?empire=new&ready=ashore-bones` (Sea 51).
import { defineScene } from '@/app/ready/scene';
import { offStop } from './ashore.kit';

export default defineScene({
  id: 'ashore-bones',
  name: 'A sight on an island',
  sees: 'At the helm of her first boat, a whale’s bones on an island’s shore: only something to see. &stop= shows another: camp, flag, seals, stones, arch, skiff, wreck, chest, hermit, village.',
  from: 'voyage',
  make: (kit) => offStop(kit, 'bones'),
  up: (lc) => void lc.sea?.takeHelm(),
});
