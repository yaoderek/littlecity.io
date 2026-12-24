// `?empire=new&ready=shop-new` (Sea 43): the Shop's new things for a fight, at the helm of her galleon by day.
import { shopScene } from '@/app/ready/shop-at-helm';

export default shopScene({
  id: 'shop-new',
  name: 'The Shop’s new things: a fight',
  sees: 'By day at the helm of her galleon, her sails dyed red, lanterns strung along her rails; at the bottom right four round buttons: 1 a kite sail pulls her, 2 a grapnel takes a beaten ship, 3 drops a mine astern, 4 smoke hides her. A Grey Court frigate beaten down off her bow, another coming up astern. The other new things are in her store: Esc, then right-click her, Ship.',
  on: ['kitesail', 'grapnel', 'mines', 'smoke'],
  look: { dye: 1, lanterns: true },
  ahead: 13,
  foes: (heading) => [
    { kind: 'frigate', across: 3.5, along: 4, taken: 58 },
    { kind: 'frigate', across: 0, along: 25, heading },
  ],
});
