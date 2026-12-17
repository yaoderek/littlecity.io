// `?empire=new&ready=first-dawn`: the first night nearly over (Platform 09b, for measuring the first morning). The
// first-night scene played on to eight seconds before first light: the dawn comes in front of the camera, the harbour's ships wake and go.

import { FIRST_DAWN } from '@/empire/lights/sky';
import { defineScene } from './scene';

/** How many seconds before first light the scene opens. */
export const BEFORE_DAWN = 8;

export default defineScene({
  id: 'first-dawn',
  name: 'The first dawn',
  sees: 'The first night by the fire, eight seconds before first light: the dawn comes and the morning begins.',
  from: 'night',
  make({ st, look }) {
    st.tickTo(FIRST_DAWN - BEFORE_DAWN);
    return look;
  },
});
