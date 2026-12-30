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
  pace = on ? pace : 1;
}

let pace = 1;
/**
 * How fast the held world goes, 0 (it stands) to 1: it slows to a stand as the view leaves her and gathers way again as the
 * view lands, so a ship under way neither stops dead nor starts with a jerk.
 */
export const filmPace = (): number => (held ? pace : 1);
export function setFilmPace(k: number): void {
  pace = Math.max(0, Math.min(1, k));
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

let sees: { x: number; y: number; z: number } | null = null;
/** What a film's eye must see (columns; `y`: how high): no cloud stays between the two (../air/air.show.ts). Null: the clouds are as they are. */
export const filmSees = (): { x: number; y: number; z: number } | null => sees;
export function setFilmSees(at: { x: number; y: number; z: number } | null): void {
  sees = at;
}

let acting = false;
/** A film's own hands stand on her deck: whoever draws her gunners and bailers leaves them out (./her.ts `Crew`). */
export const crewActs = (): boolean => acting;
export function setCrewActs(on: boolean): void {
  acting = on;
}
/** The lamp of the ship in a film seen again (columns, as a cog's). */
export const FILM_LAMP = 80;

let shown = 0;
/**
 * How far the picture is a film's, 0 (play) to 1: it follows the view on its way in and out. What does not belong in a film
 * (the marks of a fight on the water) goes and comes with it.
 */
export const filmShown = (): number => shown;
export function setFilmShown(k: number): void {
  shown = Math.max(0, Math.min(1, k));
}
/** The picture is more a film's than play's. What the page changes of how it draws for one (src/app/main.ts) it changes as this turns: half way, where the view goes fastest. */
export const filmLaid = (): boolean => shown > 0.5;
