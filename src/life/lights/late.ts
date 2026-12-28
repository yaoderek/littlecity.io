// (Platform 35) What a phone does not make yet. The far places' things (towers, ruins, a reef, ships lying off) were all
// drawn up in the first seconds of play, a million vertices of them, for a view that stands in her town: with everything
// else made just then, that was the page's highest. On a phone each waits until it can be seen. Owner: Platform.

import { asleepAt } from '@/life/focus';
import { phoneSized } from '@/life/quality';
import { appView } from './view';

/** From an eye (the helm, fly) all is seen over the sea, so all is made, but one at a time, this far apart (ms), so that one's scraps can go before the next's: together they were the helm's highest. */
const NEAR_APART = 100, FAR_APART = 500;
/** (Fighting 48) And none in the first moment at an eye (ms): the change of view is work enough, a plane's take-off dropped frames by it. */
const SETTLES = 900;
let last = -Infinity, since: number | null = null;

/** Something at (x, z) that is not made yet can wait: past the edge of the view (src/life/focus.ts), or for its turn at an eye. Never so off a phone. */
export function canWait(x: number, z: number): boolean {
  if (!phoneSized()) return false;
  const asleep = asleepAt(x, z);
  if (!appView()?.getEyeCamera?.()) {
    since = null;
    return asleep;
  }
  const now = performance.now();
  since ??= now;
  if (now - since < SETTLES || now - last < (asleep ? FAR_APART : NEAR_APART)) return true;
  last = now;
  return false;
}
