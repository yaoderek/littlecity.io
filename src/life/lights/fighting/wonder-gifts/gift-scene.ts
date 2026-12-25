// What the gifts' scenes share (Fighting 31): her ships off a wonder won in an older save, its gift not given yet.
// eslint-disable-next-line no-restricted-imports
import type { SceneKit } from '@/app/ready/scene';
import { contentOf } from '@/empire/lights/shared/content';
import { patrolScene } from '../foes/grey-navy/grey-patrol.scene';
import { atWonder } from '../wonder-fights/colossus/colossus-fight.scene';
import { ITEMS_BAG } from '@/empire/lights/sea/items';
import gifts from './wonder-gifts.rules';
import type { Beast } from './beast';
import { WONDER_GIFTS } from './gifts';

/** WRITTEN: `wonder` won before; every other gift given already (so only this one comes). */
export function offWonder(kit: SceneKit, wonder: string, middle: Readonly<{ x: number; z: number }>, off: { x: number; z: number }, to: { x: number; z: number }, kinds: readonly string[] = ['galleon', 'cog']): SceneKit['look'] {
  const { st } = kit, s = st.e.snapshot() as Record<string, unknown> & { content?: Record<string, unknown> };
  const won = ((s.content?.conquest as { won?: string[] } | undefined)?.won ?? []).filter((w) => w !== wonder);
  s.content = { ...s.content, conquest: { won: [...won, wonder] }, [ITEMS_BAG]: { given: WONDER_GIFTS.map((g) => g.wonder).filter((w) => w !== wonder), on: {}, fist: { on: null, lost: false } } };
  st.e = st.fresh(s);
  return atWonder(kit, wonder, middle, off, to, kinds, () => undefined);
}

/** WRITTEN: her galleon and a cog on the open sea, `beast` beaten before; every other gift given already (so only its own comes). */
export function offBeast(kit: SceneKit, beast: Beast): SceneKit['look'] {
  const { st } = kit, s = st.e.snapshot() as Record<string, unknown> & { content?: Record<string, unknown> };
  s.content = { ...s.content, [beast]: { ...(s.content?.[beast] as object | undefined), won: 1, met: 1, last: 0 }, [ITEMS_BAG]: { given: WONDER_GIFTS.map((g) => g.wonder).filter((w) => w !== beast), on: {}, fist: { on: null, lost: false } } };
  st.e = st.fresh(s);
  return patrolScene(kit, ['galleon', 'cog'])?.look ?? kit.look;
}

/** Every gift hers, the fist on her ship at the helm if it can bear it. */
export function allGiven(kit: SceneKit): void {
  const g = contentOf(kit.st.e, gifts);
  for (const w of WONDER_GIFTS) g?.give(w.wonder);
}
