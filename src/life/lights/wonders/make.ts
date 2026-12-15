// The chart's wonders are built by their recipes here (World 01). Owner: World.
//
// The world (src/world/big) may not import the recipes (a later layer), so this hands them over: imported with
// the town maker (src/life/lights/towns/grow.ts), so whoever makes a world with towns makes it with its wonders.

import { setWonderMaker } from '@/world/big/wonders';
import { makeBabel } from './babel';
import { makeCathedral } from './cathedral';
import { makeColossus } from './colossus';
import { makeFloatingIsles } from './floating-isles';
import { makeGreatLighthouse } from './great-lighthouse';
import { makeSeaWall } from './sea-wall';
import { makeStarFortress } from './star-fortress';
import { makeSkyVillage } from './sky-village';
import { makeUpsideDown } from './upside-down';
import { makeWorldTree } from './world-tree';

setWonderMaker('world-tree', makeWorldTree);
setWonderMaker('cathedral', makeCathedral);
setWonderMaker('upside-down', makeUpsideDown);
setWonderMaker('sky-village', makeSkyVillage);
setWonderMaker('colossus', makeColossus);
setWonderMaker('babel', makeBabel);
setWonderMaker('floating-isles', makeFloatingIsles);
setWonderMaker('great-lighthouse', makeGreatLighthouse);
setWonderMaker('sea-wall', makeSeaWall);
setWonderMaker('star-fortress', makeStarFortress);
