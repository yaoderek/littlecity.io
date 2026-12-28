// The Angler's lamp by itself (Fighting 50): the little lighthouse on its bit of rock, a torn end of stalk under it.
import { MeshBuilder, PATTERN, type MeshData } from '@/gen/mesh';
import { airborne } from '@/gen/airborne';
import { drawLamp } from '@/parts/actors/ships/items/anglers-lamp';
import { cached } from '@/parts/lights/art';
import { lump, tube } from '@/parts/ground/kit';

export const lampItemMesh = (): MeshData =>
  cached('item-anglers-lamp', () => {
    const b = new MeshBuilder({ ink: 'item-anglers-lamp' });
    b.setPattern(airborne(PATTERN.none));
    drawLamp(b, [0, 0.95, 0], 1.45);
    b.setInk('root').setColor('#57634c');
    tube(b, [[0, -0.35, 0], [0.08, -0.7, 0.05], [0.3, -1, 0.05], [0.62, -1.08, 0]], [0.2, 0.15, 0.12, 0.09], { seg: 9 });
    b.setInk('raw').setColor('#c8615a');
    lump(b, 0.66, -1.08, 0, 0.09, 0.12, 0.12, { seg: 9, rings: 5 });
    return b.build();
  });
