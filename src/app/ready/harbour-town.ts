// What the scenes of her harbour share (Home 18, part 2): cogs bought and launched on the rules' clock, and the day come up,
// so what stands on the water is seen in daylight. Owner: Home.

import type { Stage } from '@/app/lights-ready';
import type { ShipKind } from '@/empire/lights-api';
import { skyAt } from '@/empire/lights/sky';
import { EMPIRE_SIZE } from '@/world/big/empire-world';

/** Tells the rules the sea and the ground, as the shell does (src/app/lights.ts `setWater`): a grant makes the rules anew without them. */
export function tellSea(st: Stage): void {
  const height = st.g.terrain.height, size = EMPIRE_SIZE;
  const at = (x: number, z: number): number => (x < 0 || z < 0 || x >= size || z >= size ? -1 : height[x + z * size]!);
  st.e.setWater((x, z) => at(x, z) === 0, (x, z) => Math.max(0, at(x, z)));
  st.look();
}

/** Ships of these kinds bought one after another and played to the water (WRITTEN: their gold); their ids. */
export function launchAll(st: Stage, state: Record<string, unknown>, kinds: readonly ShipKind[]): number[] {
  const ids: number[] = [];
  for (const kind of kinds) {
    st.grant({ gold: 3000 });
    tellSea(st);
    const yard = st.e.yards()[0];
    if (!yard) break;
    const was = new Set(st.e.ships().map((s) => s.id));
    if (!st.e.buildShip(yard.key, kind)) continue;
    const id = st.e.ships().find((s) => !was.has(s.id))!.id;
    for (let i = 0; i < 4 * 400 && st.e.ships().find((s) => s.id === id)?.state === 'building'; i++) st.tick(0.25);
    ids.push(id);
  }
  // WRITTEN: where the shell last saw them lie.
  state.ships = { lying: Object.fromEntries(st.e.ships().map((s) => [s.id, 'quay'])) };
  return ids;
}

/** Plays on to the morning. */
export function tillDay(st: Stage): void {
  for (let i = 0; i < 4 * 1200 && !(skyAt(st.play).part === 'day' && skyAt(st.play).progress < 0.5); i++) {
    if (i % 40 === 0) st.e.touched(st.play);
    st.tick(0.25);
    const id = st.e.raiding;
    if (id !== null) st.e.raidOver(id, { repelled: true, burnt: 0, stolen: false });
  }
}
