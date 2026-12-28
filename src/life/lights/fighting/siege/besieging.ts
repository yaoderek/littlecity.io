// Whether she is in a fight, as the words on the page read it (Fighting 46): nets, shops and the like are not spoken of then.
import { contentOf } from '@/empire/lights/shared/content';
import type { LifeStage } from '@/life/api';
import { empireOf } from '../../empire';
import { seaOf } from '../../sea/show';
import sieges from './siege.rules';

/** Foes in reach, somebody firing at her a moment ago, or a siege on. */
export function inFight(stage: LifeStage): boolean {
  const sea = seaOf(stage), e = empireOf(stage);
  return !!sea?.fighting || !!sea?.underFire || (!!sea?.voyage?.helm && !!e && !!contentOf(e, sieges)?.now);
}
