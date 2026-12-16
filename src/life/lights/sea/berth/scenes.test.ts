// What is placed from the berth follows it (Sea order 03d), in the listed `voyage` scene as the shell opens it,
// seeds 7, 1 and 23: at the berth the sea gives her (sea/start.ts: the town's docks and the wrecks kept off;
// the scene files read the same, sea/scenes.ts `homeBerth`) she lies on water; the kit's crates find dry shore or a dock within
// their 12 columns of her (sea/start.ts `crateSpots`); and a pier of the town's stands with its land end
// touching the shore.
import { describe, expect, test } from 'vitest';
import { readyScene } from '@/app/lights-ready';
import { keyX, keyY, keyZ } from '@/core/grid';
import { hullFits } from '@/empire/voyage/sailing';
import { berthOf, solidOf } from '@/empire/voyage/voyage';
import { layBeach } from '@/life/lights/beach';
import { EMPIRE_SIZE } from '@/world/big/empire-world';

const NOW = 1_700_000_000_000;

describe('the voyage scene on the berth with sea room', () => {
  test.each([7, 1, 23])('seed %i: her berth on water, room for the crates by her, the docks touching the shore', (seed) => {
    const r = readyScene('voyage', seed, NOW, []);
    const { plan, terrain, world } = r.boot;
    const wreck = layBeach(terrain, plan.landing, seed).wreck;
    const atSea: number[] = [];
    for (const c of world.blocks.keys()) if (keyY(c) === 0) atSea.push(keyX(c) + keyZ(c) * EMPIRE_SIZE);
    const game = solidOf(EMPIRE_SIZE, terrain.height, atSea, plan.finds.filter((f) => f.kind === 'wreck'));
    const sea = berthOf(plan, game.solid, wreck);
    expect(hullFits(game.solid, sea.x, sea.z, sea.heading)).toBe(true);
    // Room for the three crates within 12 columns of her (a dock, or dry shore), as crateSpots looks.
    let spots = 0;
    for (let dz = -12; dz <= 12; dz++)
      for (let dx = -12; dx <= 12; dx++) {
        const x = Math.floor(sea.x) + dx, z = Math.floor(sea.z) + dz;
        const d = Math.hypot(x + 0.5 - sea.x, z + 0.5 - sea.z);
        if (d < 1.9 || d > 12) continue;
        if (terrain.height[x + z * EMPIRE_SIZE]! >= 1 || atSea.includes(x + z * EMPIRE_SIZE)) spots++;
      }
    expect(spots).toBeGreaterThanOrEqual(3);
    // Every dock of the home sea's touches the shore or another dock (none stands alone in the water). (Platform 20)
    // Only Docks, and only within 100 columns of the landing: the world's own blocks at the water's level (the
    // Drowned Cathedral's pillars) and the far places' piers on the 1024 chart are not this scene's.
    const docks: number[] = [];
    for (const [c, b] of world.blocks)
      if (keyY(c) === 0 && (b as { kind?: string }).kind === 'dock' && Math.hypot(keyX(c) - plan.landing.x, keyZ(c) - plan.landing.z) <= 100) docks.push(keyX(c) + keyZ(c) * EMPIRE_SIZE);
    const dock = new Set(docks);
    for (const c of docks) {
      const x = c % EMPIRE_SIZE, z = Math.floor(c / EMPIRE_SIZE);
      const by = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dx, dz]) => x + dx! + (z + dz!) * EMPIRE_SIZE);
      expect(by.some((n) => terrain.height[n]! >= 1 || dock.has(n)), `dock ${x},${z}`).toBe(true);
    }
    console.log(`voyage scene seed ${seed}: berth ${sea.x.toFixed(2)},${sea.z.toFixed(2)} heading ${sea.heading}; docks ${atSea.length}; nearest dock ${Math.min(...atSea.map((c) => Math.hypot((c % EMPIRE_SIZE) + 0.5 - sea.x, Math.floor(c / EMPIRE_SIZE) + 0.5 - sea.z))).toFixed(1)}`);
  }, 120_000);
});
