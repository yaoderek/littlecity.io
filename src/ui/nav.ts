// Getting round an empire (Empire only; Free build never makes one). Owner: Interface (navigation).
//
// The single-island game's camera turned about one island and zoomed with the wheel only when nothing
// sizeable was held. An empire is a sea 1 200 columns across, so here the camera moves as a map:
//
//   Mouse and trackpad                       Touch                              Keys
//   drag: the ground follows the pointer,    one finger: the same               W A S D, arrows: pan (eased,
//     glides on when let go                                                       faster when drawn back)
//   right drag: turn and tilt                two fingers: twist, tilt (both     Q, E: turn while held
//                                              up or down together)
//   wheel, pinch: zoom about the pointer,    pinch                              H, Home: glide home
//     equal steps, into and out of the map                                      M: the map, and back again
//   click: use the tool (X + click: erase)   tap: use the tool                  Esc: the island under the view
//   double-click an island on the map: glide down to it                         [ ]: the held piece's size
//
// The pointer itself is read by ./gestures.ts in its 'map' scheme; the interface hands this module what
// it means. The camera's maths are src/render/camera.ts's (anchorPose, slidePose, liftPose, glide); the
// view moves through `view.nav`. Every place kept across frames (a glide's ends, where M goes back to)
// is kept in sea columns, so the focus moving (which shifts render space) never jolts it.
//
// Beside the moves: a compass in the top-left corner (north on it; a click turns north up), a home
// button, and the name of the island under the middle of the view, for two seconds whenever it changes.

import type { CameraPose, TownView } from '@/render/api';
import { anchorPose, glide as makeGlide, liftPose, slidePose, type Glide } from '@/render/camera';
import { flatFull } from '@/render/sea/plan';
import { HOME, REGION, SEA_REGIONS, type EmpireStage, type RegionId } from '@/empire/api';
import type { EmpireSession } from '@/empire/session';
import { t } from '@/i18n';
import { el } from './dom';
import './nav.css';

export interface NavHost {
  view: TownView;
  canvas: HTMLElement;
  /** Where the compass and the island's name go. */
  root: HTMLElement;
  session(): EmpireSession | undefined;
  stage(): EmpireStage | null;
  /** Something else has the screen or the keys (the helm, a job, fly mode, a card being typed in): no keys, no moves. */
  quiet(): boolean;
  /** The whole-island view a region opens on, for the focus region (render space). */
  homeCamera(): CameraPose | undefined;
  /** The held piece's size, one step longer or shorter ([ and ]). */
  size(by: number): void;
  /** A move of the player's own began: whatever glide the interface was running stops. */
  moved(): void;
}

export interface Nav {
  /** Dragged by this many pixels: the ground under the pointer follows it, at once. */
  pan(dx: number, dy: number): void;
  /** Zoom by a factor about a point: eased for the wheel, at once while fingers are down. */
  zoom(factor: number, x: number, y: number): void;
  /** Two fingers turned by this many degrees (clockwise on screen) about a point. */
  twist(degrees: number, x: number, y: number): void;
  /** Right drag: turn and tilt by pixels. */
  orbit(dx: number, dy: number): void;
  /** A pan let go while moving (pixels a second). */
  fling(vx: number, vy: number): void;
  /** A drag began or ended. */
  dragging(on: boolean): void;
  /** X is held: a click erases. */
  readonly erasing: boolean;
  /** Escape with nothing open: back to the whole-island view over the island under the middle of the view. */
  reset(): void;
  /** H: glide to the home island. */
  home(): void;
  /** M: to the flat map, or back to where the view was before it. */
  map(): void;
  /** Once a frame. */
  frame(): void;
  /** True while the flat map is what shows (a click there is the chart's, not the tool's). */
  readonly charting: boolean;
  debug(): { gliding: boolean; flinging: boolean; keys: string[]; name: string | null; compass: number };
  dispose(): void;
}

/** A pose kept in sea columns (target x, z) so a change of focus does not move it. */
interface SeaPose {
  yaw: number;
  pitch: number;
  zoom: number;
  at: [sx: number, y: number, sz: number];
}

/** Degrees a second Q and E turn at, at full speed; pixels a second (of the screen's shorter side) the keys pan at. */
const TURN_SPEED = 100;
const PAN_SPEED = 0.95;
/** How quickly held keys come up to speed and settle (per second). */
const KEY_EASE = 9;
/** How quickly a let-go pan slows (per second); it stops under FLING_STOP pixels a second. */
const FLING_DECAY = 4.2;
const FLING_STOP = 18;
/** How quickly the point the view turns about follows the ground under the middle of the screen (per second). */
const LIFT_RATE = 6;
/** The island's name: how long it stays, and its fades (seconds). */
const NAME_SECONDS = 2;
const NAME_FADE = 0.35;

const PAN_KEYS: Record<string, [number, number]> = {
  w: [0, 1],
  arrowup: [0, 1],
  s: [0, -1],
  arrowdown: [0, -1],
  a: [1, 0],
  arrowleft: [1, 0],
  d: [-1, 0],
  arrowright: [-1, 0],
};

const COMPASS_SVG = `<svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="17.5" fill="none" stroke="currentColor" stroke-width="2.2"/><g class="lc-nav-needle"><path d="M24 7.5 L29.2 24 L18.8 24 Z" fill="#d2573e" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/><path d="M24 40.5 L29.2 24 L18.8 24 Z" fill="#fffaf0" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/><text x="24" y="6.4" text-anchor="middle" font-size="8.5" font-weight="700" fill="currentColor" stroke="none">N</text></g></svg>`;
const HOME_SVG = `<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M9.6 23.4 L24.2 10.6 L38.6 23.2" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/><path d="M13.6 21 L13.8 37.6 L34.4 37.4 L34.2 20.8" fill="#f6dcae" stroke="currentColor" stroke-width="2.6" stroke-linejoin="round"/><path d="M21 37.4 L21.2 29.2 L27 29.2 L27.2 37.4" fill="#c4704a" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/></svg>`;

const typing = (e: KeyboardEvent): boolean => {
  const target = e.target as HTMLElement | null;
  return !!target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT' || target.isContentEditable);
};

export function createNav(host: NavHost): Nav {
  const { view, canvas } = host;
  const vnav = view.nav!;
  const size = (): { width: number; height: number } => vnav.size();
  const aspect = (): number => size().width / Math.max(1, size().height);

  // ── sea columns ⇄ render space ─────────────────────────────────────────
  const toSea = (p: CameraPose): SeaPose => {
    const s = host.session();
    const q = s ? s.toSea(p.target[0], p.target[2]) : { sx: p.target[0], sz: p.target[2] };
    return { yaw: p.yaw, pitch: p.pitch, zoom: p.zoom, at: [q.sx, p.target[1], q.sz] };
  };
  const toRender = (p: SeaPose): CameraPose => {
    const s = host.session();
    const [x, z] = s ? s.toRender({ sx: p.at[0], sz: p.at[2] }) : [p.at[0], p.at[2]];
    return { yaw: p.yaw, pitch: p.pitch, zoom: p.zoom, target: [x, p.at[1], z] };
  };

  // ── glides ─────────────────────────────────────────────────────────────
  let gliding: { from: SeaPose; to: SeaPose; t: number; at: number; path: Glide | null } | null = null;
  const glideTo = (to: CameraPose): void => {
    const from = view.getCamera();
    gliding = { from: toSea(from), to: toSea(to), t: 0, at: performance.now(), path: null };
    fling = null;
  };
  const stepGlide = (now: number): void => {
    if (!gliding) return;
    const g = gliding;
    // Worked out again each frame from the sea's columns: a change of focus on the way changes nothing.
    const path = makeGlide(toRender(g.from), toRender(g.to), aspect());
    g.t = Math.min(1, g.t + Math.min(0.1, (now - g.at) / 1000) / path.seconds);
    g.at = now;
    view.setCamera(path.at(g.t));
    if (g.t >= 1) gliding = null;
  };
  const stop = (): void => {
    gliding = null;
    host.moved();
  };

  // ── the pointer's moves ─────────────────────────────────────────────────
  let drag = false;
  let fling: { vx: number; vy: number } | null = null;
  /** The view is turning toward the flat map past this much: no turning, and a click is the chart's. */
  const flatTurned = (p: CameraPose): number => {
    const d = vnav.drawn(p);
    return p.pitch >= 89.9 ? 1 : (d.pitch - p.pitch) / (90 - p.pitch);
  };
  const panBy = (dx: number, dy: number): void => {
    const { width, height } = size();
    const shown = vnav.shown();
    const moved = slidePose(shown, dx, dy, width, height, vnav.drawn);
    vnav.move(moved.target[0] - shown.target[0], 0, moved.target[2] - shown.target[2]);
  };
  /** A zoom about (x, y): from the goal, eased (the wheel); or from what is shown, at once (fingers). */
  const zoomAbout = (factor: number, x: number, y: number, now: boolean): void => {
    const { width, height } = size();
    const from = now ? vnav.shown() : view.getCamera();
    const want = { ...from, zoom: from.zoom * factor };
    const put = (p: CameraPose): void => (now ? view.setCamera(p) : vnav.aim(p));
    put(anchorPose(from, want, x, y, width, height, vnav.drawn));
    // Held at the widest or the closest: anchored again at the zoom it was held to, so the point stays put.
    const held = view.getCamera().zoom;
    if (Math.abs(held - want.zoom) > 1e-6 * want.zoom) put(anchorPose(from, { ...from, zoom: held }, x, y, width, height, vnav.drawn));
  };

  // ── keys ───────────────────────────────────────────────────────────────
  const held = new Set<string>();
  let pan = [0, 0];
  let turn = 0;
  let erasing = false;
  /** Where M goes back to: the last pose seen down in the 3D view (sea columns). */
  let ground: SeaPose | null = null;
  const onKey = (e: KeyboardEvent): void => {
    if (host.quiet() || typing(e) || e.metaKey || e.ctrlKey || e.altKey) return;
    const key = e.key.toLowerCase();
    if (key in PAN_KEYS || key === 'q' || key === 'e') {
      e.preventDefault();
      if (!held.has(key)) stop();
      held.add(key);
      return;
    }
    if (key === 'x') {
      erasing = true;
      canvas.classList.add('lc-nav-erasing');
      return;
    }
    if (e.repeat) return;
    if (key === 'h' || key === 'home') {
      e.preventDefault();
      api.home();
    } else if (key === 'm') {
      e.preventDefault();
      api.map();
    } else if (key === '[' || key === ']') {
      e.preventDefault();
      host.size(key === ']' ? 1 : -1);
    }
  };
  const onKeyUp = (e: KeyboardEvent): void => {
    const key = e.key.toLowerCase();
    held.delete(key);
    if (key === 'x') {
      erasing = false;
      canvas.classList.remove('lc-nav-erasing');
    }
  };
  const letGo = (): void => {
    held.clear();
    erasing = false;
    canvas.classList.remove('lc-nav-erasing');
  };
  window.addEventListener('keydown', onKey);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', letGo);

  // ── the compass, home, the island's name ─────────────────────────────────
  const compass = el('button', {
    class: 'lc-btn lc-round lc-nav-compass',
    html: COMPASS_SVG,
    title: t('Turn north up'),
    attrs: { type: 'button', 'aria-label': t('Turn north up'), 'data-ui': 'nav-compass' },
  });
  const homeBtn = el('button', {
    class: 'lc-btn lc-round lc-nav-home',
    html: HOME_SVG,
    title: `${t('Home island')} (H)`,
    attrs: { type: 'button', 'aria-label': t('Home island'), 'data-ui': 'nav-home' },
  });
  const card = el('div', { class: 'lc-card lc-corner lc-corner-left lc-nav', attrs: { 'data-ui': 'nav' } }, [compass, homeBtn]);
  const nameEl = el('div', { class: 'lc-nav-name', attrs: { 'data-ui': 'nav-name', 'aria-live': 'polite' } });
  host.root.append(card, nameEl);
  const needle = compass.querySelector<SVGGElement>('.lc-nav-needle')!;
  compass.addEventListener('click', () => {
    const now = view.getCamera();
    // North up the short way round, the pitch and everything else kept.
    glideTo({ ...now, yaw: now.yaw - ((((now.yaw % 360) + 540) % 360) - 180) });
  });
  homeBtn.addEventListener('click', () => api.home());
  let shownName: string | null = null;
  let nameRegion: RegionId | null = null;
  let nameLeft = 0;
  let compassAngle = NaN;

  /** The region under the middle of the view, if it is on the sea. */
  const middleRegion = (): RegionId | null => {
    const s = host.session();
    if (!s) return null;
    const p = vnav.shown();
    const q = s.toSea(p.target[0], p.target[2]);
    const gx = Math.floor(q.sx / REGION), gz = Math.floor(q.sz / REGION);
    return gx < 0 || gz < 0 || gx >= SEA_REGIONS || gz >= SEA_REGIONS ? null : gx + gz * SEA_REGIONS;
  };
  /** A region's name to show over it: an inked island's (or one of the player's), not open sea or a bare skerry. */
  const nameOf = (id: RegionId): string | null => {
    const stage = host.stage();
    if (!stage) return null;
    const mine = stage.state.regions[id];
    const chart = stage.chart.regions[id];
    if (!chart || !stage.state.inked.includes(id)) return null;
    if (mine?.name) return mine.name;
    if (chart.bounty === 'skerry' && !mine) return null;
    return chart.name ? t(chart.name) : null;
  };
  /** The whole-island view over a region (render space): the opening view of the focus, moved over it. */
  const islandView = (id: RegionId): CameraPose | null => {
    const s = host.session();
    const base = host.homeCamera();
    if (!s || !base) return null;
    const gx = id % SEA_REGIONS, gz = Math.floor(id / SEA_REGIONS);
    const [x, z] = s.toRender({ sx: gx * REGION, sz: gz * REGION });
    // The focus's own view (drawn back for a tall town) is about its corner at the origin.
    return { ...base, target: [base.target[0] + x, base.target[1], base.target[2] + z] };
  };

  // ── the flat map: a double-click on an island glides down to it ──────────
  const onDouble = (e: MouseEvent): void => {
    if (host.quiet() || !api.charting) return;
    const r = canvas.getBoundingClientRect();
    const hit = view.sea?.pick(e.clientX - r.left, e.clientY - r.top);
    const to = hit ? islandView(hit.region) : null;
    if (!to) return;
    const now = view.getCamera();
    glideTo({ ...to, yaw: ground?.yaw ?? now.yaw, pitch: ground?.pitch ?? to.pitch });
  };
  canvas.addEventListener('dblclick', onDouble);

  let last = performance.now();
  const api: Nav = {
    pan(dx, dy) {
      stop();
      fling = null;
      panBy(dx, dy);
    },
    zoom(factor, x, y) {
      stop();
      fling = null;
      zoomAbout(factor, x, y, drag);
    },
    twist(degrees, x, y) {
      stop();
      const shown = vnav.shown();
      if (flatTurned(shown) > 0.8) return;
      const { width, height } = size();
      // The world turns with the fingers: turned clockwise on screen, north (at `yaw` clockwise from up) goes round with it.
      view.setCamera(anchorPose(shown, { ...shown, yaw: shown.yaw + degrees }, x, y, width, height, vnav.drawn));
    },
    orbit(dx, dy) {
      stop();
      view.orbit(-dx * 0.4, dy * 0.3);
    },
    fling(vx, vy) {
      fling = { vx, vy };
    },
    dragging(on) {
      drag = on;
      if (on) fling = null;
    },
    get erasing() {
      return erasing;
    },
    get charting() {
      return view.sea?.charting === true;
    },
    reset() {
      const id = middleRegion();
      const to = id === null ? host.homeCamera() : islandView(id);
      if (to) glideTo(to);
    },
    home() {
      // (The one world has no regions: home is the opening view over the first landmass.)
      const to = host.session() ? islandView(HOME) : (host.homeCamera() ?? null);
      if (to) glideTo(to);
    },
    map() {
      const now = view.getCamera();
      if (flatTurned(now) < 0.5) {
        ground = toSea(now);
        glideTo({ ...now, zoom: flatFull(aspect()) * 0.7 });
      } else if (ground) glideTo(toRender(ground));
      else {
        const id = middleRegion();
        const to = id === null ? null : islandView(id);
        if (to) glideTo(to);
      }
    },
    frame() {
      const now = performance.now();
      const dt = Math.min(0.1, Math.max(0, (now - last) / 1000));
      last = now;
      if (host.quiet()) {
        held.clear();
        pan = [0, 0];
        turn = 0;
        fling = null;
      }
      stepGlide(now);
      // Held keys: eased up to speed and down again, the pan scaled to the screen (so to the zoom).
      let kx = 0, ky = 0, kt = 0;
      for (const k of held) {
        const d = PAN_KEYS[k];
        if (d) {
          kx += d[0];
          ky += d[1];
        }
        if (k === 'q') kt += 1;
        if (k === 'e') kt -= 1;
      }
      const len = Math.hypot(kx, ky) || 1;
      const { width, height } = size();
      const speed = PAN_SPEED * Math.min(width, height);
      const ease = 1 - Math.exp(-KEY_EASE * dt);
      pan = [pan[0] + ((kx / len) * speed - pan[0]) * ease, pan[1] + ((ky / len) * speed - pan[1]) * ease];
      turn += (kt * TURN_SPEED - turn) * ease;
      if (Math.hypot(pan[0], pan[1]) > 0.5) panBy(pan[0] * dt, pan[1] * dt);
      else pan = [0, 0];
      if (Math.abs(turn) > 0.05) view.orbit(turn * dt, 0);
      else turn = 0;
      // A let-go pan glides on, slowing.
      if (fling && !drag) {
        panBy(fling.vx * dt, fling.vy * dt);
        const k = Math.exp(-FLING_DECAY * dt);
        fling = { vx: fling.vx * k, vy: fling.vy * k };
        if (Math.hypot(fling.vx, fling.vy) < FLING_STOP) fling = null;
      }
      const goal = view.getCamera();
      const shown = vnav.shown();
      // Down in the 3D view: M comes back here.
      if (flatTurned(goal) < 0.05 && !gliding) ground = toSea(goal);
      // The view turns about the ground under the middle of the screen: the target slides along the line of
      // sight to it (the picture does not move), while nothing is turning and nothing is held.
      // (Not while the helm, a job or fly mode has the screen: their own eyes draw it.)
      const settled = !host.quiet() && !drag && !gliding && turn === 0 && Math.abs(goal.yaw - shown.yaw) < 0.05 && Math.abs(goal.pitch - shown.pitch) < 0.05;
      if (settled) {
        const hit = view.sea?.pick(width / 2, height / 2);
        const s = host.session();
        if (hit && s) {
          const land = s.region(hit.region).terrain.height[Math.floor(hit.x) + Math.floor(hit.z) * REGION] ?? 0;
          const want = Math.max(0.5, land);
          const y = goal.target[1];
          if (Math.abs(want - y) > 0.01) {
            const to = y + (want - y) * (1 - Math.exp(-LIFT_RATE * dt));
            const lifted = liftPose(goal, to, vnav.drawn(goal));
            vnav.move(lifted.target[0] - goal.target[0], lifted.target[1] - goal.target[1], lifted.target[2] - goal.target[2]);
          }
        }
      }
      // The compass: north on screen, as drawn (the flat map turns north up).
      const angle = Math.round(vnav.drawn(shown).yaw * 10) / 10;
      if (angle !== compassAngle) {
        compassAngle = angle;
        needle.style.transform = `rotate(${angle}deg)`;
      }
      // The island under the middle of the view, named for a moment when it changes (not on the flat map, which names them all).
      const id = api.charting ? null : middleRegion();
      if (id !== nameRegion) {
        nameRegion = id;
        const name = id === null ? null : nameOf(id);
        if (name && name !== shownName) {
          nameEl.textContent = name;
          nameLeft = NAME_SECONDS + NAME_FADE * 2;
        }
        shownName = name;
      }
      if (nameLeft > 0) {
        nameLeft = Math.max(0, nameLeft - dt);
        const o = Math.min(1, (NAME_SECONDS + NAME_FADE * 2 - nameLeft) / NAME_FADE, nameLeft / NAME_FADE);
        nameEl.style.opacity = String(Math.max(0, o));
        nameEl.classList.toggle('lc-nav-name-on', nameLeft > 0);
      }
    },
    debug: () => ({ gliding: gliding !== null, flinging: fling !== null, keys: [...held], name: nameLeft > 0 ? nameEl.textContent : null, compass: compassAngle }),
    dispose() {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', letGo);
      canvas.removeEventListener('dblclick', onDouble);
      canvas.classList.remove('lc-nav-erasing');
      card.remove();
      nameEl.remove();
    },
  };
  return api;
}
