// A town's load as it is seen (Neighbours 03): two of your people carry its crates down Home's pier into the
// boat, the crates ride on her deck while it is in the hold, two of her people carry them up her pier when it
// is given, and what her met want sets there (a barrel of apples, a basket of bread) stands on her pier from then on. (03b) The
// carrying waits until she has been brought in alongside the pier (./hail.ts `bringingIn`): the crates are handed
// over the pier's edge into her, never across open water.
//
// The acts ask for the carrying (./hail.ts `takeCarries`); the hold and the wants met are the rules' word.
// Nothing appears out of the air on the water: the carriers come down from up the pier and go back up it.
// With her away from the pier (more than FETCH columns), the crates are simply aboard, or ashore.
// Caps: two crates, two carriers, one thing set on each town's pier.

import type { Mat4Like } from '@/core/mat4';
import { MeshBuilder, type MeshData } from '@/gen/mesh';
import { neighboursOf } from '@/empire/lights/neighbours/rules';
import { defineSystem, type InstanceHandle, type LifeStage } from '@/life/api';
import { mulInto, place } from '@/life/motion/pose';
import { cached } from '@/parts/lights/art';
import { ball } from '@/parts/actors/kit';
import { barrel } from '@/parts/ground/dock-goods.part';
import { crateMesh } from '@/parts/lights/towns';
import { rgb } from '@/style/damage';
import { RAMPS } from '@/style/palette';
import { Walker, type Pt } from '../walker';
import { hullOf } from '../sea/boat.system';
import { RIG } from '../sea/meshes';
import { seaOf } from '../sea/show';
import { bringingIn, homePierAt, takeCarries, townsAtSea, type Carry, type Spot } from './hail';
import './hail.css';

const HIDDEN: Mat4Like = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, -60, 0, 1];
/** The carriers walk only if she lies within this many columns of the pier; from farther the load is simply moved. */
const FETCH = 9;
/** Where the two crates ride on her deck (hull units along her: one before the mast, one abaft it). */
const DECK = [0.75, -0.7] as const;

/** A barrel of apples, its lid heaped (what the apples want sets on her pier: 'apple-barrel'). */
function appleBarrelMesh(): MeshData {
  return cached('towns-apple-barrel', () => {
    const b = new MeshBuilder({ ink: 'towns-apple-barrel' });
    barrel(b, 0.16, 0.42, rgb(RAMPS.wood[3]!), 'barrel');
    b.setColor('#b8433a').setInk('apples');
    for (const [x, z] of [[0, 0], [0.07, 0.04], [-0.06, 0.05], [0.03, -0.07], [-0.05, -0.05]] as const) ball(b, x, 0.44, z, 0.055, 0.05, 0.055, 8, 6);
    return b.build();
  });
}

/** A basket of loaves, low and wide (what the loaves want sets on her pier: 'bread-basket'). */
function breadBasketMesh(): MeshData {
  return cached('towns-bread-basket', () => {
    const b = new MeshBuilder({ ink: 'towns-bread-basket' });
    b.setColor('#c9a15e').setInk('basket');
    b.lathe([[0.15, 0], [0.2, 0.05], [0.24, 0.16], [0.21, 0.16], [0.17, 0.06], [0, 0.06]], { segments: 10 });
    b.setColor('#c4813f').setInk('loaves');
    for (const [x, z, a] of [[0, 0, 0.3], [0.09, 0.05, 1.2], [-0.08, 0.06, 2.1], [0.02, -0.09, 0.9], [-0.07, -0.06, 2.6]] as const) ball(b, x, 0.17, z, 0.075 + 0.02 * Math.cos(a), 0.05, 0.075 - 0.02 * Math.cos(a), 8, 5);
    return b.build();
  });
}

/** What a met want sets on her pier, by the want's name (its `sets`): a barrel of apples, a basket of bread. */
const SETS: Record<string, () => MeshData> = { apples: appleBarrelMesh, loaves: breadBasketMesh };

/** A walk in progress: who carries, which way, and the pier's points. */
interface Walk {
  carry: Carry;
  /** 'to': empty-handed to the pier's head (ashore) / laden down it (aboard); 'back': the other way, then gone. */
  phase: 'to' | 'back';
  /** The pier's head beside her, and the way up the pier from it (inland last). */
  head: Spot;
  up: Spot[];
}

interface State {
  stage: LifeStage;
  walkers: Walker[];
  walk: Walk | null;
  queued: Carry[];
  deck: InstanceHandle[];
  /** Crates on deck as drawn now (null: as the hold says). */
  deckShown: boolean | null;
  sets: Map<string, InstanceHandle>;
  /** The mesh each town's set thing is drawn with. */
  setOf: Map<string, MeshData>;
  /** Towns whose set thing waits for the carriers to bring it up. */
  waiting: Set<string>;
  m: number[];
  m2: number[];
}

const pt = (s: Spot, side: number, along: { x: number; z: number }): Pt => ({ x: s.x - along.z * side, y: s.y, z: s.z + along.x * side });

export default defineSystem<State>({
  id: 'lights.towns.hail',
  order: 44,
  create: (ctx) => ({ stage: ctx.stage, walkers: [], walk: null, queued: [], deck: [], deckShown: null, sets: new Map(), setOf: new Map(), waiting: new Set(), m: new Array<number>(16).fill(0), m2: new Array<number>(16).fill(0) }),
  update(st, dt) {
    const at = townsAtSea();
    const sea = seaOf(st.stage);
    const hull = hullOf(st.stage);
    if (!at || !sea) {
      for (const h of st.deck) h.setMatrix(HIDDEN);
      for (const w of st.walkers) w.hide();
      return;
    }
    const n = neighboursOf(at.empire);
    st.queued.push(...takeCarries());
    for (const c of st.queued) if (c.kind === 'ashore' && c.met) st.waiting.add(c.town);

    // ── the next carrying, once she lies alongside (03b: brought in first, ./hail.ts) ──
    if (!st.walk && st.queued.length && bringingIn()) st.deckShown = st.queued[0]!.kind === 'ashore';
    else if (!st.walk && st.queued.length) {
      const carry = st.queued.shift()!;
      const pier = carry.kind === 'aboard' ? homePierAt(sea.voyage.berth) : at.piers.get(carry.town) ?? null;
      const near = !!pier && !!hull && Math.hypot(hull.x - pier.head.x, hull.z - pier.head.z) <= FETCH && pier.up.length > 0;
      if (!near || !pier) {
        if (carry.kind === 'ashore') st.waiting.delete(carry.town);
        st.deckShown = null;
      } else {
        st.walk = { carry, phase: 'to', head: pier.head, up: pier.up };
        st.deckShown = carry.kind === 'aboard' ? false : true;
        const top = pier.up[pier.up.length - 1]!;
        const way = dirOf(pier.up[0] ?? top, pier.head);
        for (let i = 0; i < 2; i++) {
          const w = (st.walkers[i] ??= new Walker(st.stage, carry.kind === 'aboard' ? 0x10ad + i : 0x7a11 + i, 11 + i));
          w.pace = 1.2;
          w.load = carry.kind === 'aboard' ? 'crate' : null;
          const side = i === 0 ? -0.18 : 0.18;
          const from = pt(top, side, way);
          // (The second a step behind the first.)
          w.at({ ...from, x: from.x - way.x * 0.6 * i, z: from.z - way.z * 0.6 * i }, Math.atan2(way.x, way.z));
          w.walk([...pier.up.slice(0, -1).reverse().map((p) => pt(p, side, way)), pt(edgeOf(pier.head, hull!), side, way)]);
        }
      }
    }

    // ── the carrying in progress ──
    const wk = st.walk;
    if (wk) {
      const way = dirOf(wk.up[0] ?? wk.head, wk.head);
      if (wk.phase === 'to' && st.walkers.every((w) => w.arrived)) {
        wk.phase = 'back';
        if (wk.carry.kind === 'aboard') st.deckShown = true;
        else st.deckShown = false;
        st.walkers.forEach((w, i) => {
          const side = i === 0 ? -0.18 : 0.18;
          w.load = wk.carry.kind === 'aboard' ? null : 'crate';
          w.walk(wk.up.map((p) => pt(p, side, way)));
        });
      } else if (wk.phase === 'back' && st.walkers.every((w) => w.arrived)) {
        if (wk.carry.kind === 'ashore') st.waiting.delete(wk.carry.town);
        for (const w of st.walkers) {
          w.load = null;
          w.hide();
        }
        st.walk = null;
        st.deckShown = null;
      }
      if (st.walk) for (const w of st.walkers) w.update(dt);
    }

    // ── the crates on her deck ──
    const onDeck = st.deckShown ?? n.hold !== null;
    for (let i = 0; i < DECK.length; i++) {
      const h = (st.deck[i] ??= st.stage.spawnMesh(crateMesh(), HIDDEN));
      if (!onDeck || !hull) h.setMatrix(HIDDEN);
      else h.setMatrix(mulInto(st.m2, hull.m, place(i ? 0.08 : -0.06, RIG.seat.y + 0.02, DECK[i]!, 0.3 + i * 0.5, 1.15, 1.15, 1.15, st.m)));
    }

    // ── what her met wants set on her pier, for good ──
    for (const tw of at.towns) {
      const pier = at.piers.get(tw.id);
      const stands = !!pier && n.wantsMet(tw.id).length > 0 && !st.waiting.has(tw.id);
      const had = st.sets.get(tw.id);
      if (!stands) {
        had?.setMatrix(HIDDEN);
        continue;
      }
      const spot = pier!.up[1] ?? pier!.up[0] ?? pier!.head;
      const way = dirOf(pier!.up[0] ?? spot, pier!.head);
      // (05) The last want met sets its own thing; one thing on each town's pier.
      const met = n.wantsMet(tw.id);
      const mesh = (SETS[met[met.length - 1] ?? ''] ?? appleBarrelMesh)();
      if (had && st.setOf.get(tw.id) !== mesh) {
        had.release();
        st.sets.delete(tw.id);
      }
      const h = (had && st.setOf.get(tw.id) === mesh ? had : null) ?? st.stage.spawnMesh(mesh, HIDDEN);
      st.setOf.set(tw.id, mesh);
      st.sets.set(tw.id, h);
      const p = pt(spot, 0.34, way);
      h.setMatrix(place(p.x, p.y, p.z, 0.4, 1, 1, 1, st.m));
    }
  },
  dispose(st) {
    for (const w of st.walkers) w.release();
    for (const h of st.deck) h.release();
    for (const h of st.sets.values()) h.release();
  },
});

/** The unit way from `from` to `to` on the ground (z when they coincide). */
function dirOf(from: { x: number; z: number }, to: { x: number; z: number }): { x: number; z: number } {
  const dx = to.x - from.x, dz = to.z - from.z;
  const d = Math.hypot(dx, dz);
  return d > 1e-6 ? { x: dx / d, z: dz / d } : { x: 0, z: 1 };
}

/** The pier's edge nearest her: where a crate is handed over the side. */
function edgeOf(head: Spot, hull: { x: number; z: number }): Spot {
  const d = Math.hypot(hull.x - head.x, hull.z - head.z) || 1;
  return { x: head.x + ((hull.x - head.x) / d) * 0.42, y: head.y, z: head.z + ((hull.z - head.z) / d) * 0.42 };
}
