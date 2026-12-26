// `?empire=new&ready=leave-far` (Sea 35, Derek 2026-12-20: "When you're [at the helm] and you go to a faraway place
// and you click Escape, the boat starts randomly teleporting back, like it's trying to get back home"). Chapter 6, the
// fleet scene's town and cogs: at the helm of her first cog LEAVE_FAR.out columns from home on open water, her bow
// on out, her other two cogs in her line astern, her lane explored behind her. Press Escape: she glides to a stop
// and lies there, and her two lie still round her; nothing sails home, through a reload too.

import { defineScene, type SceneKit } from '@/app/ready/scene';
import { contentOf } from '@/empire/lights/shared/content';
import { clearAhead, directionOf, headingOf, hullFits } from '@/empire/voyage/sailing';
import { EDGE, solidOf, sightOf, sweep } from '@/empire/voyage/voyage';
import { EMPIRE_SIZE } from '@/world/big/empire-world';
import fleet from '@/life/lights/fighting/fleet/fleet.rules';
import { astern } from '@/life/lights/fighting/fleet/scenes';
import { homeBerth } from '../scenes';

/** Columns from home's berth she lies, open water ahead of her bow and astern of her (for her two in her line). */
export const LEAVE_FAR = { out: 200, ahead: 20, astern: 16 } as const;

/** Open water LEAVE_FAR.out columns from home's berth, her bow straight out from home, clear ahead and astern of her. */
export function farFrom(st: SceneKit['st'], seed: number, out: number = LEAVE_FAR.out, from = 0, to = 360): { x: number; z: number; heading: number } | null {
  const { solid } = solidOf(EMPIRE_SIZE, st.g.terrain.height, []);
  const berth = homeBerth(st, seed);
  for (const r of [out, out + 10, out - 10, out + 20, out - 20]) {
    let best: { x: number; z: number; heading: number; open: number } | null = null;
    for (let a = from; a < to; a += 3) {
      const t = (a * Math.PI) / 180;
      const x = Math.floor(berth.x + Math.cos(t) * r) + 0.5, z = Math.floor(berth.z + Math.sin(t) * r) + 0.5;
      if (x < EDGE + 30 || z < EDGE + 30 || x > EMPIRE_SIZE - EDGE - 30 || z > EMPIRE_SIZE - EDGE - 30) continue;
      const heading = headingOf(x - berth.x, z - berth.z);
      if (!hullFits(solid, x, z, heading)) continue;
      const ahead = clearAhead(solid, x, z, heading, 40), back = clearAhead(solid, x, z, (heading + 180) % 360, 30);
      if (ahead < LEAVE_FAR.ahead || back < LEAVE_FAR.astern) continue;
      if (!best || ahead + back > best.open) best = { x, z, heading, open: ahead + back };
    }
    if (best) return { x: best.x, z: best.z, heading: best.heading };
  }
  return null;
}

export default defineScene({
  id: 'leave-far',
  name: 'Leaving the helm far from home',
  sees: 'Chapter 6: at the helm of her cog 200 columns from home, her two other cogs in her line astern. Press Escape: she glides to a stop where she is and they lie still round her; nobody sails home.',
  from: 'fleet',
  make({ st, state, seed, look }) {
    const at = farFrom(st, seed);
    const f = contentOf(st.e, fleet);
    const cogs = f?.ships().filter((s) => s.kind !== 'first').map((s) => s.ship as number) ?? [];
    if (!at || !f || cogs.length < 3) return look;
    const berth = homeBerth(st, seed);
    sweep(st.field, { x: berth.x, z: berth.z }, { x: at.x, z: at.z }, sightOf('cog'));
    st.look();
    const [me, ...two] = cogs;
    const spots = astern(st, at.x, at.z, at.heading, 2, 4, 6);
    two.slice(0, 2).forEach((id, i) => spots[i] && f.lay(id, spots[i]!.x, spots[i]!.z, at.heading));
    // Her cog where she lies, in her fleet's record too (where her helm is taken, and where she is drawn).
    f.lay(me!, at.x, at.z, at.heading);
    // Her first boat at home; her cog's helm taken where she lies (the voyage's craft, as a save left at her helm has it).
    state.voyage = { x: berth.x, z: berth.z, heading: berth.heading, craft: me, ships: { [String(me)]: { x: at.x, z: at.z, heading: at.heading } } };
    const [dx, dz] = directionOf(at.heading);
    return { x: at.x - dx * 4, z: at.z - dz * 4, zoom: 2.4, on: 'boat' };
  },
  up: (lc) => void lc.sea?.takeHelm(),
});
