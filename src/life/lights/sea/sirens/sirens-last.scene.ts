// `?empire=new&ready=sirens-last` (Sea 55): two are beaten.
import { defineScene } from '@/app/ready/scene';
import { atSea } from './sirens-call.scene';

export default defineScene({
  id: 'sirens-last',
  name: 'The last Siren',
  sees: 'At the helm of her frigate, a galleon and a frigate with her: two rocks are broken, the last Siren is still. Then she lifts off her ledge and sings alone, faster, in anger, all of it hers now. Beaten, she falls; the fog lifts, gold floats off the wrecks, and in a few seconds the shell comes up for her bow.',
  from: 'voyage',
  make: (kit) => atSea(kit, 'last', 33),
  up: (lc) => void lc.sea?.takeHelm(),
});
