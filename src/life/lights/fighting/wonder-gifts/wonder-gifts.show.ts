// The wonders' gifts as they are seen (Fighting 31), from their rules (./wonder-gifts.rules.ts) and nothing else. Owner: Fighting.
// What each does is drawn in its own folder (./cathedral, ./floating-isles, ./world-tree, ./colossus); how each is given, in ./giving.draw.ts.
// With none of them in her fleet, and none being given, nothing is made and nothing is drawn.
import type { Empire } from '@/empire/lights-api';
import { contentOf } from '@/empire/lights/shared/content';
import { defineSystem, type LifeStage } from '@/life/api';
import { empireOf } from '@/life/lights/empire';
import { Fx } from '@/life/lights/sea/acts/gun.show';
import { Cast } from '@/life/lights/sea/met/kit/cast';
import { sayAtSea, seaOf } from '@/life/lights/sea/show';
import { Bells } from './cathedral/bell.draw';
import { Fist } from './colossus/fist.draw';
import type { Kit } from './draw';
import { Isles } from './floating-isles/isle.draw';
import lines from './gifts.lines';
import { GivingDraw } from './giving.draw';
import gifts from './wonder-gifts.rules';
import { Leaves } from './world-tree/leaf.draw';

interface State {
  k: Omit<Kit, 'api'>;
  bells: Bells;
  isles: Isles;
  leaves: Leaves;
  fist: Fist;
  giving: GivingDraw;
  said: object | null;
  ids: { bellship: number[]; isleship: number[]; greenship: number[] };
  on: boolean;
}
const grid = (): number[] => new Array<number>(16).fill(0);

function caption(stage: LifeStage, text: string): void {
  const helm = (globalThis as { __lc?: { sea?: { helm?: { announce?(t: string): void } } } }).__lc?.sea?.helm;
  if (seaOf(stage)?.voyage.helm && helm?.announce) helm.announce(text);
  else sayAtSea({ ui: 'wonder-gift', text, x: 0, y: 0, z: 0, life: 5 }, stage);
}

export default defineSystem<State>({
  id: 'lights.fighting.wonder-gifts',
  // (After the ships are posed: what is hung on them rides with them.)
  order: 48,
  create: (ctx) => ({
    k: { stage: ctx.stage, fx: new Fx(ctx.stage), cast: new Cast(ctx.stage), t: 0, dt: 0, m: grid(), m2: grid(), m3: grid() },
    bells: new Bells(), isles: new Isles(), leaves: new Leaves(), fist: new Fist(), giving: new GivingDraw(), said: null, ids: { bellship: [], isleship: [], greenship: [] }, on: false,
  }),
  update(st, dt, signals) {
    const stage = st.k.stage, empire = empireOf(stage) as Pick<Empire, 'ships' | 'foes'> | null, api = empire ? contentOf(empire as Empire, gifts) : null;
    st.k.fx.step(dt);
    if (!empire || !api) return;
    const { ids } = st;
    ids.bellship.length = ids.isleship.length = ids.greenship.length = 0;
    let any = api.giving !== null || api.fist().on !== null;
    for (const s of empire.ships()) if (s.state !== 'building' && Object.hasOwn(ids, s.kind)) {
      ids[s.kind as keyof typeof ids].push(s.id);
      any = true;
    }
    if (!any) {
      if (st.on) {
        st.k.cast.clear();
        st.giving.release();
        st.bells.release();
      }
      st.on = false;
      return;
    }
    st.on = true;
    const k = Object.assign(st.k, { api, t: signals.time.seconds, dt }) as Kit;
    k.cast.begin();
    const foes = api.tolls.length || api.bombs.length || api.punches.length ? empire.foes() : [];
    st.bells.draw(k, ids.bellship, foes);
    if (ids.isleship.length || api.bombs.length) st.isles.draw(k, ids.isleship, foes);
    if (ids.greenship.length) st.leaves.draw(k, ids.greenship);
    st.fist.draw(k, foes);
    st.giving.draw(k, empire.ships().length + 1, api.giving ? seaOf(stage)?.voyage.craft.ship ?? null : null);
    k.cast.end();
    if (api.giving && st.said !== api.giving) {
      st.said = api.giving;
      caption(stage, lines.line(`gift.won-${api.giving.wonder}` as 'gift.won-cathedral'));
    }
    const last = api.last;
    if (last && st.said !== last && last.gift === 'fist' && last.on === null) {
      st.said = last;
      caption(stage, lines.line('gift.fist-waits'));
    }
  },
  dispose(st) {
    st.giving.release();
    st.bells.release();
    st.k.cast.release();
    st.k.fx.release();
  },
});
