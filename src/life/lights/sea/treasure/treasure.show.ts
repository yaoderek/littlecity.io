// The treasure hunt as it is played (Sea 42). Owner: Sea.
//
//   to be found   the next map lies where its place says: a bottle, a chest among timbers, a gift on a raft (./meshes.ts),
//                 rocking on the water. She sails to it and it comes aboard; a captain beaten may have it in his chest too
//   in hand       it unrolls (./card.ts), and its route is laid on the sea before her (./trail.ts), on the helm's chart
//                 (./hunt.ts, ../chart/chart.ts) and on the big map (./map.show.ts). It is asked again only when she has
//                 strayed from it. One row in the Missions, the next thing on the way
//   at the X      E hauls it up (../acts/treasure.act.ts): ./haul.ts. Then a quarter of the great map is shown laid with the
//                 others, and where the next map lies is said
//   ever after    the Moon Pool (./pool.ts) and the old whale (./old-whale.ts)
//
// Every frame costs two distances and a look along 24 points of the line. Nothing is made before it is near.

import { SEA_Y } from '@/core/grid';
import type { Mat4 } from '@/core/mat4';
import treasureLines from './treasure.lines';
import { contentOf } from '@/empire/lights/shared/content';
import { t as say } from '@/i18n';
import type { ShapePlan } from '@/resolve/plan';
import { defineSystem, type InstanceHandle, type LifeStage } from '@/life/api';
import { wakeRing } from '@/life/lights/sea/wake.show';
import { phoneSized } from '@/life/quality';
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
import { glintMesh, Haul } from './haul';
import { endHunt, huntOf, type Hunt } from './hunt';
import { GREAT, mapOf, QUARTERS, type How, type MapDef, type P } from './maps';
import { bigBottleMesh, chestShutMesh, giftMesh, scrollMesh, shineMesh } from './meshes';
import { OldWhale } from './old-whale';
import { Pool } from './pool';
import { clearOf, follow, plot, ROUTE } from './route';
import { HIDDEN, Trail } from './trail';
import itemRules from './items.rules';
import treasure, { TREASURE, type Treasure } from './treasure.rules';

/** Columns off at which a map adrift is drawn; seconds the parchment stays open by itself; seconds a map takes to come aboard. */
const NEAR = 110, LOOK = 3.6, ABOARD = 1.05;
const DECK = SEA_Y + 1.1;
/** (Sea 45) How much further she sees by night with the jar of fireflies up. */
const SEES = 2;

type Later = { what: 'found' } | { what: 'quarter' };

interface State {
  stage: LifeStage;
  hunt: Hunt;
  fx: Fx;
  trail: Trail;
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
  /** The map whose route is drawn, its leg then, and the seconds before it may be asked again. */
  of: string;
  leg: number;
  again: number;
  cross: number;
  seenWreck: number;
  seenPrize: number;
  /** What the lead says was said for this map. */
  told: string;
  glint: number;
  untodo: (() => void) | null;
  helm: boolean;
  her: P;
}

const cap = (s: string): string => s.charAt(0).toLocaleUpperCase() + s.slice(1);
const M: Mat4 = new Array<number>(16).fill(0);

/** Where the next map lies, in words. */
export function leadLine(m: MapDef): string {
  const l = m.lies!;
  return l.at === 'town' ? treasureLines.line('treasure.lead-home') : treasureLines.line(`treasure.lead-${l.how}`, { place: cap(say(l.place)) });
}

function pictureOf(st: State, api: Treasure): CardAsk | null {
  const m = api.up, r = st.hunt.route, x = st.hunt.x;
  if (m && r && x)
    return {
      title: treasureLines.line(m === GREAT ? 'treasure.great-title' : 'treasure.title'),
      picture: { pts: r.pts.slice(r.at), x, by: api.spot(m.id)?.by.slice(api.leg).filter((p) => sight(m, p)) ?? [], hint: m.hint, watched: TOWERS, ground: api.ground, seed: seedOf(m.id) },
      quarters: m === GREAT ? QUARTERS : null,
    };
  const q = api.quarters;
  if (q > 0 && !api.dug.includes(GREAT.id)) return piecesOf(api);
  return null;
}

/** A point of the route is by something worth ringing, not only a bend round a foe (./lay.ts). */
const sight = (m: MapDef, p: P): boolean => m.by.some((q) => Math.hypot(q.x - p.x, q.z - p.z) < (q.off ?? 6) + 24);

/** The pieces of the great map she has, laid together. */
function piecesOf(api: Treasure): CardAsk {
  const x = GREAT.x as P;
  return {
    title: treasureLines.line('treasure.quarter', { n: api.quarters, of: QUARTERS }),
    picture: { pts: [{ x: x.x - 250, z: x.z - 170 }, { x: x.x + 250, z: x.z + 170 }], x, by: [], hint: GREAT.hint, watched: [], ground: api.ground, seed: seedOf(GREAT.id) },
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
  if (!at || !m?.lies || Math.hypot(at.x - st.her.x, at.z - st.her.z) > NEAR || mapK() > 0.6) return hideAdrift(st);
  const how: How = m.lies.how;
  if (st.adrift?.how !== how) {
    hideAdrift(st);
    const mesh = how === 'bottle' ? bigBottleMesh() : how === 'gift' ? giftMesh() : chestShutMesh();
    st.adrift = { how, h: st.stage.spawnMesh(mesh, HIDDEN), ray: st.stage.spawnMesh(shineMesh(), HIDDEN) };
  }
  const a = st.adrift!, bob = 0.07 * Math.sin(s * 1.7);
  const size = how === 'gift' ? 1.35 : how === 'bottle' ? 1.25 : 1.15;
  fly(at.x, SEA_Y + bob + (how === 'bottle' ? 0.05 : how === 'gift' ? 0.02 : -0.22), at.z, 0.7 + 0.25 * Math.sin(s * 0.31), 0.1 * Math.sin(s * 1.3), 0.13 * Math.sin(s * 1.05 + 1), size, M);
  a.h.setMatrix(M);
  a.ray.setMatrix(place(at.x, SEA_Y + 0.15, at.z, s * 0.2, 1.7, 3.4, 1.7, M));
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

const room = (api: Treasure): ReturnType<typeof clearOf> => clearOf((x, z) => api.ground(x, z) === 0);

/** The route kept: laid when there is none for this map, followed, asked again when she has strayed. */
function route(st: State, api: Treasure, v: NonNullable<ReturnType<typeof seaOf>>['voyage'], dt: number): void {
  const m = api.up, h = st.hunt, spot = m ? api.spot(m.id) : null;
  if (!m || !spot) {
    h.route = null;
    h.x = null;
    st.of = '';
    return;
  }
  if (!h.x || h.x.x !== spot.x || h.x.z !== spot.z) h.x = { x: spot.x, z: spot.z };
  st.again -= dt;
  const boat = v.boat;
  if (st.of !== m.id || !h.route) {
    if (st.again > 0 && st.of === m.id) return;
    st.of = m.id;
    st.leg = api.leg;
    st.again = ROUTE.again;
    h.route = plot((a, b) => v.way(a, b), boat, spot.by.slice(api.leg), spot.lie, null, room(api));
    return;
  }
  const r = h.route, off = follow(r, boat.x, boat.z);
  // What it goes by is behind her once she has been near it, or sailed past it along the line.
  const by = spot.by[api.leg];
  if (by && r.by.length && (r.at >= r.by[0]! || Math.hypot(by.x - boat.x, by.z - boat.z) < TREASURE.pass)) {
    api.pass(api.leg + 1);
    r.by.shift();
  }
  if (off > ROUTE.astray && st.again <= 0) {
    st.again = ROUTE.again;
    h.route = plot((a, b) => v.way(a, b), boat, spot.by.slice(api.leg), spot.lie, r, room(api)) ?? r;
  }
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

/** Where the next map lies is said, once each, when nothing else is being shown. */
function sayLead(st: State, api: Treasure): void {
  const n = api.next;
  if (!n || !api.lead || st.told === n.id) return;
  st.told = n.id;
  passLine(st.stage, { key: 'treasure-lead', text: leadLine(n), life: 6 });
}

function rows(st: State): TodoLine[] {
  const api = st.api;
  if (!api || (!st.helm && !api.found.length)) return [];
  const m = api.up;
  if (m) {
    const s = api.spot(m.id), by = s?.by[api.leg];
    return s ? [{ id: 'treasure', text: treasureLines.line('treasure.go'), picture: 'guide', at: by ?? { x: s.x, z: s.z }, hint: treasureLines.line(phoneSized() ? 'treasure.go-touch' : 'treasure.go-hint') }] : [];
  }
  const n = api.next;
  if (!n || !api.lead) return [];
  return [{ id: `treasure-lead-${n.id}`, text: leadLine(n), picture: 'guide', at: { x: api.lead.x, z: api.lead.z }, ...(n.lies?.how === 'captain' ? { hint: treasureLines.line('treasure.captain-hint') } : {}) }];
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
      stage: ctx.stage, hunt: huntOf(ctx.stage), fx: new Fx(ctx.stage), trail: new Trail(ctx.stage), card: null as unknown as MapCard, api: null, shape: null, waters: null, terrain: null,
      adrift: null, aboard: null, later: null, dug: -1, haul: null, pool: null, whale: null, bell: null, of: '', leg: 0, again: 0, cross: 0, seenWreck: 0, seenPrize: 0, told: '', glint: 0, untodo: null, helm: false, her: { x: 0, z: 0 },
    };
    st.card = new MapCard(
      {
        hunting: () => !!st.api?.up && !!st.hunt.x,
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
    // One thing laid a frame, and only when something is not.
    api.lay((a, b) => v.way(a, b), v.berth, v.boat);
    const lead = api.lead;
    st.hunt.lead = lead ? { x: lead.x, z: lead.z } : null;
    if (helm && !st.haul) {
      const from = lead ? { x: lead.x, z: lead.z } : null;
      if (from && api.sail(v.boat.x, v.boat.z)) takeAboard(st, from);
      else if (api.next?.lies?.how === 'captain') captains(st, api, empire);
    }
    // Something was hauled up.
    if (api.dug.length > st.dug) {
      const m = mapOf(api.dug[api.dug.length - 1]!);
      st.dug = api.dug.length;
      st.card.close();
      if (m) startHaul(st, m, api);
    }
    const busy = !!st.haul || !!st.aboard || st.bell !== null;
    route(st, api, v, dt);
    const flat = mapK() > 0.5;
    st.trail.step(st.hunt.route, !flat && !busy && st.later === null, dt);
    const x = st.hunt.x, up = x && api.up ? api.spot(api.up.id) : null;
    st.cross = up && !busy ? Math.min(1, st.cross + dt * 1.6) : 0;
    st.trail.mark(up ?? null, up?.land ? groundY(st.shape, up.x, up.z) + 0.03 : SEA_Y + 0.016, flat ? 0 : st.cross, st.her, up ? Math.atan2(up.x - up.lie.x, up.z - up.lie.z) : 0);
    drawAdrift(st, api, busy ? null : st.hunt.lead, dt, s);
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
    if (st.later && helm && !busy && !sea.fighting && (st.later.what === 'quarter' || st.hunt.route)) {
      const ask = st.later.what === 'found' || api.up === GREAT ? pictureOf(st, api) : piecesOf(api);
      st.later = null;
      if (ask) st.card.show({ ...ask, life: LOOK });
    }
    if (helm && !busy && !st.later && !st.card.open && !sea.fighting) sayLead(st, api);
    st.card.tagShown(helm && !busy && !!(api.up || (api.quarters > 0 && !api.dug.includes(GREAT.id))));
    st.card.step(dt, helm);
    if (up) st.card.corner.step(st.her, v.boat.heading, st.hunt.route, x, api.up && up.by[api.leg] && sight(api.up, up.by[api.leg]!) ? up.by[api.leg]! : null, api.ground);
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
    st.trail.release();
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

