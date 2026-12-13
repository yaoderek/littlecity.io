// Chapter 3 at sea, put together for the shell (CONTRACTS Stage 2). Owner: Voyage.
//
// The shell (src/app/main.ts, marked) calls `startSea` once the empire, its jobs and the interface are up,
// `frame(dt)` once a frame and `dispose()` with the empire. It:
//
//   - makes the boat (src/empire/voyage/voyage.ts) over the empire's rules and the light field, where she
//     was saved (`state.voyage`), and keeps her saved as she moves;
//   - gives the town's life what to draw (./show.ts, ./boat.system.ts);
//   - registers the helm (src/empire/jobs/helm.ts) with the jobs' frame;
//   - shows the bubbles (paper bubbles in ink, like the hand buttons): "Repair the boat" with its price
//     over the wreck in chapter 3; a ship's wheel over the mended boat (take the helm); "Relight" with its
//     price over her when she lies off a dead beacon. None at map zoom, while a job runs or flying;
//   - at the helm, holds up the name of each find as it is first seen (the frame's caption; out of the helm
//     the Finds owner rings the bell and writes "Found!" over it, from the rules' same `found` event);
//   - keeps the boat's lamp on the light field where she lies (`setBoat`: what she is beside shows in
//     colour; the shell leaves it out of what may be built);
//   - gives the finds' card where she lies (`boat()`) and "Sail there" (`sail(find)`: the helm, her course
//     set toward it; she steers herself until the player steers);
//   - (Sea, order 03) tells the mist's shaders of the sea (render/cloud.ts `setSeaLook`: where the water is lit,
//     how heavy the sea is) and of her lamp (render/mist.ts `setLampReach`), and at the helm draws what stands
//     above the mist (./horizon.ts): dead and lit towers within far sight (90 columns; 180 while Space is held
//     with the glass aboard), home's glow, and the answering light when a beacon is relit, which also marks the
//     next lighthouse on the map (the rules' `found`).

import { CELL_H, keyX, keyY, keyZ } from '@/core/grid';
import type { World } from '@/core/world';
import type { Empire } from '@/empire/lights-api';
import type { EmpireJobs } from '@/empire/jobs';
import { helmJob, type HelmJob } from '@/empire/jobs/helm';
import type { Job } from '@/empire/jobs/types';
import { createVoyage, type Voyage } from '@/empire/voyage/voyage';
import type { SeaWind } from '@/empire/voyage/sailing';
import { t } from '@/i18n';
import type { TownView } from '@/render/api';
import { setSeaLook, SEA_LIGHTS } from '@/render/cloud';
import { setLampReach } from '@/render/mist';
import { flatStart } from '@/render/sea/plan';
import type { WorldPlan } from '@/world/big/empire-world';
import type { Find } from '@/world/big/finds';
import { drawnBoat, repairing, rowerOut, seaMarks, torchAt } from './boat.system';
import { findsOn, findTop, tapBubble } from '../finds/finds.system';
import { tapAt as townTap, type Ray } from '../taps';
import type { EyePose } from '@/render/api';
import { eyeRay, eyeToScreen as projectEye } from './eye';
import { createHorizon, type Horizon, type Standing } from './horizon';
import { useSea, type SeaShow, type WreckPose } from './show';
import './sea.css';

/** Below this zoom (or once the flat map takes over) the view is a map: no bubbles. */
const MAP_ZOOM = 0.5;

export interface SeaHost {
  view: TownView;
  parent: HTMLElement;
  plan: WorldPlan;
  height: Uint8Array;
  material: Uint8Array;
  /** The record's state: the boat is kept in `state.voyage`. */
  state: Record<string, unknown>;
  empire: Empire;
  /** The light field (the Light owner's LightField). */
  field: { look(x: number, z: number, radius?: number): boolean; seen(x: number, z: number): boolean; readonly version: number };
  jobs: EmpireJobs;
  /** Where the wreck lies on the beach (the town's beach.ts), or null. */
  wreck: WreckPose | null;
  world(): World;
  wind(x: number, z: number): SeaWind;
  /** The boat's lamp on the light field (null: none, while she is wrecked). */
  setBoat(at: { x: number; z: number } | null): void;
  /** The boat moved: save the empire soon. */
  keep(): void;
  /** One short line to the player (the interface's toast). */
  tell(line: string): void;
  /** The interface is put away (a glide, a job). */
  hidden(): boolean;
}

export interface Sea {
  readonly voyage: Voyage;
  readonly helm: HelmJob;
  frame(dt: number): void;
  /** Takes the helm (as the wheel bubble does). */
  takeHelm(): boolean;
  /** Where she lies (world columns), or null while she is wrecked: the finds' card. */
  boat(): { x: number; z: number } | null;
  /** "Sail there": the helm, her course set toward the find. */
  sail(find: Find): boolean;
  /** For tests and pictures: what stands above the mist as last drawn, far sight now, the sea's marks. */
  /** For pictures only: the answering light played from home's fire to the nearest dead beacon. */
  rehearse(): void;
  debug(): { standing: ReturnType<Horizon['drawn']>; sight: number; answering: ReturnType<Horizon['answering']>; marks: ReturnType<typeof seaMarks> };
  dispose(): void;
}

const WHEEL_SVG =
  '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="6.2"/><circle cx="12" cy="12" r="1.6"/>' +
  '<path d="M12 2.5v7.9M12 13.6v7.9M2.5 12h7.9M13.6 12h7.9M5.3 5.3l5.6 5.6M13.1 13.1l5.6 5.6M18.7 5.3l-5.6 5.6M10.9 13.1l-5.6 5.6"/></svg>';
const HAND_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 13V6a1.4 1.4 0 0 1 2.8 0v5"/><path d="M10.8 10.6V4.6a1.4 1.4 0 0 1 2.8 0v6.2"/><path d="M13.6 10.8V6a1.4 1.4 0 0 1 2.8 0v5.8"/><path d="M16.4 11.6V9a1.4 1.4 0 0 1 2.8 0v5c0 4-2.6 6.8-6.4 6.8h-.6c-2.2 0-3.6-.9-4.9-2.6L4.6 14.5a1.4 1.4 0 0 1 2.1-1.8L8 13.6"/></svg>';
const HAMMER_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 19l8.5-8.5"/><path d="M11.5 4.5l3-1.5 6 6-1.5 3-2-2-2 2-3.5-3.5 2-2z"/></svg>';
const FLAME_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3c1 3.5 5 5.5 5 10a5 5 0 0 1-10 0c0-2.5 1.5-4 2.5-5 .3 2 1.2 3 2.2 3.4C11.4 8.8 11 6 12 3z"/><path d="M8 21h8"/></svg>';

/** A find's name as the player reads it when it comes out of the mist. */
export function findName(f: Pick<Find, 'kind' | 'id'>): string {
  switch (f.kind) {
    case 'wreck':
      return t('A wreck');
    case 'beacon':
      return t('A dead beacon');
    case 'ruin':
      return f.id === 'hut' ? t('A ruined hut') : t('Old ruins');
    case 'shoal':
      return t('A shoal');
    case 'fragment':
      return t('A bottle with a chart in it');
    case 'timber':
      return t('Good timber');
  }
}

export function startSea(host: SeaHost): Sea {
  const { view, empire, plan } = host;
  const atSeaOf = (w: World): number[] => {
    const out: number[] = [];
    for (const c of w.blocks.keys()) if (keyY(c) === 0) out.push(keyX(c) + keyZ(c) * plan.size);
    return out;
  };
  let world = host.world();
  const voyage = createVoyage({
    plan,
    height: host.height,
    material: host.material,
    atSea: atSeaOf(world),
    field: host.field,
    rules: empire,
    saved: host.state.voyage ?? null,
    wreck: host.wreck,
  });
  const show: SeaShow = { voyage, wreck: host.wreck, brailed: false };
  useSea(view.stage, show);

  // ── the helm ──
  const helm = helmJob();
  const touch = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
  host.jobs.frame.register(helm as Job<never>);
  const helmTarget = {
    voyage,
    aspect: () => view.canvas.clientWidth / Math.max(1, view.canvas.clientHeight),
    follow: (x: number, z: number) => view.setCamera({ target: [x, 0.5, z] }),
    brail: (on: boolean) => (show.brailed = on),
    ground: (x: number, z: number) => (x >= 0 && z >= 0 && x < plan.size && z < plan.size ? (host.height[x + z * plan.size] ?? 0) : 0),
    find: (id: string) => plan.finds.find((f) => f.id === id) ?? null,
    touch,
    click: (x: number, y: number, eye: EyePose) => helmClick(x, y, eye),
    act: () => void doAction(actionNow()),
    inReach: () => actionNow()?.id ?? null,
  };

  // ── at the helm: clicks act, E does the nearest thing in reach ──
  const W = (): number => view.canvas.clientWidth, H = (): number => view.canvas.clientHeight;
  const eyeToScreen = (p: { x: number; y: number; z: number }, eye: EyePose): [number, number] | null => projectEye(eye, [p.x, p.y, p.z], W(), H());
  /**
   * The thing in reach to do now: the dead beacon's relight, or a find's own pill (the Finds owner's: a wreck's
   * salvage, the bottle, a lit ruin's mend), as the town's view would offer it.
   */
  const actionNow = (): { id: string; kind: 'relight' | 'bubble'; label: string; at: { x: number; y: number; z: number } } | null => {
    const f = voyage.reached;
    if (!f) return null;
    const top = findTop(view.stage, f.id);
    const at = top ?? { x: f.x + 0.5, y: Math.max(host.height[f.x + f.z * plan.size] ?? 0, 0.5) * 0.5 + 1.2, z: f.z + 0.5 };
    if (f.kind === 'beacon') return voyage.offersRelight() ? { id: f.id, kind: 'relight', label: t('Relight · {gold} gold', { gold: empire.beaconPrice }), at } : null;
    const b = findsOn(view.stage)?.bubbles.find((q) => q.id === f.id);
    if (!b) return null;
    const label = b.kind === 'mend' ? t('Mend') : f.kind === 'fragment' ? t('Pick it up') : t('Salvage');
    return { id: f.id, kind: 'bubble', label, at };
  };
  const doAction = (a: ReturnType<typeof actionNow>): boolean => {
    if (!a) return false;
    if (a.kind === 'bubble') return tapBubble(view.stage, a.id);
    const why = voyage.relight();
    if (why === 'gold') host.tell(t('Relighting the beacon takes {gold} gold', { gold: empire.beaconPrice }));
    else if (why === 'moving') host.tell(t('Let her lie still first'));
    return why === null;
  };
  /**
   * A click on the open water at the helm (nothing tapped there): reserved for ships with guns, which will fire
   * where the player clicks. Unused for now.
   */
  const onHelmClick = (point: { x: number; z: number } | null): void => {
    void point;
  };
  const helmClick = (x: number, y: number, eye: EyePose): void => {
    // A pill or a button of the interface's under the point (the finds' salvage and mend pills, a card's
    // buttons): it is under the job's layer, so it is clicked here.
    const r = view.canvas.getBoundingClientRect();
    for (const el of document.elementsFromPoint(r.left + x, r.top + y)) {
      if (el.closest('.lc-job')) continue;
      const b = el.closest('button');
      if (b && !b.closest('[data-ui="sea"]')) {
        b.click();
        return;
      }
      if (el === view.canvas) break;
    }
    // The relight pill, if the click is on it.
    const a = actionNow();
    if (a) {
      const s = eyeToScreen(a.at, eye);
      if (s && Math.hypot(s[0] - x, s[1] - y + 14) < 40) {
        doAction(a);
        return;
      }
    }
    const ray: Ray = eyeRay(eye, x, y, W(), H());
    if (townTap(view.stage, ray)) return;
    const o = ray.origin as readonly number[], d = ray.dir as readonly number[];
    const k = d[1]! < -1e-4 ? (0.5 * CELL_H - o[1]!) / d[1]! : -1;
    onHelmClick(k > 0 ? { x: o[0]! + d[0]! * k, z: o[2]! + d[2]! * k } : null);
  };
  // The view eased to a point and zoom (the repair, the relight), over `seconds`: never a jump.
  let glide: { from: { x: number; y: number; z: number; zoom: number }; to: { x: number; y: number; z: number; zoom: number }; t: number; seconds: number } | null = null;
  const easeView = (x: number, z: number, zoom: number, seconds: number, y = 0.5): void => {
    const c = view.getCamera();
    glide = { from: { x: c.target[0], y: c.target[1], z: c.target[2], zoom: c.zoom }, to: { x, y, z, zoom }, t: 0, seconds };
  };
  const stepView = (dt: number): void => {
    if (!glide || host.jobs.frame.active !== null) return;
    glide.t = Math.min(1, glide.t + dt / glide.seconds);
    const k = glide.t * glide.t * (3 - 2 * glide.t);
    const g = glide;
    view.setCamera({ target: [g.from.x + (g.to.x - g.from.x) * k, g.from.y + (g.to.y - g.from.y) * k, g.from.z + (g.to.z - g.from.z) * k], zoom: g.from.zoom + (g.to.zoom - g.from.zoom) * k });
    if (glide.t >= 1) glide = null;
  };
  /** Columns a screen's height shows at zoom 1 (the 48-column island). */
  const pxPerColumn = (zoom: number): number => (view.canvas.clientHeight / 48) * zoom;
  const takeHelm = (): boolean => host.jobs.frame.start('helm', helmTarget);

  // ── the layer: bubbles and names ──
  const layer = document.createElement('div');
  layer.className = 'lc-sea';
  layer.dataset.ui = 'sea';
  // Kept while a job runs: at the helm its pill is the way to act on what is in reach.
  layer.dataset.uiKeep = '';
  host.parent.appendChild(layer);
  // The keys, once: on a save's first cast-off, one line (the look of the frame's own line) that fades at the
  // first W. Kept in the record's state (`seaKeys`), so a save is told once.
  const keysLine = document.createElement('div');
  keysLine.className = 'lc-card lc-job-hint lc-sea-keys';
  keysLine.dataset.ui = 'sea-keys';
  keysLine.textContent = touch ? t('The stick: up forward, down back, sideways to steer. Drag to look round.') : t('W and S: forward and back. A and D: steer. Drag to look round.');
  layer.appendChild(keysLine);
  let keysUp = false;
  let helmUp = false;
  type Bubble = { el: HTMLButtonElement; key: string };
  const bubble = (ui: string, svg: string, act: (b: HTMLButtonElement) => void): Bubble => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'lc-sea-bubble';
    b.dataset.ui = ui;
    b.hidden = true;
    b.addEventListener('pointerdown', (e) => e.stopPropagation());
    b.addEventListener('click', (e) => {
      e.stopPropagation();
      act(b);
    });
    layer.appendChild(b);
    return { el: b, key: svg };
  };
  const no = (b: HTMLElement): void => {
    b.classList.remove('lc-sea-no');
    void b.offsetWidth;
    b.classList.add('lc-sea-no');
  };
  const repairB = bubble('sea-repair', HAMMER_SVG, (b) => {
    if (empire.repairBoat()) {
      // The repair is watched: the view comes to the wreck if it is small or off the middle.
      const w = host.wreck;
      const c = view.getCamera();
      if (w && (pxPerColumn(c.zoom) * 3.2 < 120 || Math.hypot(c.target[0] - w.x, c.target[2] - w.z) > 6)) easeView(w.x, w.z, Math.max(c.zoom, 120 / 3.2 / (view.canvas.clientHeight / 48)), 0.6);
      return;
    }
    no(b);
    host.tell(t('Not enough gold'));
  });
  const wheelB = bubble('sea-helm', WHEEL_SVG, () => void takeHelm());
  wheelB.el.title = t('Take the helm');
  wheelB.el.setAttribute('aria-label', t('Take the helm'));
  const relightB = bubble('sea-relight', FLAME_SVG, (b) => {
    const why = voyage.relight();
    if (why === null) {
      // Boat and lamp held in view together, about 500 pixels apart.
      const r = voyage.relighting;
      if (r) {
        const d = Math.max(4, Math.hypot(r.lamp.x - voyage.boat.x, r.lamp.z - voyage.boat.z));
        // Looking a little up the tower, so its lamp is in the picture with her.
        const lampLevel = (host.height[Math.floor(r.lamp.x) + Math.floor(r.lamp.z) * plan.size] ?? 1) + 2.5;
        easeView((r.lamp.x + voyage.boat.x) / 2, (r.lamp.z + voyage.boat.z) / 2, Math.max(1, Math.min(2, 500 / d / (view.canvas.clientHeight / 48))), 0.8, lampLevel / 2);
      }
      return;
    }
    no(b);
    if (why === 'gold') host.tell(t('Relighting the beacon takes {gold} gold', { gold: empire.beaconPrice }));
    else if (why === 'moving') host.tell(t('Let her lie still first'));
  });
  // The relighting settler's lantern: a warm point that never shrinks under 10 pixels, so he is followed.
  const torch = document.createElement('div');
  torch.className = 'lc-sea-torch';
  torch.hidden = true;
  layer.appendChild(torch);
  // At the helm, the thing in reach: one pill over it, pulsing once as it comes in reach.
  const actB = bubble('sea-act', HAND_SVG, () => void doAction(actionNow()));
  let actWas: string | null = null;
  const ring = document.createElement('div');
  ring.className = 'lc-sea-ring';
  layer.appendChild(ring);
  const fill = (b: Bubble, text: string | null): void => {
    const k = `${b.key}|${text ?? ''}`;
    if (b.el.dataset.k === k) return;
    b.el.dataset.k = k;
    b.el.innerHTML = b.key;
    if (text) {
      const s = document.createElement('b');
      s.textContent = text;
      b.el.appendChild(s);
    }
    b.el.classList.toggle('lc-sea-icon-only', !text);
  };
  const place = (b: Bubble, at: { x: number; y: number; z: number } | null, on: boolean): void => {
    if (!on || !at) {
      b.el.hidden = true;
      return;
    }
    const [x, y] = view.worldToScreen([at.x, at.y, at.z]);
    const r = view.canvas.getBoundingClientRect();
    if (x < -40 || y < -40 || x > r.width + 40 || y > r.height + 40) {
      b.el.hidden = true;
      return;
    }
    if (b.el.hidden) {
      b.el.hidden = false;
      b.el.classList.remove('lc-sea-pop');
      void b.el.offsetWidth;
      b.el.classList.add('lc-sea-pop');
    }
    b.el.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px)`;
  };
  // ── what stands above the mist (./horizon.ts), and the sea as the mist's shaders are told it ──
  const horizon = createHorizon(layer);
  const beacons = plan.finds.filter((f) => f.kind === 'beacon');
  const groundAt = (x: number, z: number): number => (host.height[Math.floor(x) + Math.floor(z) * plan.size] ?? 0) * CELL_H;
  /** The cloud's top, where a far shape's foot stands (world height). */
  const CLOUD_TOP = 1.1;
  const standing = (): Standing[] => {
    const lit = empire.litWater();
    const out: Standing[] = [];
    for (const f of beacons) {
      const top = Math.max(groundAt(f.x, f.z), CLOUD_TOP) + 5.2;
      out.push({ id: f.id, x: f.x + 0.5, z: f.z + 0.5, foot: CLOUD_TOP, head: top, kind: lit.some((l) => l.id === `beacon:${f.id}`) ? 'lit' : 'dead' });
    }
    // (Home's fire: the rules' own light once it burns, else where it is laid.)
    const home = lit.some((l) => l.id === 'fire') ? [] : [{ id: 'fire', x: plan.landing.fire.x + 0.5, z: plan.landing.fire.z + 0.5 }];
    for (const l of [...lit, ...home]) {
      if (l.id.startsWith('beacon:')) continue;
      const y = Math.max(groundAt(l.x, l.z), CLOUD_TOP);
      out.push({ id: l.id, x: l.x, z: l.z, foot: y, head: y + 1.6, kind: 'glow' });
    }
    return out;
  };
  // Space held: the glass to her eye (far sight doubled, with the glass aboard).
  let glass = false;
  const onKey = (e: KeyboardEvent): void => {
    if (e.code === 'Space') glass = e.type === 'keydown';
  };
  const onBlur = (): void => void (glass = false);
  window.addEventListener('keydown', onKey);
  window.addEventListener('keyup', onKey);
  window.addEventListener('blur', onBlur);
  let sight = empire.farSight() > 90 ? 90 : empire.farSight();
  let heavyShown = 0;
  const offRelit = empire.on('relit', (r) => {
    // The answering light: the beam from the lamp that caught, the next lighthouse pencilled in and marked.
    const f = beacons.find((b) => b.id === r.id);
    if (!f) return;
    const next = empire.nextLighthouse();
    horizon.answer({ x: f.x + 0.5, z: f.z + 0.5, head: Math.max(groundAt(f.x, f.z), CLOUD_TOP) + 4.6 }, next ? { id: next.id, x: next.x + 0.5, z: next.z + 0.5 } : null);
    if (next) empire.found(next.id);
  });
  // At the helm the frame's caption holds up each find's name as it comes out of the mist.
  const offFound = empire.on('found', (f) => {
    if (host.jobs.frame.active === 'helm') helm.announce(findName(f));
  });
  const offLit = voyage.on('lit', () => keepNow());
  const offRefused = voyage.on('refused', () => host.tell(t('Relighting the beacon takes {gold} gold', { gold: empire.beaconPrice })));

  // ── saving ──
  let savedAt = { x: voyage.boat.x, z: voyage.boat.z, h: voyage.boat.heading };
  const keepNow = (): void => {
    host.state.voyage = voyage.snapshot();
    savedAt = { x: voyage.boat.x, z: voyage.boat.z, h: voyage.boat.heading };
    host.keep();
  };
  let since = 0;
  const offMoored = voyage.on('moored', () => keepNow());
  const offJob = host.jobs.frame.onChange((a) => {
    if (a === null) keepNow();
  });

  return {
    voyage,
    helm,
    takeHelm,
    frame(dt) {
      const w = host.world();
      if (w !== world) {
        world = w;
        voyage.world(atSeaOf(w));
      }
      const b = voyage.boat;
      const steering = host.jobs.frame.active === 'helm' && !voyage.course;
      if (steering && host.state.seaKeys !== 1 && b.throttle > 0) {
        host.state.seaKeys = 1;
        host.keep();
      }
      // (Nothing stands over the sea: the guide's note waits, put away by sea.css, until she is left.)
      const atHelm = host.jobs.frame.active === 'helm';
      if (atHelm !== helmUp) document.documentElement.classList.toggle('lc-at-helm', (helmUp = atHelm));
      const keys = steering && host.state.seaKeys !== 1;
      if (keys !== keysUp) keysLine.classList.toggle('lc-sea-keys-on', (keysUp = keys));
      voyage.step(dt, host.wind(b.x, b.z));
      stepView(dt);
      since += dt;
      if (since > 2 && (Math.hypot(b.x - savedAt.x, b.z - savedAt.z) > 1 || Math.abs(b.heading - savedAt.h) > 10)) {
        since = 0;
        keepNow();
      }
      // The bubbles: none at map zoom, while a job runs (or its glide), while flying or the interface is away.
      const cam = view.getCamera();
      const r = view.canvas.getBoundingClientRect();
      const away = host.jobs.frame.active !== null || view.getEyeCamera() !== null || host.hidden() || cam.zoom < Math.max(MAP_ZOOM, flatStart(r.width / Math.max(1, r.height)));
      const wreck = host.wreck;
      fill(repairB, t('{gold} gold', { gold: empire.boat.cost }));
      place(repairB, wreck ? { x: wreck.x, y: wreck.y + 1.7, z: wreck.z } : null, !away && !voyage.repaired && empire.chapter >= 3);
      const top = drawnBoat(view.stage);
      fill(wheelB, null);
      const lying = voyage.repaired && !voyage.helm && !voyage.mooring && !voyage.relighting && !voyage.launching && !rowerOut(view.stage) && repairing(view.stage) === null;
      const relight = voyage.offersRelight();
      place(wheelB, top, !away && lying && !relight);
      fill(relightB, t('Relight · {gold} gold', { gold: empire.beaconPrice }));
      place(relightB, top, !away && lying && relight);
      // The helm's pill: over the find, as the helm's eye sees it.
      const eye = view.getEyeCamera();
      const act = host.jobs.frame.active === 'helm' && eye ? actionNow() : null;
      // (A wreck's, the bottle's and a ruin's pills are the Finds owner's, drawn through the helm's eye too:
      // here only the relight's pill, and for the others a ring that pulses once as they come in reach.)
      if (act && eye && act.kind === 'bubble') {
        actB.el.hidden = true;
        if (actWas !== act.id) {
          const sp = eyeToScreen(act.at, eye);
          if (sp) {
            ring.style.transform = `translate(${Math.round(sp[0])}px, ${Math.round(sp[1])}px)`;
            ring.classList.remove('lc-sea-ring-on');
            void ring.offsetWidth;
            ring.classList.add('lc-sea-ring-on');
          }
        }
      } else if (act && eye) {
        fill(actB, act.label);
        const sp = eyeToScreen(act.at, eye);
        if (sp) {
          actB.el.hidden = false;
          actB.el.style.transform = `translate(${Math.round(sp[0])}px, ${Math.round(sp[1])}px)`;
          if (actWas !== act.id) {
            actB.el.classList.remove('lc-sea-pulse');
            void actB.el.offsetWidth;
            actB.el.classList.add('lc-sea-pulse');
          }
        } else actB.el.hidden = true;
      } else actB.el.hidden = true;
      actWas = act?.id ?? null;
      const tp = torchAt(view.stage);
      if (tp && host.jobs.frame.active === null && !view.getEyeCamera()) {
        const [x, y] = view.worldToScreen([tp.x, tp.y, tp.z]);
        torch.hidden = false;
        torch.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px)`;
      } else torch.hidden = true;
      // The boat's lamp where she lies: its pool as wide as her lamp is long.
      setLampReach(voyage.repaired ? voyage.lamp : null);
      host.setBoat(voyage.repaired ? { x: b.x, z: b.z } : null);
      // The sea as the mist is told it: the lit lights nearest her, and how heavy the sea is (eased).
      heavyShown += ((voyage.helm ? voyage.heavy : 0) - heavyShown) * Math.min(1, dt * 0.7);
      const lights = [{ x: voyage.berth.x, z: voyage.berth.z, reach: 30 }, ...empire.litWater().map((l) => ({ x: l.x, z: l.z, reach: l.reach ?? 30 }))];
      lights.sort((p, q) => Math.hypot(p.x - b.x, p.z - b.z) - p.reach - (Math.hypot(q.x - b.x, q.z - b.z) - q.reach));
      setSeaLook({ lights: lights.slice(0, SEA_LIGHTS), heavy: heavyShown });
      // What stands above the mist: through the helm's eye; out of it, only the answering light.
      const sw = W(), sh = H();
      const far = empire.farSight();
      sight += ((glass ? far : Math.min(90, far)) - sight) * Math.min(1, dt * 2.5);
      if (eye && host.jobs.frame.active === 'helm') horizon.draw({ w: sw, h: sh, dt, project: (p) => projectEye(eye, p, sw, sh), from: b, sight, things: standing() });
      else if (horizon.answering() && host.jobs.frame.active === null && !eye) {
        const to = horizon.answering()!.id;
        horizon.draw({ w: sw, h: sh, dt, project: (p) => view.worldToScreen([p[0], p[1], p[2]]) as [number, number], from: b, sight: 0, things: standing().filter((s) => s.id === to) });
      } else horizon.clear();
    },
    boat: () => (voyage.repaired ? { x: voyage.boat.x, z: voyage.boat.z } : null),
    sail(find) {
      if (!voyage.repaired) return false;
      if (host.jobs.frame.active !== 'helm' && !takeHelm()) return false;
      voyage.setCourse({ id: find.id, x: find.x, z: find.z });
      return true;
    },
    rehearse() {
      const fire = host.plan.landing.fire;
      const to = beacons.filter((f) => !voyage.isLit(f.id)).sort((a, c) => Math.hypot(a.x - fire.x, a.z - fire.z) - Math.hypot(c.x - fire.x, c.z - fire.z))[0];
      horizon.answer({ x: fire.x + 0.5, z: fire.z + 0.5, head: Math.max(groundAt(fire.x, fire.z), CLOUD_TOP) + 2.4 }, to ? { id: to.id, x: to.x + 0.5, z: to.z + 0.5 } : null);
    },
    debug: () => ({ standing: horizon.drawn(), sight, answering: horizon.answering(), marks: seaMarks(view.stage) }),
    dispose() {
      offFound();
      offRelit();
      document.documentElement.classList.remove('lc-at-helm');
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('keyup', onKey);
      window.removeEventListener('blur', onBlur);
      horizon.dispose();
      setSeaLook(null);
      setLampReach(null);
      offLit();
      offRefused();
      offMoored();
      offJob();
      if (host.jobs.frame.active === 'helm') host.jobs.frame.leave();
      useSea(view.stage, null);
      layer.remove();
    },
  };
}
