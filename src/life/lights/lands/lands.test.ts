// (World 10) The lands' scenes open as the shell opens them, her ship at the helm in open water where each says: high
// ground near in the Highlands, the Grey Court and the Stacks, warm shallows round her on the Banks. (World 10b) A
// snowy range: high ground near; a river valley: a river's water near.
import '@/life/lights/towns/grow';
import { describe, expect, test } from 'vitest';
import { readyBoot } from '@/app/lights-ready';
import { MAT_RIVER } from '@/terrain/terrain2';

const NOW = 1_800_000_000_000;

describe('the lands’ scenes', () => {
  test.each([
    ['highlands', 768, 138, 'high'],
    ['grey-court', 812, 660, 'high'],
    ['stacks', 640, 870, 'high'],
    ['warm-banks', 178, 700, 'shallow'],
    ['snowy-range', 818, 596, 'high'],
    ['ridges', 690, 112, 'high'],
    ['rock-houses', 690, 112, 'high'],
    ['river-valley', 826, 632, 'river'],
  ] as const)('%s: her ship in open water at the helm, what it shows round her', (id, x, z, what) => {
    const boot = readyBoot(new URLSearchParams(`empire=new&ready=${id}&seed=7`), NOW, []);
    const v = boot.state.voyage as { x: number; z: number; heading: number } | undefined;
    expect(v, id).toBeTruthy();
    expect(Math.hypot(v!.x - x, v!.z - z), id).toBeLessThanOrEqual(31);
    const { height, shelf, material } = boot.terrain;
    const size = Math.round(Math.sqrt(height.length));
    expect(height[Math.floor(v!.x) + Math.floor(v!.z) * size], id).toBe(0);
    let top = 0, shoal = 0, sea = 0, river = 0;
    for (let dz = -70; dz <= 70; dz++) {
      for (let dx = -70; dx <= 70; dx++) {
        const k = Math.floor(v!.x) + dx + (Math.floor(v!.z) + dz) * size;
        top = Math.max(top, height[k] ?? 0);
        if (!height[k]) {
          sea++;
          if (material[k] === MAT_RIVER) river++;
          if ((shelf?.[k] ?? 0) > 180) shoal++;
        }
      }
    }
    if (what === 'high') expect(top, id).toBeGreaterThanOrEqual(11);
    else if (what === 'river') expect(river, id).toBeGreaterThan(40);
    else expect(shoal / sea, id).toBeGreaterThan(0.3);
  }, 240_000);
});
