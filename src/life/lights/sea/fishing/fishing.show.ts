// Fishing as it is seen and done (Life 01). Derek: "you go fishing at the various fishing spots to get gold".
//
//   the shoals     out on the shelves and reefs near her (./spots.ts): a patch of darker water with a bar of foam, fish
//                  shadows circling under it, fish leaping in its water's colours (cod, mackerel, snapper, tuna), and
//                  gulls wheeling over it. A fished shoal is thin (a faint wash, no fish leaping, no gulls) until it
//                  comes back (./fishing.rules.ts).
//   fishing        with a net aboard (./net.ts `hasNet`: Sea 29's shop answers), she sails slowly through a shoal: her
//                  net's floats lie on the water beside her and fill; after HAUL seconds in it the net comes up full,
//                  swings aboard, its gold coin rises and the sea's pill says "Mackerel: +25 gold". Too fast: a line,
//                  "Too fast for the net"; no net: "You need a fishing net: right-click your ship, then Shop" (Sea 29).
//   the Mission    the first shoal she sees: a Missions row "Fish here: sail slowly through the shoal" on it, with its
//                  hint, until her first catch.
//
// Caps: shoals drawn 4/3/2; each its wash, 4 shadows, 3 leaping fish, 2 gulls (Sea 31: it was 3).

import { boatOf } from '@/empire/lights/sea/boats';
import { SEA_Y } from '@/core/grid';
import { rand } from '@/core/rand';
import { contentOf } from '@/empire/lights/shared/content';
import { drawnHullOf } from '@/empire/voyage/sailing';
import { defineSystem, type InstanceHandle, type LifeStage } from '@/life/api';
import { wakeRing } from '@/life/lights/sea/wake.show';
import { empireOf } from '@/life/lights/empire';
import { seenOnScreen } from '@/life/lights/sea/eye';
import type { Resident } from '@/life/lights/sea/life/residents';
import { HIDDEN } from '@/life/lights/sea/life/settled';
import { watersOf, type Waters } from '@/life/lights/sea/life/waters';
import { sayAtSea, seaOf } from '@/life/lights/sea/show';
import { soundAt } from '@/life/lights/sound/hooks';
import { addTodos, type TodoLine } from '@/life/lights/todo';
import { appView, capFor, rough } from '@/life/lights/view';
import { clamp01, easeInOut, easeOut } from '@/life/motion/ease';
import { fly, place } from '@/life/motion/pose';
import { onTwos } from '@/life/motion/twos';
import { fishShadowMesh, shoalMesh } from '@/parts/lights/finds';
import { fishMesh } from '@/life/lights/sea/life/sealife.meshes';
import { SeaGull } from '@/life/lights/sea/life/seabirds';
import { splash } from '@/life/lights/sea/life/splash';
import { Fx } from '@/life/lights/sea/acts/gun.show';
import { boilMesh, FISH_LOOK, floatsMesh, haulMesh } from './fishing.meshes';
import lines from './fishing.lines';
import fishing, { CATCHES, type Catch } from './fishing.rules';
import { inFight } from '@/life/lights/fighting/siege/besieging';
import { hasNet } from './net';
import { catchOf, SPOTS, spotsOf } from './spots';
import { seaLayer } from '@/life/page';

/**
 * The first shoal's Missions row ("Fish here: sail slowly through the shoal") till the first catch. (Neighbours 09) Only
 * with a net aboard: without one the Missions say "Buy a fishing net" (../shop), never a step she cannot do yet.
 */
export function fishingTodos(first: { x: number; z: number } | null, caught: number, net: boolean, smack = false): TodoLine[] {
  return first && caught === 0 && net ? [{ id: 'fishing-first', text: lines.line(smack ? 'fishing.row-nets' : 'fishing.row'), picture: 'town-harbour', at: { x: Math.floor(first.x), z: Math.floor(first.z) }, hint: lines.line(smack ? 'fishing.hint-nets' : 'fishing.hint') }] : [];
}

/** Seconds in a shoal, slow, for the net to fill; her speed (columns a second) at most for it to fill. */
export const HAUL = { fill: 2.6, /** (Sea 43) A smack's, crossing at full speed; and how much wider her nets reach. */ smack: 0.7, wide: 1.2, slow: 1.45, up: 1.6, pill: 2.8 } as const;
/** Columns from her within which the first shoal she sees gives its Missions row. */
const FIRST_SEEN = 32;
/** (Home 41) Columns from a dark lighthouse within which the net she lacks is not spoken of. */
const LIGHT_FIRST = 20;
/** (Sea 31) Gulls wheeling over a full shoal (Life 01 had three). */
const SPOT_GULLS = 2;
const M = new Array<number>(16).fill(0);

interface Drawn {
  r: Resident;
  fish: Catch;
  wash: InstanceHandle;
  /** The water boiling with fish, its two drawings shown in turn. */
  boil: [InstanceHandle, InstanceHandle];
  shadows: InstanceHandle[];
  leapers: { h: InstanceHandle; t: number; next: number; a: number; y: number }[];
  gulls: SeaGull[];
  /** 0 thin to 1 full, eased as it is fished or comes back. */
  full: number;
}

interface State {
  fx: Fx;
  stage: LifeStage;
  seed: number;
  waters: Waters | null;
  from: object | null;
  spots: ReturnType<typeof spotsOf>;
  drawn: Map<string, Drawn>;
  near: Resident[];
  look: number;
  /** The shoal she is in now, and the net filling (0 to 1). */
  in: string | null;
  fill: number;
  told: { noNet: boolean; slow: boolean };
  floats: InstanceHandle | null;
  /** (Sea 43) A smack's second net, on her other side. */
  floats2: InstanceHandle | null;
  haul2: Partial<Record<Catch, InstanceHandle>>;
  floatsK: number;
  /** Her net is over the side. */
  out: boolean;
  haul: { h: InstanceHandle; fish: Catch; t: number; x: number; z: number } | null;
  hauls: Partial<Record<Catch, InstanceHandle>>;
  pill: { el: HTMLElement; x: number; z: number; t: number } | null;
  /** The shoal that gives the Missions row (the first she saw, until her first catch). */
  first: Resident | null;
  untodo: (() => void) | null;
  unsay: (() => void) | null;
}

const states = new WeakMap<LifeStage, State>();

/** (Tests, pictures) The shoals drawn near her, the one she is in, and how full her net is. */
export function fishingNow(stage: LifeStage): { spots: { id: string; x: number; z: number; fish: Catch; thin: boolean }[]; in: string | null; fill: number; hauling: boolean } | null {
  const st = states.get(stage);
  if (!st) return null;
  return { spots: [...st.drawn.values()].map((d) => ({ id: d.r.id, x: d.r.x, z: d.r.z, fish: d.fish, thin: d.full < 0.5 })), in: st.in, fill: st.fill, hauling: !!st.haul };
}

function make(st: State, r: Resident, fish: Catch): Drawn {
  const s = st.stage;
  return {
    r,
    fish,
    wash: s.spawnMesh(shoalMesh(), HIDDEN),
    boil: [s.spawnMesh(boilMesh(0), HIDDEN), s.spawnMesh(boilMesh(1), HIDDEN)],
    shadows: Array.from({ length: 4 }, () => s.spawnMesh(fishShadowMesh(), HIDDEN)),
    leapers: rough() ? [] : Array.from({ length: 3 }, (_, i) => ({ h: s.spawnMesh(fishMesh(fish, FISH_LOOK[fish][0], FISH_LOOK[fish][1]), HIDDEN), t: -1, next: 0.3 + i * 0.6, a: 0, y: 0 })),
    // (Sea 31: two gulls, not three: Derek, 2026-12-16, "a little too many".)
    gulls: Array.from({ length: SPOT_GULLS }, (_, i) => new SeaGull(s, Math.floor(r.r * 1e6) + i * 7919, i, SPOT_GULLS)),
    full: 1,
  };
}

function drop(d: Drawn): void {
  for (const h of [d.wash, ...d.boil, ...d.shadows, ...d.leapers.map((l) => l.h)]) h.release();
  for (const g of d.gulls) g.release();
}

function drawSpot(st: State, d: Drawn, t: number, dt: number, thin: boolean, boat: { x: number; z: number }): void {
  const { x, z } = d.r;
  const ph = d.r.r * 40;
  d.full += ((thin ? 0 : 1) - d.full) * Math.min(1, dt * 0.8);
  const k = d.full;
  d.wash.setMatrix(place(x, SEA_Y, z, ph, 1.5, 1, 1.5, M));
  d.wash.setParams(0.2 + 0.4 * k);
  // The boil: seething while it is full (its two drawings in turn, on twos), stilled as it thins.
  const f = Math.floor(t * 6) % 2;
  const boil = 0.35 + 0.65 * k;
  d.boil[f]!.setMatrix(k > 0.08 ? place(x, SEA_Y + 0.004, z, ph * 0.3 + t * 0.05, boil, 1, boil, M) : HIDDEN);
  d.boil[1 - f]!.setMatrix(HIDDEN);
  // Fish shadows circling under it.
  d.shadows.forEach((h, i) => {
    const sp = (0.4 + 0.25 * ((i * 0.37 + d.r.r) % 1)) * (i % 2 ? 1 : -1);
    const a = ph + i * 1.6 + t * sp;
    const rad = 0.5 + i * 0.38;
    h.setMatrix(i < 1 + Math.round(3 * k) ? place(x + Math.cos(a) * rad, SEA_Y + 0.045, z + Math.sin(a) * rad, -a + (sp > 0 ? 0 : Math.PI), 1.5, 1, 1.5, M) : HIDDEN);
    h.setParams(0.5);
  });
  // Fish leaping: one, then another, here and there in it.
  for (let i = 0; i < d.leapers.length; i++) {
    const l = d.leapers[i]!;
    if (l.t < 0) {
      l.next -= dt;
      l.h.setMatrix(HIDDEN);
      if (l.next <= 0 && k > 0.5) {
        l.t = 0;
        l.a = rand(st.seed, 'fishing', d.r.id, i, Math.floor(t * 3)) * Math.PI * 2;
      }
      continue;
    }
    // A leap: out of the boil in a quick arc, nose up, over and nose down, its body flicking (on twos) as it goes.
    const was = l.t;
    l.t += dt / 0.8;
    const r = 0.4 + 0.9 * ((l.a * 7.3) % 1);
    const yaw = l.a + Math.PI / 2;
    const run = 1.0;
    const px = x + Math.cos(l.a) * r + Math.sin(yaw) * (l.t - 0.5) * run, pz = z + Math.sin(l.a) * r + Math.cos(yaw) * (l.t - 0.5) * run;
    if (l.t >= 1) {
      l.t = -1;
      l.next = 0.4 + rand(st.seed, 'fishing', d.r.id, 'next', i, Math.floor(t)) * 1.2;
      splash(st.fx, st.stage, px, pz, 0.2);
      l.h.setMatrix(HIDDEN);
      continue;
    }
    if (was <= 0) wakeRing(st.stage, px, pz, 0.08, 1.8, 0.6);
    const high = 0.62 * 4 * l.t * (1 - l.t);
    const pitch = Math.atan2(0.62 * 4 * (1 - 2 * l.t), run);
    const flick = 0.3 * Math.sin(onTwos(t, i * 0.37) * 22 + i);
    l.h.setMatrix(fly(px, SEA_Y - 0.06 + high, pz, yaw + flick, pitch, flick * 0.8, 1.5, M));
  }
  // The Free game's gulls wheeling over it while it is full; climbing away as it thins.
  for (const g of d.gulls) {
    if (k > 0.15) g.wheel(x, z, dt, { sits: false, lift: (1 - k) * 6, wide: 0.8, over: boat }, rough());
    else g.hide();
  }
}

function showPill(st: State, text: string, x: number, z: number): void {
  if (typeof document === 'undefined') return;
  const layer = seaLayer();
  if (!layer) return;
  st.pill?.el.remove();
  const el = document.createElement('div');
  el.className = 'lc-sea-bubble lc-sea-pop';
  el.dataset.ui = 'sea-fishing';
  el.style.pointerEvents = 'none';
  const b = document.createElement('b');
  b.textContent = text;
  el.appendChild(b);
  layer.appendChild(el);
  st.pill = { el, x, z, t: 0 };
}

function movePill(st: State, dt: number): void {
  const p = st.pill;
  if (!p) return;
  p.t += dt;
  const view = appView();
  if (p.t >= HAUL.pill || !view?.worldToScreen) {
    p.el.remove();
    st.pill = null;
    return;
  }
  const [sx, sy] = seenOnScreen(view as Parameters<typeof seenOnScreen>[0], [p.x, SEA_Y + 1.4, p.z]);
  p.el.style.transform = `translate(${Math.round(sx)}px, ${Math.round(sy)}px)`;
  p.el.style.opacity = p.t > HAUL.pill - 0.25 ? '0' : '';
}

function say(st: State, key: 'fishing.no-net' | 'fishing.slower', x: number, z: number): void {
  st.unsay?.();
  st.unsay = sayAtSea({ ui: 'fishing-say', text: lines.line(key), x, y: SEA_Y, z, life: 4 }, st.stage);
}

function hideAll(st: State): void {
  for (const d of st.drawn.values()) drop(d);
  st.drawn.clear();
  st.floats?.setMatrix(HIDDEN);
  st.floats2?.setMatrix(HIDDEN);
  for (const h of Object.values(st.haul2)) h?.setMatrix(HIDDEN);
  for (const h of Object.values(st.hauls)) h?.setMatrix(HIDDEN);
  st.haul = null;
  st.in = null;
  st.fill = 0;
}

export default defineSystem<State>({
  id: 'lights.fishing',
  create: (ctx) => {
    const st: State = {
      stage: ctx.stage,
      seed: ctx.seed,
      fx: new Fx(ctx.stage),
      waters: null,
      from: null,
      spots: spotsOf(ctx.seed),
      drawn: new Map(),
      near: [],
      look: 0,
      in: null,
      fill: 0,
      told: { noNet: false, slow: false },
      floats: null,
      floats2: null,
      haul2: {},
      floatsK: 0,
      out: false,
      haul: null,
      hauls: {},
      pill: null,
      first: null,
      untodo: null,
      unsay: null,
    };
    states.set(ctx.stage, st);
    return st;
  },
  sync(st, next) {
    const terrain = next.shape.terrain;
    if (terrain === st.from) return;
    st.from = terrain;
    st.waters = terrain.shelf ? watersOf(terrain) : null;
  },
  update(st, dt, signals) {
    st.fx.step(dt);
    movePill(st, dt);
    const empire = empireOf(st.stage);
    const rules = empire ? contentOf(empire, fishing) : null;
    const show = seaOf(st.stage);
    const v = show?.voyage;
    const w = st.waters;
    if (!rules || !v || !w || !v.repaired) return hideAll(st);
    const t = signals.time.seconds;
    const boat = v.boat;
    // Which shoals are near (every half second).
    st.look -= dt;
    if (st.look <= 0) {
      st.look = 0.5;
      st.spots.near(w, boat.x, boat.z, SPOTS.reach, capFor(SPOTS.cap, 3, 2) + 2, st.near);
      if (show?.seen) st.near = st.near.filter((r) => show.seen!(Math.floor(r.x), Math.floor(r.z)));
      st.near.length = Math.min(st.near.length, capFor(SPOTS.cap, 3, 2));
      const keep = new Set(st.near.map((r) => r.id));
      for (const [id, d] of st.drawn) {
        if (keep.has(id)) continue;
        drop(d);
        st.drawn.delete(id);
      }
      for (const r of st.near) if (!st.drawn.has(r.id)) st.drawn.set(r.id, make(st, r, catchOf(w, r)));
      // The first shoal she sees gives its Missions row.
      const nearest = st.near[0];
      if (!st.first && rules.caught === 0 && nearest && Math.hypot(nearest.x - boat.x, nearest.z - boat.z) <= FIRST_SEEN) {
        rules.see();
        st.first = nearest;
      }
      if (st.first && !st.drawn.has(st.first.id)) st.first = st.near.find((r) => !rules.thin(r.id)) ?? null;
    }
    st.untodo ??= addTodos(st.stage, () => {
      const craft = seaOf(st.stage)?.voyage?.craft, smack = !!boatOf(craft?.kind ?? '')?.nets;
      if (inFight(st.stage)) return [];
      return fishingTodos(st.first, rules.caught, smack || hasNet(craft?.ship ?? null), smack);
    });
    for (const d of st.drawn.values()) drawSpot(st, d, t, dt, rules.thin(d.r.id), v.boat);
    // (Sea 43) A fishing smack has great nets of her own, one either side, and never lets go of them, whatever her pace.
    const nets = boatOf(v.craft.kind)?.nets ?? null;
    // Is she in one?
    let inside: Drawn | null = null;
    for (const d of st.drawn.values()) if (Math.hypot(d.r.x - boat.x, d.r.z - boat.z) <= SPOTS.radius + (nets === null ? 0 : HAUL.wide) && !rules.thin(d.r.id)) inside = d;
    const id = inside?.r.id ?? null;
    if (id !== st.in) {
      st.in = id;
      st.fill = 0;
      st.told = { noNet: false, slow: false };
    }
    const net = nets !== null || hasNet(v.craft.ship ?? null);
    const yaw = (boat.heading * Math.PI) / 180 + Math.PI;
    let beam = 0.9;
    try {
      beam = drawnHullOf(v.craft.kind)[1];
    } catch {
      /* the first boat's */
    }
    // Her net's floats: on the water beside her (starboard), at her middle.
    const sx = boat.x + Math.cos(yaw) * (beam / 2 + 0.75), sz = boat.z - Math.sin(yaw) * (beam / 2 + 0.75);
    if (inside && v.helm && !st.haul) {
      if (inFight(st.stage)) {
        // (Fighting 46) No word of nets while anyone shoots; said after, if she is still in the shoal.
        st.fill = 0;
      } else if (!net) {
        // (Home 41) Not while a dark lighthouse is at hand, nor under a new area's name: she came for that. Said after, if she is still in the shoal.
        if (!st.told.noNet && !v.darkNear(LIGHT_FIRST) && !show?.discovering) {
          say(st, 'fishing.no-net', boat.x, boat.z);
          st.told.noNet = true;
        }
      } else if (nets === null && Math.abs(boat.speed) > HAUL.slow) {
        st.fill = Math.max(0, st.fill - dt / HAUL.fill);
        if (!st.told.slow) {
          say(st, 'fishing.slower', boat.x, boat.z);
          st.told.slow = true;
        }
      } else {
        st.fill += dt / (nets === null ? HAUL.fill : HAUL.smack);
        if (st.fill >= 1) {
          const gold = rules.haul(inside.r.id, inside.r.x, inside.r.z, inside.fish, nets ?? 1);
          st.fill = 0;
          if (gold > 0) {
            const h = (st.hauls[inside.fish] ??= st.stage.spawnMesh(haulMesh(inside.fish), HIDDEN));
            st.haul = { h, fish: inside.fish, t: 0, x: sx, z: sz };
            wakeRing(st.stage, sx, sz, 0.5, 1.8, 1.2);
            soundAt(st.stage, 'splash-big', { x: sx, z: sz }, { gain: 0.6, rate: 1.2 });
            soundAt(st.stage, 'rope', { x: sx, z: sz }, { gain: 1.4 });
            showPill(st, lines.line(`fishing.${inside.fish}`, { gold }), boat.x, boat.z);
            if (st.first?.id === inside.r.id) st.first = null;
          }
        }
      }
    } else if (!inside) st.fill = 0;
    // The floats: out while the net fills, drawn in as she leaves or it comes up.
    const want = inside && net && !st.haul && st.fill > 0 ? 1 : 0;
    // (The net goes over her side.)
    if (want && !st.out) soundAt(st.stage, 'splash', { x: sx, z: sz });
    st.out = want === 1;
    st.floatsK += (want - st.floatsK) * Math.min(1, dt * 3);
    st.floats ??= st.stage.spawnMesh(floatsMesh(), HIDDEN);
    st.floats.setMatrix(st.floatsK > 0.03 ? fly(sx, SEA_Y + Math.sin(t * 2.2) * 0.02, sz, yaw + Math.sin(t * 0.7) * 0.08, 0, Math.sin(t * 1.7) * 0.04, 0.4 + 0.6 * st.floatsK, M) : HIDDEN);
    // (Sea 43) A smack's other net, on her other side.
    const px = 2 * boat.x - sx, pz = 2 * boat.z - sz;
    if (nets !== null || st.floats2) {
      st.floats2 ??= st.stage.spawnMesh(floatsMesh(), HIDDEN);
      st.floats2.setMatrix(nets !== null && st.floatsK > 0.03 ? fly(px, SEA_Y + Math.sin(t * 2.2 + 1.3) * 0.02, pz, yaw + Math.PI + Math.sin(t * 0.7 + 1) * 0.08, 0, Math.sin(t * 1.7 + 1) * 0.04, 0.4 + 0.6 * st.floatsK, M) : HIDDEN);
    }
    // The haul: up out of the water beside her, swung aboard, into her hold.
    if (st.haul) {
      const hl = st.haul;
      hl.t += dt;
      const k = clamp01(hl.t / HAUL.up);
      const up = easeOut(clamp01(k / 0.45));
      const swing = easeInOut(clamp01((k - 0.5) / 0.35));
      const gone = clamp01((k - 0.85) / 0.15);
      const hx = sx + (boat.x - sx) * swing, hz = sz + (boat.z - sz) * swing;
      const y = SEA_Y - 0.6 + up * 1.45 - swing * 0.25;
      const s = 0.85 * (1 - gone * 0.8);
      hl.h.setMatrix(k >= 1 ? HIDDEN : fly(hx, y, hz, yaw + k * 1.5, 0, Math.sin(k * 9) * 0.12 * (1 - k), s, M));
      if (nets !== null || st.haul2[hl.fish]) {
        const h2 = (st.haul2[hl.fish] ??= st.stage.spawnMesh(haulMesh(hl.fish), HIDDEN));
        h2.setMatrix(k >= 1 || nets === null ? HIDDEN : fly(px + (boat.x - px) * swing, y, pz + (boat.z - pz) * swing, yaw - k * 1.5, 0, Math.sin(k * 9 + 1) * 0.12 * (1 - k), s, M));
      }
      if (k >= 1) st.haul = null;
    }
    for (const f of CATCHES) if (st.hauls[f] && st.haul?.fish !== f) st.hauls[f]!.setMatrix(HIDDEN);
    for (const f of CATCHES) if (st.haul2[f] && st.haul?.fish !== f) st.haul2[f]!.setMatrix(HIDDEN);
  },
  dispose(st) {
    for (const d of st.drawn.values()) drop(d);
    st.fx.release();
    st.floats?.release();
    st.floats2?.release();
    for (const h of Object.values(st.haul2)) h?.release();
    for (const h of Object.values(st.hauls)) h?.release();
    st.pill?.el.remove();
    st.untodo?.();
    st.unsay?.();
    states.delete(st.stage);
  },
});
