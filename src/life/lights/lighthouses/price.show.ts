// The price as it is seen on its way (Lighthouses 05): on the pier, on her deck, in the rower's arms, and the
// gift named once.
//
//   on the pier   while a pointed-out lighthouse still wants oil or blocks that are not aboard, the next
//                 boatload stands on the pier's end nearest her berth: casks of oil, a pile of cut blocks
//                 (./price.ts `pierLoads`, `pierSpot`). The sea's shell hangs the tag on it and takes the click
//                 ("Load 2 casks of oil · 100 gold"); nothing owed, nothing on the pier.
//   aboard        what `aboard()` says is on the first boat stands on her deck forward of her mast, and goes
//                 there from the pier in one arc when it is loaded beside her.
//   carried up    while the voyage's errand carries (`relighting.carry`), it rides in the dinghy before the
//                 rower; up the rock it is the rower's own load (a cask on his shoulder, a hod of blocks: the
//                 sea's boat.system.ts); set down, it is ./plain.show.ts's at the foot.
//   the gift      the rules' `lighthouseGift` (once in a save, at the relight): its line in the sea's own pill
//                 over the tower once the lamp has flared, the lighthouse's own (`<name>.gift`) when it has one,
//                 else the plain "From its store: 12 blocks"; blocks fly to the Blocks count as a find's do.
//
// Nothing here is saved, and nothing is shown again on a later visit: the gift's line follows the event only.
// Caps: 4 casks and one pile on the pier, the same on her deck and in the dinghy.

import { CELL_H } from '@/core/grid';
import type { Mat4Like } from '@/core/mat4';
import type { Carried, Empire } from '@/empire/lights-api';
import { t } from '@/i18n';
import { defineSystem, type InstanceHandle, type LifeStage } from '@/life/api';
import { empireOf } from '@/life/lights/empire';
import { riseTo } from '@/life/lights/gold.system';
import { groundY } from '@/life/lights/paths';
import { hullOf, torchAt } from '@/life/lights/sea/boat.system';
import { RIG } from '@/life/lights/sea/meshes';
import { sayAtSea, seaOf } from '@/life/lights/sea/show';
import { arc, easeInOut } from '@/life/motion/ease';
import { mulInto, place } from '@/life/motion/pose';
import { blockPileMesh, caskMesh } from '@/parts/lights/finds';
import type { ShapePlan } from '@/resolve/plan';
import { CARRIED, pierLoads, pierSpot, type PierLoad } from './price';
import lines from './price.lines';
import { lampOf } from './slot';

const HIDDEN: Mat4Like = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, -60, 0, 1];
/** The most casks drawn in one place. */
const CASKS = 4;
/** Seconds between looks at the rules (a change is looked at at once). */
const LOOK = 0.25;
/** A boatload goes from the pier to her deck in one arc: seconds, how high; only if she lies this near. */
const ABOARD = { seconds: 0.7, high: 0.9, near: 12 } as const;
/**
 * The gift's line: seconds after the rules give it (the lamp has flared by then), seconds it stays, how high over
 * the rock at a plain tower, and how far over the top of a lamp a lighthouse's own drawing says (../slot.ts `lampOf`).
 */
const GIFT = { after: 2.6, life: 6, y: 5.4, clear: 0.75, cards: 8 } as const;
/** A thing's size on her deck and in the rower's arms, of its size on the pier. */
const SMALL = 0.8;

interface State {
  stage: LifeStage;
  shape: ShapePlan | null;
  empire: Empire | null;
  offs: (() => void)[];
  again: number;
  loads: PierLoad[];
  aboard: Record<Carried, number>;
  /** A boatload on its way from the pier to her deck: seconds since, and from where. */
  flying: Partial<Record<Carried, { t: number; x: number; y: number; z: number }>>;
  pier: InstanceHandle[];
  pile: InstanceHandle | null;
  deck: InstanceHandle[];
  deckPile: InstanceHandle | null;
  /** Gifts waiting to be named: seconds until, the blocks that came with it. */
  gifts: { id: string; name: string; wait: number; blocks: number }[];
  unsay: (() => void) | null;
  m: number[];
  m2: number[];
}

/** The gift's line: the lighthouse's own when its lines have one, else the plain one (its blocks). */
export function giftLine(name: string, blocks: number): string | null {
  const own = `${name}.gift`;
  const said = t(own, { n: blocks });
  if (said !== own) return said;
  return blocks > 0 ? lines.line('price.gift', { n: blocks }) : null;
}

function listen(st: State, e: Empire | null): void {
  for (const off of st.offs) off();
  st.offs = [];
  st.empire = e;
  st.again = 0;
  st.gifts = [];
  if (!e) return;
  const has = e.aboard();
  st.aboard = { oil: has.oil, blocks: has.blocks };
  st.offs.push(
    e.on('changed', () => (st.again = 0)),
    e.on('lighthouseGift', (p) => st.gifts.push({ id: p.id, name: p.name, wait: GIFT.after, blocks: 0 })),
    // (The gift's blocks are told beside it, before or after: they are the last gift's.)
    e.on('blocks', (p) => {
      if (p.why !== 'lighthouse') return;
      const g = st.gifts[st.gifts.length - 1];
      if (g) g.blocks += p.n;
      else st.gifts.push({ id: '', name: '', wait: GIFT.after, blocks: p.n });
    }),
    e.on('lighthouseGift', (p) => {
      // (Blocks told first: they wait under no name; this is their lighthouse.)
      const loose = st.gifts.findIndex((g) => g.id === '');
      if (loose < 0) return;
      const [g] = st.gifts.splice(loose, 1);
      const mine = st.gifts.find((q) => q.id === p.id);
      if (mine && g) mine.blocks += g.blocks;
    }),
  );
}

/** Name a gift: the pill over its tower, and its blocks flying to the count. */
function nameGift(st: State, g: State['gifts'][number]): void {
  const e = st.empire;
  const l = e?.lighthouses().find((q) => q.id === g.id);
  if (!l) return;
  const text = giftLine(g.name, g.blocks);
  const x = Math.floor(l.x) + 0.5, z = Math.floor(l.z) + 0.5;
  const y = Math.max(CELL_H, groundY(st.shape, l.x, l.z));
  if (text) {
    st.unsay?.();
    const own = lampOf(l.n);
    st.unsay = sayAtSea({ ui: 'sea-gift', text, x, y: y + (own ? Math.max(GIFT.y, own.top + GIFT.clear) : GIFT.y), z, life: GIFT.life }, st.stage);
  }
  if (g.blocks > 0) riseTo(st.stage, x, y + 1.2, z, Math.min(GIFT.cards, g.blocks), { card: 'blocks', big: 1.25, up: 1.6 });
}

export default defineSystem<State>({
  id: 'lights.lighthouses.price',
  order: 45,
  create: (ctx) => ({
    stage: ctx.stage, shape: null, empire: null, offs: [], again: 0, loads: [], aboard: { oil: 0, blocks: 0 }, flying: {}, pier: [], pile: null, deck: [], deckPile: null, gifts: [], unsay: null,
    m: new Array<number>(16).fill(0), m2: new Array<number>(16).fill(0),
  }),
  sync(st, next) {
    st.shape = next.shape;
  },
  update(st, dt) {
    const e = empireOf(st.stage) as unknown as Empire | null;
    if (e !== st.empire) listen(st, e);
    const show = seaOf(st.stage);
    const hull = hullOf(st.stage);
    const pier = show?.pier ?? null;
    const base = pier?.quay ?? pier;
    const pierY = base ? Math.max(CELL_H, groundY(st.shape, base.x, base.z)) : 0;
    if (e && (st.again -= dt) <= 0) {
      st.again = LOOK;
      st.loads = pierLoads(e);
      const has = e.aboard();
      const mine = has.craft === 'first';
      for (const what of CARRIED) {
        const n = mine ? has[what] : 0;
        // More aboard than a moment ago, and she lies by the pier: it goes over in an arc.
        if (n > st.aboard[what] && pier && hull && Math.hypot(hull.x - pier.x, hull.z - pier.z) <= ABOARD.near) {
          const from = pierSpot(pier, what, st.loads.length > 1 || CARRIED.some((w) => w !== what && st.flying[w]));
          st.flying[what] = { t: 0, x: from.x, y: pierY, z: from.z };
        }
        st.aboard[what] = n;
      }
    }
    // ── a gift named once ──
    for (let i = st.gifts.length - 1; i >= 0; i--) {
      const g = st.gifts[i]!;
      if ((g.wait -= dt) > 0) continue;
      st.gifts.splice(i, 1);
      if (g.id !== '') nameGift(st, g);
    }
    // ── on the pier ──
    const both = st.loads.length > 1;
    const oil = e && pier ? st.loads.find((l) => l.what === 'oil') : undefined;
    const casks = oil ? Math.min(CASKS, Math.max(oil.n, Math.min(2, oil.left))) : 0;
    for (let i = 0; i < Math.max(casks, st.pier.length); i++) {
      if (i >= casks || !pier) {
        st.pier[i]?.setMatrix(HIDDEN);
        continue;
      }
      const at = pierSpot(pier, 'oil', both);
      // Side by side across the pier (with the blocks beside them: one before the other).
      const off = (i - (casks - 1) / 2) * 0.38;
      const ax = both ? pier.seaward.x : pier.seaward.z, az = both ? pier.seaward.z : -pier.seaward.x;
      (st.pier[i] ??= st.stage.spawnMesh(caskMesh(), HIDDEN)).setMatrix(place(at.x + ax * off, pierY, at.z + az * off, 0.5 + i * 1.9, 1, 1, 1, st.m));
    }
    const blocks = e && pier ? st.loads.find((l) => l.what === 'blocks') : undefined;
    if (blocks && pier) {
      const at = pierSpot(pier, 'blocks', both);
      (st.pile ??= st.stage.spawnMesh(blockPileMesh(), HIDDEN)).setMatrix(place(at.x, pierY, at.z, Math.atan2(pier.seaward.z, -pier.seaward.x), 1, 1, 1, st.m));
    } else st.pile?.setMatrix(HIDDEN);
    // ── aboard, in the dinghy, on his shoulder ──
    const carry = show?.voyage.relighting?.carry ?? null;
    const torch = carry ? torchAt(st.stage) : null;
    const r = show?.voyage.relighting ?? null;
    const along = (RIG.mastZ + RIG.bow - 0.5) / 2 + 0.05;
    const deckAt = (i: number, n: number): [number, number, number] => [(i % 2 === 0 ? -1 : 1) * (n > 1 ? 0.19 : 0), RIG.seat.y + 0.02, along - Math.floor(i / 2) * 0.3];
    const onDeck = hull ? Math.min(CASKS, st.aboard.oil) : 0;
    for (let i = 0; i < Math.max(onDeck, st.deck.length); i++) {
      if (i >= onDeck || !hull) {
        st.deck[i]?.setMatrix(HIDDEN);
        continue;
      }
      const h = (st.deck[i] ??= st.stage.spawnMesh(caskMesh(), HIDDEN));
      const [lx, ly, lz] = deckAt(i, onDeck);
      const fl = st.flying.oil;
      if (carry && r && i < carry.oil) {
        // Out of her and ashore with the rower: before him in the dinghy; up the rock he bears it himself.
        if (!torch || r.phase !== 'row') h.setMatrix(HIDDEN);
        else {
          const d = Math.hypot(r.shore.x - r.from.x, r.shore.z - r.from.z) || 1;
          const fx = (r.shore.x - r.from.x) / d, fz = (r.shore.z - r.from.z) / d;
          h.setMatrix(place(torch.x + fx * (0.3 + i * 0.24), torch.y - 0.62, torch.z + fz * (0.3 + i * 0.24), i, SMALL, SMALL, SMALL, st.m));
        }
      } else if (fl) {
        const u = Math.min(1, fl.t / ABOARD.seconds), k = easeInOut(u);
        const tx = hull.x + Math.sin(hull.yaw) * lz + Math.cos(hull.yaw) * lx, tz = hull.z + Math.cos(hull.yaw) * lz - Math.sin(hull.yaw) * lx;
        const size = 1 + (SMALL - 1) * k;
        h.setMatrix(place(fl.x + (tx - fl.x) * k, fl.y + (hull.y + ly - fl.y) * k + arc(u) * ABOARD.high, fl.z + (tz - fl.z) * k, i * 1.9 + u * 3, size, size, size, st.m));
      } else h.setMatrix(mulInto(st.m2, hull.m, place(lx, ly, lz, 0.4 + i * 1.9, SMALL, SMALL, SMALL, st.m)));
    }
    if (hull && st.aboard.blocks > 0) {
      const h = (st.deckPile ??= st.stage.spawnMesh(blockPileMesh(), HIDDEN));
      const fl = st.flying.blocks;
      const lz = along - (onDeck > 0 ? 0.42 : 0.1);
      if (carry && r && carry.blocks > 0) {
        if (!torch || r.phase !== 'row') h.setMatrix(HIDDEN);
        else h.setMatrix(place(torch.x, torch.y - 0.62, torch.z, 0.4, SMALL, SMALL, SMALL, st.m));
      } else if (fl) {
        const u = Math.min(1, fl.t / ABOARD.seconds), k = easeInOut(u);
        const tx = hull.x + Math.sin(hull.yaw) * lz, tz = hull.z + Math.cos(hull.yaw) * lz;
        h.setMatrix(place(fl.x + (tx - fl.x) * k, fl.y + (hull.y + RIG.seat.y - fl.y) * k + arc(u) * ABOARD.high, fl.z + (tz - fl.z) * k, u * 2, 1 + (SMALL - 1) * k, 1 + (SMALL - 1) * k, 1 + (SMALL - 1) * k, st.m));
      } else h.setMatrix(mulInto(st.m2, hull.m, place(0, RIG.seat.y + 0.02, lz, 0.2, SMALL, SMALL, SMALL, st.m)));
    } else st.deckPile?.setMatrix(HIDDEN);
    for (const what of CARRIED) {
      const fl = st.flying[what];
      if (fl && (fl.t += dt) >= ABOARD.seconds) delete st.flying[what];
    }
  },
  dispose(st) {
    for (const off of st.offs) off();
    for (const h of [...st.pier, ...st.deck]) h.release();
    st.pile?.release();
    st.deckPile?.release();
    st.unsay?.();
  },
});
