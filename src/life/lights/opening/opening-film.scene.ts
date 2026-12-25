// `?empire=new&ready=opening-film`: the opening film, played whole on a new Empire (Slice 07). `&openingAt=<seconds>` holds a moment of it.

import { defineScene } from '@/app/ready/scene';

export default defineScene({
  id: 'opening-film',
  name: 'The opening film',
  sees: 'Black water and one lantern under the Great Lighthouse; its beam passes three times, shows what stands in the sea about her, and goes out; the storm, in cuts, to the wave that stands over her; white; the morning on the beach, the title, and the town.',
  from: 'fresh',
  make: ({ look }) => look,
});
