// The fights, put together for the shell (CONTRACTS Stage 5a). Owner: Battle.
//
// The shell (src/app/main.ts, marked) calls `startBattle` once the empire, its jobs, the sea and the ships are
// up, `frame(dt)` once a frame and `dispose()` with the empire. It:
//
//   - finds the Red Sails' fort (the Nations owner's when it is on the trunk; until then the stand-in of
//     ./fort.ts, given to the rules by `setNations` if nobody has) and draws the stand-in;
//   - on the rules' `fleetSailed` starts the expedition (./expedition.ts), or takes one up after a reload from
//     `expedition()`; poses the player's ships at sea for the Ships owner's drawing (./afloat.ts); gives the
//     town's life what to draw (./show.ts, ./battle.system.ts);
//   - registers the flagship's helm (src/empire/jobs/flagship.ts) and shows its bubble (a ship's wheel over the
//     flagship), "Sail on" on a long voyage, the horn and one line when their ships are sighted, "Relight" over
//     their beacon (E at the helm), a prize's pill;
//   - meets an assault on the home waters with the warships at home (./home.ts);
//   - the dev handle `window.__lc.battle` (until the Interface owner's card has "Send the fleet").

import { CELL_H, SEA_Y } from '@/core/grid';
import type { World } from '@/core/world';
import type { Light } from '@/empire/light';
import type { Empire, NationId } from '@/empire/lights-api';
import type { EmpireJobs } from '@/empire/jobs';
import { flagshipJob, type FlagshipJob, type FlagshipTarget } from '@/empire/jobs/flagship';
import type { Job } from '@/empire/jobs/types';
import type { SeaWind, Solid } from '@/empire/voyage/sailing';
import { sweep, solidOf } from '@/empire/voyage/voyage';
import { builtOnWater } from '@/empire/voyage/solid';
import { t } from '@/i18n';
import type { TownView } from '@/render/api';
import type { WorldPlan } from '@/world/big/empire-world';
import { seenOnScreen } from '../sea/eye';
import { fleetOf } from '../ships/fleet.system';
import { useBattlePoses, type BattlePose } from './afloat';
import { Expedition, type ExpeditionEvent } from './expedition';
import type { FightEvent, SeaFight } from './fight';
import { fortOf, standInFort, useFort, type FortSite } from './fort';
import { HomeWaters } from './home';
import { hornNow } from './horn';
import { offersSailOn } from './passage';
import { useBattle, type BattleShow } from './show';
import { PRIZE } from './tuning';
import fleetRules from '../fighting/fleet/fleet.rules';
import { contentOf } from '@/empire/lights/shared/content';

/** The player's colour: their soldiers' tabards and their banner. */
export const OURS = '#3f6aa8';
/** Seconds after "Relight" before the great light spreads (the lamp catches first), as a relit beacon's. */
const SPREAD_MS = 1300;

export interface BattleHost {
  view: TownView;
  parent: HTMLElement;
  plan: WorldPlan;
  height: Uint8Array;
  empire: Empire;
  jobs: EmpireJobs;
  world(): World;
  wind(x: number, z: number): SeaWind;
  /** A great light joins the field (the beaten fort's beacon). */
  addGreat(light: Light): void;
  /** One short line to the player (the interface's toast). */
  tell(line: string): void;
  /** The interface is put away (a glide, a job). */
  hidden(): boolean;
  /** The light field: the flagship explores her way for good, as the boat does. */
  field?: { look(x: number, z: number, radius?: number): boolean };
  /** Something kept changed (the explored mask grew): save soon. */
  keep?(): void;
  /** The Nations owner's fort, when they give one (else the stand-in). */
  fort?(nation: NationId): FortSite | null;
  /** The record's state: a prepared scene leaves `battle: { ready }` there (taken once, never saved back). */
  state?: Record<string, unknown>;
}

export interface Battle {
  readonly x: Expedition | null;
  readonly home: HomeWaters;
  readonly fort: FortSite | null;
  readonly flagship: FlagshipJob;
  frame(dt: number): void;
  /** Takes the flagship's helm (the bubble's). */
  takeHelm(): boolean;
  /** "Sail on". */
  sailOn(): boolean;
  /** "Relight" at their beacon. */
  relight(): boolean;
  dispose(): void;
}

const WHEEL_SVG =
  '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="6.2"/><circle cx="12" cy="12" r="1.6"/>' +
  '<path d="M12 2.5v7.9M12 13.6v7.9M2.5 12h7.9M13.6 12h7.9M5.3 5.3l5.6 5.6M13.1 13.1l5.6 5.6M18.7 5.3l-5.6 5.6M10.9 13.1l-5.6 5.6"/></svg>';
const FLAME_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3c1 3.5 5 5.5 5 10a5 5 0 0 1-10 0c0-2.5 1.5-4 2.5-5 .3 2 1.2 3 2.2 3.4C11.4 8.8 11 6 12 3z"/><path d="M8 21h8"/></svg>';
const SAIL_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v15"/><path d="M12 4c4 2 6 6 6 11h-6"/><path d="M4 19h16l-2 2H6z"/></svg>';
const FLAG_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 21V4"/><path d="M6 5h11l-2.5 3.5L17 12H6"/></svg>';

export function startBattle(host: BattleHost): Battle {
  const { view, empire, plan } = host;
  const stage = view.stage;
  const size = plan.size;
  const H = (x: number, z: number): number => (x < 0 || z < 0 || x >= size || z >= size ? 0 : (host.height[Math.floor(x) + Math.floor(z) * size] ?? 0));

  // ── the fort: the Nations owner's, else the stand-in (and the rules told where it is) ──
  const fort = host.fort?.('red-sails') ?? standInFort(plan, host.height);
  if (fort) {
    useFort(stage, [fort]);
    // (Stand-in, until the Nations owner's `setNations` is on the trunk: given only if nobody has.)
    if (!empire.nations().some((n) => n.id === 'red-sails')) empire.setNations([{ id: 'red-sails', x: Math.floor(fort.beacon.x), z: Math.floor(fort.beacon.z) }]);
  }

  // ── what a hull may not touch: land, docks at the water's level, the edge ──
  let world = host.world();
  let solid: Solid = solidOf(size, host.height, atSea(world, size, host.height)).solid;
  const solidNow: Solid = (x, z) => solid(x, z);

  const lying = (id: number): { x: number; z: number; heading: number } | null => {
    const s = fleetOf(stage).find((f) => f.id === id);
    return s ? { x: s.x, z: s.z, heading: ((((s.yaw - Math.PI) * 180) / Math.PI) % 360 + 360) % 360 } : null;
  };
  const gather = (): { x: number; z: number } => {
    const any = fleetOf(stage)[0];
    return any ? { x: any.x, z: any.z } : { x: plan.landing.cove.x + 0.5, z: plan.landing.cove.z + 0.5 };
  };
  const exHost = {
    rules: empire,
    fort: (n: NationId) => fortOf(stage, n),
    solid: solidNow,
    height: host.height,
    size,
    ground: (x: number, z: number) => H(x, z) > 0,
    lying,
    gather,
    wind: host.wind,
  };

  let x: Expedition | null = null;
  const begin = (nation: NationId, ships: readonly number[], resume: 'sailing' | 'battle' | 'landing' | null): void => {
    if (!fortOf(stage, nation)) return;
    try {
      x = new Expedition(exHost, nation, ships, resume, plan.size * 31 + ships.length);
    } catch (e) {
      console.error('battle: the expedition could not start', e);
      x = null;
    }
  };
  const offSailed = empire.on('fleetSailed', (p) => begin(p.nation, p.ships, null));
  // After a reload: where it stood.
  const was = empire.expedition();
  if (was) begin(was.nation, was.ships, was.phase);
  // A prepared scene's moment (src/app/ready/battle.ts): ten seconds short of their ships coming out, the helm
  // taken once the page is up; or the landing laid out as it stands at the beacon. Taken once.
  const ready = (host.state?.battle as { ready?: string } | undefined)?.ready ?? null;
  if (host.state) delete host.state.battle;
  let helmAsked = ready === 'seafight';
  let swept: { x: number; z: number } | null = null;
  let keepIn = 10;
  const begun = x as Expedition | null;
  if (ready === 'seafight') begun?.sailOn(10 * 2.6);
  if (ready === 'relight') begun?.land?.prepare('relight');

  // ── their assault met at sea by the warships at home ──
  const home = new HomeWaters({ stage, rules: empire, solid: solidNow, lying, busy: () => x !== null, wind: host.wind });

  // ── the poses of the player's ships at sea, for the Ships owner's drawing ──
  const pose = (sea: SeaFight | null, id: number): BattlePose | null => {
    const h = sea?.get(id);
    if (!h || h.side !== 'ours') return null;
    return { x: h.boat.x, z: h.boat.z, heading: h.boat.heading, speed: h.boat.speed, throttle: h.boat.throttle, sink: h.sink, list: h.id % 2 ? 1 : -1 };
  };
  useBattlePoses(stage, (id) => pose(x?.sea ?? null, id) ?? pose(home.sea, id));

  // ── the drawing ──
  const listeners = new Set<(e: FightEvent) => void>();
  const show: BattleShow = {
    get x() {
      return x;
    },
    get home() {
      return home.sea;
    },
    fort,
    get lit() {
      return empire.nations().find((n) => n.id === 'red-sails')?.beaten ?? false;
    },
    colour: OURS,
    aim: null,
    groundY: (gx, gz) => (H(gx, gz) > 0 ? H(gx, gz) * CELL_H : SEA_Y),
    heard: (e) => {
      for (const fn of listeners) fn(e);
    },
  };
  useBattle(stage, show);

  // ── the flagship's helm ──
  const flagship = flagshipJob();
  host.jobs.frame.register(flagship as Job<never>);
  const seaNow = (): SeaFight | null => x?.sea ?? home.sea;
  const target: FlagshipTarget = {
    sea: seaNow,
    ship: () => seaNow()?.flagship?.id ?? null,
    helm: (h) => {
      if (x) x.helm = h;
      else home.helm = h;
    },
    aim: (a) => void (show.aim = a),
    canvas: view.canvas,
    follow: (fx, fz) => view.setCamera({ target: [fx, 0.5, fz] }),
    ground: (gx, gz) => H(gx, gz),
    act: () => act(),
    inReach: () => (prizeNear() ? 'prize' : x?.land?.phase === 'relight' ? 'relight' : null),
    line: () => lineNow(),
    listen: (fn) => (listeners.add(fn), () => listeners.delete(fn)),
    touch: typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches,
  };
  const takeHelm = (): boolean => host.jobs.frame.active === null && seaNow()?.flagship != null && host.jobs.frame.start('flagship', target);
  const prizeNear = () => seaNow()?.prizeInReach() ?? null;
  const relight = (): boolean => {
    const light = x?.relight() ?? null;
    return light !== null;
  };
  const act = (): boolean => {
    const p = prizeNear();
    if (p) return seaNow()!.takePrize(p.id);
    return relight();
  };
  /** The expedition's line at the helm for this moment (null: the guns' or the helm's own). */
  const lineNow = (): string | null => {
    if (!x) return home.sea && !home.sea.result ? null : null;
    switch (x.phase) {
      case 'sail':
        return t('The fleet follows you to the Red Sails’ fort. Leave the helm alone and she sails there by herself.');
      case 'approach':
        return t('The sea is yours: on to the landing beach');
      case 'landing': {
        const l = x.land;
        if (!l) return null;
        if (l.phase === 'gate' || l.phase === 'advance' || l.phase === 'form' || l.phase === 'boats') return t('Fire on their gate to throw it open, or on the palisade');
        if (l.phase === 'storm') return t('The squads fight their way in');
        if (l.phase === 'won' || l.phase === 'climb') return t('The banner goes in');
        return null;
      }
      case 'home':
        return t('The fleet sails home');
      default:
        return null;
    }
  };

  // ── the layer: bubbles ──
  const layer = document.createElement('div');
  layer.className = 'lc-sea lc-battle';
  layer.dataset.ui = 'battle';
  layer.dataset.uiKeep = '';
  host.parent.appendChild(layer);
  const bubble = (ui: string, svg: string, act: () => void): HTMLButtonElement => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'lc-sea-bubble';
    b.dataset.ui = ui;
    b.hidden = true;
    b.innerHTML = svg;
    b.addEventListener('pointerdown', (e) => e.stopPropagation());
    b.addEventListener('click', (e) => {
      e.stopPropagation();
      act();
    });
    layer.appendChild(b);
    return b;
  };
  const label = (b: HTMLButtonElement, svg: string, text: string | null): void => {
    const k = `${svg}|${text ?? ''}`;
    if (b.dataset.k === k) return;
    b.dataset.k = k;
    b.innerHTML = svg;
    if (text) {
      const s = document.createElement('b');
      s.textContent = text;
      b.appendChild(s);
    }
    b.classList.toggle('lc-sea-icon-only', !text);
  };
  const helmB = bubble('battle-helm', WHEEL_SVG, () => void takeHelm());
  helmB.title = t('Take the flagship’s helm');
  helmB.setAttribute('aria-label', helmB.title);
  const sailOnB = bubble('battle-sail-on', SAIL_SVG, () => void x?.sailOn());
  const relightB = bubble('battle-relight', FLAME_SVG, () => void relight());
  const prizeB = bubble('battle-prize', FLAG_SVG, () => void act());
  // (The fleet scene only, until the Interface owner's fort card has "Send the fleet": a pill over the flagship.)
  const sendB = bubble('battle-send', SAIL_SVG, () => void empire.sendFleet('red-sails'));
  const place = (b: HTMLButtonElement, at: { x: number; y: number; z: number } | null): void => {
    if (!at) {
      b.hidden = true;
      return;
    }
    const [sx, sy] = seenOnScreen(view as never, [at.x, at.y, at.z]);
    const r = view.canvas.getBoundingClientRect();
    if (sx < -40 || sy < -40 || sx > r.width + 40 || sy > r.height + 40) {
      b.hidden = true;
      return;
    }
    b.hidden = false;
    b.style.transform = `translate(${Math.round(sx)}px, ${Math.round(sy)}px)`;
  };

  // ── what the expedition says ──
  const told = (e: ExpeditionEvent): void => {
    switch (e.type) {
      case 'sailed':
        host.tell(offersSailOn(e.seconds) ? t('The fleet sails for the Red Sails’ fort, about {n} seconds away: take the flagship’s helm, or sail on.', { n: Math.round(e.seconds) }) : t('The fleet sails for the Red Sails’ fort: take the flagship’s helm, or let her sail.'));
        break;
      case 'sighted':
        hornNow();
        if (host.jobs.frame.active !== 'flagship') host.tell(t('Their ships are coming out! Take the helm.'));
        break;
      case 'over':
        host.tell(e.won ? (x?.phase === 'approach' ? t('The sea is yours: the fleet sails on to the landing beach.') : t('The sea is yours, but no squad is left to land: the fleet sails home.')) : t('The fleet is beaten: the survivors sail home.'));
        break;
      case 'landed':
        host.tell(t('The squads go ashore under their banner.'));
        break;
      case 'relit':
        if (e.light) {
          const light = e.light;
          setTimeout(() => host.addGreat(light), SPREAD_MS);
        }
        host.tell(t('Their beacon burns again: the Red Sails are beaten.'));
        break;
      case 'fort-lost':
        host.tell(t('The squads are beaten ashore: the survivors row back and the fleet sails home.'));
        break;
      case 'home':
        break;
    }
  };

  return {
    get x() {
      return x;
    },
    home,
    fort,
    flagship,
    takeHelm,
    sailOn: () => x?.sailOn() ?? false,
    relight,
    frame(dt) {
      const w = host.world();
      if (w !== world) {
        world = w;
        solid = solidOf(size, host.height, atSea(w, size, host.height)).solid;
      }
      if (x) {
        x.step(dt);
        const events = x.events;
        x.events = [];
        for (const e of events) told(e);
        if (x.phase === 'done') {
          x = null;
          if (host.jobs.frame.active === 'flagship') host.jobs.frame.leave();
        }
      }
      home.step(dt);
      // The flagship explores her way for good (the boat's sight; the others part the cloud as the Ships owner's
      // ships under way do), and a jump ("Sail on") is swept along the course between.
      const fl0 = seaNow()?.flagship ?? null;
      if (fl0 && host.field) {
        const p = { x: fl0.boat.x, z: fl0.boat.z };
        if (!swept || Math.hypot(p.x - swept.x, p.z - swept.z) >= 1.5) {
          sweep(host.field, swept && Math.hypot(p.x - swept.x, p.z - swept.z) < 80 ? swept : null, p, 14);
          swept = p;
          keepIn -= 1;
          if (keepIn <= 0) {
            keepIn = 10;
            host.keep?.();
          }
        }
      } else swept = null;
      if (helmAsked && host.jobs.frame.active === null && !host.hidden()) helmAsked = !takeHelm();
      // The bubbles: none while a job runs (the helm's pill is the frame's), at map zoom, or with the interface away.
      const busy = host.jobs.frame.active !== null || view.getEyeCamera() !== null || host.hidden();
      const sea = seaNow();
      const flag = sea?.flagship ?? null;
      const atHelm = host.jobs.frame.active === 'flagship';
      // Where fleet command shows (Fighting 06b: her shipyard ships picked and sent by click), the old "Send the
      // fleet" and the flagship's helm by it are not offered (the first boat's helm is E); the old sea fight stays
      // for the scenes and saves that start it.
      const commanding = !x && (contentOf(empire, fleetRules)?.ships().some((s) => s.ship !== 'first') ?? false);
      label(helmB, WHEEL_SVG, sea?.begun && !sea.result ? t('To the helm!') : null);
      place(helmB, !busy && flag && !commanding ? { x: flag.boat.x, y: SEA_Y + 3.6, z: flag.boat.z } : null);
      label(sendB, SAIL_SVG, t('Send the fleet'));
      const fl = empire.flagship;
      const lyingFlag = ready === 'fleet' && !x && fl !== null && !commanding ? fleetOf(stage).find((f) => f.id === fl) : null;
      place(sendB, lyingFlag && !busy ? { x: lyingFlag.top.x, y: lyingFlag.top.y + 0.4, z: lyingFlag.top.z } : null);
      label(sailOnB, SAIL_SVG, t('Sail on'));
      place(sailOnB, x && x.phase === 'sail' && offersSailOn(x.voyage) && (!busy || atHelm) && flag ? { x: flag.boat.x, y: SEA_Y + 2.6, z: flag.boat.z } : null);
      label(relightB, FLAME_SVG, t('Relight'));
      place(relightB, x?.land?.phase === 'relight' && fort && (!busy || atHelm) ? { x: fort.beacon.x, y: H(fort.beacon.x, fort.beacon.z) * CELL_H + 4.8, z: fort.beacon.z } : null);
      const p = prizeNear();
      label(prizeB, FLAG_SVG, t('Take her as a prize'));
      place(prizeB, p && atHelm ? { x: p.boat.x, y: SEA_Y + 2.4, z: p.boat.z } : null);
      void PRIZE;
    },
    dispose() {
      offSailed();
      home.dispose();
      if (host.jobs.frame.active === 'flagship') host.jobs.frame.leave();
      useBattlePoses(stage, null);
      useBattle(stage, null);
      useFort(stage, null);
      layer.remove();
    },
  };
}

/** Columns with a block at the water's level (docks, piers): solid to a hull. */
/** (Sea 19) Everything built on the water, at the water's level or above it: the voyage's one solid. */
function atSea(w: World, size: number, height: Uint8Array): number[] {
  return builtOnWater(w.blocks.keys(), height, size);
}
