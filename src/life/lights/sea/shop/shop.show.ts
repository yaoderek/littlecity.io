// The Shop's Missions (Sea 29): two rows in the logbook, each with its tuckable hint, while they hold. Owner: Sea.
//
//   "Buy a fishing net"   once she has seen a fishing spot (Life 01's) and no ship of hers has a net fitted, unless one waits in a wreck she knows of (Sea 50); the hint
//                         says where ("Right-click your ship, then Shop")
//   "Unlock the mortar"   once she has a frigate or a galleon and the gold for the mortar's unlock, until it is unlocked
//
// And it answers Life 01's question, has she a net (src/life/lights/sea/fishing/net.ts `answerHasNet`): the ship at the
// helm has one fitted from the Shop. Nothing is drawn: the Shop itself is the ship's card (src/ui/lights/dock.ts), the pieces on her are the dress's
// (src/life/lights/ships/dress.ts).

import { boatOf } from '@/empire/lights/sea/boats';
import { GEAR, hasNet } from '@/empire/lights/sea/gear';
import { shipKey } from '@/empire/lights/sea/upgrades';
import type { Empire } from '@/empire/lights-api';
import { contentOf } from '@/empire/lights/shared/content';
import { defineSystem, type LifeStage } from '@/life/api';
import { empireOf } from '@/life/lights/empire';
import { addTodos, type TodoLine } from '@/life/lights/todo';
import { inFight } from '@/life/lights/fighting/siege/besieging';
import lines from './shop.lines';
import shop from './shop.rules';
import fishing from '../fishing/fishing.rules';
import { answerHasNet } from '../fishing/net';
import rescue from '../rescue/rescue.rules';
import { seaOf } from '../show';
import wreckLines from '../wrecks/wrecks.lines';
import wrecks from '../wrecks/wrecks.rules';

/** (Life 01) A fishing spot seen: its drawing may say so here, and the net's Mission is offered from then. */
const spotSeen = new WeakSet<LifeStage>();
export function fishingSpotSeen(stage: LifeStage): void {
  spotSeen.add(stage);
}

/** The Shop's Missions now. */
export function shopTodos(stage: LifeStage, e: Partial<Empire> & object): TodoLine[] {
  const sh = contentOf(e, shop);
  if (!sh) return [];
  const out: TodoLine[] = [];
  // (A right-click on her opens her card in the town; at her helm it is B.)
  const helm = !!seaOf(stage)?.voyage.helm, hint = (k: 'shop.todo-net-hint' | 'shop.todo-mortar-hint'): string => lines.line(helm ? 'shop.helm-hint' : k);
  const ships = e.ships?.() ?? [];
  const mine: ('first' | number)[] = [...(e.boat?.repaired ? (['first'] as const) : []), ...ships.filter((s) => s.state !== 'building').map((s) => s.id)];
  const shoal = spotSeen.has(stage) || (contentOf(e, fishing)?.seen ?? false);
  // (Sea 46) Not on her first sail: the shipwrecked are first, and her cannon.
  const first = contentOf(e, rescue)?.state;
  if (shoal && first !== 'waiting' && first !== 'aboard' && mine.length && !mine.some((s) => hasNet(sh.bag, shipKey(s))) && !contentOf(e, wrecks)?.netWaits && !contentOf(e, wrecks)?.raised.some((r) => r.how === 'ask') && !ships.some((s) => s.state !== 'building' && boatOf(s.kind)?.nets)) out.push({ id: 'shop-net', text: sh.stock('net') > 0 ? wreckLines.line('wrecks.fit-net') : lines.line('shop.todo-net'), picture: 'dock', hint: hint('shop.todo-net-hint') });
  const big = ships.some((s) => s.state !== 'building' && (s.kind === 'frigate' || s.kind === 'galleon' || s.kind === 'ironclad'));
  if (big && !sh.open('mortar') && (e.gold ?? 0) >= GEAR.mortar.unlock) out.push({ id: 'shop-mortar', text: lines.line('shop.todo-mortar'), picture: 'nuke', hint: hint('shop.todo-mortar-hint') });
  return out;
}

interface State {
  stage: LifeStage;
  off: (() => void) | null;
}

export default defineSystem<State>({
  id: 'lights.sea.shop',
  create: (ctx) => ({ stage: ctx.stage, off: null }),
  update(st) {
    if (st.off) return;
    // (Life 01) Has she a net: the ship at the helm (null: the first boat) has one fitted.
    answerHasNet((ship) => {
      const e = empireOf(st.stage);
      return !!e && hasNet(contentOf(e, shop)?.bag, shipKey(ship ?? 'first'));
    });
    st.off = addTodos(st.stage, () => {
      const e = empireOf(st.stage) as (Partial<Empire> & object) | null;
      // (Fighting 46) Not while anyone shoots.
      return e && !inFight(st.stage) ? shopTodos(st.stage, e) : [];
    });
  },
  dispose(st) {
    answerHasNet(null);
    st.off?.();
    st.off = null;
  },
});
