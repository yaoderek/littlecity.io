// The films of the great firsts (Slice 06, Derek 2026-12-23: "add cutscenes on defeat of first kraken, sea serpent,
// first storm, first encounter with the monuments"). Owner: Slice.
//
// A film is one file, `<name>/<name>.film.ts`, found by its name: `export default defineFilm({...})`. ./films.show.ts plays
// it: from the very view she plays through the camera flies into the first shot, and from the last one back to her helm
// (./flight.ts), with nothing over the picture. So nothing hides what a film does to the world: it goes on from what is
// really there, what it adds comes in out of frame or by itself (out of the sea, out of the mist), and what is still about
// as she lands goes by itself (`after`). A film says:
//
//   due      asked each frame while nothing plays: has its first happened, just now, and is all it shows built? Where (null: no)
//   shots    where the eye stands (./shots.ts), told from the place
//   open     lays its set there, and gives what plays in it. `again`: seen again from the Almanac, when nothing of what
//            happened is there any more: everything it shows must be its own
//   still    the moment shown, alone, to someone who asks their system for less motion
//
// The first great raid on home (Fighting 30) has its place kept: `raid/raid.film.ts`, id 'raid', needs nothing changed here.
// Its `due` says when and where (it is asked in the town as well as at a helm); while it plays the raid stands still.
//
// Whatever it moves of the game's it puts back in `close`: a film leaves nothing behind.

import type { Empire } from '@/empire/lights-api';
import type { Voyage } from '@/empire/voyage/voyage';
import type { CraftKind } from '@/empire/lights/sea/tuning';
import type { LifeStage, Signals } from '@/life/api';
import type { EyePose } from '@/render/api';
import type { Frame, Shot } from './shots';

/** Where a film is about, and the way it faces (degrees). */
export interface Place {
  x: number;
  z: number;
  heading: number;
}

/** What a film is handed. */
export interface FilmKit {
  readonly stage: LifeStage;
  readonly empire: Empire;
  readonly voyage: Voyage;
  /** The ship she sails. */
  readonly kind: CraftKind;
  /** One moment of it is shown, still (someone asks for less motion): laid as it is seen again, all its own. */
  readonly still?: boolean;
}

export interface Playing {
  /** Everything it shows has been made (asked for a still alone; a film that is flown to is asked for once it is: `due`). */
  ready?(): boolean;
  /** Once a frame from the moment its set is laid: `t` seconds into the film; before 0 the view is still flying in, past its end flying home. */
  step(t: number, dt: number, signals: Signals): void;
  /** The light gone from the picture now (0 to 1), and lightning in it. */
  shade?(t: number): readonly [number, number];
  /** How far on toward night the picture is now (0 the hour it is, 1 night): real lamplight for what it lights. The picture only. */
  evening?(t: number): number;
  /** (Look 12) The hour the picture has now (a phase of the day's loop: src/render/evening.ts `setHour`), or null: the hour it is. */
  hour?(t: number): number | null;
  /** (Look 12) It ends elsewhere than it began: at `landsAt` seconds in (or as it is skipped) she is there, out of the helm, and the view goes home to the builder's. */
  lands?: ((signals: Signals) => void) | undefined;
  landsAt?: number;
  /** The view turns for home, at its end or (`skipped`) at any moment before: what it shows begins to go. */
  leave?(skipped: boolean): void;
  /** She plays again. Once a frame while some of what it showed is still going: false, it is all gone. */
  after?(): boolean;
  /** It is over: everything as it was. */
  close(): void;
}

export interface FilmDef {
  /** Its folder's name; what the save remembers. */
  id: string;
  /** Its name, said once low on the picture, and the Almanac's. */
  name(): string;
  /** 4 to 9 seconds; a wonder's up to 12, the Angler's 16 (one unbroken rise). A short one (`way`) 1.5 or more. */
  seconds: number;
  /** When its name comes (seconds in). */
  named: number;
  still: number;
  /** false: it is about a place that stands one way, never seen mirrored. */
  sided?: false;
  /** The side its eyes stand on, where the film knows better than what stands clear. */
  side?(k: FilmKit, at: Place): 1 | -1 | null;
  /** The most seconds its way in and its way home take, for one that must be over soon. */
  way?: { readonly in: number; readonly out: number };
  /** (Fighting 51) It comes while she sails and fires: only E and its like skip it, never a shot or a key she steers by (./guard.ts). */
  firm?: true;
  /** Its name as this Empire has it, if not `name`'s. */
  titled?(k: FilmKit): string | null;
  due?(k: FilmKit): Place | null;
  /** (Look 12) The game's own ending: up to a minute long; and it comes whatever was shown a moment ago. */
  long?: true;
  owed?: true;
  /** (Look 12) Its eye goes one way of its own, second by second, in place of `shots`. */
  path?(k: FilmKit, at: Place, again: boolean): (t: number, aspect: number) => EyePose;
  /** What it is about is soon over: due while she still looks at a blast, it is told when that is done (at her helm, where she is then). */
  passes?: true;
  /** Seen again: where the ship she had then lies (left out: in the middle of it, her bow ahead). */
  her?(at: Place, k: FilmKit): Place;
  shots(k: FilmKit, at: Place): readonly Shot[];
  /** `at` with the side its eyes stand clear on (./shots.ts `Frame`): its set is laid from there. */
  open(k: FilmKit, at: Frame, again: boolean): Playing;
}

export interface Film extends FilmDef {
  readonly $type: 'film';
}

export function defineFilm(f: FilmDef): Film {
  if (!/^[a-z][a-z0-9-]*$/.test(f.id)) throw new Error(`defineFilm: '${f.id}' is not a film's name (a-z, 0-9, -)`);
  const least = f.way ? 1.5 : 4;
  const most = f.long ? 60 : 16;
  if (!(f.seconds >= least && f.seconds <= most)) throw new Error(`defineFilm: '${f.id}' is ${f.seconds} s long (${least} to ${most})`);
  return Object.freeze({ ...f, $type: 'film' as const });
}

const isFilm = (x: unknown): x is Film => typeof x === 'object' && x !== null && (x as { $type?: unknown }).$type === 'film';

/** Every film in a glob's modules, by name. */
export function collectFilms(modules: Record<string, unknown>): Film[] {
  const out: Film[] = [];
  for (const file of Object.keys(modules).sort()) for (const v of Object.values((modules[file] ?? {}) as Record<string, unknown>)) if (isFilm(v)) out.push(v);
  for (let i = 1; i < out.length; i++) if (out.some((o, j) => j < i && o.id === out[i]!.id)) throw new Error(`two films are '${out[i]!.id}'`);
  return out;
}
