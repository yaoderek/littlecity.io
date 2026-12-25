// The lights' towers as numbers (Lighthouses 10): which tower stands for which light, where its lamp hangs, and the five
// seconds of its lighting. Drawn by ./towers.show.ts (the towers, their lamps and beams) and ./lighting.show.ts (the
// moment: the view, the power's picture). Pure.

import { CELL_H, keyX, keyY, keyZ, type CellKey } from '@/core/grid';
import type { LighthousePlace } from '@/empire/lights-api';
import type { TowerLook } from '@/parts/lights/lighthouse';
import { slotBox, SLOTS } from '@/world/big/chart';
import { easeInOut, easeOut } from '../../motion/ease';

/**
 * The tower a light stands in, by its id and place, or null: none of its own (a wonder is its own tower; a fort's light
 * is the nation's). Firstlight is red and white on its headland, Wreckers' Rock black and white on its rock, the Fallen
 * Tower stone, a town's mole short on its quay; an old save's lit light that is no goal any more is
 * an ordinary beacon, a mole's.
 */
export function towerLook(l: Pick<LighthousePlace, 'id' | 'kind'>): TowerLook | null {
  if (l.kind === 'wonder' || l.kind === 'fort' || l.id.startsWith('wonder-')) return null;
  if (l.id === 'great') return 'great';
  if (l.id === 'beacon-3') return 'stone';
  if (l.id === 'beacon-4') return 'rock';
  if (l.id === 'beacon-5' || l.kind === 'mole') return 'harbour';
  if (l.kind === 'rock') return 'rock';
  return l.id === 'beacon' ? 'stripes' : 'harbour';
}

/**
 * Where each wonder's own lantern hangs (world units), by its slot's id: the top of the highest Lighthouse block in it.
 * Read from the world's blocks, once: the world as drawn is worked out near the view only, and a wonder's beam is seen
 * from very far.
 */
export function wonderLamps(blocks: Iterable<readonly [CellKey, { kind: string }]>): Map<string, { x: number; y: number; z: number }> {
  const boxes = SLOTS.map((s) => ({ id: s.id, box: slotBox(s) }));
  const best = new Map<string, readonly [number, number, number]>();
  for (const [c, b] of blocks) {
    if (b.kind !== 'lighthouse') continue;
    const x = keyX(c), y = keyY(c), z = keyZ(c);
    const at = boxes.find(({ box: [x0, z0, x1, z1] }) => x >= x0 && z >= z0 && x < x1 && z < z1);
    if (at && y > (best.get(at.id)?.[1] ?? -1)) best.set(at.id, [x, y, z]);
  }
  return new Map([...best].map(([id, [x, y, z]]) => [id, { x: x + 0.5, y: (y + 0.55) * CELL_H, z: z + 0.5 }]));
}

/**
 * The lighting, in seconds from the key: a breath of dark, the spark, the lamp catching in a flare (its paint and its
 * windows are lit as the flare covers them, the birds go up), the beam reaching out and sweeping once right round, the
 * mist rolling back from its foot (the shell adds the light then: src/app/lights.ts RELIT_SPREAD_MS), the power's
 * picture; and the view back at `over`.
 */
export const LIGHTING = { spark: 0.3, catch: 0.75, flare: 1.15, beam: 1.05, out: 0.8, sweep: 3.6, card: 2.4, over: 5.4 } as const;

/** The lamp's glow `t` seconds into its lighting (1: burning; it flares over that as it catches), and whether the tower is drawn lit. */
export function lampAt(t: number): { glow: number; spark: number; lit: boolean } {
  if (t < LIGHTING.spark) return { glow: 0, spark: 0, lit: false };
  if (t < LIGHTING.catch) return { glow: 0, spark: easeOut((t - LIGHTING.spark) / (LIGHTING.catch - LIGHTING.spark)), lit: false };
  const up = Math.min(1, (t - LIGHTING.catch) / (LIGHTING.flare - LIGHTING.catch));
  const down = Math.min(1, Math.max(0, (t - LIGHTING.flare) / 1.4));
  return { glow: easeOut(up) * 2.6 - 1.6 * easeInOut(down), spark: 0, lit: up > 0.35 };
}

/** The beam `t` seconds into the lighting: how far out it reaches (0 to 1), and how far (radians) its sweep still runs ahead of its steady turn. */
export function beamAt(t: number): { out: number; ahead: number } {
  const out = easeOut(Math.min(1, Math.max(0, (t - LIGHTING.beam) / LIGHTING.out)));
  const k = Math.min(1, Math.max(0, (t - LIGHTING.beam) / LIGHTING.sweep));
  return { out, ahead: -(1 - easeInOut(k)) * Math.PI * 2 };
}
