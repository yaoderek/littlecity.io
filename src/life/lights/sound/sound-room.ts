// The sound room (Look 05; `?empire=new&ready=sound-room`): a plain page of buttons that plays every piece, moment and
// sound of the Empire, for throwing out what is not liked. Owner: Look.
//
// A click plays it (a piece or a loop again: stops it); ✕ crosses it out, and "Copy the list" copies the names crossed
// out. What is crossed out is remembered in this browser only; nothing of the game reads it.

import { FilmSound } from '../films/sound';
import { SCORE } from '../opening/trailer/score';
import { momentIds } from './moments';
import { BANK, LOOPS, type Group, type LoopId, type SoundId } from './bank';
import { CALM, FIGHTS, PLACES, TENSION, type CalmId, type FightId, type LoopedId, type Place } from './pieces';
import lines from './sound-room.lines';
import type { soundOf } from './sound.show';
import './sound-room.css';

type Sound = NonNullable<ReturnType<typeof soundOf>>;
const KEPT = 'little-city.sound-room';
const GROUPS: readonly Group[] = ['missile', 'firework', 'blast', 'guns', 'hits', 'wreck', 'fall', 'war', 'raiders', 'kraken', 'serpent', 'ship', 'crew', 'beasts', 'sky', 'town', 'work', 'hand', 'coins', 'farm', 'dread'];

const make = <K extends keyof HTMLElementTagNameMap>(tag: K, cls: string, text = ''): HTMLElementTagNameMap[K] => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text) e.textContent = text;
  return e;
};
const word = (key: string, vars?: Record<string, string>): string => lines.line(`sound-room.${key}` as Parameters<typeof lines.line>[0], vars);

/** The opening film's sound: all of it, or one of its two alone. */
const FILM = { film: SCORE.tracks, 'film-score': SCORE.tracks.slice(0, 1), 'film-storm': SCORE.tracks.slice(1) } as const;
type FilmPart = keyof typeof FILM;

/** Every name the room offers: a piece's, a moment's, a loop's, a sound's id. */
export function roomIds(): string[] {
  return [...Object.keys(FILM), ...Object.keys(CALM), 'tension', ...Object.keys(FIGHTS), ...momentIds.map((m) => `moment-${m}`), ...Object.keys(LOOPS).map((l) => `loop-${l}`), ...Object.keys(BANK)];
}

/**
 * Opens the room over the page. `sound`: the Empire's sound, null till the first gesture has made it; `open`: the
 * game's own sounds are held while it is. Returns what shuts it.
 */
export function openSoundRoom(sound: () => Sound | null, open: (on: boolean) => void = () => undefined, parent: HTMLElement = document.body): () => void {
  let out: Set<string>;
  try {
    out = new Set(JSON.parse(localStorage.getItem(KEPT) ?? '[]') as string[]);
  } catch {
    out = new Set();
  }
  const keep = (): void => {
    try {
      localStorage.setItem(KEPT, JSON.stringify([...out]));
    } catch {
      // Not remembered, then.
    }
  };
  open(true);
  const root = make('div', 'lc-sound-room');
  root.dataset.ui = 'sound-room';
  /** The piece's own button now lit, its second layer's, and the loops on. */
  let piece: { id: CalmId | LoopedId; second: boolean } | null = null;
  const around = new Set<LoopId>();
  const lit: (() => void)[] = [];
  const relight = (): void => {
    for (const fn of lit) fn();
  };
  /** Does it once the sound is there (the click that asks for it makes it). */
  const now = (fn: (s: Sound) => void, tries = 40): void => {
    const s = sound();
    if (s) fn(s);
    else if (tries > 0) setTimeout(() => now(fn, tries - 1), 50);
  };
  /** A sound whose file is still coming is played when it is here. */
  const until = (fn: (s: Sound) => boolean, tries = 60): void =>
    now((s) => {
      if (!fn(s) && tries > 0) setTimeout(() => until(fn, tries - 1), 80);
    });
  const only = (id: CalmId | LoopedId | null, how: { second?: boolean; end?: 'won' | 'lost' } = {}): void => {
    piece = id === null || how.end ? null : { id, second: !!how.second };
    now((s) => s.score.only(id, how));
    relight();
  };

  /** The film's sound, run by a clock of its own. */
  let film: { part: FilmPart; sound: FilmSound; clock: ReturnType<typeof setInterval> } | null = null;
  const show = (part: FilmPart | null): void => {
    if (film) {
      clearInterval(film.clock);
      film.sound.release(true);
    }
    film = null;
    if (part) {
      only(null);
      const s = new FilmSound({ tracks: FILM[part], beds: {}, ring: SCORE.ring });
      let t0 = performance.now();
      const run = (): void => {
        if (!s.ready) t0 = performance.now();
        else s.at((performance.now() - t0) / 1000);
      };
      film = { part, sound: s, clock: setInterval(run, 30) };
    }
    relight();
  };

  const head = make('header', '');
  const copy = make('button', '', word('copy'));
  copy.dataset.ui = 'sound-room-copy';
  copy.addEventListener('click', () => {
    void navigator.clipboard?.writeText([...out].join(', ')).then(() => {
      copy.textContent = word('copied');
      setTimeout(() => (copy.textContent = word('copy')), 1500);
    }, () => undefined);
  });
  const stop = make('button', '', word('stop'));
  stop.dataset.ui = 'sound-room-stop';
  stop.addEventListener('click', () => {
    for (const l of around) now((s) => s.desk.loop(l, 0, 0.3));
    around.clear();
    show(null);
    only(null);
  });
  head.append(make('h2', '', word('title')), make('p', '', word('hint')), stop, copy);
  root.append(head);

  const section = (title: string, wide: '' | 'wide' | 'widest' = ''): HTMLElement => {
    const s = make('section', '');
    const rows = make('div', `lc-sound-rows${wide ? ` lc-sound-${wide}` : ''}`);
    s.append(make('h3', '', word(title)), rows);
    root.append(s);
    return rows;
  };
  const button = (cls: string, text: string, play: () => void, on?: () => boolean): HTMLButtonElement => {
    const b = make('button', cls, text);
    b.type = 'button';
    b.addEventListener('click', play);
    if (on) lit.push(() => b.classList.toggle('lc-sound-on', on()));
    return b;
  };
  const item = (to: HTMLElement, id: string, name: string, under: string | null, ...buttons: HTMLButtonElement[]): void => {
    const row = make('div', 'lc-sound-item');
    row.dataset.sound = id;
    if (under) buttons[0]!.append(make('small', '', under));
    const cross = button('lc-sound-out', '✕', () => {
      if (out.has(id)) out.delete(id);
      else out.add(id);
      keep();
      mark();
    });
    cross.setAttribute('aria-label', word('out', { name }));
    const mark = (): void => {
      row.toggleAttribute('data-out', out.has(id));
      cross.setAttribute('aria-pressed', String(out.has(id)));
    };
    mark();
    row.append(...buttons, cross);
    to.append(row);
  };

  const films = section('film', 'wide');
  for (const part of Object.keys(FILM) as FilmPart[]) item(films, part, word(`f-${part}`), null, button('lc-sound-play', word(`f-${part}`), () => show(film?.part === part ? null : part), () => film?.part === part));
  const music = section('music', 'wide');
  for (const place of Object.keys(PLACES) as Place[])
    for (const id of PLACES[place]) {
      const name = word(`at-${place}`);
      item(music, id, name, CALM[id].title, button('lc-sound-play', name, () => only(piece?.id === id ? null : id), () => piece?.id === id));
    }
  const fights = section('fights', 'widest');
  item(fights, 'tension', word('at-tension'), TENSION.title, button('lc-sound-play', word('at-tension'), () => only(piece?.id === 'tension' ? null : 'tension'), () => piece?.id === 'tension'));
  for (const id of Object.keys(FIGHTS) as FightId[]) {
    const name = word(id === 'boss' ? 'at-boss' : 'at-fight');
    item(
      fights, id, name, FIGHTS[id].title,
      button('lc-sound-play', name, () => only(piece?.id === id && !piece.second ? null : id), () => piece?.id === id),
      button('', word('second'), () => only(id, { second: !(piece?.id === id && piece.second) }), () => piece?.id === id && piece.second),
      button('', word('end'), () => only(id, { end: 'won' })),
      button('', word('end-lost'), () => only(id, { end: 'lost' })),
    );
  }
  const moments = section('moments');
  for (const id of momentIds) item(moments, `moment-${id}`, word(`m-${id}`), null, button('lc-sound-play', word(`m-${id}`), () => until((s) => s.moment(id))));
  const loops = section('around');
  for (const id of Object.keys(LOOPS) as LoopId[])
    item(loops, `loop-${id}`, word(`l-${id}`), null, button('lc-sound-play', word(`l-${id}`), () => {
      if (around.has(id)) around.delete(id);
      else around.add(id);
      now((s) => s.desk.loop(id, around.has(id) ? 0.7 : 0, 0.5));
      relight();
    }, () => around.has(id)));
  for (const g of GROUPS) {
    const rows = section(g);
    for (const id of (Object.keys(BANK) as SoundId[]).filter((k) => BANK[k].group === g))
      item(rows, id, word(`s-${id}`), null, button('lc-sound-play', word(`s-${id}`), () => until((s) => s.desk.play(id, null))));
  }
  relight();
  // (A loop asked for before its file came is begun once it is here.)
  const again = setInterval(() => {
    const s = sound();
    if (s) for (const id of around) s.desk.loop(id, 0.7, 0.5);
  }, 250);
  // The game under it does not hear what is typed or clicked here.
  const mine = (e: Event): void => e.stopPropagation();
  for (const k of ['pointerdown', 'pointerup', 'click', 'wheel', 'keydown', 'keyup', 'contextmenu'] as const) root.addEventListener(k, mine);
  parent.append(root);
  return () => {
    clearInterval(again);
    show(null);
    root.remove();
    open(false);
  };
}
