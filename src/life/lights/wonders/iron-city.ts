// The Iron City (World 13; Derek, 2026-12-16: "a new civilization in the furthest corner ... skyscraper-type builds,
// really strong city walls, multi-layered: an outer ring, and an inner ring that's elevated ... it can almost be
// steampunk"). Owner: World.
//
// The Iron Fleet's seat, in the Iron Anchorage (3,1), the last stage before the Great Lighthouse. Seen from the sea:
//
//   the outer wall   a ring of rock round a harbour lagoon, its breakwater walled in castle stone: buttressed, slitted,
//                    eleven round bastions on it with a gun each (the wall's guns: farther, faster and harder than any
//                    other guns in the world), and along its top a covered walk of timber under red and orange tiles,
//                    a guardhouse under a copper roof between each two bastions.
//   the gate         its one mouth on the west, toward home, between two gate towers twenty-one levels tall: a broad
//                    lower stage, a roofed hoarding and four turrets round its step, the gun on the upper stage's top
//                    with the city's banners. Across the mouth at the water the boom, a line of timbers she cannot
//                    pass while the gate towers' guns stand (the siege's rules blow it apart when they fall:
//                    ../fighting/iron-city); over it the iron sea gate and its portcullis (drawn: see below).
//   the lagoon       open water thirteen columns wide all round the city, quays and short piers on its inner shore,
//                    the wharves' cranes on their plinths.
//   the lower city   terraces climbing from the quays, packed with brick houses, warehouses and works, their tall
//                    stacks smoking; four avenues climbing up the terraces in flights of steps.
//   the inner ring   the city's heart stands raised on a plateau of rock thirteen levels up, walled round in castle
//                    stone under a covered walk of slate, eight round bastions on its wall each with a heavier gun
//                    over the lagoon (the inner ring's guns).
//   the high city    inside the inner wall a grid of towers, tallest toward the middle: brick towers of tall windows
//                    banded in stone under slate, copper, orange or red roofs, stone towers arcaded and turreted,
//                    stone towers crowned with a copper-roofed house and a steeple, gantries across the streets
//                    between them, and clock towers on the squares.
//   the Iron Spire   in the middle, the tallest building in the world bar the Great Lighthouse: three stages of stone
//                    on a plaza, its great clock on the third, and the lighthouse on its top, the light at level 62.
//
// Which gun is which is told by where it stands (`ironRing`): the guns' rules (../fighting/wonder-guns) read it.
//
// How it stands: the walls, bastions, towers and spire are marble (stone) on land, or houses on marble; every arch is
// one or two columns from something solid (the gantries cross one-column streets, the gates' lintels three columns),
// so nothing grows a post it was not built with. The plateau, the terraces and the breakwater are land.
//
// (World 13b) Its stone is the game's own castle stone: each wall, bastion and tower is of one tone from foot to top,
// three levels or more, so the game takes it for a keep (src/rules/roles/R-M03) and draws its coursed stone, string
// courses, arrow slits, top windows and battlements. The ring wall's bounds hold the whole city, so every keep in it
// is one castle to the castles' search (src/rules/life/castle.lib.ts: one gate found, not one for each of a hundred
// and fifty, which cost World 13 seconds a minute). A keep's top is kept clear but for a gun, a turret or a house: a
// quarter of it put to other use makes the whole mass a plain podium (R-M08). The quays' and works' sheds are two high.
//
// What blocks cannot say of a city of steam is drawn over them while she is near (../fighting/iron-city/
// iron-works.show.ts): the works' brick stacks, the wharves' cranes, the spire's clock, the sea gate. Each stands on a
// block here (`chimneys`, `cranes`, `CLOCK`, `SEA_GATE` in ./iron-city.plan.ts) and falls with it.

import type { Wonder } from '@/world/big/wonders';
import { attempt, builder, dice, each, handOver, land, onOwnMap, styledAt } from './kit';
import { boomCells, chimneys, cranes, deg, GATE_TOP, GATE_X, inMouth, MOUTH, MX, MZ, onAvenue, QUAY, R, rOf, SHED, TERRACE } from './iron-city.plan';

export { boomCells, chimneys, cranes, ironRing, MOUTH, MX, MZ, R } from './iron-city.plan';

/** Its map (the chart's slot, @/world/big/chart). */
export const ACROSS = 120;
/** Levels: the plateau, the two terraces, the quay; the breakwater; the outer wall's walk; its bastions' tops. */
const PLATEAU = 13, [T1, T2] = TERRACE, MOLE = 6, WALK = 9, OUT_BASTION = 12;
/** The gate towers' lower stage's top: their upper stage stands a column in from it, a turret on each corner of the step. */
const GATE_STEP = 15;
/** The inner wall's walk and its bastions' tops (a gun stands on each). */
const INNER_WALK = 18, IN_BASTION = 21;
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
/** The wall colour under each roofed style's top storeys (its roof's own colour comes with it: src/style/houses.ts). */
const ROOF_WALL: Record<number, number> = { 1: 5, 5: 2, 6: 5, 3: 6 };
/** House styles: Manor (tall windows, slate roof), Farm (its copper-green roof on brick), Tudor (the works' sheds). */
const HARBOUR = 1, MANOR = 4, COPPER = 5, TUDOR = 3, VILLA = 6;

/** (World 06) This recipe's version: raise it when what it builds changes, and every saved Empire's sea beyond the
 * near sea is laid anew round her pieces (src/world/big/relay.ts). */
export const version = 4;

const DIRS: readonly (readonly [number, number])[] = [[0, -1], [1, 0], [0, 1], [-1, 0]];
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
  /**
   * A round bastion of one stone, `rad` columns, from the ground to `to` (its top level), a cannon on its middle. (Of
   * one stone from foot to top it is a keep, src/rules/roles/R-M03: the game's own battlements, arrow slits and windows.)
   */
  const bastion = (cx: number, cz: number, rad: number, to: number, color: number): void => {
    each(Math.floor(cx - rad), Math.floor(cz - rad), Math.ceil(cx + rad), Math.ceil(cz + rad), (x, z) => {
      if (Math.hypot(x - cx, z - cz) > rad + 0.01 || b.ground(x, z) === 0) return;
      for (let y = b.ground(x, z); y < to; y++) stone(x, y, z, color);
    });
    put('cannon', Math.round(cx), to, Math.round(cz));
  };
  /**
   * A covered walk on a wall's top (its walk at `top`), radius r0 to r1: a timber gallery of one storey under a tiled
   * roof all along it, in stretches of `span` degrees each of its own style, and at each bearing of `houses` a
   * guardhouse a storey taller under a copper roof. Nothing over an avenue's gate or where something stands.
   */
  const gallery = (r0: number, r1: number, top: number, span: number, styles: readonly number[], houses: readonly number[]): void => {
    each(0, 0, ACROSS - 1, ACROSS - 1, (x, z) => {
      const d = rOf(x, z);
      if (d < r0 || d >= r1 || !taken(x, top - 1, z) || taken(x, top, z)) return;
      if (b.world.blocks.get(b.cell(x, top - 1, z))?.kind !== 'marble') return;
      const a = deg(x, z);
      const guard = houses.some((bd) => Math.abs(((a - bd + 540) % 360) - 180) * (Math.PI / 180) * d <= 1.6);
      const style = guard ? COPPER : styles[Math.floor(a / span) % styles.length]!;
      const color = style === COPPER ? 2 : ROOF_WALL[style] ?? BRICK[Math.floor(a / span) % BRICK.length]!;
      for (let y = top; y < top + (guard ? 2 : 1); y++) attempt(() => styledAt(b, x, y, z, style, color));
    });
  };

  // ── the outer wall: its bastions first, then the wall between them on the breakwater, each stretch of one stone
  // (alternately two tones), a buttress standing out of it every few columns ──
  for (const bd of OUT_BEARINGS) {
    const a = (bd * Math.PI) / 180;
    bastion(MX + Math.cos(a) * R.BASTION, MZ + Math.sin(a) * R.BASTION, 2.3, OUT_BASTION, STONE[2]);
  }
  each(0, 0, ACROSS - 1, ACROSS - 1, (x, z) => {
    const d = rOf(x, z), ground = b.ground(x, z);
    if (d < R.WALL0 || d >= R.WALL1 + 1 || ground < 3 || inMouth(x, z)) return;
    const seg = Math.floor(((deg(x, z) + 15) % 360) / 30);
    if (d < R.WALL1) {
      for (let y = ground; y < WALK; y++) stone(x, y, z, STONE[seg % 2]!);
      return;
    }
    // A buttress: one column standing out of the wall's foot, a level under its walk.
    const off = Math.abs(((deg(x, z) + 3.75) % 7.5) - 3.75) * (Math.PI / 180) * d;
    if (off < 0.55) for (let y = ground; y < WALK - 1; y++) stone(x, y, z, STONE[seg % 2]!);
  });
  gallery(R.WALL0, R.WALL1, WALK, 30, [TUDOR, VILLA], [15, 45, 75, 105, 135, 225, 255, 285, 315, 345]);

  // ── the gate towers either side of the mouth: a broad lower stage, an upper stage a column in from it with the gun
  // on its top, and a turret on each corner of the step (of one stone: keeps, embattled and slitted by the game) ──
  for (const [z0, z1] of [[MZ - MOUTH - 5, MZ - MOUTH - 1], [MZ + MOUTH, MZ + MOUTH + 4]] as const) {
    each(GATE_X[0], z0, GATE_X[1], z1, (x, z) => {
      const ground = b.ground(x, z);
      if (ground === 0) return;
      const edge = x === GATE_X[0] || x === GATE_X[1] || z === z0 || z === z1;
      const corner = (x === GATE_X[0] || x === GATE_X[1]) && (z === z0 || z === z1);
      for (let y = ground; y < (edge ? GATE_STEP : GATE_TOP); y++) stone(x, y, z, STONE[3]);
      if (corner) for (let y = GATE_STEP; y < GATE_STEP + 4; y++) put('tower', x, y, z, STONE[1]);
      // A roofed timber hoarding round the step, between the turrets.
      else if (edge) attempt(() => styledAt(b, x, GATE_STEP, z, TUDOR, ROOF_WALL[TUDOR]!));
    });
    put('cannon', Math.round((GATE_X[0] + GATE_X[1]) / 2), GATE_TOP, Math.round((z0 + z1) / 2));
    for (const x of [GATE_X[0] + 1, GATE_X[1] - 1]) put('flag', x, GATE_TOP, z0 + 1, 0);
  }
  for (const c of boomCells()) put('dock', c.x, 0, c.z);

  // ── the inner wall on the plateau's rim: its bastions first (standing out over the first terrace: in her reach from
  // the lagoon's near water, never from outside the wall), then the wall between them; gates where the avenues pass ──
  for (const bd of IN_BEARINGS) {
    const a = (bd * Math.PI) / 180;
    bastion(MX + Math.cos(a) * (R.INNER1 + 0.9), MZ + Math.sin(a) * (R.INNER1 + 0.9), 2.2, IN_BASTION, STONE[3]);
  }
  each(0, 0, ACROSS - 1, ACROSS - 1, (x, z) => {
    const d = rOf(x, z);
    if (d < R.INNER0 || d >= R.INNER1 || b.ground(x, z) !== PLATEAU) return;
    if (onAvenue(x, z)) return;
    const seg = Math.floor(deg(x, z) / 22.5);
    for (let y = PLATEAU; y < INNER_WALK; y++) stone(x, y, z, STONE[(seg + 1) % 2 === 0 ? 2 : 1]!);
  });
  gallery(R.INNER0, R.INNER1, INNER_WALK, 45, [MANOR, HARBOUR], [45, 135, 225, 315]);
  // The four gates: a lintel of arches over each avenue where it passes through the wall (the outer columns first).
  for (let pass = 0; pass < 2; pass++) {
    each(0, 0, ACROSS - 1, ACROSS - 1, (x, z) => {
      const d = rOf(x, z);
      if (d < R.INNER0 || d >= R.INNER1 || !onAvenue(x, z) || (pass === 0) !== (Math.abs(x - MX) === 1 || Math.abs(z - MZ) === 1)) return;
      for (let y = INNER_WALK - 2; y < INNER_WALK; y++) put('arch', x, y, z, KEEP);
    });
  }
  // ── the Iron Spire: three stages, each of one stone (a keep: embattled round its walk), arcaded on its faces ──
  let from = PLATEAU;
  SPIRE.forEach(([hw, to], k) => {
    each(MX - hw, MZ - hw, MX + hw, MZ + hw, (x, z) => {
      const face = Math.abs(x - MX) === hw || Math.abs(z - MZ) === hw;
      const corner = Math.abs(x - MX) === hw && Math.abs(z - MZ) === hw;
      for (let y = Math.max(from, b.ground(x, z)); y < to; y++) {
        const up = y - from;
        if (face && !corner && hw > 1 && up % 4 === 2 && y < to - 2 && (x + z + k) % 2 === 0) put('arch', x, y, z, KEEP);
        else stone(x, y, z, KEEP);
      }
    });
    from = to;
  });
  // On its embattled top, the lighthouse. (Nothing else stands there: a quarter of a top put to use makes its mass a
  // podium, src/rules/roles/R-M08, plain marble from foot to top.)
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
    for (const [x, z] of cells) for (let y = PLATEAU; y < PLATEAU + 2; y++) stone(x, y, z, kind < 58 ? COPE : stoneC);
    let y = PLATEAU + 2;
    if (kind < 58) {
      // Brick: storeys of tall windows in sections of six or seven, a band of stone between; a copper or slate roof.
      const roof = kind % 3 === 0 ? COPPER : kind % 5 === 1 ? VILLA : kind % 7 === 2 ? TUDOR : MANOR;
      while (y < h) {
        const section = Math.min(h - y, 6 + (kind % 2));
        for (let k = 0; k < section; k++, y++) for (const [x, z] of cells) attempt(() => styledAt(b, x, y, z, y >= h - 2 ? roof : MANOR, roof !== MANOR && y >= h - 2 ? ROOF_WALL[roof]! : brick));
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
          if (edgeMid(x, z) && up % 4 === 2 && y < h - 2) put('arch', x, y, z, KEEP);
          else stone(x, y, z, stoneC);
        }
      }
      for (const [x, z] of cells) {
        if (mid(x, z)) for (let k = 0; k < 4; k++) put('pillar', x, h + k, z, KEEP);
        else if (!edgeMid(x, z)) for (let k = 0; k < 2; k++) put('tower', x, h + k, z, stoneC);
      }
    } else {
      // Copper-crowned: stone to near its top, then a house of three storeys under a copper roof, a steeple on it.
      const crown = h - 3;
      for (; y < crown; y++) for (const [x, z] of cells) stone(x, y, z, stoneC);
      for (; y < h; y++) for (const [x, z] of cells) attempt(() => styledAt(b, x, y, z, COPPER, 2));
      if (kind >= 90) for (let k = 0; k < 4; k++) put('tower', x0 + 1, h + k, z0 + 1, KEEP);
    }
  }

  // The wharves' cranes' plinths on the quay (the cranes are drawn: ../fighting/iron-city/iron-works.show.ts).
  for (const c of cranes()) if (b.ground(c.x, c.z) === QUAY) stone(c.x, QUAY, c.z, STONE[1]);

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
      // (The works' shed; the stack on its middle is drawn: ../fighting/iron-city/iron-works.show.ts.)
      for (let y = h; y < h + SHED; y++) stone(x, y, z, STONE[1]);
      return;
    }
    const pick = roll();
    if (h === QUAY) {
      // The quay: warehouses of stone, stalls and the odd crane's post.
      if (pick < 0.1) return void put('stall', x, h, z);
      if (pick < 0.16) return void put('tree', x, h, z);
      for (let y = h; y < h + 2; y++) stone(x, y, z, STONE[(Math.floor(deg(x, z) / 24) % 2) + 1]!);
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
