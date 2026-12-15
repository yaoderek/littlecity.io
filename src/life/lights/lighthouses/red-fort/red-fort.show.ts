// The Red Fort as it is seen (Lighthouses 08). It has no tower of its own and draws none: the nation's drawing is
// the fort (src/life/lights/nations/: the palisade, the longhouse, the great beacon dark at its heart, warm once they
// are beaten, its gate open and her banner up). This show only speaks for number 6 of the chain (the slot, so the
// plain drawing puts nothing at its foot) and does the fort's few things that are the chain's:
//
//   - hands the rules where things are (the world's fort: its gate, its berths, its mouth), once, at boot;
//   - while it stands, the nation's own drawn ships at their berths step aside (the nations' seam
//     `setBattleShips`, every one of them, 08b), for the band of longships laid there is drawn by its own show,
//     and sinks;
//   - (08b) while it stands, its garrison drawn at the gate: MEN men, red-coated, in two ranks just outside it
//     (the squads' figure, ../../fighting/squads/figure.ts), pikes levelled as her squads come near; as the squads
//     beat them they fall where they stand, and lie a while (the nation's own guards at the gate step aside,
//     `setGarrisonAshore`). One stood again stands in his place again;
//   - while it stands, as she nears it at the helm, a passing line saying what is left (Platform 13: a word nobody acts on is
//     never a tag): "Sink their longships: 3 left" while any float, then "Storm the gate: 12 men" (said again as
//     the count changes, and as she takes the helm);
//   - all five down, once (at the helm): "Their harbour is open: land your squads", over the landing beach;
//   - (08b) beaten, its jetty is a pier of hers (the fleet's `pier`): her ships moor round it.
//
// Beaten, the nation's ships are its own again (two kept as hers, its drawing's own), and the gift's line is
// price.show's. Caps: one tag, one line, MEN men.

import { SEA_Y } from '@/core/grid';
import type { Empire } from '@/empire/lights-api';
import { contentOf } from '@/empire/lights/shared/content';
import { defineSystem, type LifeStage } from '@/life/api';
import { empireOf } from '@/life/lights/empire';
import { nationsOf, setBattleShips, setGarrisonAshore } from '@/life/lights/nations/show';
import { groundY, isLand } from '@/life/lights/paths';
import { hullOf } from '@/life/lights/sea/boat.system';
import { sayAtSea, seaOf } from '@/life/lights/sea/show';
import { soldierLook } from '@/parts/people/person';
import type { ShapePlan } from '@/resolve/plan';
import type { WorldNation } from '@/world/big/nations';
import fleet from '../../fighting/fleet/fleet.rules';
import { Trooper } from '../../fighting/squads/figure';
import ground from '../../fighting/squads/ground.rules';
import { drawLighthouse } from '../slot';
import lines from './red-fort.lines';
import redFort, { GARRISON, MEN, N, NATION, SHIPS } from './red-fort.rules';

/** How near she comes before the tag is put up; its height over the beacon's foot. The open harbour's line: its height and seconds. */
const TAG = { near: 40, y: 7.5 } as const;
const OPEN = { y: 3.2, life: 8 } as const;
/**
 * (08b) The garrison as drawn: two ranks of `MEN / 2`, `apart` columns apart, the first `out` columns outside the
 * gate and the second `back` behind it; red coats; pikes levelled once a squad of hers is within `ready` columns.
 * A man falling goes over in `fall` seconds and lies `lie` seconds before he is gone.
 */
export const GARRISON_LOOK = { ranks: 2, apart: 0.55, out: 1.6, back: 0.7, coat: '#b3261e', ready: 9, fall: 0.7, lie: 6 } as const;

interface Man {
  t: Trooper;
  /** Seconds since he fell (null: standing; Infinity: gone). */
  down: number | null;
}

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
  men: Man[];
  /** The nation's own guards stepped aside for ours. */
  ashore: boolean;
  /** She had the helm last frame (taking it, the fort's words are said again). */
  helm: boolean;
  time: number;
  off: () => void;
}

/** The world's fort of theirs, once the nations' drawing has it. */
function fortOf(st: State): WorldNation | null {
  if (st.fort) return st.fort;
  st.fort = nationsOf(st.stage)?.nations.find((n) => n.id === NATION) ?? null;
  return st.fort;
}

const groundAt = (st: State, x: number, z: number): number => (st.shape && isLand(st.shape, x, z) ? groundY(st.shape, x, z) : SEA_Y);

/** Where man `i` stands: his rank and file outside the gate, facing out. */
export function postOf(gate: { x: number; z: number; dx: number; dz: number }, i: number, men = MEN): { x: number; z: number; heading: number } {
  const per = Math.ceil(men / GARRISON_LOOK.ranks);
  const rank = Math.floor(i / per), file = i % per;
  const side = (file - (per - 1) / 2) * GARRISON_LOOK.apart + (rank % 2 ? GARRISON_LOOK.apart / 2 : 0);
  const out = GARRISON_LOOK.out - rank * GARRISON_LOOK.back;
  return { x: gate.x + gate.dx * out - gate.dz * side, z: gate.z + gate.dz * out + gate.dx * side, heading: Math.atan2(gate.dx, gate.dz) };
}

function dropMen(st: State): void {
  for (const m of st.men) m.t.release();
  st.men = [];
  if (st.ashore) setGarrisonAshore(st.stage, NATION, false);
  st.ashore = false;
}

/** The garrison at the gate: `standing` of its `men` (at most MEN) stand (the rest fall, lie, and are gone), pikes levelled if `ready`. */
function drawMen(st: State, fort: WorldNation, men: number, standing: number, ready: boolean, dt: number): void {
  if (!st.ashore) setGarrisonAshore(st.stage, NATION, true);
  st.ashore = true;
  const first = st.men.length === 0;
  while (st.men.length < men) {
    const i = st.men.length;
    // A garrison first seen with some already beaten: those are not drawn at all.
    st.men.push({ t: new Trooper(st.stage, soldierLook(600 + i * 13, GARRISON_LOOK.coat), `red-fort-man-${i}`), down: first && i >= standing ? Infinity : null });
  }
  st.men.forEach((m, i) => {
    // The last to stand fall first: the front rank's far end, then inward; the rear rank last.
    if (i < standing) m.down = null;
    else if (m.down === null) m.down = 0;
    else m.down += dt;
    const gone = m.down !== null && m.down >= GARRISON_LOOK.fall + GARRISON_LOOK.lie;
    m.t.setVisible(!gone);
    if (gone) return;
    const p = postOf(fort.gate, i, st.men.length);
    const k = m.down === null ? 0 : Math.min(1, m.down / GARRISON_LOOK.fall);
    // Over backward, about his feet: a little ease-in, as a man goes down.
    const tilt = -(Math.PI / 2) * k * k;
    m.t.draw({ x: p.x, y: groundAt(st, p.x, p.z), z: p.z, heading: p.heading, pose: 'stand', phase: st.time * 0.5 + i * 0.37, level: m.down === null && ready ? 1 : 0, tilt }, { tool: 'pike', tilt: m.down === null && ready ? 1.2 : 0 });
  });
}

export default defineSystem<State>({
  id: 'lights.lighthouses.red-fort',
  order: 45,
  create(ctx) {
    const st: State = { stage: ctx.stage, empire: null, fort: null, shape: null, out: 0, unsay: null, said: '', men: [], ashore: false, helm: false, time: 0, off: () => {} };
    // Number 6 is spoken for: the plain drawing puts nothing there (the fort is the nation's to draw).
    st.off = drawLighthouse({ n: N, tower: false, show() {} });
    return st;
  },
  sync(st, next) {
    st.shape = next.shape;
  },
  update(st, dt) {
    st.time += dt;
    const e = empireOf(st.stage) as unknown as Empire | null;
    if (e !== st.empire) {
      st.empire = e;
      st.unsay?.();
      st.unsay = null;
      st.said = '';
      dropMen(st);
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
    // The garrison at the gate, falling as her squads beat them.
    const g = contentOf(e, ground);
    const gar = !beaten && me.site() ? g?.garrisons().find((x) => x.id === GARRISON) : undefined;
    if (gar && !gar.beaten) {
      const ready = (g?.troops() ?? []).some((tr) => tr.men > 0 && Math.hypot(tr.x - fort.gate.x, tr.z - fort.gate.z) <= GARRISON_LOOK.ready);
      const men = Math.max(1, Math.min(MEN, gar.men));
      drawMen(st, fort, men, Math.max(0, Math.min(men, Math.ceil(gar.standing))), ready, dt);
    } else if (st.men.length) {
      // Beaten: the last of them fall, then they are gone.
      if (st.men.every((m) => m.down === Infinity || (m.down !== null && m.down >= GARRISON_LOOK.fall + GARRISON_LOOK.lie))) dropMen(st);
      else drawMen(st, fort, st.men.length, 0, false, dt);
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
    const text = !want ? '' : afloat > 0 ? lines.line('red-fort.ships', { n: afloat }) : lines.line('red-fort.gate', { n: Math.max(0, Math.ceil(gar?.standing ?? MEN)) });
    if (text !== st.said) {
      st.unsay?.();
      st.unsay = text ? sayAtSea({ ui: 'sea-guarded', text, x: fort.beacon.x, y: fort.beacon.y + TAG.y, z: fort.beacon.z, life: 1e9 }, st.stage) : null;
      st.said = text;
    }
    // The harbour opened: said once, at the helm (08c: never the toast), over the landing beach.
    if (helm && me.untold()) {
      me.tell();
      const l = fort.landing;
      sayAtSea({ ui: 'sea-open', text: lines.line('red-fort.open'), x: l.x + 0.5, y: fort.beacon.y + OPEN.y, z: l.z + 0.5, life: OPEN.life }, st.stage);
    }
  },
  dispose(st) {
    st.off();
    st.unsay?.();
    dropMen(st);
    if (st.out) setBattleShips(st.stage, NATION, 0);
  },
});
