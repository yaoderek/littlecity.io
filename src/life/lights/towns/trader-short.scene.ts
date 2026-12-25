// `?empire=new&ready=trader-short` (Home 31): the trader's scene with too little gold for her Blocks. Her card open, the
// Blocks are refused: the line stands over the card and says how much is short. Her load is taken, whoever made it.

import { defineScene } from '@/app/ready/scene';

export default defineScene({
  id: 'trader-short',
  name: 'The trader: a deal refused, and one done',
  sees: 'The trader comes in to your pier within ten seconds; 20 gold in hand. Tap her bubble. Her Blocks are refused, and the line over the card says how much gold is short; the load is sold.',
  from: 'trader',
  make({ st, look }) {
    st.grant({ setGold: 20 });
    return look;
  },
});
