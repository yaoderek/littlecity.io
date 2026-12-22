// Getting round a world wider than an island (the one world, Empire; Free build's single island never makes
// one). Owner: Interface (navigation).
//
// The single-island game's camera turned about one island and zoomed with the wheel only when nothing
// sizeable was held. The one world is hundreds of columns across, so here the camera moves as a map:
//
//   Mouse and trackpad                       Touch                              Keys
//   drag: the ground follows the pointer,    one finger: the same               W A S D, arrows: pan (eased,
//     glides on when let go                                                       faster when drawn back)
//   right drag: turn and tilt                two fingers: twist, tilt (both     Q, E: turn while held
//                                              up or down together)
//   wheel, pinch: zoom about the pointer,    pinch                              H, Home: glide home
//     equal steps, into and out of the map                                      M: the map, and back again
//     (the change to the map and back takes the same time however fast the wheel turns: src/render/sea/plan.ts;
//     a scroll while it runs waits for it, then is applied)
//   click: use the tool (X + click: erase)   tap: use the tool                  (Esc closes what is open; Sea 31:
//                                                                               it never moves the view)
//                                                                               [ ]: the held piece's size
//
// The pointer itself is read by ./gestures.ts in its 'map' scheme; the interface hands this module what
// it means. The camera's maths are src/render/camera.ts's (anchorPose, slidePose, glide); the
// view moves through `view.nav`.
//
// Beside the moves: a compass in the top-left corner (north on it; a click turns north up) and a home button.
// On the map a click or a tap on a find's mark (the view's `markAt`) is handed to the interface as the
// window event MAP_MARK_EVENT ({ id }): src/ui/lights/finds.ts opens the find's card.

import type { CameraPose, TownView } from '@/render/api';
import { anchorPose, glide as makeGlide, slidePose, type Glide } from '@/render/camera';
import { mapEnter, mapZoom } from '@/render/sea/plan';
import { t } from '@/i18n';
import { el } from './dom';
import './nav.css';

export interface NavHost {
  view: TownView;
  canvas: HTMLElement;
  /** Where the compass and the island's name go. */
  root: HTMLElement;
  /** Something else has the screen or the keys (the helm, a job, fly mode, a card being typed in): no keys, no moves. */
  quiet(): boolean;
  /** The opening view (render space). */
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
  /** Back to the opening view (as H). (Sea 31: Escape no longer calls it: Escape never moves the view.) */
  reset(): void;
  /** H: glide home. */
  home(): void;
  /** M: to the flat map, or back to where the view was before it. */
  map(): void;
  /** Once a frame. */
  frame(): void;
  /** True while the flat map is what shows (a click there is the chart's, not the tool's). */
  readonly charting: boolean;
  debug(): { gliding: boolean; flinging: boolean; keys: string[]; compass: number };
  dispose(): void;
}

/** A pose kept across frames (a glide's ends, where M goes back to). */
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
export const HOME_SVG = `<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M9.6 23.4 L24.2 10.6 L38.6 23.2" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/><path d="M13.6 21 L13.8 37.6 L34.4 37.4 L34.2 20.8" fill="#f6dcae" stroke="currentColor" stroke-width="2.6" stroke-linejoin="round"/><path d="M21 37.4 L21.2 29.2 L27 29.2 L27.2 37.4" fill="#c4704a" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/></svg>`;

/** The window event a click or tap on a find's mark on the map sends: `detail: { id }`. */
export const MAP_MARK_EVENT = 'lc-map-mark';
/** A press that moved less than this (pixels) in less than this (ms) is a tap, not a drag. */
const TAP_PX = 8;
const TAP_MS = 650;

const typing = (e: KeyboardEvent): boolean => {
  const target = e.target as HTMLElement | null;
  return !!target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT' || target.isContentEditable);
};

export function createNav(host: NavHost): Nav {
  const { view, canvas } = host;
  const vnav = view.nav!;
  const size = (): { width: number; height: number } => vnav.size();
  const aspect = (): number => size().width / Math.max(1, size().height);

  const toSea = (p: CameraPose): SeaPose => ({ yaw: p.yaw, pitch: p.pitch, zoom: p.zoom, at: [p.target[0], p.target[1], p.target[2]] });
  const toRender = (p: SeaPose): CameraPose => ({ yaw: p.yaw, pitch: p.pitch, zoom: p.zoom, target: [p.at[0], p.at[1], p.at[2]] });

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
    vnav.put(path.at(g.t));
    if (g.t >= 1) gliding = null;
  };
  const stop = (): void => {
    gliding = null;
    host.moved();
  };

  // ── the pointer's moves ─────────────────────────────────────────────────
  let drag = false;
  let fling: { vx: number; vy: number } | null = null;
  /** The map shows, or is coming or going: no turning, and a click is the map's. */
  const mapped = (): boolean => {
    const s = vnav.map();
    return s.on || s.k > 0;
  };
  /** Scrolls made while the change to or from the map runs: applied, about the last pointer, when it is done. */
  let queued: { factor: number; x: number; y: number } | null = null;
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
    const put = (p: CameraPose): void => (now ? vnav.put(p) : vnav.aim(p));
    // (If this starts the change to or from the map, the ground under the pointer stays under it.)
    vnav.hold(x, y);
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

  // ── a tap on a mark on the map ─────────────────────────────────────────
  let press: { x: number; y: number; t: number; id: number } | null = null;
  const local = (e: PointerEvent): [number, number] => {
    const r = canvas.getBoundingClientRect();
    return [e.clientX - r.left, e.clientY - r.top];
  };
  const onPress = (e: PointerEvent): void => {
    press = e.isPrimary ? { x: e.clientX, y: e.clientY, t: performance.now(), id: e.pointerId } : null;
  };
  const onRelease = (e: PointerEvent): void => {
    const p = press;
    press = null;
    if (!p || p.id !== e.pointerId || host.quiet() || !mapped()) return;
    if (Math.hypot(e.clientX - p.x, e.clientY - p.y) > TAP_PX || performance.now() - p.t > TAP_MS) return;
    const [x, y] = local(e);
    const id = view.markAt?.(x, y) ?? null;
    if (id) window.dispatchEvent(new CustomEvent(MAP_MARK_EVENT, { detail: { id } }));
  };
  let pointing = false;
  const onHover = (e: PointerEvent): void => {
    if (e.pointerType !== 'mouse') return;
    const over = mapped() && e.buttons === 0 && !!view.markAt?.(...local(e));
    if (over !== pointing) {
      pointing = over;
      canvas.style.cursor = over ? 'pointer' : '';
    }
  };
  canvas.addEventListener('pointerdown', onPress);
  canvas.addEventListener('pointerup', onRelease);
  canvas.addEventListener('pointermove', onHover);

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
  host.root.append(card);
  const needle = compass.querySelector<SVGGElement>('.lc-nav-needle')!;
  compass.addEventListener('click', () => {
    const now = view.getCamera();
    // North up the short way round, the pitch and everything else kept.
    glideTo({ ...now, yaw: now.yaw - ((((now.yaw % 360) + 540) % 360) - 180) });
  });
  homeBtn.addEventListener('click', () => api.home());
  let compassAngle = NaN;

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
      if (vnav.map().moving) {
        queued = { factor: (queued?.factor ?? 1) * factor, x, y };
        return;
      }
      zoomAbout(factor, x, y, drag);
    },
    twist(degrees, x, y) {
      stop();
      const shown = vnav.shown();
      if (mapped()) return;
      const { width, height } = size();
      // The world turns with the fingers: turned clockwise on screen, north (at `yaw` clockwise from up) goes round with it.
      vnav.put(anchorPose(shown, { ...shown, yaw: shown.yaw + degrees }, x, y, width, height, vnav.drawn));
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
      return mapped();
    },
    reset() {
      const to = host.homeCamera();
      if (to) glideTo(to);
    },
    home() {
      // Home is the opening view over the landing.
      const to = host.homeCamera();
      if (to) glideTo(to);
    },
    map() {
      // The same change as the wheel's: the zoom goes to the map's (or back to where the view was) and the
      // view turns over in the change's fixed time, about the middle of the screen.
      const now = view.getCamera();
      fling = null;
      queued = null;
      vnav.hold(null);
      // (art-2 fix 11: the zoom glides, eased at both ends, never a jump; the change runs as it passes the line.)
      if (!vnav.map().on) {
        ground = toSea(now);
        glideTo({ ...now, zoom: Math.min(now.zoom, mapZoom(aspect())) });
      } else if (ground) glideTo(toRender(ground));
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
      // Scrolls that waited for the change: applied now it is done.
      if (queued && !vnav.map().moving) {
        const q = queued;
        queued = null;
        zoomAbout(q.factor, q.x, q.y, drag);
      }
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
      const sw = vnav.map();
      if (!sw.on && sw.k === 0 && !gliding && goal.zoom >= mapEnter(aspect())) ground = toSea(goal);
      // The compass: north on screen, as drawn (the flat map turns north up).
      const angle = Math.round(vnav.drawn(shown).yaw * 10) / 10;
      if (angle !== compassAngle) {
        compassAngle = angle;
        needle.style.transform = `rotate(${angle}deg)`;
      }
    },
    debug: () => ({ gliding: gliding !== null, flinging: fling !== null, keys: [...held], compass: compassAngle }),
    dispose() {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', letGo);
      canvas.removeEventListener('pointerdown', onPress);
      canvas.removeEventListener('pointerup', onRelease);
      canvas.removeEventListener('pointermove', onHover);
      canvas.classList.remove('lc-nav-erasing');
      card.remove();
    },
  };
  return api;
}
