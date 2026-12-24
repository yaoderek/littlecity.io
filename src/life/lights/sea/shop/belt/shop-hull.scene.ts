// `?empire=new&ready=shop-hull` (Sea 43): the Shop's new things that work by themselves, on her galleon by day.
import { shopScene } from '@/app/ready/shop-at-helm';

export default shopScene({
  id: 'shop-hull',
  name: 'The Shop’s new things: on her hull',
  sees: 'By day at the helm of her galleon, her sails dyed green: oars down both sides (she turns where she lies, and backs with S as fast as she sails), an iron ram at her bow (hold W: a frigate lies across her bow), a carved figurehead under her bowsprit that saves her once, a storm hood on her foredeck that keeps a rough sea off her.',
  on: ['oars', 'ram', 'maiden', 'keel'],
  look: { dye: 3, lanterns: false },
  ahead: 17,
  foes: [
    { kind: 'frigate', across: -8, along: 2 },
    { kind: 'frigate', across: -7, along: -10 },
  ],
});
