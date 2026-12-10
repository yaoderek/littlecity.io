// What the defence of "The lights went out" asks of the empire (docs/lights/CONTRACTS.md, Stage 3). Owner: Defence.
//
// The town's systems read the empire through `empireOf(stage)` (../empire.ts, the Town owner's), whose
// `TownEmpire` is the part of the frozen `Empire` the town uses. The defence needs more of it (the raid's
// end, Mend's price, the powers): `defenceOf(stage)` is the empire on the stage when it has those, else
// null (Free build, the scenarios, a town test's fake without them). The real Empire always has them.

import type { Empire } from '@/empire/lights-api';
import type { LifeStage } from '@/life/api';
import { empireOf, type TownEmpire } from '../empire';

export type { Power, RaidLoss } from '@/empire/lights-api';

/** The part of the frozen `Empire` (src/empire/lights-api.ts) the defence uses. */
export type DefenceEmpire = TownEmpire & Pick<Empire, 'raiding' | 'raidOver' | 'mendPrice' | 'payMend' | 'usePower' | 'powers' | 'blocks' | 'gold'>;

/** The empire being played on this stage, if it is one the defence can play (it has the raids, Mend and powers). */
export function defenceOf(stage: LifeStage): DefenceEmpire | null {
  const e = empireOf(stage) as (TownEmpire & Partial<DefenceEmpire>) | null;
  if (!e || typeof e.raidOver !== 'function' || typeof e.payMend !== 'function' || typeof e.usePower !== 'function') return null;
  return e as DefenceEmpire;
}
