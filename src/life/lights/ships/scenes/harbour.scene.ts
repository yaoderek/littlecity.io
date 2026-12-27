// `?empire=new&ready=harbour`: the home pier with everything in (Sea 06b). The route scene, then: the water told the
// rules (the ready Stage never does), the cog on her route called home, a skiff built and launched, the home pier
// lengthened with Docks (a fresh town's jetty is three columns: a berth for one hull a side), and played on until
// the first town's trader lies at the pier. Every ship of hers lies at the quay. Five seconds after the page is up
// one cog is sent on the route again: she casts off by her side's lane (berths.ts `castOff`), clear of every hull.

import { defineScene } from '@/app/ready/scene';
import { columnIndex, key, keyX, keyY, keyZ } from '@/core/grid';
import { pierOfHead } from '../harbour';

/** Docks laid on past the jetty's head (columns), as far as the water is free and in the light. */
const LONGER = 1;
/** Seconds after the page is up that a cog is sent on her route (she casts off within ten). */
const SEND_AT = 5;

export default defineScene({
  id: 'harbour',
  name: 'The harbour: every hull at her berth',
  sees: 'The home pier lengthened, the first boat, a skiff, two cogs and the first town’s trader lying at their berths along it, none on the pier or on another; five seconds in one cog casts off sideways into her lane and runs out past the pier’s end.',
  from: 'route',
  make({ st, state, look }) {
    const size = st.g.plan.size;
    const H = (x: number, z: number): number => (x < 1 || z < 1 || x >= size - 1 || z >= size - 1 ? -1 : (st.g.terrain.height[columnIndex(x, z)] ?? -1));
    // The water as the shell tells the rules it (src/app/lights.ts `setWater`).
    st.e.setWater((x, z) => H(x, z) === 0);
    const taken = (x: number, z: number): boolean => {
      for (let y = 0; y <= 6; y++) if (st.b.world.blocks.has(key(x, y, z))) return true;
      return false;
    };
    const dock = (x: number, z: number): boolean => st.b.world.blocks.get(key(x, 0, z))?.kind === 'dock';

    // The cog on her route called home; the town she plied to, for the cast-off.
    const on = st.e.ships().find((s) => s.state === 'route' && s.route);
    const town = on?.route ?? null;
    if (on) st.e.recall(on.id);

    // A skiff built and launched (two minutes on the slip).
    const yard = st.e.yards()[0];
    if (yard) {
      st.grant({ setGold: 1000, setBlocks: 40 });
      const was = new Set(st.e.ships().map((s) => s.id));
      if (st.e.buildShip(yard.key, 'skiff')) {
        const id = st.e.ships().find((s) => !was.has(s.id))?.id;
        for (let i = 0; i < 4 * 200 && st.e.ships().find((s) => s.id === id)?.state === 'building'; i++) st.tick(0.25);
      }
    }

    // The home pier lengthened: from its head (the dock whose way on is open water), on out along its line.
    const pier = st.e.producers().find((p) => p.kind === 'pier');
    let head: { x: number; z: number; dx: number; dz: number; n: number } | null = null;
    for (const [c] of st.b.world.blocks) {
      if (keyY(c) !== 0 || !dock(keyX(c), keyZ(c))) continue;
      // (Her own: the towns over the water have piers too, and longer ones.)
      if (Math.hypot(keyX(c) - st.g.plan.landing.fire.x, keyZ(c) - st.g.plan.landing.fire.z) > 30) continue;
      if (pier && Math.hypot(keyX(c) - keyX(pier.at), keyZ(c) - keyZ(pier.at)) > 8) continue;
      const p = pierOfHead({ x: keyX(c) + 0.5, z: keyZ(c) + 0.5 }, dock, (x, z) => H(x, z) > 0);
      if (p && p.w === 1 && (!head || p.n > head.n)) head = { x: keyX(c), z: keyZ(c), dx: p.dx, dz: p.dz, n: p.n };
    }
    if (head) {
      // A Lighthouse on the shore by the pier's land end (the player's own, bought): the water out along it lit.
      const lx = head.x - head.dx * head.n, lz = head.z - head.dz * head.n;
      let lit = false;
      for (let r = 1; r <= 4 && !lit; r++)
        for (let dz = -r; dz <= r && !lit; dz++)
          for (let dx = -r; dx <= r && !lit; dx++) {
            const x = lx + dx, z = lz + dz;
            if (H(x, z) <= 0 || taken(x, z) || !st.field.clear(x, z)) continue;
            try {
              st.b.block('lighthouse', x, H(x, z), z);
              lit = true;
            } catch {
              // (A column the world refuses: the next.)
            }
          }
      st.look();
      for (let i = 1; i <= LONGER; i++) {
        const x = head.x + head.dx * i, z = head.z + head.dz * i;
        if (H(x, z) !== 0 || taken(x, z) || !st.field.clear(x, z)) break;
        try {
          st.b.block('dock', x, 0, z);
        } catch {
          break;
        }
      }
      st.look();
    }

    // Played on until the first town's trader lies at the pier (her call: she is moored there from the first frame).
    const first = st.g.plan.towns?.[0]?.id;
    for (let i = 0; i < 4 * 600 && first && st.e.traderHere()?.town !== first; i++) st.tick(0.25);
    st.grant({ setGold: 800 });

    // Every ship of hers lies at the quay.
    const lying: Record<number, 'quay'> = {};
    for (const s of st.e.ships()) lying[s.id] = 'quay';
    state.ships = { lying };

    const at = head ? { x: head.x + 0.5 + head.dx * (LONGER / 2), z: head.z + 0.5 + head.dz * (LONGER / 2) } : { x: look.x, z: look.z };
    sending = on && town ? { ship: on.id, town } : null;
    return { x: at.x, z: at.z, zoom: 2.6 };
  },
  up(lc) {
    const send = sending;
    if (!send) return;
    const rules = (lc as unknown as { lights?: { sendTrader(ship: number, town: string): boolean } | null }).lights;
    setTimeout(() => rules?.sendTrader(send.ship, send.town), SEND_AT * 1000);
  },
});

/** The cog sent on her route once the page is up (made by `make`, read by `up` in the same page). */
let sending: { ship: number; town: string } | null = null;
