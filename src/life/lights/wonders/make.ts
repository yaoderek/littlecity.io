// The chart's wonders are built by their recipes here (World 01). Owner: World.
//
// The world (src/world/big) may not import the recipes (a later layer), so this hands them over: imported with
// the town maker (src/life/lights/towns/grow.ts), so whoever makes a world with towns makes it with its wonders.

import { setWonderMaker } from '@/world/big/wonders';
import { makeBabel, version as vBabel } from './babel';
import { makeCathedral, version as vCathedral } from './cathedral';
import { makeColossus, version as vColossus } from './colossus';
import { makeFloatingIsles, version as vFloatingIsles } from './floating-isles';
import { makeGreatLighthouse, version as vGreatLighthouse } from './great-lighthouse';
import { makeIronCity, version as vIronCity } from './iron-city';
import { makeSeaWall, version as vSeaWall } from './sea-wall';
import { makeStarFortress, version as vStarFortress } from './star-fortress';
import { makeSkyVillage, version as vSkyVillage } from './sky-village';
import { makeUpsideDown, version as vUpsideDown } from './upside-down';
import { makeWorldTree, version as vWorldTree } from './world-tree';

setWonderMaker('world-tree', makeWorldTree, vWorldTree);
setWonderMaker('cathedral', makeCathedral, vCathedral);
setWonderMaker('upside-down', makeUpsideDown, vUpsideDown);
setWonderMaker('sky-village', makeSkyVillage, vSkyVillage);
setWonderMaker('colossus', makeColossus, vColossus);
setWonderMaker('babel', makeBabel, vBabel);
setWonderMaker('floating-isles', makeFloatingIsles, vFloatingIsles);
setWonderMaker('great-lighthouse', () => makeGreatLighthouse(), vGreatLighthouse);
setWonderMaker('sea-wall', makeSeaWall, vSeaWall);
setWonderMaker('star-fortress', makeStarFortress, vStarFortress);
setWonderMaker('iron-city', makeIronCity, vIronCity);
