// The treasure hunt as it is played (Sea 42). Owner: Sea.
//
//   to be found   the next map drifts in her way as she sails: a bottle, a chest among timbers, a gift on a raft (./meshes.ts),
//                 rocking on the water under a ray of light. She sails to it and it comes aboard; a captain beaten may have it in
//                 his chest too
//   in hand       it unrolls (./card.ts), and its X is laid (./lay.ts). (World 25) An ordinary mission: one row that says what the chest
//                 pays, a pin at the X, after every other until she picks it. No way is drawn: only the X, in its shaft of light
//   at the X      E hauls it up (../acts/treasure.act.ts): ./haul.ts. Then a quarter of the great map is shown laid with the
//                 others
//   ever after    the Moon Pool (./pool.ts) and the old whale (./old-whale.ts)
//
// Every frame costs a few distances. Nothing is made before it is near.

import { SEA_Y } from '@/core/grid';
import type { Mat4 } from '@/core/mat4';
import treasureLines from './treasure.lines';
import { contentOf } from '@/empire/lights/shared/content';
import type { ShapePlan } from '@/resolve/plan';
import { defineSystem, type InstanceHandle, type LifeStage } from '@/life/api';
import { wakeRing } from '@/life/lights/sea/wake.show';
import { empireOf } from '@/life/lights/empire';
import { dropOpen } from '@/life/lights/fighting/wonder-gifts/drop-card';
import giftRules from '@/life/lights/fighting/wonder-gifts/wonder-gifts.rules';
import duelRules from '@/life/lights/fighting/duel/duel.rules';
import wreckageRules from '@/life/lights/fighting/wreckage/wreckage.rules';
import { groundY } from '@/life/lights/paths';
import { Fx } from '@/life/lights/sea/acts/gun.show';
import { seaOf } from '@/life/lights/sea/show';
import { momentOf, soundAt } from '@/life/lights/sound/hooks';
import { passLine } from '@/life/lights/tag/passing';
import { addTodos, type TodoLine } from '@/life/lights/todo';
import { appView, facingCamera, mapK } from '@/life/lights/view';
import { arc, easeInOut, lerp } from '@/life/motion/ease';
import { fly, place } from '@/life/motion/pose';
import { watersOf, type Waters } from '../life/waters';
import { splash } from '../life/splash';
import { TOWERS } from '@/world/big/towers';
import { MapCard, seedOf, useTreasureKeys, type CardAsk } from './card';
import { glintMesh } from './glint';
import { Haul } from './haul';
import { endHunt, huntOf, type Hunt } from './hunt';
import { GREAT, mapOf, QUARTERS, type How, type MapDef, type P } from './maps';
import { bigBottleMesh, chestShutMesh, giftMesh, scrollMesh, shaftMesh } from './meshes';
import { OldWhale } from './old-whale';
import { Pool } from './pool';
import { Cross, HIDDEN } from './cross';
import itemRules from './items.rules';
import treasure, { type Ask, type Treasure } from './treasure.rules';

/** Columns off at which a map adrift is drawn; seconds the parchment stays open by itself; seconds a map takes to come aboard. */
const NEAR = 110, LOOK = 3.6, ABOARD = 1.05;
/** Seconds between two tries to lay a thing; seconds her way is remembered over; columns a second under which she is not under way. */
const TRY = 2.5, WAY = 15, UNDER_WAY = 0.8;
const DECK = SEA_Y + 1.1;
/** (Sea 45) How much further she sees by night with the jar of fireflies up. */
const SEES = 2;

type Later = { what: 'found' } | { what: 'quarter' };

interface State {
  stage: LifeStage;
  hunt: Hunt;
  fx: Fx;
  cross: Cross;
  card: MapCard;
  api: Treasure | null;
  shape: ShapePlan | null;
  waters: Waters | null;
  terrain: ShapePlan['terrain'] | null;
  adrift: { how: How; h: InstanceHandle; ray: InstanceHandle } | null;
  /** A map coming aboard. */
  aboard: { h: InstanceHandle; from: P; t: number } | null;
  later: Later | null;
  /** Maps dug as last seen (−1: not looked yet). */
  dug: number;
  haul: Haul | null;
  pool: Pool | null;
  whale: OldWhale | null;
  /** Seconds since the bell was rung for the whale (null: not now). */
  bell: number | null;
  /** Seconds before a thing is tried to be laid again; how far the X is drawn; which way she has been going (columns a second). */
  again: number;
  drawn: number;
  going: P;
  seenWreck: number;
  seenPrize: number;
  /** What the lead says was said for this map. */
  told: string;
  glint: number;
  untodo: (() => void) | null;
  helm: boolean;
  her: P;
}

const M: Mat4 = new Array<number>(16).fill(0);

function pictureOf(st: State, api: Treasure): CardAsk | null {
  const m = api.up, x = st.hunt.x;
  if (m && x)
    return {
      title: treasureLines.line(m === GREAT ? 'treasure.great-title' : 'treasure.title'),
      picture: { her: { ...st.her }, x, hint: m.hint, watched: TOWERS, ground: api.ground, seed: seedOf(m.id) },
      quarters: m === GREAT ? QUARTERS : null,
    };
  return api.quarters > 0 && !api.dug.includes(GREAT.id) ? piecesOf(api) : null;
}

/** Where the great map's quarters show, before its X is laid: the middle of the world. */
const PIECES: P = { x: 520, z: 500 };
/** The pieces of the great map she has, laid together. */
function piecesOf(api: Treasure): CardAsk {
  return {
    title: treasureLines.line('treasure.quarter', { n: api.quarters, of: QUARTERS }),
    picture: { her: null, x: PIECES, hint: GREAT.hint, watched: [], ground: api.ground, seed: seedOf(GREAT.id) },
    quarters: api.quarters,
  };
}

function hideAdrift(st: State): void {
  if (!st.adrift) return;
  st.adrift.h.release();
  st.adrift.ray.release();
  st.adrift = null;
}

/** The map to be found, where it lies: rocking, a ray of light over it, a glint now and then. */
function drawAdrift(st: State, api: Treasure, at: P | null, dt: number, s: number): void {
  const m = api.next;
  if (!at || !m?.how || Math.hypot(at.x - st.her.x, at.z - st.her.z) > NEAR || mapK() > 0.6) return hideAdrift(st);
  const how: How = m.how;
  if (st.adrift?.how !== how) {
    hideAdrift(st);
    const mesh = how === 'bottle' ? bigBottleMesh() : how === 'gift' ? giftMesh() : chestShutMesh();
    st.adrift = { how, h: st.stage.spawnMesh(mesh, HIDDEN), ray: st.stage.spawnMesh(shaftMesh(), HIDDEN) };
    st.adrift.ray.setParams(0.75, 0, -2);
  }
  const a = st.adrift!, bob = 0.07 * Math.sin(s * 1.7);
  const size = how === 'gift' ? 1.35 : how === 'bottle' ? 1.25 : 1.15;
  fly(at.x, SEA_Y + bob + (how === 'bottle' ? 0.05 : how === 'gift' ? 0.02 : -0.22), at.z, 0.7 + 0.25 * Math.sin(s * 0.31), 0.1 * Math.sin(s * 1.3), 0.13 * Math.sin(s * 1.05 + 1), size, M);
  a.h.setMatrix(M);
  a.ray.setMatrix(place(at.x, SEA_Y + 0.15, at.z, s * 0.2, 2.2, 10, 2.2, M));
  if ((st.glint -= dt) <= 0) {
    st.glint = 1.6;
    const gx = at.x + 0.5 * Math.sin(s * 7), gz = at.z + 0.5 * Math.cos(s * 5);
    st.fx.play('treasure-glint', glintMesh, 0.8, (t, m2) => void facingCamera(gx, SEA_Y + 1 + 0.4 * t, gz, Math.max(0.001, 0.8 * arc(t)), m2));
    wakeRing(st.stage, at.x, at.z, 0.7, 1.5, 1.8);
  }
}

/** It leaves where it lay and comes to her hand over her rail. */
function takeAboard(st: State, from: P): void {
  hideAdrift(st);
  splash(st.fx, st.stage, from.x, from.z, 0.6);
  soundAt(st.stage, 'splash', from);
  momentOf(st.stage, 'mission');
  st.aboard?.h.release();
  st.aboard = { h: st.stage.spawnMesh(scrollMesh(), HIDDEN), from: { ...from }, t: 0 };
}

function drawAboard(st: State, dt: number): void {
  const a = st.aboard;
  if (!a) return;
  a.t += dt / ABOARD;
  if (a.t >= 1) {
    a.h.release();
    st.aboard = null;
    st.later = { what: 'found' };
    return;
  }
  const e = easeInOut(a.t);
  fly(lerp(a.from.x, st.her.x, e), lerp(SEA_Y + 0.4, DECK + 0.6, e) + 2.6 * arc(e), lerp(a.from.z, st.her.z, e), a.t * 5, a.t * 4, 0, 2.6 * Math.min(1, a.t * 5) * (1 - 0.55 * e), M);
  a.h.setMatrix(M);
}

/** What the rules ask of the voyage to lay a thing. */
function askOf(st: State, sea: NonNullable<ReturnType<typeof seaOf>>): Ask {
  const v = sea.voyage, d = Math.hypot(st.going.x, st.going.z);
  return { way: (a, b) => v.way(a, b), seen: sea.seen ?? (() => false), home: v.berth, her: { ...st.her }, to: d > 0.15 ? { x: st.going.x / d, z: st.going.z / d } : null };
}

function startHaul(st: State, m: MapDef, api: Treasure): void {
  const s = api.spot(m.id);
  if (!s) return;
  const thing = m.thing;
  if (thing === 'whale') {
    st.bell = 0;
    soundAt(st.stage, 'bell', st.her);
    soundAt(st.stage, 'bell', st.her, { wait: 1.1 });
    return;
  }
  if (thing !== 'moonpool') st.hunt.held = thing;
  const at = { x: s.x, z: s.z, y: s.land ? groundY(st.shape, s.x, s.z) : SEA_Y, land: s.land };
  st.haul?.release();
  st.hunt.dig = { ...at, t: 0 };
  api.haul(true);
  const item = thing === 'moonpool' ? null : thing, gifts = contentOf(empireOf(st.stage)!, giftRules);
  st.haul = new Haul(st.stage, st.fx, m, at, {
    her: () => ({ x: st.her.x, z: st.her.z, y: DECK + 0.8 }),
    eye() {
      const v = appView();
      const e = (v?.getEyeCamera?.() as { yaw: number } | null | undefined) ?? v?.getCamera?.();
      // (A pose at yaw 0 faces +Z; an eye at yaw 0 stands there and looks back along it.)
      return ((e?.yaw ?? 45) * Math.PI) / 180;
    },
    // (Sea 45) An item's name is on its card, with the ship it goes on; the pool's is said.
    named: () => (item ? gifts?.found(item) : void passLine(st.stage, { key: 'treasure-got', text: treasureLines.line('treasure.got', { thing: treasureLines.line(`treasure.${thing}`) }), life: 4 })),
    open: () => void api.spill(),
    asking: () => item !== null && dropOpen(),
    landed: () => {
      st.hunt.held = null;
      if (thing === 'moonpool') openPool(st, api, true);
    },
  });
}

function openPool(st: State, api: Treasure, now: boolean): void {
  const s = api.spot('moonpool');
  if (!s || st.pool) return;
  st.hunt.pool = { x: s.x, z: s.z };
  st.pool = new Pool(st.stage, s, now, (x, z) => api.ground(Math.floor(x), Math.floor(z)) === 0);
}

/** A map adrift ahead of her is said, once each, when nothing else is being shown. */
function sayLead(st: State, api: Treasure): void {
  const n = api.next, l = api.lead;
  if (!n || !l || st.told === n.id || Math.hypot(l.x - st.her.x, l.z - st.her.z) > NEAR) return;
  st.told = n.id;
  passLine(st.stage, { key: 'treasure-lead', text: treasureLines.line('treasure.lead'), life: 5 });
}

/** (World 25) The one row: what the chest pays. It can wait, so it is after every other until she picks it. */
function rows(st: State): TodoLine[] {
  const api = st.api, m = api?.up, s = m && api?.spot(m.id);
  if (!api || !s) return [];
  return [{ id: 'treasure', text: m === GREAT ? treasureLines.line('treasure.go-great') : treasureLines.line('treasure.go', { n: api.holds.toLocaleString() }), picture: 'guide', at: { x: s.x, z: s.z }, waits: true }];
}

/** (Sea 50) The map just given her (out of a wreck) unrolls, as one taken up from the water does. */
const shown = new WeakMap<LifeStage, State>();
export function unrollMap(stage: LifeStage): void {
  const st = shown.get(stage);
  if (st) st.later = { what: 'found' };
}

export default defineSystem<State>({
  id: 'lights.treasure',
  // (Before the ships are dressed: what is held up over its chest is not on her that frame.)
  order: -5,
  create(ctx) {
    const st: State = {
      stage: ctx.stage, hunt: huntOf(ctx.stage), fx: new Fx(ctx.stage), cross: null as unknown as Cross, card: null as unknown as MapCard, api: null, shape: null, waters: null, terrain: null,
      adrift: null, aboard: null, later: null, dug: -1, haul: null, pool: null, whale: null, bell: null, again: 0, drawn: 0, going: { x: 0, z: 0 }, seenWreck: 0, seenPrize: 0, told: '', glint: 0, untodo: null, helm: false, her: { x: 0, z: 0 },
    };
    st.cross = new Cross(ctx.stage, st.fx);
    st.card = new MapCard(
      {
        ask: () => (st.api ? pictureOf(st, st.api) : null),
        frame: () => (globalThis as { __lc?: { jobs?: { frame?: { escapeFirst: (() => boolean) | null } } } }).__lc?.jobs?.frame,
        sound: (open) => soundAt(st.stage, 'sail', null, { gain: 0.5, rate: open ? 1.7 : 2.1 }),
      },
      typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches,
    );
    shown.set(ctx.stage, st);
    return st;
  },
  sync(st, next) {
    st.shape = next.shape;
    const terrain = next.shape.terrain;
    if (terrain === st.terrain) return;
    st.terrain = terrain;
    st.waters = terrain.shelf ? watersOf(terrain) : null;
  },
  update(st, dt, signals) {
    const empire = empireOf(st.stage), sea = seaOf(st.stage), v = sea?.voyage;
    const api = empire ? contentOf(empire, treasure) : null;
    if (!empire || !v || !api || !v.repaired || !st.waters) return;
    const s = signals.time.seconds, helm = v.helm;
    if (!st.api) {
      st.untodo = addTodos(st.stage, () => rows(st));
      useTreasureKeys((e) => st.helm && st.card.key(e));
    }
    st.api = api;
    st.helm = helm;
    // Which way she has been going, over the last while (a helm taken elsewhere is no way sailed).
    const [dx, dz] = [v.boat.x - st.her.x, v.boat.z - st.her.z], k = Math.min(1, dt / WAY), moved = Math.hypot(dx, dz);
    if (helm && dt > 0 && moved < 4) st.going = { x: st.going.x + (dx / dt - st.going.x) * k, z: st.going.z + (dz / dt - st.going.z) * k };
    else if (moved >= 4) st.going = { x: 0, z: 0 };
    st.her.x = v.boat.x;
    st.her.z = v.boat.z;
    // The fireflies: she sees far round her in the dark.
    st.hunt.sees = helm && signals.time.light < 0.5 && contentOf(empire, itemRules)?.wears(v.craft, 'fireflies') ? SEES : 1;
    if (st.dug < 0) {
      st.dug = api.dug.length;
      // (What was hers already is not hauled up again; its lead was said before.)
      if (api.dug.includes('moonpool')) openPool(st, api, false);
      // (Left while a chest was coming up: its gold is hers all the same.)
      if (api.purse) api.spill();
      const w = contentOf(empire, wreckageRules);
      st.seenWreck = w ? Math.max(0, ...w.taken.map((t) => t.at)) : 0;
    }
    // The X of a map found; else the next map, in her way while she is under way and nothing hunts her.
    if ((st.again -= dt) <= 0 && (api.up ? !api.spot(api.up.id) : helm && !sea.fighting && !st.haul && Math.abs(v.boat.speed) > UNDER_WAY)) {
      st.again = TRY;
      if (api.up) api.lay(askOf(st, sea));
      else api.drift(askOf(st, sea));
    }
    const lead = api.lead;
    if (helm && !st.haul) {
      const from = lead ? { x: lead.x, z: lead.z } : null;
      if (from && api.sail(v.boat.x, v.boat.z)) {
        takeAboard(st, from);
        st.again = 0;
      } else if (api.next?.how === 'captain') captains(st, api, empire);
    }
    // Something was hauled up.
    if (api.dug.length > st.dug) {
      const m = mapOf(api.dug[api.dug.length - 1]!);
      st.dug = api.dug.length;
      st.card.close();
      if (m) startHaul(st, m, api);
    }
    const busy = !!st.haul || !!st.aboard || st.bell !== null;
    const x = api.up ? api.spot(api.up.id) : null;
    if (st.hunt.x?.x !== x?.x || st.hunt.x?.z !== x?.z) st.hunt.x = x && { x: x.x, z: x.z };
    st.drawn = x && !busy ? Math.min(1, st.drawn + dt * 1.6) : 0;
    st.cross.step(x, x?.land ? groundY(st.shape, x.x, x.z) + 0.03 : SEA_Y + 0.016, mapK() > 0.5 ? 0 : st.drawn, st.her, x ? Math.atan2(x.x - x.lie.x, x.z - x.lie.z) : 0, dt, s);
    drawAdrift(st, api, busy ? null : lead, dt, s);
    drawAboard(st, dt);
    if (st.haul && st.hunt.dig) st.hunt.dig.t = st.haul.t;
    if (st.haul && !st.haul.step(dt, s, signals.time.light)) {
      const quarter = st.haul.def.quarter;
      st.haul.release();
      st.haul = null;
      st.hunt.dig = null;
      api.haul(false);
      if (quarter) st.later = { what: 'quarter' };
    }
    st.pool?.step(dt, s, st.her);
    whaleStep(st, api, dt, s, v, signals.wind(v.boat.x, v.boat.z), !!sea.fighting);
    // The parchment, once nothing else is asked of her eyes.
    if (st.later && helm && !busy && !sea.fighting && (st.later.what === 'quarter' || st.hunt.x)) {
      const ask = st.later.what === 'found' || api.up === GREAT ? pictureOf(st, api) : piecesOf(api);
      st.later = null;
      if (ask) st.card.show({ ...ask, life: LOOK });
    }
    if (helm && !busy && !st.later && !st.card.open && !sea.fighting) sayLead(st, api);
    st.card.tagShown(helm && !busy && !!(api.up || (api.quarters > 0 && !api.dug.includes(GREAT.id))));
    st.card.step(dt, helm);
    st.fx.step(dt);
  },
  dispose(st) {
    st.untodo?.();
    if (st.api) useTreasureKeys(null);
    hideAdrift(st);
    st.aboard?.h.release();
    st.haul?.release();
    st.pool?.release();
    st.whale?.release();
    st.cross.release();
    st.card.dispose();
    st.fx.release();
    endHunt(st.stage);
  },
});

/** A captain beaten: his wreckage taken, or he himself a prize. His sea chest has the next map in it. */
function captains(st: State, api: Treasure, empire: object): void {
  const w = contentOf(empire, wreckageRules), d = contentOf(empire, duelRules);
  let from: P | null = null;
  for (const t of w?.taken ?? [])
    if (t.at > st.seenWreck) {
      st.seenWreck = t.at;
      if (t.wreck.from === 'foe') from = { x: t.wreck.x, z: t.wreck.z };
    }
  for (const t of d?.told ?? [])
    if (t.what === 'taken' && t.at > st.seenPrize) {
      st.seenPrize = t.at;
      from = { x: st.her.x + 2, z: st.her.z + 2 };
    }
  if (from && api.captain()) takeAboard(st, from);
}

/** The bell, and the whale that comes to it; ever after, the whale beside her. */
function whaleStep(st: State, api: Treasure, dt: number, s: number, v: { boat: { x: number; z: number; heading: number; speed: number }; helm: boolean }, wind: { dirX: number; dirZ: number; strength: number }, fighting: boolean): void {
  if (!api.has('whale') || !st.waters) return;
  const b = { x: v.boat.x, z: v.boat.z, yaw: (v.boat.heading * Math.PI) / 180 + Math.PI, speed: v.boat.speed };
  if (st.bell !== null) {
    const was = st.bell;
    st.bell += dt;
    // (Rings where it will come up, wider each time.)
    if (was === 0) {
      st.whale ??= new OldWhale(st.stage, st.fx);
      const up = st.whale.call(st.waters, b) ? st.whale : null;
      if (up) st.hunt.dig = { x: up.x, y: SEA_Y, z: up.z, land: false, t: 0, whale: true };
    }
    if (st.hunt.dig?.whale) {
      st.hunt.dig.t = st.bell;
      if (st.bell > 8.6) st.hunt.dig = null;
    }
    for (const [at, r] of [[1.4, 1.2], [2, 1.8], [2.6, 2.4]] as const)
      if (was < at && st.bell >= at && st.whale) wakeRing(st.stage, st.whale.x, st.whale.z, r, 3, 2.2);
    if (st.bell < 3.2) return;
    if (was < 10 && st.bell >= 10) passLine(st.stage, { key: 'treasure-got', text: treasureLines.line('treasure.got', { thing: treasureLines.line('treasure.whale') }), life: 5 });
    if (st.bell > 12) st.bell = null;
  }
  st.whale ??= new OldWhale(st.stage, st.fx);
  st.whale.step(dt, s, st.waters, b, v.helm && (!fighting || st.bell !== null) && mapK() < 0.6, { x: wind.dirX * 0.25 * wind.strength, z: wind.dirZ * 0.25 * wind.strength });
}

