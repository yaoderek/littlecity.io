// Empire's Cannon (design 7; pieces owner): guns where a town would put them, each turned toward the
// nearest open sea (R-C01).
//
//   on the shore       two on the grass by the beach, one on a path
//   on a tower         a gun on a round tower two storeys up
//   on a keep          a gun on a marble keep
//   on a quay          a gun on the deck of a pier
//   inland             a gun in the middle of the town, aimed at the far shore
//
// Beside them a house and a stall, for scale.

import { scenario } from '@/scenario';

export default scenario({
  name: 'empire.cannon',
  seed: 71,
  about: 'Cannons on the shore, a tower, a keep, a quay and inland; each points at the nearest open sea.',
  terrain(t) {
    t.flat(1);
    t.water(4, 30, 43, 43); // the sea to the south
    t.water(4, 4, 8, 29); // and to the west
  },
  build(b) {
    b.put('cannon', 16, 29).put('cannon', 19, 29);
    b.path(20, 28, 24, 28).put('cannon', 22, 28);
    b.tower(26, 26, { floors: 2 });
    b.block('cannon', 26, 3, 26);
    b.fill('marble', 30, 25, 31, 26, { floors: 2 });
    b.block('cannon', 30, 3, 26);
    for (let z = 30; z <= 33; z++) b.block('dock', 13, 0, z);
    b.block('cannon', 13, 1, 33);
    b.put('cannon', 10, 18); // near the west sea
    b.put('cannon', 24, 18); // inland
    b.house(17, 22, { floors: 2, color: 2 });
    b.put('stall', 20, 25);
    b.put('tree', 21, 22).put('tree', 14, 24);
  },
  cameras: [
    { name: 'default', yaw: 45, pitch: 35, zoom: 1.6, target: [24, 1, 24] },
    { name: 'town', yaw: 45, pitch: 35, zoom: 3.4, target: [21, 1, 26] },
    { name: 'close', yaw: 45, pitch: 30, zoom: 9, target: [19, 1, 28.5] },
    { name: 'back', yaw: 225, pitch: 35, zoom: 3.4, target: [21, 1, 26] },
    { name: 'side', yaw: 135, pitch: 25, zoom: 9, target: [19, 1, 28.5] },
  ],
  expect(_plan, _dressing, check) {
    check.role(16, 1, 29, 'cannon');
    check.hasTag(16, 1, 29, 'aim:8'); // the sea is straight south
    check.hasTag(13, 1, 33, 'aim:8');
    check.hasTag(10, 1, 18, 'aim:12'); // the west sea
    check.role(26, 3, 26, 'cannon');
    check.role(30, 3, 26, 'cannon');
    check.equal(check.applied('R-C01.cannon'), 8, 'every cannon has its role');
    check.hasSocket({ type: 'cannon-muzzle' }, 8);
  },
});
