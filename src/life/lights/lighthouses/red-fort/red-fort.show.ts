// The Red Fort as it is seen (Lighthouses 08). It has no tower of its own and draws none: the nation's drawing is
// the fort (src/life/lights/nations/: the palisade, the longhouse, the great beacon dark at its heart, warm once they
// are beaten, its gate open and her banner up). This show only speaks for number 6 of the chain (the slot, so the
// plain drawing puts nothing at its foot) and does the fort's few things that are the chain's:
//
//   - hands the rules where things are (the world's fort: its gate, its berths, its mouth), once, at boot;
//   - while it stands, the nation's own drawn ships at their berths step aside (the nations' seam
//     `setBattleShips`, every one of them, 08b), for the band of longships laid there is drawn by its own show,
//     and sinks;
//   - while it stands, as she nears it at the helm, a passing line saying what is left (Platform 13: a word nobody acts on is
//     never a tag): "Sink their longships: 3 left" while any float (said again as the count changes, and as she
//     takes the helm). All five down, the fort is taken (Slice 03: no landing, no garrison);
//   - (08b) beaten, its jetty is a pier of hers (the fleet's `pier`): her ships moor round it.
//
// Beaten, the nation's ships are its own again (two kept as hers, its drawing's own), and the gift's line is
// price.show's. Caps: one tag, one line.

import type { Empire } from '@/empire/lights-api';
import { contentOf } from '@/empire/lights/shared/content';
import { defineSystem, type LifeStage } from '@/life/api';
import { empireOf } from '@/life/lights/empire';
import { nationsOf, setBattleShips } from '@/life/lights/nations/show';
import { hullOf } from '@/life/lights/sea/boat.system';
import { sayAtSea, seaOf } from '@/life/lights/sea/show';
import type { ShapePlan } from '@/resolve/plan';
import type { WorldNation } from '@/world/big/nations';
import fleet from '../../fighting/fleet/fleet.rules';
import { drawLighthouse } from '../slot';
import lines from './red-fort.lines';
import redFort, { N, NATION, SHIPS } from './red-fort.rules';

/** How near she comes before the tag is put up; its height over the beacon's foot. */
const TAG = { near: 40, y: 7.5 } as const;
interface State {
  stage: LifeStage;
  empire: Empire | null;
  fort: WorldNation | null;
  shape: ShapePlan | null;
  /** How many of the nation's ships step aside now. */
  out: number;
  unsay: (() => void) | null;
  /** The tag's text as said (said again when it changes). */
  said: string;
  /** She had the helm last frame (taking it, the fort's words are said again). */
  helm: boolean;
  off: () => void;
}

/** The world's fort of theirs, once the nations' drawing has it. */
function fortOf(st: State): WorldNation | null {
  if (st.fort) return st.fort;
  st.fort = nationsOf(st.stage)?.nations.find((n) => n.id === NATION) ?? null;
  return st.fort;
}

export default defineSystem<State>({
  id: 'lights.lighthouses.red-fort',
  order: 45,
  create(ctx) {
    const st: State = { stage: ctx.stage, empire: null, fort: null, shape: null, out: 0, unsay: null, said: '', helm: false, off: () => {} };
    // Number 6 is spoken for: the plain drawing puts nothing there (the fort is the nation's to draw).
    st.off = drawLighthouse({ n: N, tower: false, show() {} });
    return st;
  },
  sync(st, next) {
    st.shape = next.shape;
  },
  update(st) {
    const e = empireOf(st.stage) as unknown as Empire | null;
    if (e !== st.empire) {
      st.empire = e;
      st.unsay?.();
      st.unsay = null;
      st.said = '';
    }
    const me = e ? contentOf(e, redFort) : null;
    const fort = fortOf(st);
    if (!e || !me || !fort) return;
    if (!me.site() && !me.beaten()) me.settle(fort);
    const beaten = me.beaten();
    // (08b) Won, its jetty is a pier of hers: her ships moor there, and she casts off from it.
    const p = fort.piers[0];
    const fl = beaten && p ? contentOf(e, fleet) : null;
    if (fl && p) {
      const jx = p.x + 0.5 + p.dx * (p.n / 2), jz = p.z + 0.5 + p.dz * (p.n / 2);
      if (!fl.piers.some((q) => Math.hypot(q.x - jx, q.z - jz) < 1)) fl.pier(jx, jz);
    }
    // Their drawn ships step aside while the band lies at their berths (and while it has sunk there): all of them.
    const out = beaten || !me.site() ? 0 : Math.max(SHIPS, fort.berths.length);
    if (out !== st.out) {
      st.out = out;
      setBattleShips(st.stage, NATION, out);
    }
    // While it stands and she is near: what is left.
    const hull = hullOf(st.stage);
    // (Platform 13) The words are a passing line: said again as she takes the helm. (08c) Said only at the helm:
    // off it, a passing line is the town view's toast at the screen's top-left edge, and nothing of the fort's is.
    const helm = !!seaOf(st.stage)?.voyage.helm;
    const want = helm && !beaten && !!hull && Math.hypot(hull.x - fort.beacon.x, hull.z - fort.beacon.z) <= TAG.near;
    if (helm && !st.helm) st.said = '';
    st.helm = helm;
    const afloat = me.afloat();
    const text = want && afloat > 0 ? lines.line('red-fort.ships', { n: afloat }) : '';
    if (text !== st.said) {
      st.unsay?.();
      st.unsay = text ? sayAtSea({ ui: 'sea-guarded', text, x: fort.beacon.x, y: fort.beacon.y + TAG.y, z: fort.beacon.z, life: 1e9 }, st.stage) : null;
      st.said = text;
    }
  },
  dispose(st) {
    st.off();
    st.unsay?.();
    if (st.out) setBattleShips(st.stage, NATION, 0);
  },
});
