// `?empire=new&ready=shop-aid` (Sea 43): the Shop's new things for getting out of trouble, at the helm of her galleon by day.
import { shopScene } from '@/app/ready/shop-at-helm';

export default shopScene({
  id: 'shop-aid',
  name: 'The Shop’s new things: tricks',
  sees: 'By day at the helm of her galleon, her sails dyed blue: 1 drops the anchor and she swings round on it, 2 lowers the diving bell over the sunken ship whose mast stands out of the water off her bow, 3 leaves a raft with a false sail that the patrol fires on in her place, 4 sends up a rocket and her other ships sail to her.',
  on: ['anchor', 'bell', 'decoy', 'rocket'],
  look: { dye: 4, lanterns: false },
  ahead: 26,
});
