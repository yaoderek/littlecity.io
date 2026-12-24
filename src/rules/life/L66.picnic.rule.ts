// L66 · tier 2 · A picnic. Open grass or garden near the houses → up to
// PICNIC.blankets posts `picnic|spot|<i>` close together (a picnic ground:
// the best spot and the best others two or three cells round it, two apart),
// where families spread their blankets. Open: a walking-graph cell on bare grass or a
// garden floor (not a playing field, not sand, not cluttered, not a doorstep)
// with all four neighbours walkable too, within PICNIC.reach steps of a
// front door. Under or beside trees first (a tree within two cells), then
// nearest the houses. src/life/town/chains/picnic.ts holds the picnics.

import { DIR4, key, keyX, keyY, keyZ, type CellKey } from '@/core/grid';
import { defineRule, type Candidate } from '@/resolve/engine/api';
import { PICNIC } from '@/style/scenes';
import type { NavNode } from '@/resolve/plan';
import { frontDoor, homes, navOf } from './people.lib';

type Data = { i: number };

export default defineRule<Data>({
  id: 'L66.picnic',
  part: 'life',
  tier: 2,
  priority: 405,
  townWide: true,
  about: 'Reads: grass and gardens, trees, the walking graph, front doors. Emits: errand sockets picnic|spot on open grass near the houses.',
  find(ctx) {
    const nav = navOf(ctx);
    if (!nav) return [];
    const doorCells = homes(ctx)
      .map((h) => frontDoor(nav, h.id))
      .filter((d): d is NonNullable<typeof d> => d !== null)
      .map((d) => nav.nodes[d.node]!.cell);
    if (doorCells.length < 3) return [];
    const doorsteps = new Set(nav.doors.filter((d) => d.node >= 0).map((d) => nav.nodes[d.node]!.cell));
    // The trees by column (x, z): the levels they stand at. (A town of hundreds of trees asked each of them
    // for every open cell: about 2 ms an edit on a big island.)
    const trees = new Map<number, number[]>();
    for (const [c, k] of ctx.facts.kinds) {
      if (k !== 'tree') continue;
      const col = keyX(c) * 4096 + keyZ(c);
      const ys = trees.get(col);
      if (ys) ys.push(keyY(c));
      else trees.set(col, [keyY(c)]);
    }
    const shaded = (c: CellKey): boolean => {
      const x = keyX(c), y = keyY(c), z = keyZ(c);
      for (let dx = -2; dx <= 2; dx++) for (let dz = -2; dz <= 2; dz++) if (trees.get((x + dx) * 4096 + z + dz)?.some((ty) => Math.abs(ty - y) <= 1)) return true;
      return false;
    };
    const open = (node: NavNode): boolean => {
      const c = node.cell;
      if (node.clutter || node.rot !== undefined || node.passage !== undefined) return false;
      if ((node.surface !== 'grass' && node.surface !== 'garden') || doorsteps.has(c)) return false;
      const floor = ctx.facts.world.floors.get(key(keyX(c), keyY(c) - 1, keyZ(c))) ?? ctx.facts.world.floors.get(c);
      return (node.surface === 'grass' && floor === undefined) || (node.surface === 'garden' && floor === 'garden');
    };
    const doorX = doorCells.map(keyX), doorZ = doorCells.map(keyZ);
    /** `steps` to the nearest front door. */
    const nearest = (x: number, z: number): number => {
      let least = Infinity;
      for (let i = 0; i < doorX.length; i++) least = Math.min(least, Math.abs(doorX[i]! - x) + Math.abs(doorZ[i]! - z));
      return least;
    };
    const walkable = (c: CellKey): boolean => nav.nodeAt.has(c);
    const out: { cell: CellKey; score: number }[] = [];
    for (const n of nav.nodes) {
      const c = n.cell;
      if (!open(n)) continue;
      // (Platform 33: how near a door first, most of the grass is out of reach; and only then what lies round it.)
      const near = nearest(keyX(c), keyZ(c));
      if (near > PICNIC.reach || near < 2) continue;
      if (!DIR4.every(([dx, dz]) => walkable(key(keyX(c) + dx, keyY(c), keyZ(c) + dz)))) continue;
      // Out on the open grass, off anybody's way: nothing but grass or garden all round (no street, pier or deck).
      let open8 = true;
      for (let dx = -1; dx <= 1 && open8; dx++) for (let dz = -1; dz <= 1 && open8; dz++) {
        const k = nav.nodeAt.get(key(keyX(c) + dx, keyY(c), keyZ(c) + dz));
        if (k !== undefined && nav.nodes[k]!.surface !== 'grass' && nav.nodes[k]!.surface !== 'garden') open8 = false;
      }
      if (!open8) continue;
      const shade = shaded(c);
      out.push({ cell: c, score: (shade ? 0 : 20) + near });
    }
    out.sort((a, b) => a.score - b.score || a.cell - b.cell);
    // A picnic ground, not scattered squares: the best spot, then the best others close round it (two to
    // three cells off, two apart), so the blankets lie together under the same trees.
    const chosen: CellKey[] = [];
    const seed = out[0];
    if (seed) {
      chosen.push(seed.cell);
      for (const o of out) {
        if (chosen.length >= Math.round(PICNIC.blankets)) break;
        const fromSeed = Math.max(Math.abs(keyX(seed.cell) - keyX(o.cell)), Math.abs(keyZ(seed.cell) - keyZ(o.cell)));
        if (fromSeed > 3 || Math.abs(keyY(seed.cell) - keyY(o.cell)) > 0) continue;
        if (chosen.some((c) => Math.max(Math.abs(keyX(c) - keyX(o.cell)), Math.abs(keyZ(c) - keyZ(o.cell))) < 2)) continue;
        chosen.push(o.cell);
      }
    }
    return chosen.map((cell, i) => ({ anchor: cell, key: `spot${i}`, data: { i } })) satisfies Candidate<Data>[];
  },
  apply(c, out) {
    out.socket({ id: `L66.picnic@${c.anchor}:${String(c.key)}`, type: 'errand', cell: c.anchor, name: `picnic|spot|${c.data.i}` });
  },
});
