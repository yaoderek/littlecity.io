// The Colossus (World 03; docs/studio/FIRST-PRINCIPLES.md, the far sea). Owner: World.
//
// A giant of stone standing astride the mouth of a ring harbour, facing out to sea (north, toward home), one
// foot on each headland of the mouth and the channel between its legs open water thirteen columns wide, wide
// enough for her ship to sail in under it. It stands on two pedestals; its legs lean in to its hips, a skirt of
// stone over them, the gap between the legs bridged by an arch at the crotch; a broad chest, one arm hanging at
// its side and the other raised high and out over the harbour's east side, the hand holding the lighthouse up at
// the top of the sky. A crowned head, its eyes two hollows. Round the basin behind it the harbour town: houses
// on the inner shore, landing stages, palms.
//
// Every overhang steps out one square a level from what is under it (each new square beside one that stands on
// something), so nothing grows a post it was not built with: above all nothing in the channel. The parts are
// told apart by the stone's tones (one tone touching itself merges into one shape).

import type { Wonder } from '@/world/big/wonders';
import { attempt, builder, dice, each, handOver, land, onOwnMap, styledAt } from './kit';

/** Its map (the chart's slot, @/world/big/chart). */
export const ACROSS = 64;
/** The middle; the basin's middle (its z); the basin's water and the ring's outer edge (radii). */
const M = 32, BZ = 41, BASIN = 13, RING = 20;
/** The channel: open water where |x - M| ≤ CHANNEL, from the sea through the ring into the basin. */
export const CHANNEL = 6;
/** The giant's z (the middle of its legs and body, three deep), its feet's x, the level its legs start at. */
const Z = 23, FOOT = 10, LEG0 = 7;
/** Its hips (the top of the legs, the robe's hem), its waist (the belt), its shoulders. */
const HIP = 30, WAIST = 40, SHOULDER = 48;
/** The stone's tones (palette ramp `stone`): each part its own, so one part touching another reads as two. */
const BODY = 0, ROBE = 0, FOLD = 6, SKIN = 1, BAND = 7, CLOAK = 4, HAIR = 4, PLINTH = 4, CROWN = 7;

/** (World 06) This recipe's version: raise it when what it builds changes, and every saved Empire's sea beyond the
 * near sea is laid anew round her pieces (src/world/big/relay.ts). */
export const version = 1;

export function makeColossus(): Wonder {
  return onOwnMap(ACROSS, build);
}

function build(): Wonder {
  const roll = dice(5207);
  const headland = (x: number, z: number): number => Math.min(Math.hypot(x - (M - FOOT), z - Z), Math.hypot(x - (M + FOOT), z - Z));
  const terrain = land(
    ACROSS,
    5207,
    (x, z) => {
      if (Math.abs(x - M) <= CHANNEL && z < BZ) return 0;
      const h = headland(x, z);
      if (h < 4.6) return 4 - Math.max(0, Math.floor(h - 2.6));
      const d = Math.hypot(x - M, z - BZ) + 0.9 * Math.sin(Math.atan2(z - BZ, x - M) * 5 + 1.1);
      if (d < BASIN || d > RING) return 0;
      return d < BASIN + 1.5 || d > RING - 1.5 ? 1 : 2;
    },
    (x, z, h) => h >= 3,
  );
  const b = builder(terrain, 'colossus');
  const stone = (x: number, y: number, z: number, color: number): boolean => attempt(() => b.block('marble', x, y, z, { color }));
  const box = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, color: number): void => {
    for (let y = y0; y <= y1; y++) each(x0, z0, x1, z1, (x, z) => void stone(x, y, z, color));
  };

  // The pedestals and the feet, on the headlands either side of the mouth (toes to the sea).
  for (const s of [-1, 1]) {
    const fx = M + s * FOOT;
    each(fx - 3, Z - 3, fx + 3, Z + 3, (x, z) => {
      for (let y = b.ground(x, z); y <= LEG0 - 2; y++) stone(x, y, z, PLINTH);
    });
    box(fx - 2, LEG0 - 1, Z - 3, fx + 2, LEG0 - 1, Z + 2, BODY);
  }

  // The legs: two great round pillars straight up from the feet, either side of the channel, banded at the
  // ankle and the knee; an arch at the top of the gap between them.
  for (let y = LEG0; y < HIP; y++) {
    for (const s of [-1, 1]) {
      const cx = M + s * FOOT;
      each(cx - 2, Z - 2, cx + 2, Z + 2, (x, z) => {
        // Rounded (corners cut) up to the thighs, where the robe's vault meets them.
        if (Math.abs(x - cx) === 2 && Math.abs(z - Z) === 2 && y < HIP - FOOT + 2) return;
        stone(x, y, z, y === LEG0 + 1 || y === LEG0 + 11 ? BAND : SKIN);
      });
    }
  }
  // Between them the robe's hem hangs in a pointed vault, stepped in a column a level from each leg, over the
  // channel's middle; its keystone is the hem's own middle square, held up by the squares either side. (An arch
  // piece here would draw its own pier down into the channel.)
  for (let k = 1; k < FOOT - 2; k++) {
    each(M - FOOT + 3, Z - 2, M + FOOT - 3, Z + 2, (x, z) => {
      if (Math.abs(x - M) >= FOOT - 2 - k) stone(x, HIP - FOOT + 2 + k, z, Math.abs(x - M) % 2 === 1 ? FOLD : ROBE);
    });
  }

  // The robe: a long one from the hem (over the knees and the arch, as wide as the legs' outer sides) in to the
  // waist, in pleats (its tones by turns column by column), a belt, then the chest out to the shoulders.
  const robe = (y: number): number => (y <= WAIST ? FOOT + 2 - Math.floor(((y - HIP) * 4) / (WAIST - HIP)) : FOOT - 2);
  for (let y = HIP; y < SHOULDER; y++) {
    const w = robe(y);
    each(M - w, Z - 2, M + w, Z + 2, (x, z) => {
      // A sash of the cloak over the left shoulder, across the chest's front.
      const sash = y > WAIST && z === Z - 2 && Math.abs(x - M - 2 * (SHOULDER - y) + 7) <= 1;
      stone(x, y, z, y === WAIST ? BAND : sash ? CLOAK : y < WAIST && Math.abs(x - M) % 2 === 1 ? FOLD : ROBE);
    });
  }
  // The shoulders, a brooch at the sash's top.
  box(M - FOOT + 1, SHOULDER, Z - 2, M + FOOT - 1, SHOULDER, Z + 2, ROBE);
  box(M - FOOT, SHOULDER + 1, Z - 2, M + FOOT, SHOULDER + 2, Z + 2, ROBE);
  attempt(() => b.block('marble', M - 6, SHOULDER + 1, Z - 3, { color: BAND }));
  // The cloak: down its back from the shoulders to the hem and round its sides, as wide as the robe, over the
  // shoulders' tops; the arm at its side (the west) hangs in front of it, the hand at the belt.
  for (let y = HIP + 1; y <= SHOULDER + 2; y++) {
    const w = y < SHOULDER ? robe(y) : y === SHOULDER ? FOOT - 1 : FOOT;
    each(M - w, Z + 3, M + w, Z + 3, (x, z) => void stone(x, y, z, CLOAK));
    if (y < SHOULDER) for (const s of [-1, 1]) each(M + s * (w + 1), Z, M + s * (w + 1), Z + 2, (x, z) => void stone(x, y, z, CLOAK));
  }
  for (let y = WAIST; y < SHOULDER; y++) box(M - FOOT + 1, y, Z - 2, M - FOOT + 1, y, Z - 1, SKIN);

  // The raised arm (the east): up and out a square a level from the shoulder, then the forearm straight up, the
  // hand round the torch, and the lighthouse in it, its light the top of the giant.
  const UP = SHOULDER + 3;
  for (let y = UP; y < UP + 5; y++) {
    const s = M + FOOT - 1 + (y - UP);
    box(s, y, Z - 1, s + 2, y, Z + 1, SKIN);
  }
  const ax = M + FOOT - 1 + 4 + 1;
  box(ax - 1, UP + 5, Z - 1, ax + 1, UP + 6, Z + 1, SKIN);
  box(ax - 2, UP + 7, Z - 1, ax + 2, UP + 7, Z + 1, SKIN);
  box(ax - 2, UP + 8, Z - 2, ax + 2, UP + 8, Z + 2, BAND);
  for (let y = UP + 9; y <= UP + 11; y++) b.block('lighthouse', ax, y, Z);
  const light = { x: ax, y: UP + 11, z: Z };
  // The torch's rim: a ring of stone flames round the lighthouse's foot.
  for (const [dx, dz] of [[-2, -2], [2, -2], [-2, 2], [2, 2]] as const) attempt(() => b.block('pillar', ax + dx, UP + 9, Z + dz));

  // The neck and the head, its face to the sea: the brow over two hollow eyes, the nose stood out, the mouth a
  // line of the band's tone, the hair and a laurel crown of rays over it.
  box(M - 2, UP, Z - 2, M + 2, UP + 1, Z + 2, SKIN);
  const HEAD = UP + 2;
  box(M - 3, HEAD, Z - 2, M + 3, HEAD, Z + 2, SKIN);
  for (let y = HEAD + 1; y <= HEAD + 6; y++) {
    each(M - 3, Z - 3, M + 3, Z + 2, (x, z) => {
      const face = z === Z - 3;
      if (face && y === HEAD + 3 && (x === M - 2 || x === M - 1 || x === M + 1 || x === M + 2)) return;
      const hair = y >= HEAD + 5 || z >= Z + 1 || (Math.abs(x - M) === 3 && y >= HEAD + 3);
      stone(x, y, z, face && y === HEAD + 1 && Math.abs(x - M) <= 1 ? BAND : hair ? HAIR : SKIN);
    });
  }
  attempt(() => b.block('marble', M, HEAD + 2, Z - 4, { color: SKIN }));
  box(M - 3, HEAD + 7, Z - 3, M + 3, HEAD + 7, Z + 2, CROWN);
  for (const [x, z] of [[M - 3, Z - 3], [M, Z - 3], [M + 3, Z - 3], [M - 3, Z], [M + 3, Z], [M - 3, Z + 2], [M, Z + 2], [M + 3, Z + 2]] as const) {
    attempt(() => b.block('pillar', x, HEAD + 8, z));
  }

  // The harbour town on the basin's inner shore, the doors to the water, and landing stages out into it.
  const colors = [2, 4, 0, 3, 6, 1, 5, 7];
  let n = 0;
  for (let a = 0; a < 64; a++) {
    const t = (a / 64) * Math.PI * 2;
    const x = Math.round(M + Math.cos(t) * (BASIN + 2.5)), z = Math.round(BZ + Math.sin(t) * (BASIN + 2.5));
    const h = b.ground(x, z);
    if (h === 0 || Math.abs(x - M) <= CHANNEL + 2 || b.world.blocks.has(b.cell(x, h, z))) continue;
    if (a % 3 === 2) {
      attempt(() => b.block('tree', x, h, z));
      continue;
    }
    const floors = 1 + (roll() < 0.45 ? 1 : 0) + (roll() < 0.2 ? 1 : 0);
    const color = colors[n++ % colors.length]!;
    for (let f = 0; f < floors; f++) styledAt(b, x, h + f, z, 0, color);
  }
  for (const t of [0.55, 1.25, 1.9, 2.6]) {
    for (const side of [-1, 1]) {
      const a = Math.PI / 2 + side * t;
      for (let r = BASIN + 0.5; r > BASIN - 4; r -= 1) {
        const x = Math.round(M + Math.cos(a) * r), z = Math.round(BZ + Math.sin(a) * r);
        if (b.ground(x, z) === 0) attempt(() => b.block('dock', x, 0, z));
      }
    }
  }
  each(1, 1, ACROSS - 2, ACROSS - 2, (x, z) => {
    const h = b.ground(x, z);
    if (h === 0 || h >= 3 || b.world.blocks.has(b.cell(x, h, z))) return;
    if (roll() < 0.16) attempt(() => b.block('tree', x, h, z));
  });
  guns(b);
  return handOver(b, ACROSS, light);
}

/**
 * (Slice 02) Its guns of blocks: a stone tower GUN_TOWER storeys high with a cannon on its top, on the ring at each
 * of GUNS (degrees round the basin's middle, −90 the mouth), as far out on the ring as free ground allows. Built
 * last, on ground nothing else took, so the rest of the harbour is as it was. They are its guard
 * (src/life/lights/fighting/wonder-guns): they fire on her ships in reach, a tower blasted to rubble loses its gun,
 * and while one stands the light in the giant's hand cannot be lit.
 */
const GUNS = [-128, -52, -8, -172] as const, GUN_TOWER = 4;
function guns(b: ReturnType<typeof builder>): void {
  for (const deg of GUNS) {
    const t = (deg * Math.PI) / 180;
    for (let r = RING - 1; r >= BASIN + 1.5; r -= 0.5) {
      const x = Math.round(M + Math.cos(t) * r), z = Math.round(BZ + Math.sin(t) * r);
      const h = b.ground(x, z);
      if (h === 0 || Math.abs(x - M) <= CHANNEL + 1 || b.world.blocks.has(b.cell(x, h, z))) continue;
      let up = 0;
      while (up < GUN_TOWER && attempt(() => b.block('tower', x, h + up, z, { color: PLINTH }))) up++;
      if (up === GUN_TOWER) attempt(() => b.block('cannon', x, h + up, z));
      break;
    }
  }
}

/** The giant's parts a test can check: where the channel runs. */
export function channelOf(): { x0: number; x1: number; z0: number; z1: number } {
  return { x0: M - CHANNEL, x1: M + CHANNEL, z0: 0, z1: BZ - BASIN };
}
