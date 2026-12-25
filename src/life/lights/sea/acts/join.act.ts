// Ask a town to join (Neighbours 05): at a friendly town's berth, not joined and not a lighthouse's to give, the word
// is "Ask Haverstock to join you: 800 gold" (her price from the neighbours' rules: 800 the first, 1,200 after). E pays
// and she joins: her banner comes down and your Flag's colours go up her pole, her people cheer on her pier, her
// light becomes yours and "Haverstock is yours" is said once (src/life/lights/towns/join.ts). Short of gold the
// word stays and E says "Not enough gold yet".

import { askToJoin, joinTargets, joinWord } from '@/life/lights/towns/join';
import { defineAct } from './act';

export default defineAct({
  name: 'join',
  targets: joinTargets,
  word: (w, target) => joinWord(w, target.id),
  can: () => true,
  do: (w, target) => askToJoin(w, target.id),
});
