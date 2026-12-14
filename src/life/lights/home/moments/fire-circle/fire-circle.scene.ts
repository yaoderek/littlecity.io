// The fire circle's prepared scene: `?empire=new&ready=fire-circle`. The first night of a new Empire, as the
// listed 'night' scene makes it (one house, two people, the fire lit, night just fallen): the two sit by the
// fire on logs, one plays a fiddle, sparks rise, their shadows lie long across the sand.

import { defineScene } from '@/app/ready/scene';

export default defineScene({
  id: 'fire-circle',
  name: 'Fire circle: the first night',
  sees: 'The first night: the landing\'s two sit side by side on their logs by the fire, one with a fiddle, sparks rising. Nothing to tap.',
  from: 'night',
  make: ({ look }) => ({ ...look, zoom: 3.2 }),
});
