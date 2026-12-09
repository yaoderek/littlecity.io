// Empire's Flag (design 7; pieces owner): the flagstaff that makes an island the empire's, beside a
// little settlement so its height reads, and one of each empire colour along the shore.
//
//   the settlement   a Flag on the green among two-storey houses, a tower and a tree
//   on a keep        a Flag on a marble keep
//   the colours      the eight banners, one for each colour of the first house

import { scenario } from '@/scenario';

export default scenario({
  name: 'empire.flag',
  seed: 73,
  about: 'Flags: taller than the houses round them, a banner in the empire colour streaming downwind; one of each colour.',
  terrain(t) {
    t.flat(1);
    t.water(4, 32, 43, 43); // the sea to the south
  },
  build(b) {
    b.plaza(19, 19, 21, 21).put('flag', 20, 20, { color: 2 });
    b.house(16, 18, { floors: 2, color: 2 }).house(23, 18, { floors: 2, color: 4 }).house(16, 22, { w: 2, floors: 1, color: 0 });
    b.tower(24, 22, { floors: 3 });
    b.put('tree', 18, 24).put('tree', 22, 16);
    b.fill('marble', 28, 19, 29, 20, { floors: 2 });
    b.block('flag', 28, 3, 20, { color: 4 });
    for (let i = 0; i < 8; i++) b.put('flag', 12 + i * 3, 29, { color: i });
  },
  cameras: [
    { name: 'default', yaw: 45, pitch: 35, zoom: 1.6, target: [24, 1, 24] },
    { name: 'town', yaw: 45, pitch: 35, zoom: 3.2, target: [22, 1, 24] },
    { name: 'close', yaw: 45, pitch: 22, zoom: 6, target: [20, 3, 20] },
    { name: 'back', yaw: 225, pitch: 35, zoom: 3.2, target: [22, 1, 24] },
    { name: 'colours', yaw: 20, pitch: 25, zoom: 3.6, target: [22, 2, 29] },
  ],
  expect(_plan, _dressing, check) {
    check.role(20, 1, 20, 'flagstaff');
    check.role(28, 3, 20, 'flagstaff');
    check.equal(check.applied('R-C02.flag'), 10, 'every Flag has its role');
    check.hasSocket({ type: 'flag-top' }, 10);
  },
});
