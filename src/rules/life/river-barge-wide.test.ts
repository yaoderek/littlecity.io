// (Fighting 26b) The river barge on the Empire's wide map: a sea search keeps only the box it was made in, and the
// rule and the barge read it by the map's columns, so a dock on a river had no barge to its mouth.
import { afterEach, expect, test } from 'vitest';
import { setMapSize, withScanBox } from '@/core/grid';
import { resolveShape } from '@/resolve/index';
import { buildScenario, scenario } from '@/scenario';
import { riverRun } from './L41.river-barge.rule';

afterEach(() => setMapSize(48));

/** A river three wide from a lake of sea in the south up through the land, one dock at its head, `at` columns from the corner. */
function runAt(size: number, at: number) {
  setMapSize(size);
  const s = scenario({
    name: `barge-wide-${size}`,
    seed: 41,
    about: 'test',
    terrain(t) {
      t.flat(1);
      t.water(at + 4, at + 36, at + 43, at + 43);
      t.water(at + 21, at + 4, at + 23, at + 35);
    },
    build(b) {
      for (let z = 9; z <= 10; z++) b.block('dock', at + 21, 0, at + z);
    },
  });
  const built = buildScenario(s);
  return withScanBox(at, at, at + 48, at + 48, () => riverRun(resolveShape(built.world, built.terrain).facts));
}

test('one river dock on a wide map has its run down the river to its mouth', () => {
  const run = runAt(160, 90);
  expect(run).not.toBeNull();
  // From beside the dock (row 9 or 10) to the river's end (row 35).
  expect(run!.a[1] - 90).toBeLessThan(12);
  expect(run!.b[1] - 90).toBeGreaterThan(32);
  expect(run!.length).toBeGreaterThan(20);
});
