// (Sea 45, for its Result; not a test.) Each map's way: columns, minutes by a cog and by her first boat, region, what it goes by.
import '@/life/lights/towns/grow';
import { test } from 'vitest';
import { key } from '@/core/grid';
import { headingOf } from '@/empire/voyage/sailing';
import { createVoyage } from '@/empire/voyage/voyage';
import { layBeach } from '@/life/lights/beach';
import { generateEmpireWorld, LANDING } from '@/world/big/empire-world';
import { layLead, laySpot, type LayWorld } from './lay';
import { MAPS, type P } from './maps';
import { clearOf, plot } from './route';

/** Seconds at the helm along a line: her way built up on the straights, lost in the bends (sailing.ts MOMENTUM). */
function secondsOf(pts: readonly P[], top: number, turn: number): number {
  let run = 0, t = 0;
  for (let i = 0; i + 8 < pts.length; i++) {
    const a = pts[i]!, b = pts[i + 1]!, c = pts[i + 7]!, d = pts[i + 8]!, v = top * (1 + 0.7 * run);
    const bend = Math.abs(((headingOf(d.x - c.x, d.z - c.z) - headingOf(b.x - a.x, b.z - a.z) + 540) % 360) - 180);
    const dt = Math.hypot(b.x - a.x, b.z - a.z) / v, need = bend / ((7 * 1.3) / v);
    run = Math.max(0, Math.min(1, run + (need > 0.3 * turn ? -dt / 1.5 : dt / 6)));
    t += dt;
  }
  return t;
}

test.each([7, 12])('seed %i', (seed) => {
  const g = generateEmpireWorld(seed, { landing: LANDING }), size = g.plan.size, h = g.terrain.height;
  const v = createVoyage({
    plan: g.plan, height: h, material: g.terrain.material, atSea: [],
    field: { look: () => false, seen: () => true, clear: () => true, shore: () => [], glimpsed: () => [], addLight: () => {}, lights: () => [], reaches: () => [] } as never,
    rules: { boat: { repaired: true, seaworthy: true }, finds: () => ({ relit: [], done: [], found: [] }), found: () => {}, relight: () => null, litWater: () => [] } as never,
    wreck: layBeach(g.terrain, g.plan.landing, seed).wreck,
  } as never);
  const w: LayWorld = {
    seed, way: v.way, home: { x: v.berth.x, z: v.berth.z },
    water: (x, z) => x >= 0 && z >= 0 && x < size && z < size && h[x + z * size] === 0,
    ground: (x, z) => (x >= 0 && z >= 0 && x < size && z < size ? h[x + z * size]! : 0),
    bare: (x, z) => !g.world.blocks.has(key(x, w.ground(x, z), z)),
    foes: g.plan.lighthouses.filter((l) => l.n === 4),
    town: g.plan.towns[0] ? { x: g.plan.towns[0].berth.x + 0.5, z: g.plan.towns[0].berth.z + 0.5 } : null,
  };
  const r0 = (p: P): string => `${Math.round(p.x)},${Math.round(p.z)}`;
  const say = [`error: seed ${seed} home ${r0(w.home)} town ${w.town ? r0(w.town) : 'none'}`];
  let from: P = w.home;
  for (const m of MAPS) {
    const lead = m.lies ? layLead(w, m) : from, s = lead && laySpot(w, m, lead), r = s && plot(v.way, lead, s.by, s.lie, null, clearOf(w.water));
    if (!lead || !s || !r) {
      say.push(`error: ${m.id} NOT LAID lead ${lead ? r0(lead) : 'none'}`);
      continue;
    }
    let far = 0;
    for (let i = 1; i < r.pts.length; i++) far += Math.hypot(r.pts[i]!.x - r.pts[i - 1]!.x, r.pts[i]!.z - r.pts[i - 1]!.z);
    const seen = [...(g.plan.wonders ?? []).filter((o) => r.pts.some((p) => Math.hypot(p.x - o.x, p.z - o.z) < 75)).map((o) => o.id.toUpperCase()), ...(g.plan.places ?? []).filter((o) => o.kind !== 'lookout' && r.pts.some((p) => Math.hypot(p.x - o.x, p.z - o.z) < 26)).map((o) => o.id)];
    const to = w.way(from, lead)?.length ?? 0;
    say.push(`error: ${m.id} s${seed}: map ${r0(lead)} (${to} from the last) X ${r0(s)} ${s.land ? 'shore' : 'water'} lie ${r0(s.lie)} by ${s.by.map(r0).join(' ')} | ${Math.round(far)} columns, cog ${(secondsOf(r.pts, 2.2, 36) / 60).toFixed(1)} min, first ${(secondsOf(r.pts, 2.6, 45) / 60).toFixed(1)} min | off the wreckers ${Math.round(Math.min(...r.pts.map((p) => Math.hypot(p.x - w.foes![0]!.x, p.z - w.foes![0]!.z))))} ${r.pts.slice(0, -30).some((p) => Math.hypot(p.x - s.lie.x, p.z - s.lie.z) < 14) ? 'PASSES ITS X ' : ''}| block ${Math.floor(s.x / 256)},${Math.floor(s.z / 256)} | ${seen.join(' ')}`);
    from = s.lie;
  }
  // The land round some X's, 2 columns a letter.
  throw new Error('\n' + say.join('\n'));
}, 120000);
