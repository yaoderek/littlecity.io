// The Iron City (World 13; Derek, 2026-12-16: "a new civilization in the furthest corner ... skyscraper-type builds,
// really strong city walls, multi-layered: an outer ring, and an inner ring that's elevated ... it can almost be
// steampunk"). Owner: World.
//
// The Iron Fleet's seat, in the Iron Anchorage (3,1), the last stage before the Great Lighthouse. Seen from the sea:
//
//   the outer wall   a ring of rock round a harbour lagoon, its breakwater walled in stone, eleven round bastions on it
//                    with a gun each (the wall's guns: farther, faster and harder than any other guns in the world);
//                    its one mouth on the west, toward home, between two gate towers twenty-five levels tall, each with
//                    its gun, and across the mouth at the water the boom, a line of timbers she cannot pass while the
//                    gate towers stand (the siege's rules blow it apart when they fall: ../fighting/iron-city).
//   the lagoon       open water thirteen columns wide all round the city, quays and short piers on its inner shore.
//   the lower city   terraces climbing from the quays, packed with brick houses, warehouses and works, their tall
//                    chimneys smoking; four avenues climbing up the terraces in flights of steps.
//   the inner ring   the city's heart stands raised on a plateau of rock thirteen levels up, walled round, eight round
//                    bastions on its wall each with a heavier gun over the lagoon (the inner ring's guns).
//   the high city    inside the inner wall a grid of towers, tallest toward the middle: brick towers of tall windows
//                    banded in stone, stone towers arcaded and turreted, towers crowned with an iron frame, copper
//                    roofs, iron gantries across the streets between them, and clock towers on the squares.
//   the Iron Spire   in the middle, the tallest building in the world bar the Great Lighthouse: three stages of stone
//                    on a plaza, an iron crown, and the lighthouse on its top, the light at level 62.
//
// Which gun is which is told by where it stands (`ironRing`): the guns' rules (../fighting/wonder-guns) read it.
//
// How it stands: the walls, bastions, towers and spire are marble (stone) on land, or houses on marble; every arch is
// one or two columns from something solid (the gantries cross one-column streets, the gates' lintels three columns),
// so nothing grows a post it was not built with. The plateau, the terraces and the breakwater are land.

import type { Wonder } from '@/world/big/wonders';
import { attempt, builder, dice, each, handOver, land, onOwnMap, styledAt } from './kit';

/** Its map (the chart's slot, @/world/big/chart). */
export const ACROSS = 120;
/** The city's middle (own-map columns): the spire's middle column. */
export const MX = 62, MZ = 60;
/**
 * Radii from the middle (columns): the plateau's edge (the inner wall stands on it, INNER0 to INNER1), the lower
 * city's terraces (TER1, TER2, the quay to SHORE), the lagoon, the breakwater (MOLE0 to MOLE1) and its wall on it
 * (WALL0 to WALL1, the bastions centred on BASTION).
 */
export const R = { INNER0: 20.5, INNER1: 22.5, TER1: 25.5, TER2: 28.5, SHORE: 31.5, MOLE0: 44.6, WALL0: 45.6, WALL1: 47.6, BASTION: 46.6, MOLE1: 49.2 } as const;
/** Levels: the plateau, the two terraces, the quay; the breakwater; the outer wall's walk; its bastions' tops. */
const PLATEAU = 13, T1 = 9, T2 = 5, QUAY = 2, MOLE = 6, WALK = 9, OUT_BASTION = 12;
/** The inner wall's walk and its bastions' tops (a gun stands on each). */
const INNER_WALK = 18, IN_BASTION = 21;
/** The mouth: open water where |z - MZ - 0.5| < MOUTH on the west side; the boom's column (x). */
export const MOUTH = 3;
export const BOOM_X = MX - 48;
/** The gate towers' columns (x0..x1) and their top; the gun on each stands on that top. */
const GATE_X = [MX - 50, MX - 45] as const, GATE_TOP = 21;
/** The outer bastions' bearings (degrees: 0 east, 90 south; the mouth is at 180) and the inner bastions'. */
const OUT_BEARINGS = [0, 30, 60, 90, 120, 150, 210, 240, 270, 300, 330] as const;
const IN_BEARINGS = [22.5, 67.5, 112.5, 157.5, 202.5, 247.5, 292.5, 337.5] as const;
/** The spire's stages: half-width and top level each; the lighthouse on the last, its light at LIGHT. */
const SPIRE = [
  [3, 31],
  [2, 45],
  [1, 59],
] as const;
const LIGHT = 62;
/** Stone tones (palette ramp `stone`) and brick and plaster walls (ramp `wall`) the city is built of. */
const STONE = [6, 4, 7, 2] as const, COPE = 3, KEEP = 0;
const BRICK = [2, 6, 0, 5, 1] as const;
/** House styles: Manor (tall windows, slate roof), Farm (its copper-green roof on brick), Tudor (the works' sheds). */
const MANOR = 4, COPPER = 5, TUDOR = 3;

/** (World 06) This recipe's version: raise it when what it builds changes, and every saved Empire's sea beyond the
 * near sea is laid anew round her pieces (src/world/big/relay.ts). */
export const version = 1;

const DIRS: readonly (readonly [number, number])[] = [[0, -1], [1, 0], [0, 1], [-1, 0]];
const rOf = (x: number, z: number): number => Math.hypot(x - MX, z - MZ);
const deg = (x: number, z: number): number => ((Math.atan2(z - MZ, x - MX) * 180) / Math.PI + 360) % 360;
const inMouth = (x: number, z: number): boolean => x < MX && Math.abs(z - MZ) <= MOUTH - (z > MZ ? 1 : 0) && rOf(x, z) > R.SHORE + 4;
/** The four avenues up the terraces: three columns wide along the axes through the middle. */
const onAvenue = (x: number, z: number): boolean => Math.abs(x - MX) <= 1 || Math.abs(z - MZ) <= 1;

/** Which of the city's guns stands at (x, z) of its own map: the gate towers', the outer wall's or the inner ring's. */
export function ironRing(x: number, z: number): 'gate' | 'wall' | 'inner' {
  const d = rOf(x, z);
  if (d < (R.INNER1 + R.SHORE) / 2) return 'inner';
  return x <= GATE_X[1] && Math.abs(z - MZ) <= MOUTH + 6 ? 'gate' : 'wall';
}

/** The boom across the mouth (own-map columns): where it lies; the siege blows these apart. */
export function boomCells(): { x: number; z: number }[] {
  const out: { x: number; z: number }[] = [];
  for (let z = MZ - MOUTH; z <= MZ + MOUTH - 1; z++) out.push({ x: BOOM_X, z });
  return out;
}

/** The works' chimneys (own-map columns and the level of each top): where the city's smoke rises. */
export function chimneys(): { x: number; z: number; top: number }[] {
  return CHIMNEYS.map(([b, r, h]) => {
    const a = (b * Math.PI) / 180;
    const x = Math.round(MX + Math.cos(a) * r), z = Math.round(MZ + Math.sin(a) * r);
    return { x, z, top: h };
  });
}
/** Bearing, radius and top level of each chimney (on the terraces, away from the avenues). */
const CHIMNEYS: readonly (readonly [number, number, number])[] = [
  [20, 24, 19],
  [62, 27, 16],
  [118, 24, 20],
  [152, 27, 16],
  [205, 24, 19],
  [242, 27, 15],
  [298, 24, 20],
  [332, 27, 16],
];

/** The land's level: sea, the breakwater with its mouth, the lagoon, the quay, two terraces and the plateau. */
function levelOf(x: number, z: number): number {
  const d = rOf(x, z);
  if (inMouth(x, z)) return 0;
  const a = Math.atan2(z - MZ, x - MX);
  const rag = 0.7 * Math.sin(a * 7 + 1.3) + 0.5 * Math.sin(a * 13 + 0.4);
  if (d >= R.MOLE0 && d < R.MOLE1 + rag) return d < R.MOLE0 + 0.7 || d > R.MOLE1 + rag - 0.8 ? 3 : MOLE;
  if (d >= R.MOLE1 + rag && d < R.MOLE1 + 1.6 + rag) return 1;
  if (d >= R.SHORE) return 0;
  if (onAvenue(x, z) && d >= R.INNER0) return Math.max(QUAY, Math.min(PLATEAU, PLATEAU - Math.floor(d - R.INNER0)));
  if (d < R.INNER1) return PLATEAU;
  if (d < R.TER1) return T1;
  if (d < R.TER2) return T2;
  return QUAY;
}

export function makeIronCity(): Wonder {
  return onOwnMap(ACROSS, build);
}

function build(): Wonder {
  const roll = dice(1313);
  const terrain = land(ACROSS, 1313, levelOf, (x, z, h) => h >= 2 && DIRS.some(([dx, dz]) => levelOf(x + dx, z + dz) < h - 1));
  const b = builder(terrain, 'iron-city');
  const taken = (x: number, y: number, z: number): boolean => b.world.blocks.has(b.cell(x, y, z));
  const stone = (x: number, y: number, z: number, color: number): boolean => attempt(() => b.block('marble', x, y, z, { color }));
  const put = (kind: Parameters<typeof b.block>[0], x: number, y: number, z: number, color?: number): boolean => attempt(() => b.block(kind, x, y, z, color === undefined ? {} : { color }));
  const floor = (x: number, z: number, kind: 'path' | 'plaza' | 'garden'): void => void attempt(() => b.edit({ type: 'placeFloor', cell: b.cell(x, b.ground(x, z), z), floor: kind }));
  /** A round bastion of stone, `rad` columns, from the ground to `to` (its top level), a cannon on its middle; crenellated. */
  const bastion = (cx: number, cz: number, rad: number, to: number, color: number): void => {
    each(Math.floor(cx - rad), Math.floor(cz - rad), Math.ceil(cx + rad), Math.ceil(cz + rad), (x, z) => {
      if (Math.hypot(x - cx, z - cz) > rad + 0.01 || b.ground(x, z) === 0) return;
      for (let y = b.ground(x, z); y < to; y++) stone(x, y, z, y === to - 1 ? COPE : (to - y) % 4 === 0 ? KEEP : color);
    });
    const gx = Math.round(cx), gz = Math.round(cz);
    // Merlons on its rim (every other column), the cannon on its middle.
    each(Math.floor(cx - rad), Math.floor(cz - rad), Math.ceil(cx + rad), Math.ceil(cz + rad), (x, z) => {
      const dd = Math.hypot(x - cx, z - cz);
      if (dd > rad + 0.01 || dd < rad - 1.01 || (x + z) % 2 !== 0 || !taken(x, to - 1, z)) return;
      stone(x, to, z, color);
    });
    put('cannon', gx, to, gz);
  };

  // ── the outer wall: stone on the breakwater, a segment between each two bastions in its own tone ──
  each(0, 0, ACROSS - 1, ACROSS - 1, (x, z) => {
    const d = rOf(x, z);
    if (d < R.WALL0 || d >= R.WALL1 || b.ground(x, z) !== MOLE) return;
    const seg = Math.floor(((deg(x, z) + 15) % 360) / 30);
    for (let y = MOLE; y < WALK; y++) stone(x, y, z, y === WALK - 1 ? COPE : STONE[seg % 2]!);
    // Merlons along its outer edge.
    if (d >= R.WALL1 - 1 && (x + z) % 2 === 0) stone(x, WALK, z, STONE[seg % 2]!);
  });
  for (const bd of OUT_BEARINGS) {
    const a = (bd * Math.PI) / 180;
    bastion(MX + Math.cos(a) * R.BASTION, MZ + Math.sin(a) * R.BASTION, 1.9, OUT_BASTION, STONE[2]);
  }

  // ── the gate towers either side of the mouth, a gun on each; the boom across the mouth at the water ──
  for (const [z0, z1] of [[MZ - MOUTH - 5, MZ - MOUTH - 1], [MZ + MOUTH, MZ + MOUTH + 4]] as const) {
    each(GATE_X[0], z0, GATE_X[1], z1, (x, z) => {
      const ground = b.ground(x, z);
      if (ground === 0) return;
      const edge = x === GATE_X[0] || x === GATE_X[1] || z === z0 || z === z1;
      for (let y = ground; y < GATE_TOP; y++) {
        const k = GATE_TOP - y;
        // A stage of arches under the coping, banded every four, arrow slits read as arches up its corners.
        if (edge && k >= 2 && k <= 4 && (x + z) % 2 === 0) put('arch', x, y, z, KEEP);
        else stone(x, y, z, y === GATE_TOP - 1 ? COPE : k % 5 === 0 ? COPE : STONE[3]);
      }
      if (edge && (x + z) % 2 === 0) stone(x, GATE_TOP, z, STONE[3]);
    });
    put('cannon', Math.round((GATE_X[0] + GATE_X[1]) / 2), GATE_TOP, Math.round((z0 + z1) / 2));
  }
  for (const c of boomCells()) put('dock', c.x, 0, c.z);

  // ── the inner wall on the plateau's rim: gates where the avenues pass, lintels of arches over them ──
  each(0, 0, ACROSS - 1, ACROSS - 1, (x, z) => {
    const d = rOf(x, z);
    if (d < R.INNER0 || d >= R.INNER1 || b.ground(x, z) !== PLATEAU) return;
    if (onAvenue(x, z)) return;
    const seg = Math.floor(((deg(x, z) + 22.5) % 360) / 45);
    for (let y = PLATEAU; y < INNER_WALK; y++) stone(x, y, z, y === INNER_WALK - 1 ? COPE : (INNER_WALK - y) % 3 === 0 ? KEEP : STONE[seg % 2]!);
    if (d >= R.INNER1 - 1 && (x + z) % 2 === 0) stone(x, INNER_WALK, z, STONE[seg % 2]!);
  });
  // The four gates: a lintel of arches over each avenue where it passes through the wall (the outer columns first).
  for (let pass = 0; pass < 2; pass++) {
    each(0, 0, ACROSS - 1, ACROSS - 1, (x, z) => {
      const d = rOf(x, z);
      if (d < R.INNER0 || d >= R.INNER1 || !onAvenue(x, z) || (pass === 0) !== (Math.abs(x - MX) === 1 || Math.abs(z - MZ) === 1)) return;
      for (let y = INNER_WALK - 2; y < INNER_WALK; y++) put('arch', x, y, z, KEEP);
    });
  }
  for (const bd of IN_BEARINGS) {
    const a = (bd * Math.PI) / 180;
    bastion(MX + Math.cos(a) * ((R.INNER0 + R.INNER1) / 2 + 0.6), MZ + Math.sin(a) * ((R.INNER0 + R.INNER1) / 2 + 0.6), 2.2, IN_BASTION, STONE[3]);
  }

  // ── the Iron Spire: three stages, each with arcaded faces and a coping, an iron crown, the lighthouse ──
  let from = PLATEAU;
  SPIRE.forEach(([hw, to], k) => {
    each(MX - hw, MZ - hw, MX + hw, MZ + hw, (x, z) => {
      const face = Math.abs(x - MX) === hw || Math.abs(z - MZ) === hw;
      const corner = Math.abs(x - MX) === hw && Math.abs(z - MZ) === hw;
      for (let y = Math.max(from, b.ground(x, z)); y < to; y++) {
        const up = y - from;
        if (y === to - 1) stone(x, y, z, COPE);
        else if (face && !corner && hw > 1 && up % 4 !== 0 && up > 1 && (x + z + k) % 2 === 0) put('arch', x, y, z, KEEP);
        else stone(x, y, z, corner ? STONE[3] : up % 4 === 0 ? COPE : KEEP);
      }
      // Battlements round each stage's walk, beyond the next stage.
      const next = SPIRE[k + 1]?.[0] ?? -1;
      if (face && (Math.abs(x - MX) > next || Math.abs(z - MZ) > next) && (x + z) % 2 === 0 && k < SPIRE.length - 1) stone(x, to, z, STONE[3]);
    });
    from = to;
  });
  // The iron crown: a pillar at each corner of the last stage's top, the lighthouse in the middle.
  for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]] as const) for (let y = from; y < from + 2; y++) put('pillar', MX + dx, y, MZ + dz, KEEP);
  for (let y = from; y <= LIGHT; y++) b.block('lighthouse', MX, y, MZ);
  const light = { x: MX, y: LIGHT, z: MZ };

  // ── the high city: a grid of lots (three a side, a street between), tallest toward the spire ──
  const lots: { x0: number; z0: number; h: number; kind: number }[] = [];
  const starts = (lo: number): number[] => {
    const out: number[] = [];
    for (let k = 0; k < 5; k++) out.push(lo + 2 + 4 * k, lo - 4 - 4 * k);
    return out;
  };
  for (const x0 of starts(MX)) {
    for (const z0 of starts(MZ)) {
      const far = Math.max(...[[x0, z0], [x0 + 2, z0], [x0, z0 + 2], [x0 + 2, z0 + 2]].map(([x, z]) => rOf(x!, z!)));
      const near = Math.min(...[[x0, z0], [x0 + 2, z0], [x0, z0 + 2], [x0 + 2, z0 + 2]].map(([x, z]) => rOf(x!, z!)));
      if (far >= R.INNER0 - 0.8 || near < 8.6) continue;
      const rc = rOf(x0 + 1, z0 + 1);
      const h = PLATEAU + Math.max(8, Math.round((54 - 1.75 * rc) * (0.7 + 0.45 * roll())));
      lots.push({ x0, z0, h: Math.min(LIGHT - 10, h), kind: Math.floor(roll() * 100) });
    }
  }
  for (const lot of lots) tower(lot.x0, lot.z0, lot.h, lot.kind);
  // Gantries: where two tall towers face each other across a street, a run of arches across it, high up.
  for (const p of lots) {
    for (const q of lots) {
      const east = q.x0 === p.x0 + 4 && q.z0 === p.z0, south = q.z0 === p.z0 + 4 && q.x0 === p.x0;
      if (!east && !south) continue;
      const y = Math.min(p.h, q.h) - 5;
      if (y < PLATEAU + 12 || (p.x0 * 3 + p.z0 * 7) % 3 === 0) continue;
      for (let s = 0; s < 3; s++) {
        const x = east ? p.x0 + 3 : p.x0 + s, z = east ? p.z0 + s : p.z0 + 3;
        if (s === 1 || roll() < 0.5) put('arch', x, y, z, KEEP);
      }
    }
  }
  // ── the plaza round the spire, a clock tower at each corner of it ──
  each(MX - 7, MZ - 7, MX + 7, MZ + 7, (x, z) => {
    if (b.ground(x, z) !== PLATEAU || taken(x, PLATEAU, z)) return;
    floor(x, z, 'plaza');
  });
  for (const [dx, dz] of [[-6, -6], [6, -6], [-6, 6], [6, 6]] as const) {
    for (let y = PLATEAU; y < PLATEAU + 9; y++) put('tower', MX + dx, y, MZ + dz, STONE[(dx + dz + 12) % 4]);
  }

  // The streets of the high city.
  each(MX - 20, MZ - 20, MX + 20, MZ + 20, (x, z) => {
    if (b.ground(x, z) !== PLATEAU || rOf(x, z) >= R.INNER0 || taken(x, PLATEAU, z) || b.world.floors.has(b.cell(x, PLATEAU, z))) return;
    floor(x, z, 'path');
  });

  /** One tower of the high city on a 3 × 3 lot, to level `h`, of a kind picked by `kind` (0 to 99). */
  function tower(x0: number, z0: number, h: number, kind: number): void {
    const cells: [number, number][] = [];
    each(x0, z0, x0 + 2, z0 + 2, (x, z) => void cells.push([x, z]));
    const mid = (x: number, z: number): boolean => x === x0 + 1 && z === z0 + 1;
    const edgeMid = (x: number, z: number): boolean => (x === x0 + 1) !== (z === z0 + 1);
    const brick = BRICK[(x0 + z0 * 3 + kind) % BRICK.length]!;
    const stoneC = STONE[(x0 + z0 + kind) % STONE.length]!;
    // A plinth of stone, two levels.
    for (const [x, z] of cells) for (let y = PLATEAU; y < PLATEAU + 2; y++) stone(x, y, z, COPE);
    let y = PLATEAU + 2;
    if (kind < 58) {
      // Brick: storeys of tall windows in sections of six or seven, a band of stone between; a copper or slate roof.
      const roof = kind % 3 === 0 ? COPPER : MANOR;
      while (y < h) {
        const section = Math.min(h - y, 6 + (kind % 2));
        for (let k = 0; k < section; k++, y++) for (const [x, z] of cells) attempt(() => styledAt(b, x, y, z, y >= h - 2 ? roof : MANOR, roof === COPPER && y >= h - 2 ? 2 : brick));
        if (y < h - 2) {
          for (const [x, z] of cells) stone(x, y, z, COPE);
          y++;
        }
      }
      // A chimney stack of stone on its roof's corner.
      if (kind % 4 === 1) for (let k = 0; k < 3; k++) put('tower', x0, h + k, z0, KEEP);
    } else if (kind < 84) {
      // Stone: arcaded on each face's middle, banded, turrets on its corners and a spike in the middle.
      for (; y < h; y++) {
        for (const [x, z] of cells) {
          const up = y - PLATEAU;
          if (edgeMid(x, z) && up % 5 !== 0 && up % 5 !== 4) put('arch', x, y, z, KEEP);
          else stone(x, y, z, up % 5 === 0 ? COPE : stoneC);
        }
      }
      for (const [x, z] of cells) {
        if (mid(x, z)) for (let k = 0; k < 4; k++) put('pillar', x, h + k, z, KEEP);
        else if (!edgeMid(x, z)) for (let k = 0; k < 2; k++) put('tower', x, h + k, z, stoneC);
      }
    } else {
      // Iron-framed: stone to near its top, then an open frame of iron pillars, a gantry deck across it, a roof above.
      const frame = h - 5;
      for (; y < frame; y++) for (const [x, z] of cells) stone(x, y, z, (y - PLATEAU) % 6 === 0 ? COPE : stoneC);
      for (const [x, z] of cells) if (!mid(x, z) && !edgeMid(x, z)) for (let k = frame; k < h; k++) put('pillar', x, k, z, KEEP);
      for (const [x, z] of cells) if (mid(x, z) || edgeMid(x, z)) put('arch', x, frame + 2, z, KEEP);
      for (const [x, z] of cells) if (!mid(x, z) && !edgeMid(x, z)) attempt(() => styledAt(b, x, h, z, COPPER, 2));
      if (kind >= 94) for (let k = frame; k < frame + 7; k++) put('tower', x0 + 1, k + 3, z0 + 1, KEEP);
    }
  }

  // ── the lower city on the terraces: a street round each terrace's front, lanes up and down, houses and works ──
  const chim = chimneys();
  const works = (x: number, z: number): boolean => chim.some((c) => Math.abs(c.x - x) <= 1 && Math.abs(c.z - z) <= 1);
  each(0, 0, ACROSS - 1, ACROSS - 1, (x, z) => {
    const d = rOf(x, z), h = b.ground(x, z);
    if (d < R.INNER1 || d >= R.SHORE || h === 0 || taken(x, h, z)) return;
    if (onAvenue(x, z)) {
      // The avenues climb in flights of steps, one level a column.
      if (DIRS.some(([dx, dz]) => onAvenue(x + dx, z + dz) && b.ground(x + dx, z + dz) === h + 1)) put('stairs', x, h, z);
      else floor(x, z, 'path');
      return;
    }
    // Each terrace's front edge is its street (the quay's is the quayside), and lanes run up every so many degrees.
    const front = DIRS.some(([dx, dz]) => b.ground(x + dx, z + dz) < h);
    const lane = Math.abs(((deg(x, z) + 7.5) % 15) - 7.5) * (Math.PI / 180) * d < 0.6;
    if (front || lane) return floor(x, z, 'path');
    if (works(x, z)) {
      const c = chim.find((q) => q.x === x && q.z === z);
      if (c) for (let y = h; y < c.top; y++) put('tower', x, y, z, y >= c.top - 2 ? KEEP : STONE[3]);
      else for (let y = h; y < h + 3; y++) stone(x, y, z, STONE[1]);
      return;
    }
    const pick = roll();
    if (h === QUAY) {
      // The quay: warehouses of stone, stalls and the odd crane's post.
      if (pick < 0.1) return void put('stall', x, h, z);
      if (pick < 0.16) return void put('tree', x, h, z);
      for (let y = h; y < h + 2 + (pick < 0.5 ? 1 : 0); y++) stone(x, y, z, STONE[(Math.floor(deg(x, z) / 24) % 2) + 1]!);
      return;
    }
    if (pick < 0.06) return void put('tree', x, h, z);
    const sector = Math.floor(deg(x, z) / 18);
    const color = BRICK[sector % BRICK.length]!;
    const storeys = 3 + (pick < 0.35 ? 1 : 0);
    for (let k = 0; k < storeys; k++) attempt(() => styledAt(b, x, h + k, z, sector % 5 === 3 ? TUDOR : MANOR, color));
  });

  // ── the lagoon's piers, and trees on the breakwater's inner step ──
  for (const bd of [35, 140, 250, 320]) {
    const a = (bd * Math.PI) / 180;
    for (let rr = R.SHORE; rr < R.SHORE + 3.6; rr += 0.5) {
      const x = Math.round(MX + Math.cos(a) * rr), z = Math.round(MZ + Math.sin(a) * rr);
      if (b.ground(x, z) === 0) put('dock', x, 0, z);
    }
  }
  each(0, 0, ACROSS - 1, ACROSS - 1, (x, z) => {
    if (b.ground(x, z) !== 3 || rOf(x, z) > R.MOLE0 + 1 || taken(x, 3, z) || roll() > 0.3) return;
    put('tree', x, 3, z);
  });
  return handOver(b, ACROSS, light);
}
