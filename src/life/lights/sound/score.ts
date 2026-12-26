// The Empire's music as it plays (Look 05): the calm pieces by place, and the fights over them. Owner: Look.
//
// What plays when is ./which.ts's; this does it. The calm pieces stream through one audio element (the one the player's
// first gesture let sound); a piece left for another place, or for a fight, is taken up again where it was if she is
// back soon. A fight is held in memory whole, so that it starts on a beat of what is playing, closes its loop with no
// seam, brings its second layer in on a bar and its ends on a beat; it is fetched as a foe comes near and let go
// after. Nothing here runs while the page is hidden: ./sound.show.ts stops the context and calls `hide`.

import { fetchSound, type Desk } from './desk';
import { BEATS } from './beats';
import { BAR, barOf, CALM, fightFile, FIGHTS, LEAD, loopedOf, loopOf, PLACES, type CalmId, type FightId, type FightPart, type Key, type LoopedId, type Place } from './pieces';
import type { FightNow } from './which';

/** Seconds of quiet between two pieces: at home and in the night long, at sea shorter. */
export const GAP: Readonly<Record<Place, number>> = { home: 24, night: 30, sail: 14, deep: 20 };
/** A piece left is taken up again where it was within this long (seconds). */
const BACK = 240;
/** The longest a fight waits for a beat, and the least warning the speaker needs (seconds). */
export const BEAT_WAIT = 0.7;
const SOON = 0.06;
/** A fight is let go this long after it is over (seconds). */
const LET_GO = 40;
/** What the fights are decoded at (samples a second): an orchestra has little over 16 kHz, and it is held in memory. */
const RATE = 32000;
/** The night plays a little softer. */
const SOFT: Partial<Record<Place, number>> = { night: 0.8 };

/** The next beat of a calm piece after `now` seconds of it (half a beat where the beats are far apart); null: none within `most`. */
export function beatAfter(beats: readonly number[], now: number, most = BEAT_WAIT): number | null {
  let lo = 0, hi = beats.length;
  while (lo < hi) {
    const m = (lo + hi) >> 1;
    if (beats[m]! < now) lo = m + 1;
    else hi = m;
  }
  const next = beats[lo], was = beats[lo - 1];
  if (next === undefined) return null;
  const half = was === undefined ? null : (was + next) / 2;
  if (half !== null && half >= now && next - was! > 0.6) return half - now <= most ? half : null;
  return next - now <= most ? next : null;
}

/** The next bar line of a loop begun at `began`, at least `least` seconds after `now`. */
export function barAfter(began: number, bar: number, now: number, least = SOON): number {
  return began + Math.max(0, Math.ceil((now + least - began) / bar - 1e-6)) * bar;
}

interface Playing {
  id: LoopedId;
  began: number;
  sources: AudioBufferSourceNode[];
  out: GainNode;
  over: GainNode;
  second: boolean;
}
interface Loaded extends Partial<Record<FightPart, AudioBuffer | null>> {
  used: number;
}
const LOOP: readonly FightPart[] = ['a', 'b'];
const ENDS: readonly FightPart[] = ['won', 'lost'];

export interface Score {
  /** Once a frame: the place, the fight as it is now, and whether one may be coming (`near`: which piece). `hush`: no calm music now. */
  frame(dt: number, place: Place, fight: FightNow, near: FightId | null, hush?: boolean): void;
  /** The player's gesture, and where she is: the element may sound from now on (its first piece begins inside the gesture, as Safari asks). */
  gesture(where: Place): void;
  hide(hidden: boolean): void;
  /** The key that is playing (or was last). */
  readonly key: Key;
  /** What sounds now, for the sound room and the tests. */
  readonly now: { calm: CalmId | null; at: number; resting: number; fight: LoopedId | null; /** When its first beat falls (the context's seconds). */ began: number; second: boolean; closing: boolean; loaded: FightId[] };
  /** (The sound room) Nothing plays but what `only` asks for; let go, the first piece comes after `quiet` seconds. */
  hold(on: boolean, quiet?: number): void;
  /** (The sound room) Plays this one at once, whatever the place is; null: none. */
  only(id: CalmId | LoopedId | null, how?: { second?: boolean; end?: 'won' | 'lost' }): void;
  dispose(): void;
}

export function createScore(desk: Desk, some: () => number = Math.random): Score {
  const { ac } = desk;
  // ── the calm pieces ──
  const element = new Audio();
  element.preload = 'auto';
  const calmOut = ac.createGain();
  calmOut.gain.value = 0;
  ac.createMediaElementSource(element).connect(calmOut).connect(desk.music);
  let place: Place = 'home';
  let calm: CalmId | null = null;
  /** Seconds left of the quiet before the next piece; under 0: none. */
  let rest = 1;
  /** The calm music is going down, to be stopped when this runs out (null: it is not). */
  let going: number | null = null;
  let hushed = false, hidden = false, gestured = false, ended = false;
  let key: Key = CALM['little-city-piano'].key;
  const left = new Map<CalmId, { t: number; at: number }>();
  const lately: CalmId[] = [];
  element.addEventListener('ended', () => (ended = true));
  element.addEventListener('error', () => (ended = true));
  const glide = (g: GainNode, to: number, ease: number, at = ac.currentTime): void => {
    g.gain.cancelScheduledValues(at);
    g.gain.setTargetAtTime(to, at, ease);
  };
  const sing = (): void => {
    if (!gestured || hidden || !desk.musicOn) return;
    // (Refused: the next gesture tries again.)
    void element.play().catch(() => undefined);
  };
  /** The next piece of a place: the one longest unheard, a little chance among the first. */
  const nextOf = (p: Place): CalmId => {
    const ids = [...PLACES[p]];
    const back = ids.find((id) => left.has(id) && ac.currentTime - left.get(id)!.at < BACK);
    if (back) return back;
    ids.sort((a, b) => lately.indexOf(a) - lately.indexOf(b));
    const fresh = ids.filter((id) => !lately.includes(id));
    const from = fresh.length ? fresh : ids.slice(0, Math.max(1, ids.length - 1));
    return from[Math.min(from.length - 1, Math.floor(some() * from.length))]!;
  };
  const begin = (id: CalmId): void => {
    const was = left.get(id);
    left.delete(id);
    const i = lately.indexOf(id);
    if (i >= 0) lately.splice(i, 1);
    lately.push(id);
    calm = id;
    key = CALM[id].key;
    ended = false;
    going = null;
    rest = -1;
    element.src = `${import.meta.env.BASE_URL}${CALM[id].file}`;
    const back = was && ac.currentTime - was.at < BACK ? was.t : 0;
    element.currentTime = back;
    calmOut.gain.cancelScheduledValues(ac.currentTime);
    calmOut.gain.value = 0;
    // (Its beginning is played as written; taken up in the middle it comes up out of nothing.)
    glide(calmOut, SOFT[place] ?? 1, back > 0 ? 1.1 : 0.15);
    sing();
  };
  /** The calm piece put down: it goes over `seconds`, and is kept where it is. */
  const putDown = (seconds: number, at = ac.currentTime): void => {
    if (!calm || going !== null) return;
    glide(calmOut, 0, seconds / 4, at);
    going = seconds + Math.max(0, at - ac.currentTime);
  };
  const stopCalm = (): void => {
    if (calm && !ended && element.duration - element.currentTime > 20) left.set(calm, { t: Math.max(0, element.currentTime - 1.5), at: ac.currentTime });
    element.pause();
    calm = null;
    going = null;
  };

  // ── the fights ──
  const loaded = new Map<LoopedId, Loaded>();
  /** Has these parts of it fetched (each once), and says what is here. */
  const load = (id: LoopedId, parts: readonly FightPart[] = LOOP): Loaded => {
    let l = loaded.get(id);
    if (!l) loaded.set(id, (l = { used: ac.currentTime }));
    const mine = l;
    for (const part of id === 'tension' ? (['a'] as const) : parts) {
      if (mine[part] !== undefined) continue;
      mine[part] = null;
      void fetchSound(fightFile(id, part), RATE).then((b) => {
        mine[part] = b;
        // (It would not come: asked for again after a while.)
        if (!b) setTimeout(() => delete mine[part], 8000);
      });
    }
    mine.used = ac.currentTime;
    return mine;
  };
  let playing: Playing | null = null;
  /** The close now sounding: when it is over (context seconds). */
  let closing = 0;
  /** A loop wanted whose files are still coming. */
  let due: LoopedId | null = null;
  const stopFight = (p: Playing, ease: number, at = ac.currentTime): void => {
    glide(p.out, 0, ease, at);
    for (const s of p.sources) s.stop(at + ease * 7);
    if (playing === p) playing = null;
  };
  /** The next beat of the loop that plays. */
  const beatOf = (p: Playing): number => barAfter(p.began, barOf(p.id) / BAR, ac.currentTime);
  const startFight = (id: LoopedId): boolean => {
    const l = load(id);
    if (!l.a || (id !== 'tension' && !l.b)) return false;
    const now = ac.currentTime;
    let at = now + SOON;
    if (playing) {
      // (On its bar if that is near, else its beat: a shot is not kept waiting.)
      at = barAfter(playing.began, barOf(playing.id), now);
      if (at - now > BEAT_WAIT) at = beatOf(playing);
    } else if (calm && going === null && !element.paused) {
      const t = element.currentTime;
      const beat = beatAfter(BEATS[calm] ?? [], t + SOON);
      if (beat !== null) at = now + (beat - t);
    }
    if (at - now > BEAT_WAIT) at = now + SOON;
    if (playing) stopFight(playing, 0.06, at);
    putDown(id === 'tension' ? 2 : 0.7, at);
    const out = ac.createGain();
    out.connect(desk.music);
    const over = ac.createGain();
    over.gain.value = 0;
    over.connect(out);
    const src = (buffer: AudioBuffer, to: AudioNode): AudioBufferSourceNode => {
      const s = ac.createBufferSource();
      s.buffer = buffer;
      s.loop = true;
      s.loopStart = LEAD;
      s.loopEnd = LEAD + loopOf(id);
      s.connect(to);
      s.start(at, LEAD - 0.01);
      return s;
    };
    const sources = [src(l.a, out)];
    if (l.b) sources.push(src(l.b, over));
    playing = { id, began: at, sources, out, over, second: false };
    key = loopedOf(id).key;
    return true;
  };
  const playEnd = (id: FightId, how: 'won' | 'lost', at: number): boolean => {
    const end = load(id, ENDS)[how];
    if (!end) return false;
    const s = ac.createBufferSource();
    s.buffer = end;
    s.connect(desk.music);
    s.start(at, LEAD - 0.01);
    ending = s;
    closing = at + end.duration - LEAD;
    // (Won, it ends in the major: what is said over it is said in that.)
    key = { ...FIGHTS[id].key, minor: how === 'lost' };
    return true;
  };
  /** The fight ends, on its next beat. `of`: whose end it has, when all that plays is the tension before one. */
  const endFight = (p: Playing, how: 'won' | 'lost', of: FightId): void => {
    const at = beatOf(p);
    // (Its end not here yet: it goes slowly, not cut off.)
    stopFight(p, playEnd(p.id === 'tension' ? of : p.id, how, at) ? 0.05 : 0.5, at);
  };
  /** (The sound room) A close asked for by itself, its file still coming. */
  let endDue: { id: FightId; how: 'won' | 'lost' } | null = null;
  let ending: AudioBufferSourceNode | null = null;
  let only: { id: CalmId | LoopedId; second: boolean } | null = null;
  let held = false;
  /** The fight whose music this is (its end's, when it is over). */
  let mine: FightId = 'fight-1';
  const isLoop = (id: CalmId | LoopedId): id is LoopedId => id === 'tension' || id in FIGHTS;

  return {
    frame(dt, where, fight, near, hush = false) {
      const now = ac.currentTime;
      if (held) {
        if (endDue && playEnd(endDue.id, endDue.how, now + SOON)) endDue = null;
        if (!only) return;
        if (isLoop(only.id) && !playing && closing < now && due) due = startFight(due) ? null : due;
        if (playing && only.second !== playing.second) {
          playing.second = only.second;
          glide(playing.over, only.second ? 1 : 0, 0.3, barAfter(playing.began, barOf(playing.id), now));
        }
        return;
      }
      if (near) {
        load('tension');
        load(near);
      }
      if (fight.piece) mine = fight.piece;
      // The fight.
      switch (fight.did) {
        case 'tense':
        case 'start':
        case 'swap':
          due = fight.did === 'tense' ? 'tension' : fight.piece;
          if (fight.piece) load(fight.piece);
          // (One that comes in the close of the last cuts it short.)
          if (closing > now && ending) ending.stop(now + 0.3);
          closing = 0;
          break;
        case 'back':
          if (playing) glide(playing.out, 1, 0.25);
          else due = fight.tense ? 'tension' : fight.piece;
          break;
        case 'away':
          due = null;
          if (playing) glide(playing.out, 0, 1.4);
          break;
        case 'win':
          due = null;
          if (playing) endFight(playing, 'won', mine);
          break;
        case 'lost':
          due = null;
          if (playing) endFight(playing, 'lost', mine);
          break;
        default:
      }
      if (due && startFight(due)) due = null;
      if (fight.phase === 'calm' && playing) stopFight(playing, 0.3);
      if (playing) {
        // (Its ends are brought once it is on.)
        load(playing.id, playing.id === 'tension' ? LOOP : [...LOOP, ...ENDS]);
        if (fight.second && !playing.second && playing.id !== 'tension') {
          playing.second = true;
          const at = barAfter(playing.began, barOf(playing.id), now);
          playing.over.gain.setValueAtTime(0, at);
          playing.over.gain.linearRampToValueAtTime(1, at + barOf(playing.id) / BAR);
        }
      }
      for (const [id, l] of loaded) if (id !== near && now - l.used > LET_GO) loaded.delete(id);

      // The calm.
      const fighting = fight.phase !== 'calm' || due !== null || closing > now;
      if (going !== null && (going -= dt) <= 0) {
        stopCalm();
        rest = 1.2;
      }
      if (fighting || hush) {
        hushed = true;
        if (hush && !fighting) putDown(3);
        // (A fight whose files are still on their way does not play over a calm that has stopped for it.)
        if (playing) putDown(0.7);
        return;
      }
      if (hushed) {
        hushed = false;
        rest = 2.5;
      }
      if (where !== place) {
        place = where;
        if (calm && !PLACES[place].includes(calm)) putDown(4);
        else if (!calm) rest = Math.min(rest, 3);
      }
      if (calm && ended) {
        calm = null;
        rest = GAP[place];
        return;
      }
      if (!calm && desk.musicOn && !hidden) {
        rest -= dt;
        if (rest <= 0 && gestured) begin(nextOf(place));
      } else if (calm && !desk.musicOn) {
        if (!element.paused) element.pause();
      } else if (calm && element.paused && going === null && !element.ended && gestured && !hidden) sing();
    },
    gesture(where) {
      gestured = true;
      if (!calm) place = where;
      if (calm && element.paused && going === null) sing();
      else if (!calm && !playing && !hushed && !held) begin(nextOf(place));
    },
    hide(h) {
      hidden = h;
      if (h) element.pause();
      else if (calm) sing();
    },
    get key() {
      return key;
    },
    get now() {
      return { calm: going === null ? calm : null, at: element.currentTime, resting: Math.max(0, rest), fight: playing?.id ?? null, began: playing?.began ?? 0, second: playing?.second ?? false, closing: closing > ac.currentTime, loaded: [...loaded].filter(([, l]) => l.a && l.b).flatMap(([id]) => (id === 'tension' ? [] : [id])) };
    },
    hold(on, quiet = 1) {
      if (on === held) return;
      held = on;
      if (playing) stopFight(playing, 0.3);
      if (calm) stopCalm();
      only = null;
      due = null;
      rest = quiet;
    },
    only(id, how = {}) {
      const now = ac.currentTime;
      endDue = null;
      if (closing > now && ending && !(id && playing?.id === id)) {
        ending.stop(now + 0.2);
        closing = 0;
      }
      if (id === null) {
        if (playing) stopFight(playing, 0.3);
        due = null;
        only = null;
        if (calm) stopCalm();
        rest = 1;
        return;
      }
      if (isLoop(id)) {
        if (how.end && id !== 'tension') {
          only = null;
          due = null;
          if (calm) stopCalm();
          if (playing?.id === id && load(id, ENDS)[how.end]) endFight(playing, how.end, id);
          else {
            if (playing) stopFight(playing, 0.1);
            endDue = { id, how: how.end };
          }
          return;
        }
        only = { id, second: how.second ?? false };
        if (playing?.id === id) return;
        if (playing) stopFight(playing, 0.1);
        if (calm) stopCalm();
        due = id;
        load(id);
        return;
      }
      only = { id, second: false };
      due = null;
      if (playing) stopFight(playing, 0.2);
      if (calm) stopCalm();
      left.clear();
      begin(id);
    },
    dispose() {
      if (playing) stopFight(playing, 0.05);
      if (ending && closing > ac.currentTime) ending.stop();
      element.pause();
      element.removeAttribute('src');
      loaded.clear();
    },
  };
}
