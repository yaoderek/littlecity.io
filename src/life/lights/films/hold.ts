// While a film plays (./films.show.ts) the world is held: its rules, her voyage and every foe stand still, and only what
// the film shows goes on. The page's loop asks here (src/app/main.ts, through lights-main.ts). Owner: Slice.

let held = false;

/** A film has the world: the page steps the rules, the sea, the towns and the ships by no time at all. */
export function filmHolds(): boolean {
  return held;
}
/** The films' own (./films.show.ts). */
export function setFilmHolds(on: boolean): void {
  held = on;
}

export interface FilmWater {
  x: number;
  z: number;
  reach: number;
  /** Where the ship she had then lies: the mist is off her, as off her own at the helm. */
  her: { x: number; z: number };
}
let lit: FilmWater | null = null;
/** A film seen again far from her: the water there is told as lit as it was when she sailed it (../sea/start.ts). */
export const filmWater = (): FilmWater | null => lit;
export function setFilmWater(at: FilmWater | null): void {
  lit = at;
}

let acting = false;
/** A film's own hands stand on her deck: whoever draws her gunners and bailers leaves them out (./her.ts `Crew`). */
export const crewActs = (): boolean => acting;
export function setCrewActs(on: boolean): void {
  acting = on;
}
/** The lamp of the ship in a film seen again (columns, as a cog's). */
export const FILM_LAMP = 80;

let laid = false;
/** A film's set is laid: from the closed paper before its first shot to the closed paper after its last. What the page changes of
 * how it draws for a film (src/app/main.ts) it changes at those two, unseen. */
export const filmLaid = (): boolean => laid;
export function setFilmLaid(on: boolean): void {
  laid = on;
}
