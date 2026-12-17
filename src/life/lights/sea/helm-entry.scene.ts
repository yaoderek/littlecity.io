// `?empire=new&ready=helm-entry` (Sea 27): taking the helm. The builder's view by day over home's pier, her mended
// boat at her berth with her lamp oil aboard, a little way out so the town shows round her. Point at her: she glows
// and the pointer is a hand; click her (or E) and the view glides down and round in one move to behind her, facing
// the way she points, and hands over to the helm. S glides back up to this view the same way.

import { defineScene } from '@/app/ready/scene';
import { fitted } from './scenes';

/** The builder's zoom the scene opens at (the voyage's is 2.4: this shows more of the town round her). */
export const ENTRY_SCENE = { zoom: 2 } as const;

export default defineScene({
  id: 'helm-entry',
  name: 'Taking the helm',
  sees: 'The builder’s view over home’s pier by day, her mended boat at her berth. Point at her: she glows. Click her: the view glides down and round to behind her, and she is yours to sail. S glides back up.',
  from: 'voyage',
  make({ st, look }) {
    fitted(st);
    return { ...look, zoom: ENTRY_SCENE.zoom };
  },
});
