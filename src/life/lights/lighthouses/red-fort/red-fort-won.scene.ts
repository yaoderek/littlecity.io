// The Red Fort won: `?empire=new&ready=red-fort-won` (./red-fort.scene.ts says all three).
import { defineScene } from '@/app/ready/scene';
import { setUp } from './red-fort.scene';

export default defineScene({
  id: 'red-fort-won',
  name: 'The Red Fort, the Red Sails beaten',
  sees: "The Red Sails beaten: their fort is hers, its great beacon lit over the harbour, its gate open and her banner up; her galleon and cogs lie in their harbour. No raid of theirs comes again.",
  from: 'fleet',
  make: (kit) => setUp(kit, 'won') ?? kit.look,
});
