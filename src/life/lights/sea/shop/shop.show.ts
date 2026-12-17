// The Shop's Missions (Sea 29): two rows in the logbook, each with its tuckable hint, while they hold. Owner: Sea.
//
//   "Buy a fishing net"   once she has seen a shoal or a fishing spot and no ship of hers has a net fitted; the hint
//                         says where ("Right-click your ship, then Shop")
//   "Unlock the mortar"   once she has a frigate or a galleon and the gold for the mortar's unlock, until it is unlocked
//
// Nothing is drawn: the Shop itself is the ship's card (src/ui/lights/dock.ts), the pieces on her are the dress's
// (src/life/lights/ships/dress.ts).

import { GEAR } from '@/empire/lights/sea/gear';
import type { Empire } from '@/empire/lights-api';
import { contentOf } from '@/empire/lights/shared/content';
import { defineSystem, type LifeStage } from '@/life/api';
import { empireOf } from '@/life/lights/empire';
import { addTodos, type TodoLine } from '@/life/lights/todo';
import lines from './shop.lines';
import shop from './shop.rules';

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
  const ships = e.ships?.() ?? [];
  const mine: ('first' | number)[] = [...(e.boat?.repaired ? (['first'] as const) : []), ...ships.filter((s) => s.state !== 'building').map((s) => s.id)];
  const shoal = spotSeen.has(stage) || (e.finds?.().seen ?? []).some((id) => id.startsWith('shoal-'));
  if (shoal && mine.length && !mine.some((s) => sh.on(s).includes('net'))) out.push({ id: 'shop-net', text: lines.line('shop.todo-net'), picture: 'dock', hint: lines.line('shop.todo-net-hint') });
  const big = ships.some((s) => s.state !== 'building' && (s.kind === 'frigate' || s.kind === 'galleon'));
  if (big && !sh.open('mortar') && (e.gold ?? 0) >= GEAR.mortar.unlock) out.push({ id: 'shop-mortar', text: lines.line('shop.todo-mortar'), picture: 'nuke', hint: lines.line('shop.todo-mortar-hint') });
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
    st.off = addTodos(st.stage, () => {
      const e = empireOf(st.stage) as (Partial<Empire> & object) | null;
      return e ? shopTodos(st.stage, e) : [];
    });
  },
  dispose(st) {
    st.off?.();
    st.off = null;
  },
});
