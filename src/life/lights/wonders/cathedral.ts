// The Drowned Cathedral (World 01; docs/studio/FIRST-PRINCIPLES.md, the middle sea). Owner: World.
//
// A great church the sea came into: its floor is the sea, its walls and spires stand out of it on the drowned
// rock of their footings. Built with the showcase kit (./kit.ts), every piece by the game's own rules:
//
//   the west front   two spires and between them a wall with a rose window, a round hole ten squares
//                    across corbelled in a course at a time, and a pointed door the sea runs in at
//   the nave         walls of piers with tall windows down to the water (each window's head an arch from pier
//                    to pier) the sea runs through, open to the sky, the sea for its floor; buttresses of arches to spired pinnacles all down it
//   the crossing     the tallest spire, on a shaft with a pinnacle at each corner, and in its top the light
//   the transepts    and the apse: lower, broken, a ring of pillars standing in the water. Toward the open sea three of them
//                    have fallen outward (Fighting 25): their stumps and drums lie in two rows either side of the
//                    way they left, wide enough to sail in by, past the light's spire and into the nave
//
// Nothing hangs more than a square from what carries it, and no arch spans more than three, so nothing grows a
// pier to the seabed it was not built with.

import type { Wonder } from '@/world/big/wonders';
import { packRuin } from '@/world/damage';
import { attempt, builder, dice, each, handOver, land, onOwnMap } from './kit';

/** Its map (the chart's slot, @/world/big/chart). */
export const ACROSS = 64;
const C = (ACROSS - 1) / 2;

/** The nave: from the west front (x = W) to the crossing, between its walls (z = N and z = S). */
const W = 15, E = 44, N = 25, S = 38;
/** The crossing: four square, its spire's foot. */
const X0 = 37, X1 = 40, Z0 = 30, Z1 = 33;

/** The apse's pillars within this many degrees of due east have fallen (three), and what lies of them: a row to each side of the way in. */
const FELL = 30;
const FALLEN: readonly (readonly [x: number, z: number, high: number])[] = [
  [51, 26, 3], [53, 25, 2], [55, 25, 1], [58, 23, 1],
  [51, 37, 2], [53, 38, 3], [56, 38, 1], [58, 40, 1],
];

/** (World 06) This recipe's version: raise it when what it builds changes, and every saved Empire's sea beyond the
 * near sea is laid anew round her pieces (src/world/big/relay.ts). */
export const version = 2;

export function makeCathedral(): Wonder {
  return onOwnMap(ACROSS, build);
}

function build(): Wonder {
  const roll = dice(2112);
  // The drowned rock: under every wall, pier and tower (height 1, just out of the sea); the floor between is sea.
  const rock = new Set<string>();
  const k = (x: number, z: number): string => `${x},${z}`;
  const mark = (x0: number, z0: number, x1: number, z1: number): void => each(x0, z0, x1, z1, (x, z) => void rock.add(k(x, z)));
  mark(W - 3, N - 4, W, S + 4); // the west front and its towers
  mark(W, N, E, N); // the nave's walls
  mark(W, S, E, S);
  mark(X0, Z0, X1, Z1); // the crossing
  mark(36, 18, 43, N); // the transepts' walls
  mark(36, S, 43, 45);
  for (let x = W + 4; x <= E - 4; x += 4) {
    mark(x, N - 3, x, N - 3); // the pinnacles
    mark(x, S + 3, x, S + 3);
  }
  // (Each keeps its place in the ring, so those that stand are as they were when all nine stood.)
  const apse: [number, number, number][] = [];
  for (let a = -90, i = 0; a <= 90; a += 22.5, i++) {
    if (Math.abs(a) < FELL) continue;
    const x = Math.round(E + 1 + 6 * Math.cos((a * Math.PI) / 180)), z = Math.round(C + 6.5 * Math.sin((a * Math.PI) / 180));
    apse.push([x, z, i]);
    mark(x, z, x, z);
  }
  for (const [x, z] of FALLEN) mark(x, z, x, z);
  // A few reefs round it, the drowned town's last roofs.
  const reefs = [[10, 12, 2.6], [52, 14, 2.2], [8, 50, 2.4], [54, 50, 3], [28, 54, 1.8], [46, 8, 1.6]] as const;
  const terrain = land(
    ACROSS,
    2112,
    (x, z) => {
      if (rock.has(k(x, z))) return 1;
      for (const [rx, rz, r] of reefs) if (Math.hypot(x - rx, z - rz) < r) return Math.hypot(x - rx, z - rz) < r - 1.2 ? 2 : 1;
      return 0;
    },
    (x, z) => rock.has(k(x, z)),
  );
  const b = builder(terrain, 'cathedral');
  const STONE = 0, SPIRE = 0;
  const marble = (x: number, y: number, z: number): boolean => attempt(() => b.block('marble', x, y, z, { color: STONE }));
  const tower = (x0: number, z0: number, x1: number, z1: number, y0: number, y1: number, color: number): void => {
    for (let y = y0; y <= y1; y++) each(x0, z0, x1, z1, (x, z) => void attempt(() => b.block('tower', x, y, z, { color })));
  };
  /** A spire: a shaft of stone three square to `shaft`, a pinnacle on each corner of it, and the spire itself, one square, from the middle to `top`. */
  const spire = (cx: number, cz: number, shaft: number, top: number): void => {
    for (let y = 1; y <= shaft; y++) each(cx - 1, cz - 1, cx + 1, cz + 1, (x, z) => void marble(x, y, z));
    for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]] as const) tower(cx + dx, cz + dz, cx + dx, cz + dz, shaft + 1, shaft + 3, SPIRE);
    tower(cx, cz, cx, cz, shaft + 1, top, SPIRE);
  };

  // The nave's walls: a pier every fourth square, a window between (sill, opening, an arch for its head, wall
  // over it); lower and broken toward the crossing, where the sea has had them longest.
  const wallTop = (x: number): number => (x < 30 ? 13 : x < 36 ? 11 : 9) - (roll() < 0.25 ? 1 : 0);
  for (const z of [N, S]) {
    for (let x = W + 1; x <= E; x++) {
      const pier = (x - W) % 4 === 0, top = wallTop(x);
      for (let y = 1; y <= top; y++) {
        if (!pier && y <= 6) continue;
        if (!pier && y === 7) attempt(() => b.block('arch', x, y, z));
        else marble(x, y, z);
      }
    }
  }
  // The buttresses: from each pier an arch over to a pinnacle, and the pinnacle a little spire.
  for (let x = W + 4; x <= E - 4; x += 4) {
    for (const [z, out] of [[N, -1], [S, 1]] as const) {
      tower(x, z + 3 * out, x, z + 3 * out, 1, 10, SPIRE);
      for (let s = 1; s <= 2; s++) attempt(() => b.block('arch', x, 9, z + s * out));
    }
  }

  // The west front: two towers, and the wall between with its door and its rose window.
  spire(W - 2, N - 2, 23, 35);
  spire(W - 2, S + 2, 23, 35);
  const mid = (N + S) / 2;
  /** The rose window's half width, by row from its foot (each row at most one square narrower than the last). */
  const ROSE = [1.5, 2.5, 3.5, 4.5, 4.5, 4.5, 4.5, 3.5, 2.5, 1.5, 0.5];
  const ROSE_Y = 9;
  /** The door's half width, by row from the water (corbelled shut to a point). */
  const DOOR = [1.5, 1.5, 1.5, 1.5, 1.5, 0.5];
  const gable = (z: number): number => 21 + Math.floor(Math.max(0, 6 - Math.abs(z - mid)));
  for (let z = N; z <= S; z++) {
    for (let y = 1; y <= gable(z); y++) {
      const d = Math.abs(z - mid);
      const r = ROSE[y - ROSE_Y], dr = DOOR[y - 1];
      if ((r !== undefined && d <= r) || (dr !== undefined && d <= dr)) continue;
      marble(W, y, z);
    }
  }

  // The crossing: the tallest spire, and the light in its top.
  const LX = X0 + 1, LZ = Z0 + 1;
  spire(LX, LZ, 27, 42);
  for (let y = 43; y <= 46; y++) b.block('lighthouse', LX, y, LZ);
  const light = { x: LX, y: 46, z: LZ };

  // The transepts: their end walls and sides, broken, with a window each.
  for (const [z0, z1, endZ] of [[18, N - 1, 18], [S + 1, 45, 45]] as const) {
    for (let z = z0; z <= z1; z++) {
      for (const x of [36, 43]) {
        const top = 9 - ((z * 7 + x) % 3);
        for (let y = 1; y <= top; y++) marble(x, y, z);
      }
    }
    for (let x = 37; x <= 42; x++) {
      const top = 12 - Math.abs(x - 39.5) * 1.2 - (roll() < 0.3 ? 2 : 0);
      for (let y = 1; y <= top; y++) if (!(x >= 39 && x <= 40 && y >= 4 && y <= 8)) marble(x, y, endZ);
    }
  }
  // The apse: a ring of pillars in the water, standing to all heights.
  apse.forEach(([x, z, i]) => {
    const top = 4 + ((i * 5) % 7);
    for (let y = 1; y <= top; y++) attempt(() => b.block('pillar', x, y, z));
  });
  // Where three fell: what is left of them, lying outward from the ring, shorter the farther out.
  for (const [x, z, high] of FALLEN) {
    for (let y = 1; y <= high; y++) attempt(() => b.block('pillar', x, y, z));
    attempt(() => b.edit({ type: 'setRuin', cell: b.cell(x, high, z), ruin: packRuin({ stage: 2, cause: 'blast' }) }));
  }
  // The reefs: a tree or two.
  for (const [rx, rz] of reefs) attempt(() => b.put('tree', Math.round(rx), Math.round(rz)));

  return handOver(b, ACROSS, light);
}
