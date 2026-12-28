// The wonders' gifts as they are seen (Fighting 31, 33), from their rules (./wonder-gifts.rules.ts) and nothing else. Owner: Fighting.
// What each does is drawn in its own folder (./cathedral, ./floating-isles, ./world-tree, ./colossus, ./kraken, ./serpent); how each is given, in
// ./giving.draw.ts and ./adrift.draw.ts; an item's change going over a ship, in ./changing.draw.ts; the card it comes with, ./drop-card.ts.
// With none of them in her fleet, and none being given, nothing is made and nothing is drawn.
import type { Empire } from '@/empire/lights-api';
import { contentOf } from '@/empire/lights/shared/content';
import { defineSystem, type LifeStage } from '@/life/api';
import { empireOf } from '@/life/lights/empire';
import { Fx } from '@/life/lights/sea/acts/gun.show';
import { Cast } from '@/life/lights/sea/met/kit/cast';
import { sayAtSea, seaOf } from '@/life/lights/sea/show';
import { FIRST, isItem, type ItemId } from '@/empire/lights/sea/items';
import { changingOf } from '@/life/lights/ships/fleet.system';
import { AdriftDraw } from './adrift.draw';
import { BowLamp } from './angler/lamp.draw';
import { Bells } from './cathedral/bell.draw';
import { ChangingDraw } from './changing.draw';
import { Fist } from './colossus/fist.draw';
import type { Kit } from './draw';
import { DropCard } from './drop-card';
import { Isles } from './floating-isles/isle.draw';
import lines from './gifts.lines';
import { GivingDraw } from './giving.draw';
import { Arms } from './kraken/arms.draw';
import { Crest } from './serpent/crest.draw';
import gifts, { type WonderGifts } from './wonder-gifts.rules';
import { BowShell } from './sirens/shell.draw';
import { Leaves } from './world-tree/leaf.draw';

interface State {
  k: Omit<Kit, 'api'>;
  bells: Bells;
  isles: Isles;
  leaves: Leaves;
  fist: Fist;
  arms: Arms;
  crest: Crest;
  lamp: BowLamp;
  shell: BowShell;
  giving: GivingDraw;
  said: object | null;
  /** The last given that was shown. */
  shown: object | null;
  adrift: AdriftDraw;
  changing: ChangingDraw;
  card: DropCard;
  all: number[];
  on: boolean;
}
const grid = (): number[] => new Array<number>(16).fill(0);

function caption(stage: LifeStage, text: string): void {
  const helm = (globalThis as { __lc?: { sea?: { helm?: { announce?(t: string): void } } } }).__lc?.sea?.helm;
  if (seaOf(stage)?.voyage.helm && helm?.announce) helm.announce(text);
  else sayAtSea({ ui: 'wonder-gift', text, x: 0, y: 0, z: 0, life: 5 }, stage);
}

/** Taken out of the water: the card, and onto the ship she steers if she says so. */
function offer(st: State, api: WonderGifts, item: ItemId, helm: number | null): void {
  st.card.show(item, helm !== null && api.itemWhy(item, helm, true) === null ? () => void api.fit(item, helm, true) : null);
}

export default defineSystem<State>({
  id: 'lights.fighting.wonder-gifts',
  // (After the ships are posed: what is hung on them rides with them.)
  order: 48,
  create: (ctx) => ({
    k: { stage: ctx.stage, fx: new Fx(ctx.stage), cast: new Cast(ctx.stage), t: 0, dt: 0, m: grid(), m2: grid(), m3: grid() },
    bells: new Bells(), isles: new Isles(), leaves: new Leaves(), fist: new Fist(), arms: new Arms(), crest: new Crest(), lamp: new BowLamp(), shell: new BowShell(), giving: new GivingDraw(), adrift: new AdriftDraw(), changing: new ChangingDraw(), card: new DropCard(), said: null, shown: null, all: [], on: false,
  }),
  update(st, dt, signals) {
    const stage = st.k.stage, empire = empireOf(stage) as Pick<Empire, 'ships' | 'foes'> | null, api = empire ? contentOf(empire as Empire, gifts) : null;
    st.k.fx.step(dt);
    if (!empire || !api) return;
    const { all } = st, bell = api.on('drowned-bell'), heart = api.on('living-heart'), sky = api.on('sky-anchor'), arm = api.on('krakens-arm'), crest = api.on('serpents-crest'), lamp = api.on('anglers-lamp');
    all.length = 0;
    let any = api.giving !== null || api.adrift !== null || api.fist().on !== null || st.adrift.busy || arm !== null || crest !== null || lamp !== null || api.called !== null || api.seized !== null || st.card.open || (api.last !== null && st.shown !== api.last);
    for (const s of empire.ships()) if (s.state !== 'building') {
      all.push(s.id);
      if (changingOf(stage, s.id)?.item) any = true;
    }
    if (!any && bell === null && heart === null && sky === null) {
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
    const foes = api.tolls.length || api.bombs.length || api.punches.length || api.beckoned || api.called ? empire.foes() : [];
    // (The bell hangs in its arch once the change has climbed to it.)
    const turning = bell === null ? null : changingOf(stage, bell)?.now;
    st.bells.draw(k, bell !== null && changingOf(stage, bell)?.item && (!turning || turning.u > 0.62) ? bell : null, foes);
    // (The isle comes down to her out of the sky as the change ends; taken off, it goes up again.)
    const aloft = sky === null ? null : changingOf(stage, sky);
    if (sky !== null || api.bombs.length) st.isles.draw(k, sky, !aloft?.item ? 0 : aloft.now ? Math.max(0, (aloft.now.u - 0.6) / 0.4) : 1, foes);
    // (What lies along her sides or rears at her stem comes with the end of the change.)
    const grown = (ship: number | null): number => { const c = ship === null ? null : changingOf(stage, ship); return !c?.item ? 0 : c.now ? Math.max(0, (c.now.u - 0.55) / 0.45) : 1; };
    if (arm !== null || api.seized) st.arms.draw(k, arm, grown(arm));
    if (crest !== null) st.crest.draw(k, crest, grown(crest));
    if (lamp !== null) st.lamp.draw(k, lamp, grown(lamp), foes);
    st.shell.draw(k, foes);
    if (heart !== null) st.leaves.draw(k, heart);
    st.changing.draw(k, all);
    st.fist.draw(k, foes);
    st.giving.draw(k, api.giving ? (seaOf(stage)?.voyage.craft.ship ?? null) : null);
    const helm = seaOf(stage)?.voyage.craft.ship ?? null;
    st.adrift.draw(k, api.giving, api.adrift, helm);
    k.cast.end();
    if (api.giving && st.said !== api.giving) {
      st.said = api.giving;
      caption(stage, lines.line(`gift.won-${api.giving.wonder}` as 'gift.won-cathedral'));
    }
    const last = api.last;
    if (st.card.open && !seaOf(stage)?.voyage.helm) st.card.close();
    if (last && st.shown !== last) {
      st.shown = last;
      // (Sea 45: her first boat takes a treasure.)
      if (isItem(last.gift)) offer(st, api, last.gift, seaOf(stage)?.voyage.craft.kind === 'first' ? FIRST : helm);
      else if (last.gift === 'fist' && last.on === null) caption(stage, lines.line('gift.fist-waits'));
    }
  },
  dispose(st) {
    st.card.close();
    st.giving.release();
    st.bells.release();
    st.k.cast.release();
    st.k.fx.release();
  },
});
