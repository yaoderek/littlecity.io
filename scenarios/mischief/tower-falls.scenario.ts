// Mischief (Look 06): a town of towers to blow up with Free's own tools (the Bomb, the Big One, Lightning, the
// saucer): `?scenario=empire.tower-falls&mischief`. Every kind of tall thing, apart from each other, all standing:
// the front row by their own bases, short to tall and round to square, then a lighthouse, a mill, a castle, tall
// and low houses, and a tower standing in the sea.
//
// (Its name starts with `empire.` so that Free's digest, which leaves those out, stays the number it was.)

import { scenario } from '@/scenario';

export default scenario({
  name: 'empire.tower-falls',
  seed: 77,
  about: 'Towers to blow up in the Free game: round and square, short and tall, a lighthouse, a mill, a castle, houses, a tower in the sea.',
  terrain(t) {
    t.rect(1, 1, 42, 34, 1);
  },
  build(b) {
    b.tower(5, 25, { floors: 2, color: 0 });
    b.tower(10, 25, { floors: 4, color: 3 });
    b.tower(15, 25, { floors: 10, color: 1 });
    b.plaza(19, 24, 21, 26).tower(20, 27, { floors: 5, color: 6 });
    b.house(25, 25, { w: 2, color: 5 }).tower(27, 25, { floors: 5, color: 0 });
    b.stack('lighthouse', 32, 25, { floors: 6 });
    b.stack('windmill', 37, 25, { floors: 3 });
    // The castle: a keep with a turret at each corner and a wall between two of them.
    b.stack('marble', 6, 12, { floors: 4, w: 3, d: 3 });
    for (const [x, z] of [[5, 11], [9, 11], [5, 15], [9, 15]] as const) b.tower(x, z, { floors: 6, color: 1 });
    b.house(15, 12, { floors: 2, color: 2 });
    b.house(20, 12, { floors: 4, w: 2, d: 2, color: 4 });
    b.house(26, 11, { floors: 12, w: 3, d: 3, color: 3 });
    b.stack('pillar', 33, 13, { floors: 4 });
    b.tower(45, 20, { floors: 6, color: 4 });
  },
  cameras: [
    { name: 'row', yaw: 20, pitch: 26, zoom: 2, target: [20, 3, 25] },
    { name: 'back', yaw: 20, pitch: 28, zoom: 2, target: [20, 3, 13] },
  ],
});
