// L32 · Stranded. A home with no route to any floor keeps its people within
// two cells of the door: one sits on the step, the others tend pots.
// Since the walkers fix (253c3f03, Derek: nobody passes through the ground) a face of two to
// NAV.ladderMax levels is climbed on a ladder, so this mesa has a way down and nobody here is
// stranded. The stranded home itself, on a mesa too high for a ladder, is the unit test
// src/rules/life/L32.stranded.test.ts. The terrain stays as it was: it is in the Free build's digest.

import { scenario } from '@/scenario';

export default scenario({
  name: 'L32.stranded',
  seed: 46,
  about: 'A house on a mesa a ladder climbs, and one with a street: neither is stranded.',
  terrain(t) {
    t.flat(1);
    t.rect(20, 10, 25, 15, 3);
  },
  build(b) {
    b.house(22, 12, { floors: 2, w: 2, color: 5 }); // on the mesa
    b.path(8, 18, 16, 18);
    b.house(10, 19, { floors: 2, w: 2, color: 2 });
  },
  cameras: [
    { name: 'mesa', yaw: 45, pitch: 32, zoom: 4.2, target: [22, 3, 13] },
    { name: 'both', yaw: 45, pitch: 34, zoom: 2.4, target: [17, 1, 15] },
  ],
  expect(_plan, dressing, check) {
    const nav = dressing.nav;
    const mesa = check.structure(22, 3, 12).id;
    check.ok(nav.links.some((l) => l.via === 'ladder'), 'a ladder down the mesa');
    check.equal(check.sockets({ type: 'haunt-stoop' }).length, 0, 'stranded homes');
    const door = nav.doors[nav.doorsOf.get(mesa)!.find((i) => nav.doors[i]!.node >= 0)!]!;
    check.ok(nav.partFloors[nav.part[door.node]!]! > 0, 'the mesa reaches the street');
  },
});
