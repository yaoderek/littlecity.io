// What the scenes of her runway share (Fighting 48): a harbour with a ship launched, the runway laid on open ground, planes on it.
import { launchAll, tellSea, tillDay } from './harbour-town';
import type { SceneHandle, SceneKit } from './scene';
import { setDown } from './works-lots';
import { keyX, keyZ } from '@/core/grid';
import { contentOf } from '@/empire/lights/shared/content';
import type { PlaneKind } from '@/parts/lights/planes/planes';
import type { Ready } from '../lights-ready';
import { openCard } from '@/life/lights/sky/hook';
import planesRules from '@/life/lights/sky/planes.rules';
import { onStrip, STRIP, stripsOf } from '@/life/lights/sky/strip';

/** The runway stands, these planes built (WRITTEN: their gold and Blocks); the first of them out on the strip. `first`: her first flight is still to come, and teaches itself. */
export function runwayTown({ st, state }: SceneKit, planes: readonly PlaneKind[], left: { gold: number; blocks: number }, first = false): Ready['look'] {
  launchAll(st, state, ['cog']);
  tillDay(st);
  const cell = setDown(st, 'runway', st.fire);
  if (cell === null) throw new Error('runwayTown: no room for the runway');
  for (const k of planes) {
    const p = contentOf(st.e, planesRules)!.price(k);
    st.grant({ gold: p.gold, blocks: p.blocks });
    if (!contentOf(st.e, planesRules)!.build(k)) throw new Error(`runwayTown: no ${k}`);
  }
  if (!first) contentOf(st.e, planesRules)!.learnt();
  if (planes[0]) contentOf(st.e, planesRules)!.choose(planes[0]);
  st.grant({ setGold: left.gold, setBlocks: left.blocks });
  tellSea(st);
  const s = stripsOf(st.b.world)[0], at = s ? onStrip(s, STRIP.long / 2) : { x: keyX(cell), z: keyZ(cell) };
  return { ...at, zoom: 2.4 };
}
/** Her card is open once the page is up. */
export const cardUp = ({ view }: SceneHandle): void => {
  const go = (): void => void (document.querySelector('.lc-loading') || !view?.stage || !openCard(view.stage) ? setTimeout(go, 200) : 0);
  setTimeout(go, 500);
};
