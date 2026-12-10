// The job frame (design 9; docs/lights/CONTRACTS.md, Stage 1): doing a person's work from their own
// eyes. Owner: Jobs.
//
// One job at a time. While it runs the frame owns the eye (view.setEyeCamera: the fly mode's
// perspective camera; it glides down to the worker's eyes and back up to the builder's view, ./glide.ts), hides the tray and the rest of the interface (hud.hide, or the fly mode's own
// class on the interface's root), and lays a
// layer over the town that takes every click, key and finger and turns them into one JobInput a frame
// (./input.ts). One Leave button in the corner, and Escape (or the browser letting the captured cursor
// go, which it does on Escape), ends it; the job can end itself through ctx.leave().
//
// The shell calls `step(dt, real)` once a frame (the town's step and real time). Jobs are registered by
// ./index.ts (fishing, felling); nothing here knows any of them.

import type { CameraPose, EyePose, TownView } from '@/render/api';
import { eyeMatchingOrbit } from '@/render/eyecam';
import { t } from '@/i18n';
import { el, isCoarsePointer } from './dom';
import type { Job, JobContext, JobId, JobsEmpire } from './types';
import { createInputGather, JOB_KEYS, type FrameInput } from './input';
import { GLIDE_IN, GLIDE_OUT, glidePose, smooth } from './glide';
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
  /** Ends the job running now (as Leave does). */
  leave(): void;
  /** Once a frame, from the shell: the town's step and the real time that passed (seconds). */
  step(dt: number, real: number): void;
  /** The layer over the town (while a job runs). */
  readonly el: HTMLElement;
  /** Called when a job starts (its id) or ends (null): the hand buttons step out of the way. */
  onChange(fn: (active: JobId | null) => void): () => void;
  /** For tests and pictures: input as if it came from the hands, at the next frame (`held` stays until changed). */
  testInput(input: Partial<FrameInput>): void;
  /**
   * Escape asks this first (the interface's cards open at the helm: the first Escape closes the card, the next
   * leaves). True: Escape was used there, the job goes on.
   */
  escapeFirst: (() => boolean) | null;
  dispose(): void;
}

/** A press that moves less than this (CSS pixels) is a click (a job with a free pointer). */
const CLICK_SLOP = 8;
/** A job's caption stays up this long at the least (seconds), so a quick catch can still be read. */
const SHOW_LEAST = 1.2;

export function createJobFrame(host: JobFrameHost): JobFrame {
  const { view } = host;
  const touch = isCoarsePointer();
  const jobs = new Map<JobId, Job<unknown>>();
  const listeners = new Set<(active: JobId | null) => void>();
  let running: Job<unknown> | null = null;
  let locked = false;
  let forced: Partial<FrameInput> | null = null;
  let testHeld = false;
  /** The glide down to the job's eye or back up to the builder's view, and the job's own eye (where it glides to). */
  let glide: { dir: 'in' | 'out'; t: number; from: CameraPose; eye: EyePose | null } | null = null;
  let jobEye: EyePose | null = null;
  let ending: JobId | null = null;
  const builderEye = (from: CameraPose) => (fov: number): EyePose => {
    const r = view.canvas.getBoundingClientRect();
    return eyeMatchingOrbit(from, fov, Math.max(1, r.width || window.innerWidth), Math.max(1, r.height || window.innerHeight));
  };
  /** What a running job has earned so far, and since when (performance.now), for analytics. */
  let played = { since: 0, gold: 0, blocks: 0 };
  const gather = createInputGather();

  // ── the DOM ────────────────────────────────────────────────────────────
  const leaveButton = el('button', { class: 'lc-card lc-text-btn lc-job-leave', text: t('Leave'), attrs: { type: 'button', 'data-ui': 'job-leave' } });
  const knob = el('div', { class: 'lc-fly-knob' });
  const stick = el('div', { class: 'lc-fly-stick', attrs: { 'data-ui': 'job-stick', 'aria-hidden': 'true' } }, [knob]);
  const hintLine = el('div', { class: 'lc-card lc-job-hint', attrs: { 'data-ui': 'job-hint', hidden: '' } });
  const caption = el('div', { class: 'lc-card lc-job-show', attrs: { 'data-ui': 'job-show', hidden: '' } });
  const layer = el('div', { class: 'lc-fly lc-job', attrs: { 'data-ui': 'job-layer', 'data-ui-keep': '', hidden: '' } }, touch ? [stick, hintLine, caption, leaveButton] : [hintLine, caption, leaveButton]);
  host.parent.appendChild(layer);
  let captionLeft = 0;

  const hud = (on: boolean): void => {
    if (host.hud) host.hud.hide(on);
    // The interface's own rule for fly mode hides everything but the layer (src/ui/ui.css, .lc-flying).
    else host.parent.classList.toggle('lc-flying', on);
  };

  // ── the cursor ─────────────────────────────────────────────────────────
  const lock = (): void => {
    if (touch) return;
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
  const onLockChange = (): void => {
    if (document.pointerLockElement === layer) {
      locked = true;
      return;
    }
    if (!locked) return;
    locked = false;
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
  const free = (): boolean => running?.freePointer === true;
  let press: { id: number; x: number; y: number; far: boolean } | null = null;
  let click: { x: number; y: number } | null = null;
  let wheel = 0;
  const pressMove = (e: PointerEvent): void => {
    if (!press || press.id !== e.pointerId) return;
    const p = at(e);
    if (Math.hypot(p.x - press.x, p.y - press.y) >= CLICK_SLOP) press.far = true;
  };
  const pressUp = (e: PointerEvent): void => {
    if (!press || press.id !== e.pointerId) return;
    const p = at(e);
    if (!press.far && Math.hypot(p.x - press.x, p.y - press.y) < CLICK_SLOP) click = { x: p.x, y: p.y };
    press = null;
  };
  layer.addEventListener('pointerdown', (e) => {
    if (!running || leaveButton.contains(e.target as Node)) return;
    e.preventDefault();
    if (free()) {
      const p = at(e);
      if (e.pointerType === 'mouse') {
        press = { id: e.pointerId, x: p.x, y: p.y, far: false };
        gather.button(true);
        try {
          layer.setPointerCapture(e.pointerId);
        } catch {
          // Gone already.
        }
        return;
      }
      // A finger: the stick's, or one that looks (and taps).
      if (gather.fingerDown(e.pointerId, p.x, p.y, p.w, p.h) === 'main') press = { id: e.pointerId, x: p.x, y: p.y, far: false };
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
      if (running && free()) wheel += e.deltaY;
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
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopImmediatePropagation();
      if (api.escapeFirst?.()) return;
      api.leave();
      return;
    }
    if (JOB_KEYS.has(e.code)) {
      e.preventDefault();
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
    testHeld = false;
    showStick();
  };
  const onHide = (): void => {
    if (document.hidden) letGo();
  };
  window.addEventListener('keydown', onKey, true);
  window.addEventListener('keyup', onKeyUp, true);
  window.addEventListener('blur', letGo);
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
      if (!glide) view.setEyeCamera(pose);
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
    g.t = Math.min(1, g.t + Math.min(0.1, real) / (g.dir === 'in' ? GLIDE_IN : GLIDE_OUT));
    const to = g.dir === 'in' ? jobEye : g.eye;
    if (!to) {
      glide = null;
      if (g.dir === 'out') landed();
      return;
    }
    const s = g.dir === 'in' ? smooth(g.t) : 1 - smooth(g.t);
    view.setEyeCamera(glidePose(builderEye(g.from), to, s));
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
    if (!running) return stepGlide(real);
    const input = gather.take();
    input.click = click;
    input.wheel = wheel;
    click = null;
    wheel = 0;
    // Hands off while the eye is still on its way down.
    if (glide) Object.assign(input, { held: false, pressed: false, released: false, dx: 0, dy: 0, moveX: 0, moveY: 0, click: null, wheel: 0 });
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
    stepGlide(real);
  };

  const tell = (active: JobId | null): void => {
    for (const fn of listeners) fn(active);
  };

  const api: JobFrame = {
    escapeFirst: null,
    el: layer,
    get active() {
      return running?.id ?? ending;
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
      // The builder's view as drawn now: the glide starts from it and ends back on it.
      const from = view.getCamera();
      jobEye = null;
      if (!job.start(context(empire), target)) {
        running = null;
        jobEye = null;
        view.setEyeCamera(null);
        return false;
      }
      glide = { dir: 'in', t: 0, from, eye: null };
      stepGlide(0);
      played = { since: performance.now(), gold: 0, blocks: 0 };
      hud(true);
      layer.hidden = false;
      if (!job.freePointer) lock();
      press = null;
      click = null;
      wheel = 0;
      tell(id);
      return true;
    },
    leave() {
      const job = running;
      if (!job) return;
      running = null;
      ending = job.id;
      // Up and out from wherever the eye is now (part way down, the way back is shorter).
      const shown = view.getEyeCamera() ?? jobEye;
      const from = glide?.from ?? view.getCamera();
      const t0 = glide?.dir === 'in' ? 1 - glide.t : 0;
      glide = shown ? { dir: 'out', t: t0, from, eye: glide?.dir === 'in' ? jobEye : shown } : null;
      try {
        job.end();
      } finally {
        host.track?.('empire_job_played', { job: job.id, seconds: Math.round((performance.now() - played.since) / 1000), gold: played.gold, blocks: played.blocks });
        layer.hidden = true;
        hintLine.hidden = true;
        caption.hidden = true;
        letGo();
        unlock();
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
      window.removeEventListener('blur', letGo);
      document.removeEventListener('visibilitychange', onHide);
      layer.remove();
      listeners.clear();
    },
  };
  return api;
}
