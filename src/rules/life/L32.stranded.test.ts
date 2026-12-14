// L32 · Stranded, on a mesa too high for a ladder. The scenario scenarios/rules/L32.stranded.scenario.ts
// was this check until the walkers fix (253c3f03) put ladders up faces of two to NAV.ladderMax levels:
// its mesa is climbed now. Its terrain is in the Free build's digest and stays; the stranded home is
// checked here, on a mesa one level higher than any ladder, and kept out of scenarios/ (and the digest).

import { describe, expect, test } from 'vitest';
import { checkScenario, scenario } from '@/scenario';
import { NAV } from '@/style/people';

const HIGH = 1 + NAV.ladderMax + 1;

const stranded = scenario({
  name: 'L32.stranded-high',
  seed: 46,
  about: 'A house on a mesa too high for a ladder, and one with a street: only the first is stranded.',
  terrain(t) {
    t.flat(1);
    t.rect(20, 10, 25, 15, HIGH);
  },
  build(b) {
    b.house(22, 12, { floors: 2, w: 2, color: 5 }); // on the mesa
    b.path(8, 18, 16, 18);
    b.house(10, 19, { floors: 2, w: 2, color: 2 });
  },
  cameras: [{ name: 'mesa', yaw: 45, pitch: 32, zoom: 4.2, target: [22, HIGH, 13] }],
  expect(_plan, dressing, check) {
    const nav = dressing.nav;
    const mesa = check.structure(22, HIGH, 12).id;
    const stoops = check.sockets({ type: 'haunt-stoop' });
    check.ok(stoops.length >= 2 && stoops.length <= 4, 'a step and a few pots');
    check.ok(stoops.every((s) => s.structure === mesa), 'only the mesa house is stranded');
    check.equal(stoops.filter((s) => s.name === 'step').length, 1, 'steps to sit on');
    check.ok(stoops.every((s) => nav.nodeAt.has(s.cell)), 'all on the walking graph');
    // Within two cells of the door.
    const door = nav.doors[nav.doorsOf.get(mesa)!.find((i) => nav.doors[i]!.node >= 0)!]!;
    const at = nav.nodes[door.node]!.cell;
    const far = (c: number): number => Math.abs((c & 63) - (at & 63)) + Math.abs(((c >> 6) & 63) - ((at >> 6) & 63));
    check.ok(stoops.every((s) => far(s.cell) <= 2), 'within two cells of the door');
    check.equal(nav.partFloors[nav.part[door.node]!], 0, 'floor cells reachable from the mesa');
  },
});

describe('L32 stranded', () => {
  test('a home on a mesa no ladder reaches keeps its people by the door: a step and a few pots', () => {
    expect(() => checkScenario(stranded)).not.toThrow();
  });
});
