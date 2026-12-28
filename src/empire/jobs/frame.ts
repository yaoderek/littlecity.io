// The job frame (design 9; docs/lights/CONTRACTS.md, Stage 1): doing a person's work from their own
// eyes. Owner: Jobs.
//
// One job at a time. While it runs the frame owns the eye (view.setEyeCamera: the fly mode's
// perspective camera; it glides down to the worker's eyes and back up to the builder's view, ./glide.ts), hides the tray and the rest of the interface (hud.hide, or the fly mode's own
// class on the interface's root), and lays a
// layer over the town that takes every click, key and finger and turns them into one JobInput a frame
// (./input.ts). One Leave button in the corner, and Escape (or the browser letting the captured cursor
// go, which it does on Escape), ends it; the job can end itself through ctx.leave(). (Sea 26) A job left with a key
// (`keyLeaves`: the helm, with Escape) shows no Leave button but on a touch screen. (Fighting 10d) The helm, a job
// with a free pointer, holds the cursor too, from its start and on a click, so the mouse's movement turns its view.
// (Sea 31, Derek 2026-12-16: "Exit should always be Escape.") One Escape leaves the helm too, and lets the cursor go:
// the browser takes that Escape itself to let the held cursor go (Chrome never passes it on), so a hold let go while
// the page still has the keys is that Escape. A hold lost by switching away (the window or the tab losing the keys)
// only frees the cursor: the helm goes on, its view holds still, and the next click takes it back. Escape with a card
// open at the helm closes the card first (`escapeFirst`). Where the page is given no hold of the cursor, the free
// cursor's movement still looks.
//
// (Look 04) On a touch screen the stick is not drawn until a thumb is down on it, and Leave is a round × with no word
// (./jobs.css, `.lc-job-touch`).
//
// The shell calls `step(dt, real)` once a frame (the town's step and real time). Jobs are registered by
// ./index.ts (fishing, felling); nothing here knows any of them.

import type { CameraPose, EyePose, TownView } from '@/render/api';
import { eyeMatchingOrbit } from '@/render/eyecam';
import { t } from '@/i18n';
import { el, isCoarsePointer } from './dom';
import type { Job, JobContext, JobId, JobsEmpire } from './types';
import { createInputGather, JOB_KEYS, lockLoss, type FrameInput } from './input';
import { GLIDE_IN, GLIDE_OUT, glidePose, glideSeconds, smooth } from './glide';
import './jobs.css';

export interface JobFrameHost {
  view: TownView;
  /** Where the layer goes: the interface's root. */
  parent: HTMLElement;
  /** Hides the tray and the rest of the interface while a job runs (the interface's). Without it the frame hides them itself. */
  hud?: { hide(on: boolean): void };
  /** The empire being played, or null (no job starts). */
  empire(): JobsEmpire | null;
  /** Analytics (src/app/analytics.ts `track`): `empire_job_played {job, seconds, gold, blocks}` as each job ends. */
  track?(event: string, props: Record<string, string | number>): void;
}

export interface JobFrame {
  register(job: Job<never>): void;
  /** Starts a job where `target` says (its own kind of target). False: another is running, it is not registered, or it cannot start there. */
  start(id: JobId, target: unknown): boolean;
  readonly active: JobId | null;
  /** (Fighting 48) From the job running now straight into another, eye to eye, the town never between. False: as `start`, or the eye is gliding. */
  swap(id: JobId, target: unknown): boolean;
  /** (Sea 27) The eye is gliding down into a job or back up out of one: what stands at the job's own view waits for its end. */
  readonly gliding: boolean;
  /** Ends the job running now (as Leave does). */
  leave(): void;
  /** Once a frame, from the shell: the town's step and the real time that passed (seconds). */
  step(dt: number, real: number): void;
  /** The layer over the town (while a job runs). */
  readonly el: HTMLElement;
  /** Called when a job starts (its id) or ends (null): the hand buttons step out of the way. */
  onChange(fn: (active: JobId | null) => void): () => void;
  /**
   * (Fighting 10d) The mouse at a job with a free pointer: held by the page (`locked`), let go by the player with
   * Escape (`freed`: its movement is given to no job, so the view holds), or never held (`free`: no hold was given,
   * as in a headless browser or an embedded page, and its movement is passed on as it comes).
   */
  readonly mouse: 'locked' | 'freed' | 'free';
  /** For tests and pictures: input as if it came from the hands, at the next frame (`held` stays until changed). */
  testInput(input: Partial<FrameInput>): void;
  /**
   * Escape asks this first (the interface's cards open at the helm: the first Escape closes the card, the next
   * leaves). True: Escape was used there, the job goes on.
   */
  escapeFirst: (() => boolean) | null;
  /**
   * (Home 31) A card or the map is up at the helm (`who`), or put away: while any is, the cursor is the player's (the view
   * holds, she sails on by the keys, no key or click takes the cursor back); after it, the helm takes it as it was.
   */
  hand(who: string, on: boolean): void;
  /** (Sea 29) A key a job's own drawing takes first (the mortar's R at the helm): true, it was taken. */
  keyFirst: ((e: KeyboardEvent) => boolean) | null;
  /** (Home 41) What waits for her answer (src/life/lights/ask/ask.ts) hears a key before all else at a job: true, it was the answer's. */
  askFirst: ((e: KeyboardEvent) => boolean) | null;
  dispose(): void;
}

/** (Sea 39) The keys that sail her. */
const SAIL_KEYS: ReadonlySet<string> = new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight']);

/** A press that moves less than this (CSS pixels) is a click (a job with a free pointer). */
const CLICK_SLOP = 8;
/** (Fighting 49) A pinch told as the wheel's turn: a trackpad's step is worth so many of a wheel's, a pixel between two fingers so much. */
const PINCH = { wheel: 6, finger: 3.2 } as const;
/** A job's caption stays up this long at the least (seconds), so a quick catch can still be read. */
const SHOW_LEAST = 1.2;
/** (Fighting 48) Seconds from one job's eye to the next one's (`swap`). */
const ACROSS = 1.1;

export function createJobFrame(host: JobFrameHost): JobFrame {
  const { view } = host;
  const touch = isCoarsePointer();
  const jobs = new Map<JobId, Job<unknown>>();
  const listeners = new Set<(active: JobId | null) => void>();
  let running: Job<unknown> | null = null;
  let locked = false;
  /** (Fighting 10d) See JobFrame.mouse; and when the player last freed it (performance.now). */
  let mouse: 'locked' | 'freed' | 'free' = 'free';
  /** (Sea 31) A held cursor let go at the helm, not yet told apart (Escape, or switching away): when (performance.now). */
  let lostAt: number | null = null;
  /** (Sea 31) When the page last lost the keys (the window's blur, the tab hidden). */
  let awayAt = -1e9;
  let forced: Partial<FrameInput> | null = null;
  let testHeld = false;
  /** (Home 31) What holds the cursor free now (`hand`), and how the mouse was before. */
  const lent = new Set<string>();
  let before: JobFrame['mouse'] = 'free';
  /** The glide down to the job's eye or back up to the builder's view, and the job's own eye (where it glides to). */
  let glide: { dir: 'in' | 'out'; t: number; from: CameraPose; eye: EyePose | null; seconds: number } | null = null;
  let jobEye: EyePose | null = null;
  let ending: JobId | null = null;
  /** (Fighting 48) The eye on its way from one job's to the next one's. */
  let across: { from: EyePose; t: number } | null = null, disposed = false;
  const between = (a: EyePose, b: EyePose, k: number): EyePose => {
    const mix = (x: number, y: number): number => x + (y - x) * k, turn = (((b.yaw - a.yaw) % 360) + 540) % 360 - 180;
    return { ...b, eye: [mix(a.eye[0], b.eye[0]), mix(a.eye[1], b.eye[1]), mix(a.eye[2], b.eye[2])], yaw: a.yaw + turn * k, pitch: mix(a.pitch, b.pitch), fov: mix(a.fov, b.fov), roll: mix(a.roll ?? 0, b.roll ?? 0) };
  };
  const builderEye = (from: CameraPose) => (fov: number): EyePose => {
    // (The size the view was given: kept, where asking for its box laid the page out at every frame of a glide.)
    return eyeMatchingOrbit(from, fov, Math.max(1, view.canvas.clientWidth || window.innerWidth), Math.max(1, view.canvas.clientHeight || window.innerHeight));
  };
  /** What a running job has earned so far, and since when (performance.now), for analytics. */
  let played = { since: 0, gold: 0, blocks: 0 };
  const gather = createInputGather();

  // ── the DOM ────────────────────────────────────────────────────────────
  const leaveButton = el('button', { class: 'lc-card lc-text-btn lc-job-leave', text: t('Leave'), attrs: { type: 'button', 'data-ui': 'job-leave' } });
  if (touch) {
    leaveButton.className = 'lc-card lc-job-leave lc-job-leave-touch';
    leaveButton.innerHTML = '<svg viewBox="0 0 48 48" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-linecap="round"><path stroke-width="3.4" d="M13 13.4 L35 34.8 M35 13.2 L13.2 35"/></svg>';
    leaveButton.setAttribute('aria-label', t('Leave'));
  }
  const knob = el('div', { class: 'lc-fly-knob' });
  const stick = el('div', { class: 'lc-fly-stick', attrs: { 'data-ui': 'job-stick', 'aria-hidden': 'true' } }, [knob]);
  const hintLine = el('div', { class: 'lc-card lc-job-hint', attrs: { 'data-ui': 'job-hint', hidden: '' } });
  const caption = el('div', { class: 'lc-card lc-job-show', attrs: { 'data-ui': 'job-show', hidden: '' } });
  const layer = el('div', { class: `lc-fly lc-job${touch ? ' lc-job-touch' : ''}`, attrs: { 'data-ui': 'job-layer', 'data-ui-keep': '', hidden: '' } }, touch ? [stick, hintLine, caption, leaveButton] : [hintLine, caption, leaveButton]);
  host.parent.appendChild(layer);
  let captionLeft = 0;

  const hud = (on: boolean): void => {
    if (host.hud) host.hud.hide(on);
    // The interface's own rule for fly mode hides everything but the layer (src/ui/ui.css, .lc-flying).
    else host.parent.classList.toggle('lc-flying', on);
  };

  // ── the cursor ─────────────────────────────────────────────────────────
  const free = (): boolean => running?.freePointer === true;
  /** (Fighting 10d) The sea's helm holds the cursor (its view follows the mouse); the flagship's keeps it free to aim. */
  const holds = (): boolean => running?.id === 'helm' || running?.id === 'plane';
  const lock = (): void => {
    if (touch || lent.size > 0) return;
    try {
      const p = layer.requestPointerLock() as unknown as Promise<void> | undefined;
      if (p && typeof p.catch === 'function') p.catch(() => undefined);
    } catch {
      // Refused (no gesture, an embedded page, a headless browser): the mouse still looks while over the town.
    }
  };
  const unlock = (): void => {
    if (locked && document.pointerLockElement === layer) {
      locked = false;
      document.exitPointerLock();
    }
  };
  /** (Fighting 10d) The cursor was let go at a job with a free pointer by switching away: the job goes on, its view holds. */
  const freed = (): void => {
    mouse = 'freed';
  };
  /** (Sea 31) Escape at a job: a card open at it closes first, else the job is left (and the cursor let go). */
  const escape = (): void => {
    lostAt = null;
    if (api.escapeFirst?.()) {
      if (holds() && locked) {
        unlock();
        freed();
      }
      return;
    }
    api.leave();
  };
  /** (Sea 31) The held cursor's loss told apart, a frame or two on (so a blur just after it is seen): Escape, or switching away. */
  const settleLoss = (): void => {
    if (lostAt === null || !running || !holds()) return void (lostAt = null);
    const was = lockLoss({ now: performance.now(), lostAt, awayAt, hidden: document.hidden, focused: typeof document.hasFocus !== 'function' || document.hasFocus() });
    if (was === 'wait') return;
    if (was === 'away') {
      lostAt = null;
      return freed();
    }
    escape();
  };
  const onLockChange = (): void => {
    if (document.pointerLockElement === layer) {
      locked = true;
      mouse = 'locked';
      return;
    }
    if (!locked) return;
    locked = false;
    if (running && holds()) {
      // The view holds at once; what let it go is told a frame on (settleLoss).
      mouse = 'freed';
      lostAt = performance.now();
      return;
    }
    // The browser let the cursor go (Escape, or switching away): the job ends, as fly mode lands.
    if (running) api.leave();
  };
  document.addEventListener('pointerlockchange', onLockChange);

  // ── the hands ──────────────────────────────────────────────────────────
  const showStick = (): void => {
    const { base, thumb } = gather.thumbs;
    stick.classList.toggle('lc-fly-held', base !== null);
    if (!base || !thumb) {
      stick.style.translate = knob.style.translate = '';
      return;
    }
    stick.style.translate = `${base.x - stick.offsetLeft - stick.offsetWidth / 2}px ${base.y - stick.offsetTop - stick.offsetHeight / 2}px`;
    knob.style.translate = `${thumb.x - base.x}px ${thumb.y - base.y}px`;
  };
  const at = (e: PointerEvent): { x: number; y: number; w: number; h: number } => {
    const r = layer.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top, w: r.width, h: r.height };
  };
  // Voyage (Stage 2, marked): a job with a free pointer (the helm) keeps the cursor: either button dragged
  // looks, a press that moves under CLICK_SLOP pixels is a click at that point; the wheel is passed on.
  // (Fighting 10d) It holds the cursor too: a click takes it back when it was freed (and does only that) or was
  // never held; `free` says the point is where the cursor stood (held, it means nothing: the job aims at its view).
  let press: { id: number; x: number; y: number; far: boolean; free?: boolean; retake?: boolean } | null = null;
  let click: { x: number; y: number; free?: boolean; retake?: boolean } | null = null;
  let wheel = 0;
  // (Fighting 49) Two fingers off the stick are a pinch: neither steers, fires nor taps meanwhile.
  const fingers = new Map<number, { x: number; y: number }>();
  const apart = (): number => {
    const [a, b] = [...fingers.values()];
    return a && b ? Math.hypot(a.x - b.x, a.y - b.y) : 0;
  };
  const pinches = (id: number, x: number, y: number): boolean => {
    if (!fingers.has(id)) return false;
    const was = apart();
    fingers.set(id, { x, y });
    if (fingers.size < 2) return false;
    wheel -= (apart() - was) * PINCH.finger;
    return true;
  };
  const pressMove = (e: PointerEvent): void => {
    if (!press || press.id !== e.pointerId) return;
    const p = at(e);
    if (Math.hypot(p.x - press.x, p.y - press.y) >= CLICK_SLOP) press.far = true;
  };
  const pressUp = (e: PointerEvent): void => {
    if (!press || press.id !== e.pointerId) return;
    const p = at(e);
    if (!press.far && Math.hypot(p.x - press.x, p.y - press.y) < CLICK_SLOP) click = { x: p.x, y: p.y, ...(press.free !== undefined ? { free: press.free, retake: !!press.retake } : {}) };
    press = null;
  };
  layer.addEventListener('pointerdown', (e) => {
    if (!running || leaveButton.contains(e.target as Node)) return;
    e.preventDefault();
    if (free()) {
      const p = at(e);
      if (e.pointerType === 'mouse') {
        press = { id: e.pointerId, x: p.x, y: p.y, far: false, ...(holds() ? { free: !locked, retake: !locked && mouse === 'freed' } : {}) };
        if (!locked && holds()) lock();
        gather.button(true);
        try {
          layer.setPointerCapture(e.pointerId);
        } catch {
          // Gone already.
        }
        return;
      }
      // A finger: the stick's, or one that looks (and taps).
      const does = gather.fingerDown(e.pointerId, p.x, p.y, p.w, p.h);
      if (does !== 'stick' && fingers.size < 2) fingers.set(e.pointerId, { x: p.x, y: p.y });
      if (fingers.size === 2) {
        for (const id of fingers.keys()) gather.fingerUp(id);
        press = null;
      } else if (does === 'main') press = { id: e.pointerId, x: p.x, y: p.y, far: false };
      try {
        layer.setPointerCapture(e.pointerId);
      } catch {
        // Gone already.
      }
      showStick();
      return;
    }
    if (e.pointerType === 'mouse') {
      if (e.button !== 0) return;
      gather.button(true);
      if (!locked) lock();
      return;
    }
    const p = at(e);
    if (!gather.fingerDown(e.pointerId, p.x, p.y, p.w, p.h)) return;
    try {
      layer.setPointerCapture(e.pointerId);
    } catch {
      // The finger is already gone; its end comes as a cancel.
    }
    showStick();
  });
  layer.addEventListener('pointermove', (e) => {
    if (!running) return;
    pressMove(e);
    if (e.pointerType === 'mouse') {
      // Captured, it comes through the document's mousemove (below): counted once.
      if (!locked) gather.mouse(e.movementX, e.movementY);
      return;
    }
    const p = at(e);
    if (pinches(e.pointerId, p.x, p.y)) return;
    gather.fingerMove(e.pointerId, p.x, p.y);
    showStick();
  });
  for (const end of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) {
    layer.addEventListener(end, (e) => {
      if (end === 'pointerup') pressUp(e);
      else if (press?.id === e.pointerId) press = null;
      if (e.pointerType === 'mouse') {
        if (end === 'pointerup' && (e.button === 0 || free())) gather.button(false);
        return;
      }
      fingers.delete(e.pointerId);
      gather.fingerUp(e.pointerId);
      showStick();
    });
  }
  // While captured, the mouse's movement comes to the document, not the layer.
  const onDocMove = (e: MouseEvent): void => {
    if (running && locked) gather.mouse(e.movementX, e.movementY);
  };
  const onDocUp = (e: MouseEvent): void => {
    if (running && e.button === 0) gather.button(false);
  };
  document.addEventListener('mousemove', onDocMove);
  window.addEventListener('mouseup', onDocUp);
  layer.addEventListener('contextmenu', (e) => e.preventDefault());
  layer.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault();
      // (Fighting 49) A trackpad's pinch comes as a wheel with ctrl held, in far smaller steps.
      if (running && free()) wheel += e.deltaY * (e.ctrlKey ? PINCH.wheel : 1);
    },
    { passive: false },
  );
  // iOS: no text loupe, no swipe back from the edge the stick is near.
  layer.addEventListener(
    'touchstart',
    (e) => {
      if (!leaveButton.contains(e.target as Node)) e.preventDefault();
    },
    { passive: false },
  );
  leaveButton.addEventListener('click', () => api.leave());
  const onKey = (e: KeyboardEvent): void => {
    if (!running) return;
    if (e.key !== 'Escape' && api.askFirst?.(e)) {
      e.preventDefault();
      e.stopImmediatePropagation();
      return;
    }
    if (e.key !== 'Escape' && api.keyFirst?.(e)) {
      e.stopImmediatePropagation();
      return;
    }
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopImmediatePropagation();
      // (Sea 31) One Escape leaves (a card open at the helm closes first); the cursor is let go as it ends. A browser
      // that let the held cursor go on this same press and passes it on too: it is this press, told here.
      if (e.repeat) return;
      escape();
      return;
    }
    if (JOB_KEYS.has(e.code)) {
      e.preventDefault();
      // (Sea 39) A sailing key takes the cursor too, not only a click: the mouse is her view and her aim, so it never
      // wanders over the picture by itself.
      if (!e.repeat && !locked && holds() && SAIL_KEYS.has(e.code)) lock();
      if (!e.repeat) gather.key(e.code, true);
    }
    // Nothing reaches the builder while a job runs (no tools by number, no undo).
    e.stopImmediatePropagation();
  };
  const onKeyUp = (e: KeyboardEvent): void => {
    if (!running) return;
    gather.key(e.code, false);
    e.stopImmediatePropagation();
  };
  const letGo = (): void => {
    gather.reset();
    fingers.clear();
    testHeld = false;
    showStick();
  };
  const onBlur = (): void => {
    awayAt = performance.now();
    letGo();
  };
  const onHide = (): void => {
    if (!document.hidden) return;
    awayAt = performance.now();
    letGo();
  };
  window.addEventListener('keydown', onKey, true);
  window.addEventListener('keyup', onKeyUp, true);
  window.addEventListener('blur', onBlur);
  document.addEventListener('visibilitychange', onHide);

  // ── what a job is given ────────────────────────────────────────────────
  // The job's empire, its pay counted as it goes (for analytics).
  const counted = (empire: JobsEmpire): JobsEmpire => ({
    jobPaid(job, quality, at) {
      const paid = empire.jobPaid(job, quality, at);
      played.gold += paid.gold;
      played.blocks += paid.blocks;
      return paid;
    },
    ...(empire.kept ? { kept: (owner: 'jobs') => empire.kept!(owner) } : {}),
  });
  const context = (empire: JobsEmpire): JobContext => ({
    empire: counted(empire),
    eye(pose) {
      jobEye = pose;
      if (!glide) view.setEyeCamera(across ? between(across.from, pose, smooth(across.t)) : pose);
    },
    hint(text) {
      hintLine.textContent = text ?? '';
      hintLine.toggleAttribute('hidden', !text);
    },
    show(what, seconds) {
      caption.replaceChildren(el('b', { text: what.title }), ...(what.detail ? [el('span', { text: what.detail })] : []));
      caption.hidden = false;
      caption.classList.remove('lc-job-pop');
      void caption.offsetWidth;
      caption.classList.add('lc-job-pop');
      captionLeft = Math.max(SHOW_LEAST, seconds);
    },
    leave: () => api.leave(),
  });

  /** The glide's step: down to the job's eye, or back up and out (the interface comes back at the end). */
  const stepGlide = (real: number): void => {
    const g = glide;
    if (!g) return;
    g.t = Math.min(1, g.t + Math.min(0.1, real) / g.seconds);
    const to = g.dir === 'in' ? jobEye : g.eye;
    if (!to) {
      glide = null;
      if (g.dir === 'out') landed();
      return;
    }
    const s = g.dir === 'in' ? smooth(g.t) : 1 - smooth(g.t);
    view.setEyeCamera(glidePose(builderEye(g.from), to, s, [g.from.target[0], g.from.target[2]]));
    if (g.t < 1) return;
    glide = null;
    if (g.dir === 'in') view.setEyeCamera(jobEye);
    else landed();
  };
  /** Back in the builder's view: the interface comes back. */
  const landed = (): void => {
    view.setEyeCamera(null);
    jobEye = null;
    ending = null;
    hud(false);
    tell(null);
  };

  const frame = (dt: number, real: number): void => {
    if (lostAt !== null) settleLoss();
    layer.classList.toggle('lc-job-aims', !touch && !!running && holds() && mouse !== 'freed');
    if (!running) return stepGlide(real);
    const input = gather.take();
    input.click = click;
    input.wheel = wheel;
    click = null;
    wheel = 0;
    // (Fighting 10d) A freed cursor's movement is nobody's: the view holds still.
    if (holds() && mouse === 'freed') input.dx = input.dy = 0;
    // Hands off while the eye is still on its way down. (Sea 46: but the helm's sailing keys: W sails her from the click on her.)
    if (glide) Object.assign(input, { held: false, pressed: false, released: false, dx: 0, dy: 0, click: null, wheel: 0 }, holds() ? null : { moveX: 0, moveY: 0 });
    if (forced) {
      // A test's `held` lasts until it is changed (as a finger's would); the rest is for this frame.
      if (forced.held !== undefined) {
        if (forced.held && !testHeld) input.pressed = true;
        if (!forced.held && testHeld) input.released = true;
        testHeld = forced.held;
      }
      const { held: _held, ...rest } = forced;
      void _held;
      Object.assign(input, rest);
      forced = null;
    }
    if (testHeld) input.held = true;
    if (captionLeft > 0) {
      captionLeft -= real;
      if (captionLeft <= 0) caption.hidden = true;
    }
    // A town whose clock is held still gives its job the time that passed (the job is the player's hands).
    running.step(Math.min(0.1, dt > 0 ? dt : real), input);
    if (across && (across.t += Math.min(0.1, real) / ACROSS) >= 1) across = null;
    stepGlide(real);
  };

  const tell = (active: JobId | null): void => {
    for (const fn of listeners) fn(active);
  };

  const api: JobFrame = {
    escapeFirst: null,
    askFirst: null,
    keyFirst: null,
    el: layer,
    hand(who, on) {
      if (lent.has(who) === on || (on && (!running || !holds()))) return;
      if (!on) {
        lent.delete(who);
        if (lent.size > 0 || !running || !holds()) return;
        // (Where the page gave no hold before, the free cursor looks again; else it is taken back, now or at the next click.)
        mouse = before === 'free' ? 'free' : 'freed';
        if (before === 'locked') lock();
        return;
      }
      if (lent.size === 0) before = mouse;
      lent.add(who);
      unlock();
      gather.button(false);
      freed();
    },
    get mouse() {
      return mouse;
    },
    get active() {
      return running?.id ?? ending;
    },
    get gliding() {
      return glide !== null;
    },
    step: (dt, real) => frame(dt, real),
    register(job) {
      jobs.set(job.id, job as Job<unknown>);
    },
    start(id, target) {
      if (running || glide) return false;
      const job = jobs.get(id);
      const empire = host.empire();
      if (!job || !empire) return false;
      letGo();
      hintLine.hidden = true;
      caption.hidden = true;
      captionLeft = 0;
      running = job;
      // The builder's view as drawn now: the glide starts from it and ends back on it. (Sea 27: as shown, not where
      // an ease still under way is going, so the first frame is the picture the player was looking at.)
      const from = view.nav?.shown() ?? view.getCamera();
      view.setCamera(from);
      jobEye = null;
      if (!job.start(context(empire), target)) {
        running = null;
        jobEye = null;
        view.setEyeCamera(null);
        return false;
      }
      // (Sea 27) A longer turn round to her takes a little longer (./glide.ts glideSeconds).
      glide = { dir: 'in', t: 0, from, eye: null, seconds: glideSeconds(GLIDE_IN, from.yaw, (jobEye as EyePose | null)?.yaw ?? from.yaw) };
      stepGlide(0);
      played = { since: performance.now(), gold: 0, blocks: 0 };
      hud(true);
      layer.hidden = false;
      // (Sea 26) A job left with a key (the helm: Escape) wears no Leave button but on a touch screen, where no key is.
      leaveButton.style.display = job.keyLeaves && !touch ? 'none' : '';
      mouse = 'free';
      lostAt = null;
      // (Fighting 10d: the sea's helm too, whose mouse turns its view.)
      if (!job.freePointer || holds()) lock();
      press = null;
      click = null;
      wheel = 0;
      tell(id);
      return true;
    },
    swap(id, target) {
      const was = running, job = jobs.get(id), empire = host.empire(), from = view.getEyeCamera();
      if (!was || was.id === id || glide || !job || !empire || !from) return false;
      was.end();
      host.track?.('empire_job_played', { job: was.id, seconds: Math.round((performance.now() - played.since) / 1000), gold: played.gold, blocks: played.blocks });
      letGo();
      lent.clear();
      hintLine.hidden = true;
      caption.hidden = true;
      captionLeft = 0;
      press = null;
      click = null;
      wheel = 0;
      across = { from, t: 0 };
      running = job;
      jobEye = null;
      if (!job.start(context(empire), target)) {
        // (It cannot start: out to the town from here, as a job is left.)
        running = null;
        across = null;
        ending = id;
        glide = { dir: 'out', t: 0, from: view.getCamera(), eye: from, seconds: glideSeconds(GLIDE_OUT, view.getCamera().yaw, from.yaw) };
        layer.hidden = true;
        unlock();
        return false;
      }
      played = { since: performance.now(), gold: 0, blocks: 0 };
      leaveButton.style.display = job.keyLeaves && !touch ? 'none' : '';
      tell(id);
      return true;
    },
    leave() {
      const job = running;
      if (!job) return;
      const next = disposed || glide ? null : job.then?.();
      // (Gone back, or on the way out already.)
      if (next && (api.swap(next.id, next.target) || !running)) return;
      across = null;
      running = null;
      ending = job.id;
      // Up and out from wherever the eye is now (part way down, the way back is shorter).
      const shown = view.getEyeCamera() ?? jobEye;
      const from = glide?.from ?? view.getCamera();
      const t0 = glide?.dir === 'in' ? 1 - glide.t : 0;
      const back = glide?.dir === 'in' ? jobEye : shown;
      glide = shown ? { dir: 'out', t: t0, from, eye: back, seconds: glideSeconds(GLIDE_OUT, from.yaw, back?.yaw ?? from.yaw) } : null;
      try {
        job.end();
      } finally {
        host.track?.('empire_job_played', { job: job.id, seconds: Math.round((performance.now() - played.since) / 1000), gold: played.gold, blocks: played.blocks });
        layer.hidden = true;
        hintLine.hidden = true;
        caption.hidden = true;
        letGo();
        lent.clear();
        unlock();
        mouse = 'free';
        if (!glide) landed();
      }
    },
    onChange(fn) {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    testInput(input) {
      forced = { ...forced, ...input };
    },
    dispose() {
      disposed = true;
      api.leave();
      if (glide) {
        glide = null;
        landed();
      }
      document.removeEventListener('pointerlockchange', onLockChange);
      document.removeEventListener('mousemove', onDocMove);
      window.removeEventListener('mouseup', onDocUp);
      window.removeEventListener('keydown', onKey, true);
      window.removeEventListener('keyup', onKeyUp, true);
      window.removeEventListener('blur', onBlur);
      document.removeEventListener('visibilitychange', onHide);
      layer.remove();
      listeners.clear();
    },
  };
  return api;
}
