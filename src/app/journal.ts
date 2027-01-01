// What a player does in an empire, step by step (Derek, 2027-01-01: no replay is recorded there, so how people play could not be
// seen): short steps with the time of each, sent a few minutes of them at once as one event, `empire_journal` (./analytics.ts has the
// list). "0:08 film skipped · 0:40 house x3 · 1:10 click almanac-open · 1:31 click menu:settings · 2:05 idle 45s". Nothing here runs by the
// frame: it is told of things, and looks at the clock once a second. Nothing a player types is ever taken. Free build: never started.
// Owner: Interface.

/** Steps of one event at most, and letters; what is past them is counted (`more`). */
const MOST = 150, LONG = 4000;
/** Seconds on the page at which it is sent first, and how long it waits at least between two after that. */
const FIRST = [60, 180], APART = 60;
/** No hand on the game for this long (s) is a step of its own. */
const IDLE = 30;

interface Step {
  at: number;
  what: string;
  n: number;
}
export interface JournalPart {
  part: number;
  from: number;
  to: number;
  steps: string;
  more: number;
}

const clock = (s: number): string => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

/** The steps themselves, by seconds on the page. Pure. */
export class Journal {
  private steps: Step[] = [];
  private more = 0;
  private part = 0;
  private from = 0;
  private sentAt = 0;

  note(what: string, at: number): void {
    const last = this.steps.at(-1);
    if (last?.what === what) last.n++;
    else if (this.steps.length < MOST) this.steps.push({ at, what: what.slice(0, 80), n: 1 });
    else this.more++;
  }

  /** Whether a part is to go by now: one of the first, or this one is full. */
  due(at: number): boolean {
    const first = FIRST[this.part];
    return this.steps.length > 0 && ((first !== undefined && at >= first) || (this.steps.length >= MOST && at - this.sentAt >= APART));
  }

  /** What was noted since the last, put into words; null: nothing. */
  take(at: number): JournalPart | null {
    if (!this.steps.length) return null;
    let steps = '', more = this.more;
    for (const s of this.steps) {
      const word = `${steps && ' · '}${clock(s.at)} ${s.what}${s.n > 1 ? ` x${s.n}` : ''}`;
      if (steps.length + word.length > LONG) more++;
      else steps += word;
    }
    const out = { part: ++this.part, from: Math.round(this.from), to: Math.round(at), steps, more };
    this.steps = [];
    this.more = 0;
    this.from = this.sentAt = at;
    return out;
  }

  /** How long ago the last went (s). */
  since(at: number): number {
    return at - this.sentAt;
  }
}

/** What of a control says which it is, the most telling first. */
const SAYS = ['menu', 'act', 'item', 'kind', 'ship', 'tab', 'entry', 'todo', 'goal', 'place', 'town', 'k'] as const;
/** The name of what was clicked: its own marks in the page, never its words (they are in her language, and may be hers). Null: no control. */
export function controlOf(t: Element | null): string | null {
  const b = t?.closest<HTMLElement>('button, [role="button"], [role="menuitem"], a, select, input, [data-menu], [data-act]');
  if (!b) return null;
  const box = b.closest<HTMLElement>('[data-ui]'), ui = box?.dataset.ui ?? '';
  // (With no mark of its own: its class, and which it is of those beside it.)
  const named = /\blc-[\w-]+/.exec(b.className)?.[0];
  const own = SAYS.map((k) => (b.dataset[k] ? `${k}:${b.dataset[k]}` : '')).find(Boolean) ?? (box === b || !named ? '' : `${named} ${[...(b.parentElement?.children ?? [])].indexOf(b) + 1}`);
  return [ui === 'root' ? '' : ui, own].filter(Boolean).join(' ') || b.tagName.toLowerCase();
}

/** Where she is, as her missions see it a few times a second. */
export interface Seen {
  helm: boolean;
  map: boolean;
  area: string | null;
  mission: string | null;
}

const journal = new Journal();
let send: ((p: JournalPart & Record<string, string | number | boolean>, leaving: boolean) => void) | null = null;
let seen: Seen | null = null;
const now = (): number => performance.now() / 1000;

/** The last few steps, sent or not: what came before a crash. */
const LAST = 8;
const latest: string[] = [];
/** A step. Nothing, until an empire is played with analytics on. */
export function step(what: string): void {
  if (!send) return;
  const t = now();
  journal.note(what, t);
  latest.push(`${clock(t)} ${what.slice(0, 80)}`);
  if (latest.length > LAST) latest.shift();
}
/** How things stood, for what breaks (./analytics.ts): the last steps, how long no hand was on it, whether it is hidden or came back from that (s ago; -1: never was). */
export function justNow(): { last: string; idle: number; hidden: boolean; back: number } {
  const t = now();
  return { last: latest.join(' · '), idle: Math.round(t - lastInput), hidden: hiddenAt !== null, back: backAt === null ? -1 : Math.round(t - backAt) };
}

/** Her helm, the map, the area she is in: a step as each changes. */
export function sees(s: Seen): void {
  if (!send) return;
  const was = seen;
  seen = s;
  if (s.helm !== (was?.helm ?? false)) step(s.helm ? 'takes the helm' : 'leaves the helm');
  if (s.map !== (was?.map ?? false)) step(s.map ? 'map open' : 'map closed');
  if (s.area && s.area !== was?.area) step(`in ${s.area}`);
}

let lastInput = 0, hiddenAt: number | null = null, backAt: number | null = null, filmSince: number | null = null;
/** What was noted goes now (with the playtime event, or as she leaves). */
export function sendJournal(leaving: boolean): void {
  const p = send && journal.take(now());
  if (!p) return;
  const at = filmSince !== null ? 'film' : seen?.map ? 'map' : seen?.helm ? 'helm' : 'town';
  send!({ ...p, at, mission: seen?.mission ?? 'none', area: seen?.area ?? 'none', idle: Math.round(now() - lastInput), leaving }, leaving);
}

/** An empire is played on this page, and may be told of. */
export function startJournal(to: NonNullable<typeof send>): void {
  send = to;
  lastInput = now();
  const back = (): void => {
    const t = now();
    if (t - lastInput >= IDLE && hiddenAt === null) journal.note(`idle ${Math.round(t - lastInput)}s`, lastInput);
    lastInput = t;
  };
  for (const type of ['pointerdown', 'pointermove', 'keydown', 'wheel']) window.addEventListener(type, back, { passive: true, capture: true });
  window.addEventListener(
    'click',
    (e) => {
      const what = controlOf(e.target as Element | null);
      if (what) step(`click ${what}`);
    },
    { passive: true, capture: true },
  );
  // (Which of the game's own keys: letters that steer, and all that is typed into a form, are left out.)
  window.addEventListener(
    'keydown',
    (e) => {
      if (e.repeat || !/^(Key[BCEFGHMQRTVXZ]|Digit\d|Escape|Tab|Enter)$/.test(e.code) || (e.target as HTMLElement | null)?.closest?.('input, textarea, select, [contenteditable]')) return;
      step(`key ${e.code.replace(/^(Key|Digit)/, '')}`);
    },
    { passive: true, capture: true },
  );
  document.addEventListener('visibilitychange', () => {
    const t = now();
    if (document.visibilityState === 'hidden') {
      hiddenAt = t;
      step('tab hidden');
      // (A glance at another tab is no event of its own, but early on any may be the last that is heard.)
      if (journal.since(t) >= APART || t < FIRST[1]!) sendJournal(true);
    } else if (hiddenAt !== null) {
      step(`tab back after ${Math.round(t - hiddenAt)}s`);
      hiddenAt = null;
      lastInput = backAt = t;
    }
  });
  window.addEventListener('pagehide', () => {
    step('leaves');
    sendJournal(true);
  });
  setInterval(() => {
    const t = now(), film = (window as { __lcOpening?: { t: number; over: boolean; skipped: boolean } }).__lcOpening;
    if (film && !film.over && film.t > 0 && filmSince === null) {
      filmSince = t;
      step('film');
    } else if (film?.over && filmSince !== null) {
      step(`film ${film.skipped ? 'skipped' : 'seen'} after ${Math.round(t - filmSince)}s`);
      filmSince = null;
    }
    if (journal.due(t)) sendJournal(false);
  }, 1000);
}
