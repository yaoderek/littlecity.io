// The Colossus (World 03; docs/studio/FIRST-PRINCIPLES.md, the far sea). Owner: World.
//
// A giant standing astride the mouth of a ring harbour, facing out to sea (north, toward home), one foot on each
// headland of the mouth and the channel between its legs open water thirteen columns wide, wide enough for her ship
// to sail in under it. Its east hand holds the lighthouse up at the top of the sky. Round the basin behind it the
// harbour town: houses on the inner shore, landing stages, trees.
//
// (World 18) The giant itself is sculpted, not built: it is drawn by its fight (../fighting/wonder-fights/colossus/giant.ts).
// What this recipe builds of it is its bones: blocks well inside the sculpture, along the same joints (bones.ts), which are
// what a shot meets and what stands there if the sculpture never loads. They are lifted out of the world and not drawn
// while it is (`giantCells`). They are arch pieces, and grow no pier down to the sea (`growNoPiers`).

import { CELL_H, key } from '@/core/grid';
import { growNoPiers } from '@/gen/arch/no-piers';
import { slotBox, slotOf } from '@/world/big/chart';
import type { Wonder } from '@/world/big/wonders';
import { ARM, LEG, newFrames, REST, stand, type PartName } from '../fighting/wonder-fights/colossus/bones';
import { attempt, builder, dice, each, handOver, land, onOwnMap, styledAt } from './kit';

/** Its map (the chart's slot, @/world/big/chart). */
export const ACROSS = 64;
/** The middle; the basin's middle (its z); the basin's water and the ring's outer edge (radii). */
const M = 32, BZ = 41, BASIN = 13, RING = 20;
/** The channel: open water where |x - M| ≤ CHANNEL, from the sea through the ring into the basin. */
export const CHANNEL = 6;
/** The middle of its legs and body (its z), its feet's x, the first level over its pedestals. */
const Z = 23, FOOT = 10, SOLE = 6;
/** The lowest level anything of it may be at over the channel (her masts go under). */
const OVERHEAD = 12;
/** Its lighthouse in its hand: its column, its three levels. */
const LIGHT = { x: M + 14, y0: 60, y1: 62 } as const;
/** The stone's tones (palette ramp `stone`). */
const BONE = 1, PLINTH = 4;

/** (World 06) This recipe's version: raise it when what it builds changes, and every saved Empire's sea beyond the
 * near sea is laid anew round her pieces (src/world/big/relay.ts). */
export const version = 2;

type V = [number, number, number];
let bones: readonly (readonly [number, number, number])[] | null = null;
/** The cells of its bones on its own map, from the feet up: every one inside the sculpture as it stands at rest. */
export function giantCells(): readonly (readonly [number, number, number])[] {
  if (bones) return bones;
  const f = stand(REST, newFrames());
  /** Lengths of it: a part's frame, from and to along its own axis (x, y, z), a radius at each end, how much flatter front to back. */
  const lengths: [PartName, V, V, number, number, number][] = [
    ['shin-west', [0, 0, 0], [0, -LEG.shin, 0], 1.3, 0.9, 1], ['shin-east', [0, 0, 0], [0, -LEG.shin, 0], 1.3, 0.9, 1],
    ['thigh-west', [0, 0, 0], [0, -LEG.thigh, 0], 1.7, 1.2, 1], ['thigh-east', [0, 0, 0], [0, -LEG.thigh, 0], 1.7, 1.2, 1],
    ['pelvis', [-2.4, -0.6, 0], [2.4, -0.6, 0], 1.9, 1.9, 1], ['chest', [0, 0, 0], [0, 8.4, 0], 2.7, 3.3, 0.6],
    ['chest', [-3.2, 8, 0], [3.2, 8, 0], 1.4, 1.4, 1], ['chest', [0, 8, 0], [0, 12, 0], 1, 1, 1], ['head', [0, 1.6, 0], [0, 4, 0], 1.6, 1.6, 1],
    ['upper-east', [0, 0, 0], [0, -ARM.upper, 0], 1, 0.9, 1], ['fore-east', [0, 0, 0], [0, -ARM.fore, 0], 0.9, 0.75, 1],
    ['hand-east', [0, -0.6, 0], [0, 0.9, 0], 0.9, 0.9, 1],
  ];
  const out = new Map<string, readonly [number, number, number]>();
  for (const [part, a, b, ra, rb, flat] of lengths) {
    const m = f[part], at = (p: V): V => [0, 1, 2].map((i) => m[i]! * p[0] + m[4 + i]! * p[1] + m[8 + i]! * p[2] + m[12 + i]!) as V;
    const p = at(a), q = at(b), steps = Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]) * 3) || 1;
    for (let i = 0; i <= steps; i++) {
      const u = i / steps, r = ra + (rb - ra) * u, [x, y, z] = [0, 1, 2].map((d) => p[d]! + (q[d]! - p[d]!) * u) as V, n = Math.ceil(r) + 1;
      // (A cell's middle on its own map: x - M east of the giant's middle.)
      const cx = Math.round(x) + M, cz = Math.round(z) + Z, cy = Math.floor(y / CELL_H);
      for (let dy = -n - 1; dy <= n + 1; dy++) for (let dz = -n; dz <= n; dz++) for (let dx = -n; dx <= n; dx++) {
        const X = cx + dx, Y = cy + dy, W = cz + dz;
        const ex = X - M - x, ey = (Y + 0.5) * CELL_H - y, ez = (W - Z - z) / flat;
        const heart = dx === 0 && dy === 0 && dz === 0;
        if (!heart && ex * ex + ey * ey + ez * ez > r * r) continue;
        if (Y < SOLE || Y >= LIGHT.y0 || (Y < OVERHEAD && Math.abs(X - M) <= CHANNEL)) continue;
        out.set(`${X},${Y},${W}`, [X, Y, W]);
      }
    }
  }
  // Its hand is under its light whatever the rounding.
  for (const y of [LIGHT.y0 - 2, LIGHT.y0 - 1]) out.set(`${LIGHT.x},${y},${Z}`, [LIGHT.x, y, Z]);
  return (bones = [...out.values()].sort((a, b) => a[1] - b[1] || a[2] - b[2] || a[0] - b[0]));
}

// (Fighting 60) What it carries stands on it, never on posts.
growNoPiers(() => {
  const [x0, z0] = slotBox(slotOf('colossus')!);
  return giantCells().map(([x, y, z]) => key(x0 + x, y, z0 + z));
});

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

  // The pedestals, on the headlands either side of the mouth.
  for (const s of [-1, 1]) {
    const fx = M + s * FOOT;
    each(fx - 3, Z - 4, fx + 3, Z + 3, (x, z) => {
      for (let y = b.ground(x, z); y < SOLE; y++) stone(x, y, z, PLINTH);
    });
  }
  // Its bones, and its lighthouse in its hand.
  for (const [x, y, z] of giantCells()) {
    // (All arches: a wall would grow banners, a terrace carts and pots, and they would stand out through its skin.)
    attempt(() => b.block('arch', x, y, z, { color: BONE }));
  }
  for (let y = LIGHT.y0; y <= LIGHT.y1; y++) b.block('lighthouse', LIGHT.x, y, Z);
  const light = { x: LIGHT.x, y: LIGHT.y1, z: Z };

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
