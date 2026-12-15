// The Star Fortress (World 05; docs/studio/FIRST-PRINCIPLES.md, the far sea, guarded). Owner: World.
//
// The Red Sails' seat: a star of five bastions standing straight out of the sea on its own island. Its ramparts
// are earth grassed over, trees along the walk, a bank up from the town inside, faced with stone over the water;
// at each of the star's five points a bastion rises higher still, a sentry turret on its tip and three cannons on
// it, one at the point and one down each face, fifteen guns in all, every one over open water. In the middle the
// keep: a round tower in three drums, each narrower than the one under it, banded and crowned with battlements,
// the lighthouse on the top drum, the light the highest thing on the island. Between the keep and the star's south
// inward corner, a harbour inside the walls: a basin of open water, quays round it, reached from the sea by a
// channel through the rampart under a sea gate, its lintel of arches high over her masts between two gate towers.
// Round the keep a ring of plaza, five avenues out to the five bastions, and between them the garrison's streets
// of houses under warm roofs.
//
// How it stands: everything is marble on land (the star is land, two levels high and its ramparts higher, the
// basin and the channel water); the sea gate's lintel is a run of arches no more than two columns from a gate
// tower, so nothing grows a post.

import type { Wonder } from '@/world/big/wonders';
import { attempt, builder, dice, each, handOver, land, onOwnMap, styledAt } from './kit';

/** Its map (the chart's slot, @/world/big/chart). */
export const ACROSS = 64;
/** The star's middle (own-map columns), its points' and its inward corners' distance from it. */
const MX = 31.5, MZ = 34, R_TIP = 29.5, R_IN = 17;
/** The land's level inside the star; the rampart's inner step, its walk, its parapet; the bastions' tops. */
const GROUND = 2, STEP = 4, WALK = 5, PARAPET = 6, BASTION = 8;
/** The keep's drums: radius and top of each; the light stands on the last. */
const DRUMS = [[4.6, 20], [3.2, 28], [1.9, 33]] as const;
/** The harbour's basin (x0, z0, x1, z1) and the channel to the sea (x0, x1), through the south inward corner. */
const BASIN = [26, 41, 37, 47] as const;
const CHANNEL = [30, 33] as const;
/** The sea gate's towers (z0, z1, top), its lintel's level. */
const GATE_Z = [49, 51] as const, GATE_TOP = 17, LINTEL = 12;
/** The stone's tones (palette ramp `stone`). */
const WALL = 6, COPE = 7, KEEP = 0, BAND = 3;
const DIRS: readonly (readonly [number, number])[] = [[0, -1], [1, 0], [0, 1], [-1, 0]];

/** The columns round a spot, nearest first, to find a cannon a footing. */
const NEAR = Array.from({ length: 25 }, (_v, i): [number, number] => [(i % 5) - 2, Math.floor(i / 5) - 2]).sort(
  ([ax, az], [bx, bz]) => Math.hypot(ax, az) - Math.hypot(bx, bz),
);

/** The star's corners: ten, a point due north first, a point and an inward corner by turns. */
const STAR = Array.from({ length: 10 }, (_v, k): [number, number] => {
  const a = -Math.PI / 2 + (k * Math.PI) / 5, r = k % 2 === 0 ? R_TIP : R_IN;
  return [MX + r * Math.cos(a), MZ + r * Math.sin(a)];
});
const TIPS = STAR.filter((_p, k) => k % 2 === 0);

/** How far a point is from the star's outline: negative inside it. */
function fromStar(x: number, z: number): number {
  let d = Infinity, inside = false;
  for (let i = 0, j = STAR.length - 1; i < STAR.length; j = i++) {
    const [ax, az] = STAR[j]!, [bx, bz] = STAR[i]!;
    const t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / ((bx - ax) ** 2 + (bz - az) ** 2)));
    d = Math.min(d, Math.hypot(x - ax - t * (bx - ax), z - az - t * (bz - az)));
    if (az > z !== bz > z && x < ((bx - ax) * (z - az)) / (bz - az) + ax) inside = !inside;
  }
  return inside ? -d : d;
}
const sd = (x: number, z: number): number => fromStar(x + 0.5, z + 0.5);
const inBasin = (x: number, z: number): boolean => x >= BASIN[0] && x <= BASIN[2] && z >= BASIN[1] && z <= BASIN[3];
const inChannel = (x: number, z: number): boolean => x >= CHANNEL[0] && x <= CHANNEL[1] && z > BASIN[3];
/** The nearest point's distance (columns), or Infinity. */
const nearTip = (x: number, z: number): number => Math.min(...TIPS.map(([tx, tz]) => Math.hypot(x + 0.5 - tx, z + 0.5 - tz)));

/** The harbour's water inside the star (own-map columns): the basin and the channel out to the sea. */
export function harbourOf(): { basin: readonly [number, number, number, number]; channel: readonly [number, number] } {
  return { basin: BASIN, channel: CHANNEL };
}

function levelOf(x: number, z: number): number {
  if (inBasin(x, z) || inChannel(x, z)) return 0;
  const d = sd(x, z);
  // A foot of bare rock round the star, a reef further out.
  if (d > 0) return d <= 1.6 ? 1 : 0;
  // The ramparts are earth, grassed over: a bank up from the town to the walk, higher on the bastions; the stone
  // face on the outer row is built on the island's own level.
  if (d > -1.15 || d <= -3.3) return GROUND;
  const tip = nearTip(x, z) < 7.5;
  return d > -2.3 ? (tip ? BASTION - 1 : WALK) : tip ? BASTION - 2 : STEP;
}

/** (World 06) This recipe's version: raise it when what it builds changes, and every saved Empire's sea beyond the
 * near sea is laid anew round her pieces (src/world/big/relay.ts). */
export const version = 1;

export function makeStarFortress(): Wonder {
  return onOwnMap(ACROSS, build);
}

function build(): Wonder {
  const roll = dice(4733);
  const terrain = land(ACROSS, 4733, levelOf, (x, z) => sd(x, z) > 0);
  const b = builder(terrain, 'star-fortress');
  const stone = (x: number, y: number, z: number, color: number): boolean => attempt(() => b.block('marble', x, y, z, { color }));
  const taken = (x: number, y: number, z: number): boolean => b.world.blocks.has(b.cell(x, y, z));
  const column = (x: number, z: number, top: number, color: number): void => {
    for (let y = b.ground(x, z); y < top; y++) stone(x, y, z, y === top - 1 ? COPE : (top - y) % 4 === 0 ? BAND : color);
  };
  const r = (x: number, z: number): number => Math.hypot(x + 0.5 - MX, z + 0.5 - MZ);

  // The sea gate first: two towers either side of the channel, the lintel of arches over it, stone up to their walk.
  for (const [x0, x1] of [[CHANNEL[0] - 3, CHANNEL[0] - 1], [CHANNEL[1] + 1, CHANNEL[1] + 3]] as const) {
    each(x0, GATE_Z[0], x1, GATE_Z[1], (x, z) => {
      if (b.ground(x, z) === 0) return;
      // Each tower's corners stop at the rampart; its middle row rises a stage higher, crenellated.
      const mid = z === (GATE_Z[0] + GATE_Z[1]) / 2 || x === (x0 + x1) / 2;
      const top = mid ? GATE_TOP : GATE_TOP - 3;
      column(x, z, top, WALL);
      if ((x + z) % 2 === 0) stone(x, top, z, WALL);
    });
  }
  for (let z = GATE_Z[0]; z <= GATE_Z[1]; z++)
    for (let x = CHANNEL[0]; x <= CHANNEL[1]; x++) {
      attempt(() => b.block('arch', x, LINTEL, z, { color: KEEP }));
      for (let y = LINTEL + 1; y < GATE_TOP - 2; y++) stone(x, y, z, y === GATE_TOP - 3 ? COPE : WALL);
      if ((x + z) % 2 === 0) stone(x, GATE_TOP - 2, z, WALL);
    }

  // The ramparts' stone face: the star's outer row, from the island up to the parapet, higher on the bastions.
  each(0, 0, ACROSS - 1, ACROSS - 1, (x, z) => {
    if (b.ground(x, z) === 0 || sd(x, z) <= -1.15) return;
    column(x, z, nearTip(x, z) < 7.5 ? BASTION : PARAPET, WALL);
  });
  // Trees along the rampart walk, every few columns.
  each(0, 0, ACROSS - 1, ACROSS - 1, (x, z) => {
    const d = sd(x, z);
    if (d > -1.15 || d <= -2.3 || nearTip(x, z) < 8.5 || (x * 7 + z * 3) % 5 !== 0 || b.ground(x, z) === 0) return;
    attempt(() => b.block('tree', x, b.ground(x, z), z));
  });

  // The bastions: on each point a sentry turret at the tip and three cannons, at the point and down each face.
  let guns = 0;
  for (let k = 0; k < 5; k++) {
    const [tx, tz] = STAR[2 * k]!, [ax, az] = STAR[(2 * k + 9) % 10]!, [cx, cz] = STAR[2 * k + 1]!;
    const toward = (px: number, pz: number, n: number): [number, number] => {
      const l = Math.hypot(px - tx, pz - tz);
      return [tx + ((px - tx) / l) * n, tz + ((pz - tz) / l) * n];
    };
    const spots = [toward(MX, MZ, 2.6), toward(ax, az, 5.2), toward(cx, cz, 5.2)];
    for (const [px, pz] of spots) {
      // The cannon up on the bastion's stone face, in an embrasure of its parapet, run out over the sea.
      let best: [number, number] | null = null;
      for (const [dx, dz] of NEAR) {
        const x = Math.floor(px) + dx, z = Math.floor(pz) + dz;
        if (b.ground(x, z) === 0 || sd(x, z) <= -1.15 || nearTip(x, z) >= 7.5 || !taken(x, BASTION - 1, z) || taken(x, BASTION, z)) continue;
        best = [x, z];
        break;
      }
      if (best && attempt(() => b.block('cannon', best[0], BASTION, best[1]))) guns++;
    }
    // The sentry turret on the very tip.
    const [sx, sz] = toward(MX, MZ, 1.2);
    const [qx, qz] = [Math.floor(sx), Math.floor(sz)];
    let qy = b.ground(qx, qz);
    while (taken(qx, qy, qz)) qy++;
    attempt(() => b.block('tower', qx, qy, qz, { color: KEEP }));
  }
  // The parapets' merlons: every other column on the outer row of the ramparts and the bastions.
  each(0, 0, ACROSS - 1, ACROSS - 1, (x, z) => {
    if (b.ground(x, z) === 0 || (x + z) % 2 !== 0) return;
    const d = sd(x, z);
    if (d < -1.15) return;
    const top = nearTip(x, z) < 7.5 ? BASTION : PARAPET;
    if (taken(x, top - 1, z) && !taken(x, top, z)) stone(x, top, z, WALL);
  });

  // The keep: three drums, each narrower, banded, battlements round each one's top, arches round the top drum.
  let floor = GROUND;
  for (const [rad, top] of DRUMS) {
    each(0, 0, ACROSS - 1, ACROSS - 1, (x, z) => {
      const rr = r(x, z);
      if (rr > rad) return;
      const rim = rr > rad - 1.1;
      for (let y = Math.max(floor, b.ground(x, z)); y < top; y++) {
        if (rim && top === DRUMS[1][1] && y >= top - 4 && y < top - 1 && (x + z) % 2 === 0) attempt(() => b.block('arch', x, y, z, { color: KEEP }));
        else stone(x, y, z, y === top - 1 || (top - y) % 5 === 0 ? BAND : KEEP);
      }
      if (rim && (x + z) % 2 === 0 && top !== DRUMS[2][1]) stone(x, top, z, KEEP);
    });
    floor = top;
  }
  // The light on the top drum's middle.
  const lx = Math.floor(MX), lz = Math.floor(MZ), ltop = DRUMS[2][1];
  for (let y = ltop; y < ltop + 3; y++) b.block('lighthouse', lx, y, lz);
  const light = { x: lx, y: ltop + 2, z: lz };

  // The harbour: quays on the basin's edge, stalls on them, a landing stage out into it.
  each(BASIN[0] - 1, BASIN[1] - 1, BASIN[2] + 1, BASIN[3], (x, z) => {
    if (b.ground(x, z) === 0 || taken(x, GROUND, z)) return;
    if (!DIRS.some(([dx, dz]) => inBasin(x + dx, z + dz))) return;
    attempt(() => b.edit({ type: 'placeFloor', cell: b.cell(x, GROUND, z), floor: 'path' }));
  });
  for (let z = BASIN[1]; z <= BASIN[1] + 3; z++) attempt(() => b.block('dock', BASIN[0] + 5, 0, z));
  for (let x = BASIN[0]; x <= BASIN[0] + 2; x++) attempt(() => b.block('dock', x, 0, BASIN[1]));
  for (let x = BASIN[2] - 2; x <= BASIN[2]; x++) attempt(() => b.block('dock', x, 0, BASIN[1]));

  // The town: a plaza round the keep, five avenues out to the bastions, streets every fourth column, houses between.
  const avenue = (x: number, z: number): boolean => {
    const a = Math.atan2(z + 0.5 - MZ, x + 0.5 - MX);
    return TIPS.some(([tx, tz]) => {
      const t = Math.atan2(tz - MZ, tx - MX);
      const off = Math.abs(Math.sin(a - t)) * r(x, z);
      return off < 1.1 && Math.cos(a - t) > 0;
    });
  };
  // Warm roofs, the Red Sails' own reds and oranges (style 6, the showcase star fort's).
  const colors = [0, 5, 6, 2];
  each(1, 1, ACROSS - 2, ACROSS - 2, (x, z) => {
    const h = b.ground(x, z);
    if (h === 0 || taken(x, h, z) || b.world.floors.has(b.cell(x, h, z))) return;
    if (sd(x, z) >= -3.3) return;
    const rr = r(x, z);
    if (rr < DRUMS[0][0] + 2.5 || avenue(x, z) || x % 4 === 0 || z % 4 === 0) {
      return void attempt(() => b.edit({ type: 'placeFloor', cell: b.cell(x, h, z), floor: 'path' }));
    }
    const pick = roll();
    if (pick < 0.08) return void attempt(() => b.block('tree', x, h, z));
    if (pick < 0.12) return void attempt(() => b.block('stall', x, h, z));
    const color = colors[(Math.floor(x / 4) + Math.floor(z / 4)) % colors.length]!;
    const floors = 1 + (rr < 11 && roll() < 0.6 ? 1 : 0);
    for (let n = 0; n < floors; n++) attempt(() => styledAt(b, x, h + n, z, 6, color));
  });
  void guns;
  return handOver(b, ACROSS, light);
}
