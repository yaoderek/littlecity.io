// (Platform 33) Room in memory for a big world, in Safari's engine: an iPhone closes a page that takes too much.
//
// A browser looks for what nobody holds any more only when about as much again has been asked for as it last found in
// use. Making the Empire's world drops some 500 MB in three seconds, faster than Safari looks beside the page; and the
// Empire opened again in the same tab (a reload, or from the Free game) was made on top of the last one, held by nobody:
// 1.4 GB, and 1.9 GB as it opened. There is no way to say "look now", but there is a moment at which that engine does so
// by itself, at everything and before it goes on: when it is asked for a program's memory (WebAssembly's) and has given
// out as many as it likes to. They are never touched, so they take none, and are dropped again. Chrome and Firefox keep
// up by themselves and are not asked. (In play the page asks another way, beside its frames: src/core/rest.ts.)

/**
 * So many are asked for at the most, of one page (64 KB) each: at the ninth it looks. (Not larger ones: they are counted
 * as in use, and with some GB of them it does not look again for a long time: 1.6 GB after a first opening.)
 */
const ASKS = 14, PAGES = 1;
/** A look that found something to do took longer than this (ms). */
const LOOKED = 4;
/**
 * The engine also takes any number on the program's stack that could be an address for one: what earlier calls left there
 * kept the last page's whole world two times in three. Calls this deep write over it.
 */
const DEEP = 2000;

const safari = (): boolean => typeof navigator !== 'undefined' && (navigator.vendor ?? '').startsWith('Apple') && typeof WebAssembly === 'object';

function deep(n: number, then: () => void): number {
  if (n > 0) return deep(n - 1, then) + n;
  then();
  return 0;
}

/** The browser looks for what nobody holds, now: 20 to 60 ms (on a slow Mac), or some 200 with two worlds there. Not for the middle of play. */
export function lookNow(): void {
  if (!safari()) return;
  deep(DEEP, () => {
    const held: WebAssembly.Memory[] = [];
    try {
      for (let i = 0, t = performance.now(), last = t; i < ASKS && t - last < LOOKED; i++) {
        last = t;
        held.push(new WebAssembly.Memory({ initial: PAGES }));
        t = performance.now();
      }
    } catch {
      // It had no room for one more, and has looked.
    }
  });
}

/** True if this page followed another of the game's in the same tab. */
export function followsAnother(): boolean {
  const how = (performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined)?.type;
  return how === 'reload' || document.referrer.startsWith(`${location.origin}/`);
}

const message = (): Promise<void> =>
  new Promise((done) => {
    const c = new MessageChannel();
    c.port1.onmessage = () => {
      c.port1.close();
      done();
    };
    c.port2.postMessage(0);
  });

/**
 * What the page before this one left, let go before a world is made: a few looks, as what goes in one held what goes in
 * the next, with a moment between them for the browser to put it away. `most` (ms): no more of them after that.
 * Every other one is made from a message, not a timer: the engine's own calls round ours are others then, and an old
 * address lying in the ones is not in the others (all from timers, one page in seven kept the old world).
 */
export async function makeRoom(look = lookNow, looks = 6, apart = 60, most = 600): Promise<void> {
  if (look === lookNow && !safari()) return;
  const from = performance.now();
  for (let i = 0; i < looks && performance.now() - from < most; i++) {
    await new Promise((done) => setTimeout(done, i === 0 ? 0 : apart));
    if (i % 2 === 1) await message();
    look();
  }
}
