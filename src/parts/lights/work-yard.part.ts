// The working yards' fixed things (K10; Empire only, pieces owner): the saw shed, the cut face and the stone
// cart, drawn by ./work-yard.ts. Frames as K10 places them: on the floor, +Z along the yard or toward the rock.

import { definePart } from '@/gen/api';
import { drawBrickYard } from './brick-yard';
import { drawCutFace, drawSawShed, drawStoneCart } from './work-yard';

export default definePart({
  prop: 'work-yard',
  build(item, ctx) {
    const b = ctx.mesh();
    const seed = ctx.rand('seed');
    if (item.variant === 'saw-shed') drawSawShed(b, seed);
    else if (item.variant === 'cut-face') drawCutFace(b, Number(item.params?.rise ?? 2), seed);
    else if (item.variant === 'stone-cart') drawStoneCart(b, seed);
    // (Home 18) The brickworks' yard and its kiln, round the tower two squares along.
    else if (item.variant === 'brick-yard') drawBrickYard(b, Number(item.params?.rise ?? 1), seed);
    return { mesh: b.build() };
  },
});
