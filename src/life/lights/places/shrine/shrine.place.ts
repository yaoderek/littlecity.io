// A ring of stones (World 07), 12 across: six standing stones (pillars) round a mound on a small island. E in the
// ring: the stones' line and their gift, once.

import type { Place, PlaceMark } from '@/world/big/places';
import { attempt } from '../../wonders/kit';
import { makePlace, oval } from '../lib';

export const version = 1;
const A = 12;

export function make(_variant: number, seed: number): Place {
  return makePlace('ring of stones', A, seed, oval(6, 6, 5, 4.8, 1, 3), (b): PlaceMark[] => {
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const x = Math.round(6 + Math.cos(a) * 2.8), z = Math.round(6 + Math.sin(a) * 2.8);
      const y = b.ground(x, z);
      attempt(() => b.block('pillar', x, y, z, { color: 1 }));
      if (i % 2 === 0) attempt(() => b.block('pillar', x, y + 1, z, { color: 1 }));
    }
    return [
      { kind: 'find', x: 6, y: b.ground(6, 6), z: 6 },
      { kind: 'pier', x: 6, y: 0, z: 11 },
    ];
  });
}
