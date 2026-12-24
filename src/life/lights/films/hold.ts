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

let acting = false;
/** A film's own hands stand on her deck: whoever draws her gunners and bailers leaves them out (./her.ts `Crew`). */
export const crewActs = (): boolean => acting;
export function setCrewActs(on: boolean): void {
  acting = on;
}
