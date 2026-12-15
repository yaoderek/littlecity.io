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
/** Its hips (the top of the legs), the arch at the crotch. */
const HIP = 30;
/** The stone's tones (palette ramp `stone`). */
const BODY = 0, SKIRT = 6, ARM = 1, PLINTH = 4, CROWN = 7;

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

  // The legs: three square, leaning in a square every three levels from the feet to the hips.
  const legX = (y: number): number => FOOT - Math.min(7, Math.floor(((y - LEG0) * 7) / (HIP - LEG0)));
  for (let y = LEG0; y <= HIP; y++) {
    for (const s of [-1, 1]) {
      const cx = M + s * legX(y);
      // A knee: a band of the skirt's tone half way up.
      box(cx - 1, y, Z - 1, cx + 1, y, Z + 1, y === LEG0 + 9 ? SKIRT : BODY);
    }
  }
  // The crotch: an arch over the gap between the legs at the hips.
  const inner = M - legX(HIP) + 2;
  for (let x = inner; x <= 2 * M - inner; x++) attempt(() => b.block('arch', x, HIP, Z));
  for (let x = inner; x <= 2 * M - inner; x++) for (const z of [Z - 1, Z + 1]) attempt(() => b.block('arch', x, HIP, z));

  // The skirt (over the hips), then the waist, the chest and the shoulders, each a square wider than under it.
  box(M - 5, HIP + 1, Z - 1, M + 5, HIP + 4, Z + 1, SKIRT);
  box(M - 5, HIP + 2, Z - 2, M + 5, HIP + 4, Z + 2, SKIRT);
  // A belt between the skirt and the waist; the chest, stood out a square at the front.
  box(M - 6, HIP + 5, Z - 2, M + 6, HIP + 5, Z + 2, SKIRT);
  box(M - 6, HIP + 6, Z - 2, M + 6, HIP + 7, Z + 2, BODY);
  box(M - 7, HIP + 8, Z - 2, M + 7, HIP + 14, Z + 2, BODY);
  box(M - 5, HIP + 9, Z - 3, M - 1, HIP + 12, Z - 3, BODY);
  box(M + 1, HIP + 9, Z - 3, M + 5, HIP + 12, Z - 3, BODY);
  const SHOULDER = HIP + 13;
  box(M - 8, SHOULDER, Z - 2, M + 8, SHOULDER + 2, Z + 2, BODY);
  box(M - 9, SHOULDER + 1, Z - 2, M + 9, SHOULDER + 2, Z + 2, BODY);

  // The arm at its side (the west): hanging from the shoulder down the chest, its underside stepped up and
  // out so every square of it hangs beside one held up.
  for (let k = 0; k < 3; k++) {
    const x = M - 8 - k;
    box(x, HIP + 9 + k, Z - 1, x, SHOULDER, Z + 1, ARM);
  }

  // The raised arm (the east): up and out a square a level from the shoulder to the elbow, then straight up,
  // the hand at the top holding the light.
  const ELBOW = SHOULDER + 8;
  for (let y = SHOULDER + 3; y <= ELBOW; y++) {
    const s = M + 8 + (y - SHOULDER - 3);
    box(s, y, Z - 1, s + 2, y, Z + 1, ARM);
  }
  const ax = M + 8 + (ELBOW - SHOULDER - 3) + 1;
  box(ax - 1, ELBOW + 1, Z - 1, ax + 1, ELBOW + 5, Z + 1, ARM);
  box(ax - 2, ELBOW + 6, Z - 1, ax + 2, ELBOW + 6, Z + 1, BODY);
  box(ax - 2, ELBOW + 7, Z - 2, ax + 2, ELBOW + 7, Z + 2, BODY);
  for (let y = ELBOW + 8; y < ELBOW + 12; y++) b.block('lighthouse', ax, y, Z);
  const light = { x: ax, y: ELBOW + 11, z: Z };
  // The torch's rim: a ring of stone flames round the lighthouse's foot.
  for (const [dx, dz] of [[-2, -2], [2, -2], [-2, 2], [2, 2]] as const) attempt(() => b.block('pillar', ax + dx, ELBOW + 8, Z + dz));

  // The neck and the head, its face to the sea: eyes two hollows, a nose, a crown of spikes.
  const NECK = SHOULDER + 3;
  box(M - 2, NECK, Z - 1, M + 2, NECK + 1, Z + 1, BODY);
  const HEAD = NECK + 2;
  box(M - 2, HEAD, Z - 2, M + 2, HEAD, Z + 2, BODY);
  box(M - 3, HEAD + 1, Z - 2, M + 3, HEAD + 1, Z + 2, BODY);
  for (let y = HEAD + 2; y <= HEAD + 6; y++) {
    each(M - 3, Z - 3, M + 3, Z + 2, (x, z) => {
      if (!(z === Z - 3 && y === HEAD + 4 && Math.abs(x - M) === 2)) stone(x, y, z, BODY);
    });
  }
  attempt(() => b.block('marble', M, HEAD + 3, Z - 4, { color: BODY }));
  box(M - 3, HEAD + 7, Z - 3, M + 3, HEAD + 7, Z + 2, CROWN);
  for (const [x, z] of [[M - 3, Z - 3], [M, Z - 3], [M + 3, Z - 3], [M - 3, Z], [M + 3, Z], [M - 3, Z + 2], [M, Z + 2], [M + 3, Z + 2]] as const) {
    for (let y = HEAD + 8; y < HEAD + 10; y++) attempt(() => b.block('pillar', x, y, z));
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
