// `?empire=new&ready=serpent-won` (Fighting 24): the serpent's end. As `serpent`, but at its last breath, its head up off her bow: one
// ball beats it.
import { defineScene } from '@/app/ready/scene';
import { atSea } from './serpent.scene';

export default defineScene({
  id: 'serpent-won',
  name: 'The sea serpent beaten',
  sees: 'At the helm of her cog, the serpent spent, its head up off her bow: click it once. It rears, topples and sinks; its hoard floats (sail through it: gold and Blocks), and "New: Serpent figurehead": it stands at her bow, and she turns a tenth quicker.',
  from: 'voyage',
  make: (kit) => atSea(kit, 'won'),
  up: (lc) => void lc.sea?.takeHelm(),
});
