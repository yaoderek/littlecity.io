// `?empire=new&ready=opening-film`: the opening film, played whole on a new Empire (Slice 07). `&openingAt=<seconds>` holds a moment of it.

import { defineScene } from '@/app/ready/scene';

export default defineScene({
  id: 'opening-film',
  name: 'The opening film',
  sees: 'Black water and one lantern under the Great Lighthouse; its beam passes three times, shows what stands in the sea about her, and goes out; the storm opens where it died, one unbroken way of the eye to the wave that stands over her; it carries her in as the storm tears open on the beach ahead; the two, the lantern in the sand, the title, and the town.',
  from: 'fresh',
  make: ({ look }) => look,
});
