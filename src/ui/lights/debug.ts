// The playtest panel (Platform 10): Derek's debug mode, only ever made with `debug=1` on an Empire address
// (src/app/debug.ts reads the switch; main.ts loads this file in its own chunk and mounts it). Owner: Platform.
//
// Its labels are plain English, not t(): the director's decision (order 10, line 5). It is a tool for the
// playtester, never seen by a player, so it is never translated. Nothing here is drawn without `debug=1`.
//
// Closed, it is one round button in the bottom right corner (the corner Empire leaves empty: the tip jar there is
// hidden in Empire, lights.css), the size and look of the top corners' buttons (.lc-card around a .lc-btn.lc-round).
// The backquote key (`) opens and closes it too. Open, a card the welcome card's size stands above the button.
//
// What it changes goes through what is already there: the rules' own hooks (Empire.debug: topUp, openAll;
// holdRaids), the sky's glideTime, the debug clock's speed, the defence's raid(), and the address. (Fighting 10c, 10d)
// The Camera row sets the helm's view live: HELM_VIEW (src/empire/jobs/helm.ts), the mouse's look and the zoom
// limits, a plain object read every frame; a reload puts it back. (Fighting 11) The Fleet row sets how her following
// ships fight, live: FLEET_FIGHT (src/life/lights/fighting/fleet/fleet.rules.ts), read every tick; a reload puts it back.

import { HELM_VIEW } from '@/empire/jobs/helm';
import { FLEET_FIGHT } from '@/life/lights/fighting/fleet/fleet.rules';
import type { Empire } from '@/empire/lights-api';
import { el, iconButton } from '../dom';
import { stormSearch, stormSkipped } from './debug-address';
import './debug.css';

/** The times of day offered: a part of the day held, or `run` (the sky runs on by itself from where it is). */
export type SkyPick = 'dawn' | 'day' | 'dusk' | 'night' | 'run';
export const SKY_PICKS: readonly { pick: SkyPick; label: string }[] = [
  { pick: 'dawn', label: 'Dawn' },
  { pick: 'day', label: 'Day' },
  { pick: 'dusk', label: 'Dusk' },
  { pick: 'night', label: 'Night' },
  { pick: 'run', label: 'Now' },
];
export const SPEED_PICKS = [1, 2, 4, 10] as const;
export const GOLD_STEP = 1000;
export const BLOCKS_STEP = 50;

/** (Fighting 10c) One of the helm's camera numbers, stepped by − and + within its limits. */
export interface CameraKnob {
  label: string;
  get(): number;
  set(v: number): void;
  step: number;
  min: number;
  max: number;
  /** The number as the panel writes it. */
  show(v: number): string;
}
export const CAMERA_KNOBS: readonly CameraKnob[] = [
  { label: 'Mouse look', get: () => HELM_VIEW.look, set: (v) => void (HELM_VIEW.look = v), step: 0.025, min: 0.025, max: 0.6, show: (v) => `${v.toFixed(3)}°/px` },
  { label: 'Zoom in to', get: () => HELM_VIEW.minZoom, set: (v) => void (HELM_VIEW.minZoom = v), step: 0.05, min: 0.2, max: 1, show: (v) => `${v.toFixed(2)}×` },
  { label: 'Zoom out to', get: () => HELM_VIEW.maxZoom, set: (v) => void (HELM_VIEW.maxZoom = v), step: 0.2, min: 1, max: 6, show: (v) => `${v.toFixed(1)}×` },
];
/** (Fighting 11) How her following ships fight: how near her a foe draws them out of her line, how far inside their reach they close, how far behind they let it go. */
export const FLEET_KNOBS: readonly CameraKnob[] = [
  { label: 'Fight within', get: () => FLEET_FIGHT.engage, set: (v) => void (FLEET_FIGHT.engage = v), step: 1, min: 6, max: 40, show: (v) => `${v} cols` },
  { label: 'Close inside reach by', get: () => FLEET_FIGHT.inside, set: (v) => void (FLEET_FIGHT.inside = v), step: 0.5, min: 0, max: 8, show: (v) => `${v} cols` },
  { label: 'Let go at', get: () => FLEET_FIGHT.leash, set: (v) => void (FLEET_FIGHT.leash = v), step: 1, min: 10, max: 60, show: (v) => `${v} cols` },
];
/** A knob moved one step down (−1) or up (+1), held within its limits; the new number. */
export function stepKnob(k: CameraKnob, dir: -1 | 1): number {
  const v = Math.max(k.min, Math.min(k.max, Math.round((k.get() + dir * k.step) / k.step) * k.step));
  const clean = Math.round(v * 1000) / 1000;
  k.set(clean);
  return clean;
}

/** What the panel is handed by the shell (main.ts): every handle it uses, nothing else. */
export interface DebugPanelHost {
  /** The Empire being played (null before it is made). */
  empire(): Empire | null;
  /** The shell's live switches: never short is read once a frame (main.ts). */
  switches: { neverShort: boolean };
  /** The debug clock (src/app/debug.ts): its speed is the rules' clock and the sky's. */
  clock: { speed: number };
  /** Puts the sky at a part of the day and holds it there, or lets it run on (signals.glideTime). */
  sky(pick: SkyPick): void;
  /** Plays a raid now (the defence's raid()); false while there is none to play it yet. */
  raidNow(): boolean;
  /** The prepared scenes, by name (src/app/lights-ready.ts SCENES and the found ones). */
  scenes(): Promise<readonly { id: string; name: string; stub?: string }[]>;
  /** The page's address query, and a way to set it without a reload (history.replaceState). */
  search(): string;
  setSearch(search: string): void;
}

/** The backquote key opens and closes the panel, unless one is typing in a field. */
export function isPanelKey(e: { key?: string; code?: string; target?: unknown; ctrlKey?: boolean; metaKey?: boolean; altKey?: boolean }): boolean {
  if (e.ctrlKey || e.metaKey || e.altKey) return false;
  if (e.code !== 'Backquote' && e.key !== '`') return false;
  const tag = (e.target as { tagName?: string } | null)?.tagName;
  const editable = (e.target as { isContentEditable?: boolean } | null)?.isContentEditable === true;
  return !editable && tag !== 'INPUT' && tag !== 'TEXTAREA' && tag !== 'SELECT';
}

/** Frames a second, over the last second of frames. */
export function createFps(): { tick(ms: number): number } {
  const times: number[] = [];
  return {
    tick(ms) {
      times.push(ms);
      while (times.length > 1 && ms - times[0]! > 1000) times.shift();
      if (times.length < 2) return 0;
      return ((times.length - 1) * 1000) / (ms - times[0]!);
    },
  };
}

/** What each button does, on the host's handles (the panel's DOM only calls these). */
export function debugActions(host: DebugPanelHost) {
  return {
    neverShort(on: boolean): void {
      host.switches.neverShort = on;
    },
    /** +1,000 gold, through the rules (never short keeps the floor; this goes above it). */
    addGold(): boolean {
      const e = host.empire();
      return e?.debug?.topUp(e.gold + GOLD_STEP, 0) ?? false;
    },
    addBlocks(): boolean {
      const e = host.empire();
      return e?.debug?.topUp(0, e.blocks + BLOCKS_STEP) ?? false;
    },
    speed(x: number): void {
      host.clock.speed = x;
    },
    sky(pick: SkyPick): void {
      host.sky(pick);
    },
    openAll(): boolean {
      const e = host.empire();
      if (!e?.debug) return false;
      e.debug.openAll();
      return true;
    },
    /** Raiders on (false) or held off (true), under the panel's own hold (`debug`). */
    raidsOff(off: boolean): void {
      host.empire()?.holdRaids('debug', off);
    },
    raidNow(): boolean {
      return host.raidNow();
    },
    skipStorm(skip: boolean): void {
      host.setSearch(stormSearch(host.search(), skip));
    },
  };
}

export interface DebugPanel {
  readonly open: boolean;
  toggle(open?: boolean): void;
  dispose(): void;
}

/** Makes the button and the card in `parent` (the interface's root), and listens for the backquote key. */
export function mountDebugPanel(parent: HTMLElement, host: DebugPanelHost, link: (id: string) => string): DebugPanel {
  const act = debugActions(host);
  const button = iconButton('tune', 'Playtest panel (`)', { class: 'lc-round', attrs: { 'data-ui': 'debug-button', 'aria-expanded': 'false', 'aria-controls': 'lc-debug' } });
  // Kept when the interface is put away for a job or the helm (data-ui-keep), so the Camera row can be set while
  // looking through the helm's eye (Fighting 10c). At a job its key does not reach it (the job's frame keeps the
  // keys, frame.ts); the button does.
  const corner = el('div', { class: 'lc-card lc-corner lc-debug-corner', attrs: { 'data-ui-keep': '' } }, [button]);
  const card = el('div', { class: 'lc-card lc-debug', attrs: { id: 'lc-debug', 'data-ui': 'debug', 'data-ui-keep': '', hidden: '' } });

  const row = (title: string, ...kids: (Node | string)[]): HTMLElement => el('div', { class: 'lc-debug-row' }, [el('span', { class: 'lc-debug-title', text: title }), ...kids]);
  const btn = (text: string, fn: () => void, attrs: Record<string, string> = {}): HTMLButtonElement =>
    el('button', { class: 'lc-debug-btn', text, attrs: { type: 'button', ...attrs }, on: { click: fn } });
  const check = (text: string, on: boolean, fn: (on: boolean) => void): HTMLLabelElement => {
    const box = el('input', { attrs: { type: 'checkbox' } });
    box.checked = on;
    box.addEventListener('change', () => fn(box.checked));
    return el('label', { class: 'lc-debug-check' }, [box, text]);
  };
  /** A row of choices, one pressed. */
  const choices = <T>(items: readonly { value: T; label: string }[], start: T, fn: (v: T) => void): HTMLElement => {
    const wrap = el('span', { class: 'lc-debug-choices' });
    const all = items.map((it) => {
      const b = btn(it.label, () => {
        for (const o of all) o.setAttribute('aria-pressed', String(o === b));
        fn(it.value);
      });
      b.setAttribute('aria-pressed', String(it.value === start));
      return b;
    });
    wrap.append(...all);
    return wrap;
  };

  /** (Fighting 10c) A camera number: its name and value, and − and + beside it. */
  const knob = (k: CameraKnob): HTMLElement => {
    const val = el('span', { class: 'lc-debug-knob-val', text: k.show(k.get()) });
    const move = (dir: -1 | 1) => () => void (val.textContent = k.show(stepKnob(k, dir)));
    return el('span', { class: 'lc-debug-knob' }, [el('span', { class: 'lc-debug-knob-name', text: k.label }), val, btn('−', move(-1), { 'aria-label': `${k.label} down` }), btn('+', move(1), { 'aria-label': `${k.label} up` })]);
  };

  const live = el('span', { class: 'lc-debug-live', text: '…' });
  const raidSays = el('span', { class: 'lc-debug-note' });
  const scenes = el('div', { class: 'lc-debug-scenes', text: 'Loading…' });

  card.append(
    el('strong', { class: 'lc-debug-head', text: 'Playtest' }),
    row('Live', live),
    row('Money', check('Never short', host.switches.neverShort, act.neverShort), btn('+1,000 gold', () => void act.addGold()), btn('+50 Blocks', () => void act.addBlocks())),
    row('Speed', choices(SPEED_PICKS.map((v) => ({ value: v as number, label: `${v}×` })), host.clock.speed, act.speed)),
    row('Time of day', choices(SKY_PICKS.map((s) => ({ value: s.pick, label: s.label })), 'run' as SkyPick, act.sky)),
    row('Found', btn('Every building and the Flag', () => void act.openAll())),
    row(
      'Raiders',
      choices(
        [
          { value: false, label: 'On' },
          { value: true, label: 'Off' },
        ],
        false,
        act.raidsOff,
      ),
      btn('One now', () => {
        raidSays.textContent = act.raidNow() ? '' : 'Not yet: the defence starts with the first hands.';
      }),
      raidSays,
    ),
    row('Camera at the helm', ...CAMERA_KNOBS.map(knob)),
    row('Fleet', ...FLEET_KNOBS.map(knob)),
    row('Storm', check('Skip the opening storm', stormSkipped(host.search()), act.skipStorm)),
    row('Scenes', scenes),
  );

  void host.scenes().then(
    (list) => {
      scenes.textContent = '';
      for (const s of list) {
        const a = el('a', { text: s.name, attrs: { href: link(s.id) } });
        if (s.stub) a.classList.add('lc-debug-stub');
        scenes.append(a);
      }
    },
    () => (scenes.textContent = 'The scene list could not be loaded.'),
  );

  let open = false;
  let raf = 0;
  const fps = createFps();
  const tick = (ms: number): void => {
    const f = fps.tick(ms);
    const e = host.empire();
    live.textContent = `${Math.round(f)} fps · ${e ? `${(Math.round(e.rate * 10) / 10).toLocaleString('en')} gold/s · ${Math.floor(e.gold).toLocaleString('en')} gold · ${e.blocks.toLocaleString('en')} Blocks` : 'no Empire'}`;
    raf = requestAnimationFrame(tick);
  };
  const toggle = (to = !open): void => {
    open = to;
    card.hidden = !open;
    button.setAttribute('aria-expanded', String(open));
    cancelAnimationFrame(raf);
    if (open) raf = requestAnimationFrame(tick);
  };
  button.addEventListener('click', () => toggle());
  const onKey = (e: KeyboardEvent): void => {
    if (!isPanelKey(e)) return;
    e.preventDefault();
    toggle();
  };
  window.addEventListener('keydown', onKey);
  parent.append(card, corner);
  return {
    get open() {
      return open;
    },
    toggle,
    dispose() {
      cancelAnimationFrame(raf);
      window.removeEventListener('keydown', onKey);
      card.remove();
      corner.remove();
    },
  };
}
