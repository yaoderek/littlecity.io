// The unit tests dealt out evenly (Platform 34). Vitest's own sharding deals by a hash of the file's name, and the slow files
// fell together: one quarter took twice another. Here the slow ones are dealt first, each to the part with least to do, and
// within a part they start first. A file not named counts as one second. The seconds were measured on GitHub on 2026-12-24;
// they need not be exact, and a file that is gone does no harm.
import { relative } from 'node:path';
import { BaseSequencer, type TestSpecification } from 'vitest/node';

const SECONDS: Readonly<Record<string, number>> = {
  'src/empire/lights/home/works.test.ts': 44,
  'src/app/debug-save.test.ts': 41,
  'src/app/lights.test.ts': 32,
  'src/life/lights/raid/defence.test.ts': 24,
  'src/world/big/save-before-ridges.test.ts': 21,
  'src/life/lights/ships/scenes/one-shipyard.test.ts': 20,
  'src/world/big/save-before-09.test.ts': 19,
  'src/life/lights/opening/before.test.ts': 18,
  'src/empire/voyage/voyage.test.ts': 17,
  'src/app/ready/battle.test.ts': 16,
  'src/app/ready/pieces5.test.ts': 16,
  'src/empire/voyage/hulls.test.ts': 15,
  'src/resolve/ruins.test.ts': 15,
  'src/world/big/near-keep.test.ts': 15,
  'src/world/big/towns.test.ts': 15,
  'src/resolve/incremental.test.ts': 14,
  'src/app/town-worker.test.ts': 13,
  'src/empire/lights/home/joined.test.ts': 13,
  'src/resolve/districts-delta.test.ts': 13,
  'src/world/big/save.test.ts': 13,
  'src/life/lights/sea/treasure/treasure.test.ts': 12,
  'src/world/land.property.test.ts': 12,
  'src/world/big/save-before-colossus.test.ts': 11,
  'src/empire/lights/home/economy.test.ts': 10,
  'src/life/lights/fighting/serpent/serpent.test.ts': 10,
  'src/life/lights/lighthouses/fallen-tower/fallen-tower.test.ts': 10,
  'src/life/people/crowd.test.ts': 10,
  'src/render/card-pool.test.ts': 10,
  'src/world/big/geography/reach.test.ts': 10,
  'src/empire/voyage/sail-in.test.ts': 9,
  'src/gen/floor/path-cache.test.ts': 9,
  'src/life/lights/home/block-kinds/block-kinds.test.ts': 9,
  'src/life/lights/opening/sound.test.ts': 9,
  'src/life/lights/sea/berth/seeds-01-10.test.ts': 9,
  'src/life/raid/raid.test.ts': 9,
  'src/terrain/terrain2.test.ts': 9,
  'src/world/big/lighthouses.test.ts': 9,
  'src/empire/voyage/solid-same.test.ts': 8,
  'src/life/lights/home/first-shape/first-shape.test.ts': 8,
  'src/life/lights/home/scenes/landing.sweep.test.ts': 8,
  'src/render/tiles/image-tiles.test.ts': 8,
  'src/terrain/land-near.test.ts': 8,
  'src/world/big/save-before-cathedral.test.ts': 8,
  'src/life/lights/fighting/mate/fights-go-on.test.ts': 7,
  'src/life/lights/home/bread/bread.test.ts': 7,
  'src/life/lights/sea/berth/old-save.test.ts': 7,
  'src/life/raid/many.test.ts': 7,
  'src/life/under-fire.test.ts': 7,
  'src/resolve/districts.test.ts': 7,
  'src/townmaker/terrain2.test.ts': 7,
  'src/world/big/save-put-aside.test.ts': 7,
  'tests/terrain2-town.test.ts': 7,
  'src/core/map-size.test.ts': 6,
  'src/gen/terrain/terrain-rivers.test.ts': 6,
  'src/life/lights/sea/acts/gun.test.ts': 6,
  'src/world/big/no-throw/001-010.test.ts': 6,
  'src/world/standing.test.ts': 6,
  'src/guide/guide.test.ts': 5,
  'src/life/lights/fighting/towers/towers.test.ts': 5,
  'src/life/lights/ruins/ruins.test.ts': 5,
  'src/life/lights/sea/hostile/rough-sea/rough-sea.test.ts': 5,
  'src/life/lights/sea/hostile/whirlpool/whirlpool.test.ts': 5,
  'src/render/plan-delta.test.ts': 5,
  'src/resolve/districts-far.test.ts': 5,
  'src/rules/life/sea-graph.test.ts': 5,
  'src/townmaker/kinds.test.ts': 5,
  'src/townmaker/marble.test.ts': 5,
  'src/world/big/empire-world.test.ts': 5,
  'src/empire/lights/sim.test.ts': 4,
  'src/empire/voyage/founder.test.ts': 4,
  'src/gen/layout-again.test.ts': 4,
  'src/gen/terrain/sheets.test.ts': 4,
  'src/guide/steps.test.ts': 4,
  'src/life/lights/fighting/fleet/old-fight.test.ts': 4,
  'src/resolve/walks.test.ts': 4,
  'src/ui/growth.test.ts': 4,
  'src/core/grid.test.ts': 3,
  'src/empire/voyage/steam-off.test.ts': 3,
  'src/gen/terrain/terrain.test.ts': 3,
  'src/life/lights/fighting/duel/duel.test.ts': 3,
  'src/life/lights/fighting/kraken/kraken.test.ts': 3,
  'src/life/lights/sea/race/long.test.ts': 3,
  'src/life/lights/sea/raid-traffic.test.ts': 3,
  'src/render/tiles/tile-build.test.ts': 3,
  'src/resolve/district-work.test.ts': 3,
  'src/resolve/districts-lazy.test.ts': 3,
  'src/rules/life/passing-sails.test.ts': 3,
  'src/rules/life/sea-field.test.ts': 3,
  'src/rules/life/sea-lanes-kept.test.ts': 3,
  'src/rules/life/sea-lanes-lazy.test.ts': 3,
  'src/rules/life/waterway-search.test.ts': 3,
  'src/terrain/kinds.test.ts': 3,
  'src/terrain/terrain.test.ts': 3,
  'src/world/big/geography/geography.test.ts': 3,
  'src/world/over.test.ts': 3,
};

export class Even extends BaseSequencer {
  private seconds(f: TestSpecification): number {
    return SECONDS[this.name(f)] ?? 1;
  }

  private name(f: TestSpecification): string {
    return relative(this.ctx.config.root, f.moduleId);
  }

  private slowFirst(files: TestSpecification[]): TestSpecification[] {
    return [...files].sort((a, b) => this.seconds(b) - this.seconds(a) || (this.name(a) < this.name(b) ? -1 : 1));
  }

  override async shard(files: TestSpecification[]): Promise<TestSpecification[]> {
    const { index, count } = this.ctx.config.shard!;
    const parts = Array.from({ length: count }, () => ({ s: 0, files: [] as TestSpecification[] }));
    for (const f of this.slowFirst(files)) {
      const least = parts.reduce((a, b) => (b.s < a.s ? b : a));
      least.s += this.seconds(f);
      least.files.push(f);
    }
    return parts[index - 1]!.files;
  }

  override async sort(files: TestSpecification[]): Promise<TestSpecification[]> {
    return this.slowFirst(files);
  }
}
