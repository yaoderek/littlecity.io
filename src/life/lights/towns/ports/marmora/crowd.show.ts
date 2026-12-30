// The arena's crowd (World 28): while one of its three ships is out, the people of the ports fill Marmora's stands, all turned to
// the water she fights on; a win has them on their feet, arms up, and then they go home. Nobody is there else, or with
// her far off. Owner: World.

import { CELL_H, keyX, keyY, keyZ } from '@/core/grid';
import type { Empire } from '@/empire/lights-api';
import { contentOf } from '@/empire/lights/shared/content';
import { defineSystem, type LifeStage } from '@/life/api';
import { empireOf } from '@/life/lights/empire';
import { hash, Many } from '@/life/lights/films/wonders/stagecraft';
import { seaOf } from '@/life/lights/sea/show';
import { nearPlace } from '@/world/big/near-places';
import { townsAtSea } from '../../hail';
import deeds from '../deeds.rules';
import { feaster } from '../drumhill/match.meshes';

const NEAR = 75, LOOKS = 8, MOST = 200;
/** They are seen from the harbour: larger than life. */
const BIG = 2;
/** Seconds they take to fill the stands, to cheer a win, to leave. */
const COME = 3, CHEER = 11, GO = 3;
const MID = { x: 48, z: 39 };

interface Seat { x: number; y: number; z: number; h: number }
let kept: Seat[] | null = null;
/** On the ledges she sees from the harbour (the north half's), and all along the rim. */
function seats(): Seat[] {
  if (kept) return kept;
  const top = new Map<string, Seat>();
  for (const [c, b] of nearPlace('marmora').blocks) {
    const x = keyX(c), z = keyZ(c), y = (keyY(c) + 1) * CELL_H;
    if (b.kind !== 'marble' || z < 26 || z > 51 || x < 31 || x > 64) continue;
    if (y > (top.get(`${x},${z}`)?.y ?? 0)) top.set(`${x},${z}`, { x: x + 0.5, y, z: z + 0.5, h: hash(x, z) });
  }
  const from = (s: Seat): boolean => s.y > 7.5 * CELL_H || (s.z < MID.z && s.y > 2.5 * CELL_H);
  return (kept = [...top.values()].filter(from).sort((a, b) => a.h - b.h).slice(0, MOST));
}

interface State { stage: LifeStage; calm: Many[]; up: Many[]; t: number; left: number; heard: number; glad: boolean }
const clear = (st: State): void => {
  for (const q of [...st.calm, ...st.up]) q.release();
  st.calm = [];
  st.up = [];
};

export default defineSystem<State>({
  id: 'lights.arena-crowd',
  order: 61,
  create: (ctx) => ({ stage: ctx.stage, calm: [], up: [], t: 0, left: 0, heard: 0, glad: false }),
  update(st, dt) {
    const e = empireOf(st.stage) as Empire | null, d = e && contentOf(e, deeds);
    if (!d) return;
    for (; st.heard < d.fought.length; st.heard++) {
      const f = d.fought[st.heard]!;
      if (f.id !== 'marmora') continue;
      st.glad = f.won;
      if (f.won) st.left = CHEER + GO;
    }
    const on = !!d.round('marmora')?.ship;
    if (!on) st.left = Math.max(0, st.left - dt);
    const b = seaOf(st.stage)?.voyage?.boat, town = on || st.left > 0 ? townsAtSea()?.towns.find((q) => q.id === 'marmora') : null;
    if (!b || !town || Math.hypot(b.x - town.berth.x, b.z - town.berth.z) > NEAR) {
      if (st.calm.length) clear(st);
      return;
    }
    const at = seats();
    if (!st.calm.length) {
      const each = Math.ceil(at.length / LOOKS);
      st.calm = Array.from({ length: LOOKS }, (_, i) => new Many(st.stage, feaster(i, 'clap', 0.3 * (i % 3)), each));
      st.up = Array.from({ length: LOOKS }, (_, i) => new Many(st.stage, feaster(i, i % 4 ? 'glad' : 'wave', 0.13 * (i % 5)), each));
      st.t = 0;
    }
    st.t += dt;
    const { t } = st, x0 = town.berth.x - 48, z0 = town.berth.z - 77, going = on ? 0 : 1 - st.left / GO;
    at.forEach((p, i) => {
      const look = i % LOOKS, n = Math.floor(i / LOOKS), x = x0 + p.x + 0.5 * (hash(i, 5) - 0.5), z = z0 + p.z + 0.3;
      const here = Math.min(1, Math.max(0, (t / COME - p.h) * 5), Math.max(0, (p.h + 0.2 - going) * 5)), s = BIG * here;
      const jump = st.glad ? 0.28 * Math.abs(Math.sin(t * (5.4 + p.h) + p.h * 6)) : 0.05 * Math.abs(Math.sin(t * (3 + p.h) + p.h * 6));
      (st.glad ? st.calm : st.up)[look]!.hide(n);
      if (s <= 0) (st.glad ? st.up : st.calm)[look]!.hide(n);
      else (st.glad ? st.up : st.calm)[look]!.put(n, x, p.y + jump, z, Math.atan2(b.x - x, b.z - z) + 0.4 * (hash(i, 3) - 0.5), s, s, s);
    });
  },
  dispose: clear,
});
