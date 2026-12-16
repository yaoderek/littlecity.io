// `?empire=new&ready=bread-field` (Slice 04e): her orchard's apples sell at her stall, and the guide asks for bread. The
// note says "Bake bread for your stall. First plant a field: four squares for one Block. Pick the Garden.", the Garden
// comes to the bar ("New block: Garden") with the hand on it, the field's four squares pale on the ground by her stall.
//
// The other bread scenes (bread-mill, bread-sold) build on `breadTown`: the chain laid where the guide plans it
// (src/ui/lights/guide/bread-plan.ts, asked of this town's ground as the page asks it).

import { key, keyX, keyZ } from '@/core/grid';
import type { Stage } from '@/app/lights-ready';
import { defineScene } from '@/app/ready/scene';
import { PAST_ORCHARD } from '@/app/ready/start/orchard-sold.scene';
import { overTown, stallTown } from '@/life/lights/home/scenes/first-sale.scene';
import { BREAD_PIECE, planBread, type BreadPart, type BreadPlan } from '@/ui/lights/guide/bread-plan';
import { canApply } from '@/world/world';

/** The steps a town whose orchard sells and whose Almanac note was read is past. */
export const PAST_MORE: readonly string[] = [...PAST_ORCHARD, 'more'];

/** Where the bread chain fits by her stall, as the guide plans it (but for what is in sight: no screen here). */
export function breadPlanOf(st: Stage, stallAt: number, stallKey = ''): BreadPlan | null {
  const w = () => st.b.world;
  const level = (x: number, z: number): number => st.b.ground(x, z);
  return planBread(
    {
      level,
      has: (x, z) => {
        const y = level(x, z);
        const b = w().blocks.get(key(x, y, z));
        if (b) return b.kind === 'windmill' || b.kind === 'house' ? b.kind : 'other';
        const f = w().floors.get(key(x, y, z));
        return f ? (f === 'garden' ? 'garden' : 'other') : null;
      },
      may: (x, z, part) => {
        const y = level(x, z);
        if (y <= 0) return false;
        const cell = key(x, y, z);
        return canApply(w(), st.b.terrain, part === 'field' ? { type: 'placeFloor', cell, floor: 'garden' } : { type: 'placeBlock', cell, kind: BREAD_PIECE[part] as 'windmill' | 'house', color: 'auto', from: null }).ok;
      },
    },
    { x: keyX(stallAt), z: keyZ(stallAt) },
    12,
    // (As the page keeps them: her stall itself, its counter, the fire, each one's ring clear.)
    [{ x: keyX(stallAt), z: keyZ(stallAt) }, ...(stallKey.includes('@') ? [{ x: keyX(Number(stallKey.split('@')[1])), z: keyZ(Number(stallKey.split('@')[1])) }] : []), st.fire],
  );
}

/**
 * Her town of the orchard sold (as `orchard-sold`), and the bread chain's parts before `upTo` laid where the guide plans
 * them: the field (four Garden squares), the Windmill (bought with its Blocks), the bakery's House. The Blocks left
 * are what the next part costs. Returns the plan and where the camera looks (over the stall and the chain).
 */
export function breadTown(st: Stage, upTo: BreadPart | null, look: { x: number; z: number; zoom: number }): { plan: BreadPlan | null; look: { x: number; z: number; zoom: number } } {
  const { built, stall: stallId } = stallTown(st);
  for (let i = 0; i < 1600 && st.e.gold <= 0; i++) st.tick(0.25);
  st.tick(2);
  st.look();
  const stall = st.e.producers().find((p) => p.kind === 'stall');
  const plan = stall === undefined ? null : breadPlanOf(st, stall.at, stall.key);
  const order: BreadPart[] = ['field', 'mill', 'bakery'];
  const lay = upTo === null ? order : order.slice(0, order.indexOf(upTo));
  if (plan) {
    for (const part of lay) {
      if (part === 'field') for (const c of plan.field) st.b.garden(c.x, c.z);
      else {
        if (part === 'mill') {
          st.grant({ setBlocks: 2 });
          st.e.buySpecial('windmill');
        }
        const c = part === 'mill' ? plan.mill : plan.bakery;
        st.b.block(BREAD_PIECE[part] as 'windmill' | 'house', c.x, st.b.ground(c.x, c.z), c.z, { color: 3 });
      }
      st.look();
      st.tick(1);
    }
  }
  // What the next part costs, and no more: the field one, the Windmill two, the House one.
  st.grant({ setBlocks: upTo === 'field' ? 1 : upTo === 'mill' ? 2 : upTo === 'bakery' ? 1 : 2 });
  st.tick(0.5);
  st.look();
  const town = overTown(st, built, stallId, look);
  if (!plan) return { plan, look: town };
  // Between the stall and the chain.
  const x = (town.x + plan.mill.x + 0.5) / 2, z = (town.z + plan.mill.z + 0.5) / 2;
  return { plan, look: { x, z, zoom: 2.4 } };
}

export default defineScene({
  id: 'bread-field',
  name: 'Bread: the field',
  sees: 'Her orchard sells at her stall; the note asks for bread: "plant a field: four squares for one Block", the Garden coming to the bar with the hand on it, four pale squares by the stall.',
  from: 'night',
  make({ st, state, look }) {
    const { look: at } = breadTown(st, 'field', look);
    state.guide = { v: 1, taught: [...PAST_MORE], off: false };
    return at;
  },
});
