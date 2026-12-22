// The town's defences in Empire (design 11.2, 11.3, 11.5; docs/lights/CONTRACTS.md, Stage 3). Owner: Defence.
//
//   the guns      the base game's battery (src/life/cannon/guns.ts) runs: a Cannon the player placed is
//                 crewed when a raid's longship comes in reach, swings round and fires by itself; tapped
//                 during a raid (src/life/lights/taps.ts) it calls the shell to man it (src/empire/jobs/gun.ts).
//   no rebuilding the town never begins mending by itself (director.paidMending): a burnt house stands as a
//                 ruin where it was until Mend is paid; once paid, its scaffolding goes up and the builders
//                 see it through. Trees grow back. The fire brigade is the base game's, unchanged.
//   the gate      Lightning, the Bomb and the Big One are spent through `usePower`, Mend is paid for first
//                 (./pay.ts); the Hand and the Mallet stay free. (Lighthouses 09) The Big One is spent where it
//                 falls, through the powers' drawer, so it breaks the stone there (`spentWhereItFalls`).
//
// With no empire on the stage (Free build, the scenarios, the gallery) none of it runs and the director is
// left exactly as it was.

import type { CellKey } from '@/core/grid';
import type { Empire } from '@/empire/lights-api';
import { contentOf } from '@/empire/lights/shared/content';
import { defineSystem, type LifeStage } from '@/life/api';
import powers from '@/life/lights/fighting/powers/powers.rules';
import { batteryFor, dropBattery, onCannonTap, type CannonBattery } from '@/life/cannon/guns';
import { mischiefOf } from '@/life/mischief/director';
import { raidsOf } from '@/life/raid/raids';
import type { ShapePlan } from '@/resolve/plan';
import { addTapTargets } from '../taps';
import { defenceOf, type DefenceEmpire } from './empire';
import { gateFor, quoteMend, spentWhereItFalls, type MendQuote } from './pay';

interface State {
  stage: LifeStage;
  seed: number;
  empire: DefenceEmpire | null;
  battery: CannonBattery | null;
  offTap: (() => void) | null;
  /** Stops hearing where the Big One falls. */
  offDrop: (() => void) | null;
  shape: ShapePlan | null;
}

const shapes = new WeakMap<LifeStage, () => ShapePlan | null>();

/**
 * What mending the building at `cell` would cost now (Interface shows it at the cursor before the click), or
 * null: nothing there is damaged, or no empire is played here.
 */
export function mendQuote(stage: LifeStage, cell: CellKey): MendQuote | null {
  const e = defenceOf(stage);
  const shape = shapes.get(stage)?.() ?? null;
  if (!e || !shape) return null;
  return quoteMend(e, mischiefOf(stage).cellsOf(cell), (c) => shape.world.blocks.get(c));
}

/** The shell hears a cannon tapped during a raid (to man it). */
export { onCannonTap };

function open(st: State): void {
  const battery = batteryFor(st.stage, st.seed);
  st.battery = battery;
  st.offTap = addTapTargets(st.stage, () => battery.tapTargets());
  if (st.shape) battery.sync(st.shape);
}
function close(st: State): void {
  st.offTap?.();
  st.offTap = null;
  if (st.battery) dropBattery(st.stage);
  st.battery = null;
}

function attach(st: State, e: DefenceEmpire | null): void {
  if (e === st.empire) return;
  st.empire = e;
  const d = mischiefOf(st.stage);
  st.offDrop?.();
  st.offDrop = null;
  if (!e) {
    // The empire was taken off this stage: the director as Free build has it, the guns put away.
    d.paidMending = false;
    d.gate = null;
    shapes.delete(st.stage);
    close(st);
    return;
  }
  d.paidMending = true;
  const spent = spentWhereItFalls(gateFor(e, (c) => d.cellsOf(c), (c) => st.shape?.world.blocks.get(c)), () => contentOf(e, powers));
  d.gate = spent.gate;
  st.offDrop = d.on((ev) => {
    if (ev.type === 'drop' && ev.bomb.nuke) spent.fell(ev.bomb.point);
  });
  shapes.set(st.stage, () => st.shape);
  if (!st.battery) open(st);
}

export default defineSystem<State>({
  id: 'lights.defence',
  // After the raid (26), so its ships have moved this frame; before the lights' raid (28).
  order: 27,
  create(ctx) {
    return { stage: ctx.stage, seed: ctx.seed, empire: null, battery: null, offTap: null, offDrop: null, shape: null };
  },
  sync(st, next) {
    st.shape = next.shape;
    st.battery?.sync(next.shape);
  },
  update(st, dt, _signals, ctx) {
    attach(st, defenceOf(ctx.stage));
    if (!st.empire) return;
    // Paid mending goes on whatever the Free build's Rebuild switch says (Empire has no such switch).
    mischiefOf(ctx.stage).rebuild = true;
    // (Lighthouses 10) The Sea Wall's light: her town's cannons load in a share of the time.
    const share = (st.empire as Partial<Pick<Empire, 'lightPower'>>).lightPower?.('walls') ?? 1;
    if (share < 1) for (const g of st.battery?.guns.values() ?? []) g.reload = Math.max(0, g.reload - dt * (1 / share - 1));
    st.battery?.step(dt, raidsOf(ctx.stage).board);
  },
  dispose(st) {
    st.offDrop?.();
    st.offDrop = null;
    if (st.empire) {
      const d = mischiefOf(st.stage);
      d.paidMending = false;
      d.gate = null;
    }
    shapes.delete(st.stage);
    close(st);
  },
});
