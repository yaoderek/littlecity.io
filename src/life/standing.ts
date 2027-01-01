// (Platform 36) Which of the town's systems take turns where the page has little time (`turns`, src/render/levels.ts):
// those whose things stand still, or that only look at the rules and set something up. What sails, flies, falls, walks or
// is laid over a place on the screen is never here: it is moved in every frame, at every level. Owner: Platform.

import { detail } from '@/render/levels';
import { lifeFocus } from './focus';

const STANDING: ReadonlySet<string> = new Set([
  'dusk.lamps', 'dusk.silhouettes',
  'lights.discovery', 'lights.doorlight', 'lights.finds', 'lights.firstwindow', 'lights.floating-isles', 'lights.guarded-places',
  'lights.fighting.iron-works', 'lights.fighting.mends',
  'lights.home.claim', 'lights.home.earners', 'lights.home.great', 'lights.home.market',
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
/** (Fighting 58) Columns from the middle of the view past which a thing is far (`far`, src/render/levels.ts). */
const FAR_OFF_HER = 36;
let frames = 0;
/** A frame of life begins. */
export const lifeFrame = (): void => void frames++;
export function farOff(x: number, z: number): boolean {
  const at = lifeFocus();
  return at !== null && (x - at.x) ** 2 + (z - at.z) ** 2 > FAR_OFF_HER ** 2;
}
/** Whether what stands at (x, z) lets this frame go by: far off, and not its turn. `n` tells it from the others, so that they never all move in one frame. */
export function waits(x: number, z: number, n: number): boolean {
  const every = detail()?.far ?? 1;
  return every > 1 && (frames + n) % every !== 0 && farOff(x, z);
}
/** The nearest her of those places (null: none). */
export function nearestHer(list: Iterable<{ x: number; z: number }>): { x: number; z: number } | null {
  const her = lifeFocus();
  let best: { x: number; z: number } | null = null, d = Infinity;
  if (her) for (const p of list) {
    const e = (p.x - her.x) ** 2 + (p.z - her.z) ** 2;
    if (e < d) [best, d] = [p, e];
  }
  return best;
}
export const standing = (id: string): boolean => STANDING.has(id);
