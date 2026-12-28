// What a siege of a great place has come to, said once as she breaks it off (Fighting 46, ./siege.rules.ts): its guns down
// so far, or the Iron City's whole count; nothing if she has broken nothing yet.
import { contentOf } from '@/empire/lights/shared/content';
import { defineSystem, type LifeStage } from '@/life/api';
import { empireOf } from '../../empire';
import { lighthouseName } from '../../lighthouses/chain';
import { passLine } from '../../tag/passing';
import ironCity from '../iron-city/iron-city.rules';
import { soFar } from '../iron-city/iron-city.show';
import wonderGuns from '../wonder-guns/wonder-guns.rules';
import lines from '../wonder-guns/wonder-guns.lines';
import sieges from './siege.rules';

interface State {
  stage: LifeStage;
  said: object | null;
}

export default defineSystem<State>({
  id: 'lights.fighting.siege',
  order: 46,
  create: (ctx) => ({ stage: ctx.stage, said: null }),
  update(st) {
    const e = empireOf(st.stage), left = e && contentOf(e, sieges)?.left;
    if (!e || !left || left === st.said) return;
    st.said = left;
    const g = contentOf(e, wonderGuns), city = left.place === 'iron-city' ? contentOf(e, ironCity) : null;
    let text = '';
    if (city) {
      const c = city.counts();
      if ([c.gate, c.fleet, c.inner].some(([up, of]) => up < of)) text = soFar(city);
    } else if (g) {
      const of = g.all.filter((q) => q.wonder === left.place).length, n = of - g.standing(left.place).length;
      // (A wonder with a fight of its own has quiet guns: nothing to count.)
      if (n > 0 && n < of) text = lines.line('wonder-guns.left', { name: lighthouseName(e as never, `wonder-${left.place}`) ?? '', n, of });
    }
    if (text) passLine(st.stage, { key: 'siege:left', text, life: 8 });
  },
});
