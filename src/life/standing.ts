// (Platform 36) Which of the town's systems take turns where the page has little time (`turns`, src/render/levels.ts):
// those whose things stand still, or that only look at the rules and set something up. What sails, flies, falls, walks or
// is laid over a place on the screen is never here: it is moved in every frame, at every level. Owner: Platform.

import { detail } from '@/render/levels';

const STANDING: ReadonlySet<string> = new Set([
  'dusk.lamps', 'dusk.silhouettes',
  'lights.discovery', 'lights.doorlight', 'lights.finds', 'lights.firstwindow', 'lights.floating-isles', 'lights.guarded-places',
  'lights.fighting.helm-missions', 'lights.fighting.iron-works', 'lights.fighting.mends',
  'lights.home.charter', 'lights.home.claim', 'lights.home.earners', 'lights.home.great', 'lights.home.market',
  'lights.lighthouses.fallen-tower', 'lights.lighthouses.firstlight', 'lights.lighthouses.towers', 'lights.lighthouses.wreckers-rock',
  'lights.mending', 'lights.nations', 'lights.pieces.yards', 'lights.place-stack', 'lights.reef', 'lights.ripe', 'lights.roads', 'lights.ruins',
  'lights.sea.boatyard', 'lights.sea.jobs', 'lights.sea.racers-dock', 'lights.sea.shop', 'lights.shore.firepool', 'lights.shore.ground', 'lights.shore.runon',
  'lights.towns.join', 'lights.towns.mood', 'lights.treasure', 'lights.treasure-items', 'lights.wonders.falling', 'lights.wonders.mending', 'lights.work.shut',
  'seasons.festival',
]);
/** Seconds one of them waits at most, however few frames there are. */
export const TURN_MOST = 0.2;
/**
 * Whether what is only read or only a small picture (the helm's chart, what is in reach, which card stands aside) is looked
 * at in this frame: `n` counts the frames of whoever asks. Every frame but at the lower levels.
 */
export const myTurn = (n: number, most = Infinity): boolean => n % Math.min(most, detail()?.turns ?? 1) === 0;
export const standing = (id: string): boolean => STANDING.has(id);
