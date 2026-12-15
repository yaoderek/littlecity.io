// `?empire=new&ready=fitout`: the fitting out (Sea, order 04). The boat just mended and lying at her berth with
// nothing aboard, the lamp oil's crate on the pier beside her (Slice 03 cut the spyglass and the grapnel) and 400
// gold: a click on the crate's tag buys it, a settler carries it aboard, and it is seen on her for good.

import { defineScene } from '@/app/ready/scene';
import { unfitted } from './scenes';

export default defineScene({
  id: 'fitout',
  name: 'Fitting her out',
  sees: 'The mended boat at her berth, no kit aboard, her masthead lamp dark; the oil crate with its tag on the pier, 400 gold. Click the tag: a settler carries the crate aboard. Click her before the oil: its crate hops.',
  from: 'voyage',
  make({ st, look }) {
    unfitted(st);
    st.grant({ setGold: 400 });
    return { ...look, zoom: 3 };
  },
});
