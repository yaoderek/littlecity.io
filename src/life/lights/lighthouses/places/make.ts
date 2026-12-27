// The small lights' islands handed to the world (World 22): imported once beside the towns' (../../towns/grow.ts).
import { setNearMaker } from '@/world/big/near-places';
import { chapel, cove, fallen, garden, headland, needle, pair, pines, sandbank, stones } from './recipes';

const RECIPES = { 'light-headland': headland, 'light-fallen': fallen, 'light-needle': needle, 'light-pair': pair, 'light-sandbank': sandbank, 'light-steps': garden, 'isle-cove': cove, 'isle-stones': stones, 'isle-chapel': chapel, 'isle-pines': pines };
for (const [kind, make] of Object.entries(RECIPES)) setNearMaker(kind, make);
