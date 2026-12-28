// `?empire=new&ready=harpooner-boards` (Sea 56): their hooks are on her rail, a second before their men land.
import { defineScene } from '@/app/ready/scene';
import { atSea } from './harpooner.scene';

export default defineScene({
  id: 'harpooner-boards',
  name: 'They board her: sink them in five',
  sees: 'At the helm of her frigate, another and a cog astern, a black hunter lashed to her side, its men coming over. A second on, a great red number stands over her: 5, 4, 3, 2, 1, “Sink them!”. Click at once and keep clicking: every shot goes into it, and the third broadside sinks it. Do nothing and the frigate is theirs: black sails drop over hers, the helm passes to the next ship, and she must be beaten to be won back.',
  from: 'voyage',
  make: (kit) => atSea(kit, 'boards', ['frigate', 'frigate', 'cog'], { hull: 1, guns: 1, sails: 1 }),
  up: (lc) => void lc.sea?.takeHelm(),
});
