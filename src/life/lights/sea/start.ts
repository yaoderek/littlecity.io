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
//     set toward it; she steers herself until the player steers).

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
import { flatStart } from '@/render/sea/plan';
import type { WorldPlan } from '@/world/big/empire-world';
import type { Find } from '@/world/big/finds';
import { drawnBoat, repairing, rowerOut, torchAt } from './boat.system';
import { findsOn, findTop, tapBubble } from '../finds/finds.system';
import { tapAt as townTap, type Ray } from '../taps';
import type { EyePose } from '@/render/api';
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
  /** The ray through a point of the canvas from a perspective eye (the helm draws through one, not the orbit camera). */
  const eyeBasis = (eye: EyePose): { f: number[]; r: number[]; u: number[]; th: number; tv: number } => {
    const y = (eye.yaw * Math.PI) / 180, p = (eye.pitch * Math.PI) / 180;
    const f = [-Math.sin(y) * Math.cos(p), Math.sin(p), -Math.cos(y) * Math.cos(p)];
    const r = [Math.cos(y), 0, -Math.sin(y)];
    const u = [r[1]! * f[2]! - r[2]! * f[1]!, r[2]! * f[0]! - r[0]! * f[2]!, r[0]! * f[1]! - r[1]! * f[0]!];
    const tv = Math.tan((eye.fov * Math.PI) / 360);
    const aspect = view.canvas.clientWidth / Math.max(1, view.canvas.clientHeight);
    return { f, r, u, tv, th: tv * aspect };
  };
  const eyeRay = (x: number, y: number, eye: EyePose): Ray => {
    const b = eyeBasis(eye);
    const nx = (2 * x) / Math.max(1, view.canvas.clientWidth) - 1, ny = 1 - (2 * y) / Math.max(1, view.canvas.clientHeight);
    const d = [0, 1, 2].map((i) => b.f[i]! + b.r[i]! * nx * b.th + b.u[i]! * ny * b.tv);
    const l = Math.hypot(d[0]!, d[1]!, d[2]!);
    return { origin: [eye.eye[0], eye.eye[1], eye.eye[2]], dir: [d[0]! / l, d[1]! / l, d[2]! / l] };
  };
  /** A world point on the canvas as seen through a perspective eye (CSS pixels), or null behind it. */
  const eyeToScreen = (p: { x: number; y: number; z: number }, eye: EyePose): [number, number] | null => {
    const b = eyeBasis(eye);
    const d = [p.x - eye.eye[0], p.y - eye.eye[1], p.z - eye.eye[2]];
    const z = d[0]! * b.f[0]! + d[1]! * b.f[1]! + d[2]! * b.f[2]!;
    if (z <= 0.1) return null;
    const x = (d[0]! * b.r[0]! + d[1]! * b.r[1]! + d[2]! * b.r[2]!) / (z * b.th);
    const y = (d[0]! * b.u[0]! + d[1]! * b.u[1]! + d[2]! * b.u[2]!) / (z * b.tv);
    return [((x + 1) / 2) * view.canvas.clientWidth, ((1 - y) / 2) * view.canvas.clientHeight];
  };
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
    // The action's own pill, if the click is on it (it is drawn over the helm's view).
    const a = actionNow();
    if (a) {
      const s = eyeToScreen(a.at, eye);
      if (s && Math.hypot(s[0] - x, s[1] - y + 14) < 40) {
        doAction(a);
        return;
      }
    }
    const ray = eyeRay(x, y, eye);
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
    host.tell(t('Repairing the boat takes {n} blocks', { n: empire.boat.cost }));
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
      fill(repairB, t('Repair the boat · {n} blocks', { n: empire.boat.cost }));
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
      if (act && eye) {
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
      // The boat's lamp where she lies.
      host.setBoat(voyage.repaired ? { x: b.x, z: b.z } : null);
    },
    boat: () => (voyage.repaired ? { x: voyage.boat.x, z: voyage.boat.z } : null),
    sail(find) {
      if (!voyage.repaired) return false;
      if (host.jobs.frame.active !== 'helm' && !takeHelm()) return false;
      voyage.setCourse({ id: find.id, x: find.x, z: find.z });
      return true;
    },
    dispose() {
      offFound();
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
