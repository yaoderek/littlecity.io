// (Look 02) The ship lineup's scenes open as the shell opens them, the row laid on open water wide enough for it.

import { beforeAll, describe, expect, it } from 'vitest';
import { readyScene } from '@/app/lights-ready';
import { loadContentRules } from '@/empire/lights/shared/content';
import { EMPIRE_SIZE } from '@/world/big/empire-world';
import lineupScene from './lineup.scene';
import foes from './lineup-foes.scene';
import luff from './lineup-luff.scene';
import helm from './lineup-helm.scene';
import helmFoes from './lineup-helm-foes.scene';
import iron from './lineup-iron.scene';
import helmIron from './lineup-helm-iron.scene';
import { lineupOf } from './lineup.show';

describe('the ship lineup', () => {
  beforeAll(async () => void (await loadContentRules()));
  it.each([
    ['lineup', lineupScene, 'hers', 'full'],
    ['lineup-foes', foes, 'others', 'full'],
    ['lineup-luff', luff, 'all', 'cycle'],
    ['lineup-helm', helm, 'hers', 'full'],
    ['lineup-helm-foes', helmFoes, 'others', 'full'],
    ['lineup-iron', iron, 'iron', 'full'],
    ['lineup-helm-iron', helmIron, 'iron', 'full'],
  ] as const)('%s: its row on open water, the camera on it', (id, scene, group, mode) => {
    expect(scene.id).toBe(id);
    const r = readyScene(scene.from, 7, 1_700_000_000_000, [], scene);
    const bag = ((r.boot.state.empire as { content: unknown }).content as Record<string, { at: { x: number; z: number; yaw: number } | null; group: string; mode: string }>).lineup!;
    expect(bag.at).toBeTruthy();
    expect([bag.group, bag.mode]).toEqual([group, mode]);
    if (id.startsWith('lineup-helm')) {
      // Her boat lies off the line's middle, her bow toward it.
      const v = r.boot.state.voyage as { x: number; z: number };
      expect(Math.abs(v.x - bag.at!.x)).toBeLessThan(1);
      expect(Math.abs(Math.abs(v.z - bag.at!.z) - 12)).toBeLessThan(1);
    } else expect(Math.hypot(r.look.x - bag.at!.x, r.look.z - bag.at!.z)).toBeLessThan(1);
    // The whole line's length is water.
    const room = lineupOf(group).reduce((s, e) => s + e.len, 0);
    const h = r.boot.terrain.height;
    for (let x = Math.floor(bag.at!.x - room / 2); x <= Math.ceil(bag.at!.x + room / 2); x++) expect(h[x + Math.floor(bag.at!.z) * EMPIRE_SIZE]).toBe(0);
  });
});
