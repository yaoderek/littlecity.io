// The job frame (design 9.6, CONTRACTS 3.5): doing a resident's work from their own eyes. Owner: Jobs.
//
// One job at a time. While it runs the frame owns the eye (view.setEyeCamera: the fly mode's
// perspective camera), holds the builder's camera for it (session.holdCamera), hides the tray and the
// rest of the interface (hud.hide, or the fly mode's own class on the interface's root), and lays a
// layer over the town that takes every click, key and finger and turns them into one JobInput a frame
// (./input.ts). One Leave button in the corner, and Escape (or the browser letting the captured cursor
// go, which it does on Escape), ends it; the job can end itself through ctx.leave().
//
// Jobs are registered by their owners: fishing and harvest here (./fishing.ts, ./harvest.ts), the cannon
// (./cannon.ts, Pieces) and the helm (./helm.ts, Voyage). Nothing here knows any of them.

import type { TownView } from '@/render/api';
import { empireOf } from '@/empire/stage';
import { t } from '@/i18n';
import { el, isCoarsePointer } from './dom';
import type { EmpireStage, Job, JobContext, JobId } from '../api';
import { createInputGather, JOB_KEYS, type FrameInput } from './input';
import './jobs.css';

/** The part of the running empire (src/empire/session, EmpireSession) the frame uses. */
export interface FrameSession {
  onFrame(fn: (dt: number, real: number) => void): () => void;
  holdCamera(by: string | null): void;
}

export interface JobFrameHost {
  view: TownView;
  session: FrameSession;
  /** Where the layer goes: the interface's root. */
  parent: HTMLElement;
  /** Hides the tray and the rest of the interface while a job runs (the interface's). Without it the frame hides them itself. */
  hud?: { hide(on: boolean): void };
  /** The empire; by default the one attached to the view's stage. */
  empire?: EmpireStage;
  /** Analytics (src/app/analytics.ts `track`, a later layer): `empire_job_played {job, seconds, coins}` as each job ends. */
  track?(event: string, props: Record<string, string | number>): void;
}

export interface JobFrame {
  register(job: Job<never>): void;
  /** Starts a job where `target` says (its own kind of target). False: another is running, it is not registered, or it cannot start there. */
  start(id: JobId, target: unknown): boolean;
  readonly active: JobId | null;
  /** Ends the job running now (as Leave does). */
  leave(): void;
  /** The layer over the town (while a job runs). */
  readonly el: HTMLElement;
  /** Called when a job starts (its id) or ends (null): the hand buttons step out of the way. */
  onChange(fn: (active: JobId | null) => void): () => void;
  /** For tests and pictures: input as if it came from the hands, at the next frame (`held` stays until changed). */
  testInput(input: Partial<FrameInput>): void;
  dispose(): void;
}

/** A job's caption stays up this long at the least (seconds), so a quick catch can still be read. */
const SHOW_LEAST = 1.2;

export function createJobFrame(host: JobFrameHost): JobFrame {
  const { view } = host;
  const touch = isCoarsePointer();
  const jobs = new Map<JobId, Job<unknown>>();
  const listeners = new Set<(active: JobId | null) => void>();
  let running: Job<unknown> | null = null;
  let offFrame: (() => void) | null = null;
  let locked = false;
  let forced: Partial<FrameInput> | null = null;
  let testHeld = false;
  /** The empire the running job tells it is under way. */
  let jobEmpire: EmpireStage | null = null;
  /** What the running job has earned so far, and since when (performance.now), for analytics. */
  let played = { since: 0, coins: 0, off: (): void => undefined };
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
  layer.addEventListener('pointerdown', (e) => {
    if (!running || leaveButton.contains(e.target as Node)) return;
    e.preventDefault();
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
      if (e.pointerType === 'mouse') {
        if (end === 'pointerup' && e.button === 0) gather.button(false);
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
  layer.addEventListener('wheel', (e) => e.preventDefault(), { passive: false });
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
  const context = (empire: EmpireStage): JobContext => ({
    empire,
    eye: (pose) => view.setEyeCamera(pose),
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

  const frame = (dt: number, real: number): void => {
    if (!running) return;
    const input = gather.take();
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
  };

  const tell = (active: JobId | null): void => {
    for (const fn of listeners) fn(active);
  };

  const api: JobFrame = {
    el: layer,
    get active() {
      return running?.id ?? null;
    },
    register(job) {
      jobs.set(job.id, job as Job<unknown>);
    },
    start(id, target) {
      if (running) return false;
      const job = jobs.get(id);
      const empire = host.empire ?? empireOf(view.stage);
      if (!job || !empire) return false;
      letGo();
      hintLine.hidden = true;
      caption.hidden = true;
      captionLeft = 0;
      running = job;
      if (!job.start(context(empire), target)) {
        running = null;
        view.setEyeCamera(null);
        return false;
      }
      host.session.holdCamera(`job:${id}`);
      // No raid starts and the player cannot leave the region while a job runs (the ledger's).
      (empire as EmpireStage & { jobOn?(on: boolean): void }).jobOn?.(true);
      jobEmpire = empire;
      const off = empire.on('coins', (c) => {
        if (c.delta > 0 && (c.why === 'fish' || c.why === 'harvest' || c.why === 'chest')) played.coins += c.delta;
      });
      played = { since: performance.now(), coins: 0, off };
      hud(true);
      layer.hidden = false;
      offFrame = host.session.onFrame(frame);
      lock();
      tell(id);
      return true;
    },
    leave() {
      const job = running;
      if (!job) return;
      running = null;
      offFrame?.();
      offFrame = null;
      try {
        job.end();
      } finally {
        view.setEyeCamera(null);
        host.session.holdCamera(null);
        (jobEmpire as (EmpireStage & { jobOn?(on: boolean): void }) | null)?.jobOn?.(false);
        jobEmpire = null;
        played.off();
        host.track?.('empire_job_played', { job: job.id, seconds: Math.round((performance.now() - played.since) / 1000), coins: played.coins });
        hud(false);
        layer.hidden = true;
        hintLine.hidden = true;
        caption.hidden = true;
        letGo();
        unlock();
        tell(null);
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
