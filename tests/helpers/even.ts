// The unit tests dealt out evenly (Platform 34). Vitest's own sharding deals by a hash of the file's name, and the slow files
// fell together: one quarter took twice another. Here the slow ones are dealt first, each to the part with least to do, and
// within a part they start first. A file not named counts as one second. The seconds were measured on GitHub on 2026-12-24;
// they need not be exact, and a file that is gone does no harm.
import { relative } from 'node:path';
import { BaseSequencer, type TestSpecification } from 'vitest/node';

const SECONDS: Readonly<Record<string, number>> = {
  'src/app/lights.test.ts': 56,
  'src/empire/lights/home/works.test.ts': 54,
  'src/app/debug-save.test.ts': 48,
  'src/life/lights/ships/scenes/one-shipyard.test.ts': 39,
  'src/life/lights/opening/before.test.ts': 30,
  'src/world/big/save-before-09.test.ts': 26,
  'src/life/people/crowd.test.ts': 22,
  'src/resolve/incremental.test.ts': 21,
  'src/world/big/save-before-ridges.test.ts': 21,
  'src/terrain/terrain2.test.ts': 20,
  'src/app/ready/pieces5.test.ts': 19,
  'src/core/map-size.test.ts': 18,
  'src/world/big/geography/reach.test.ts': 18,
  'src/empire/lights/home/economy.test.ts': 16,
  'src/life/lights/home/block-kinds/block-kinds.test.ts': 16,
  'src/life/lights/raid/defence.test.ts': 16,
  'src/world/big/save-before-colossus.test.ts': 16,
  'src/world/big/save.test.ts': 15,
  'src/app/town-worker.test.ts': 14,
  'src/gen/terrain/terrain-rivers.test.ts': 14,
  'src/life/lights/sea/berth/old-save.test.ts': 14,
  'src/life/lights/sea/berth/seeds-01-10.test.ts': 14,
  'src/life/raid/raid.test.ts': 14,
  'src/world/big/save-put-aside.test.ts': 14,
  'src/world/big/towns.test.ts': 14,
  'src/empire/voyage/sail-in.test.ts': 13,
  'src/life/lights/sea/treasure/treasure.test.ts': 13,
  'src/world/big/no-throw/001-010.test.ts': 13,
  'src/life/lights/sea/hostile/whirlpool/whirlpool.test.ts': 12,
  'src/terrain/land-near.test.ts': 12,
  'src/world/big/lighthouses.test.ts': 12,
  'src/world/big/near-keep.test.ts': 12,
  'src/empire/voyage/voyage.test.ts': 11,
  'src/life/lights/fighting/serpent/serpent.test.ts': 11,
  'src/life/lights/home/bread/bread.test.ts': 11,
  'src/resolve/districts.test.ts': 11,
  'src/townmaker/kinds.test.ts': 11,
  'src/empire/voyage/hulls.test.ts': 10,
  'src/life/lights/home/first-shape/first-shape.test.ts': 10,
  'src/life/lights/sea/acts/gun.test.ts': 10,
  'src/townmaker/terrain2.test.ts': 10,
  'src/world/big/empire-world.test.ts': 10,
  'src/world/land.property.test.ts': 10,
  'src/life/lights/fighting/towers/towers.test.ts': 9,
  'src/life/lights/opening/sound.test.ts': 9,
  'src/life/lights/ruins/ruins.test.ts': 9,
  'src/resolve/ruins.test.ts': 9,
  'tests/terrain2-town.test.ts': 9,
  'src/life/lights/fighting/mate/fights-go-on.test.ts': 8,
  'src/life/lights/home/scenes/landing.sweep.test.ts': 8,
  'src/life/raid/many.test.ts': 8,
  'src/render/tiles/tile-build.test.ts': 8,
  'src/resolve/walks.test.ts': 8,
  'src/world/standing.test.ts': 8,
  'src/guide/guide.test.ts': 7,
  'src/life/lights/fighting/duel/duel.test.ts': 7,
  'src/life/lights/sea/hostile/rough-sea/rough-sea.test.ts': 7,
  'src/life/under-fire.test.ts': 7,
  'src/render/plan-delta.test.ts': 7,
  'src/rules/life/sea-field.test.ts': 7,
  'src/townmaker/marble.test.ts': 7,
  'src/world/big/save-before-cathedral.test.ts': 7,
  'src/empire/lights/home/joined.test.ts': 6,
  'src/empire/voyage/founder.test.ts': 6,
  'src/gen/terrain/sheets.test.ts': 6,
  'src/guide/steps.test.ts': 6,
  'src/resolve/districts-far.test.ts': 6,
  'src/terrain/kinds.test.ts': 6,
  'src/resolve/districts-lazy.test.ts': 5,
  'src/rules/life/sea-graph.test.ts': 5,
  'src/ui/growth.test.ts': 5,
  'src/core/grid.test.ts': 4,
  'src/empire/lights/sim.test.ts': 4,
  'src/empire/voyage/steam-off.test.ts': 4,
  'src/life/lights/fighting/fleet/old-fight.test.ts': 4,
  'src/life/lights/sea/raid-traffic.test.ts': 4,
  'src/life/lights/ships/yard.test.ts': 4,
  'src/parts/monuments/monuments.test.ts': 4,
  'src/resolve/district-work.test.ts': 4,
  'src/rules/life/passing-sails.test.ts': 4,
  'src/rules/life/sea-lanes-kept.test.ts': 4,
  'src/rules/life/sea-lanes-lazy.test.ts': 4,
  'src/terrain/terrain.test.ts': 4,
  'src/world/big/geography/geography.test.ts': 4,
  'src/gen/floor/robust.test.ts': 3,
  'src/gen/house/house.test.ts': 3,
  'src/gen/terrain/terrain.test.ts': 3,
  'src/life/birds/joined.test.ts': 3,
  'src/life/lights/fighting/harpooners/harpooners.test.ts': 3,
  'src/life/lights/lighthouses/fallen-tower/fallen-tower.test.ts': 3,
  'src/life/lights/sea/race/long.test.ts': 3,
  'src/resolve/districts-shift.test.ts': 3,
  'src/rules/life/waterway-search.test.ts': 3,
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
