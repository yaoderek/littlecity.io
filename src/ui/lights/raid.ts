// A raid as the interface tells it (CONTRACTS Stage 3; design 11). Owner: Interface.
//
//   sails       when the rules say sails have left the mist (`raid`): one plain line at the top ("Sails in
//               the mist! Raiders are coming.", or "Thornwick warns: raiders are coming." when a friendly
//               town warned); while the raid is on, the map draws a longship where they came from (`from()`,
//               handed to the view's marks by the shell: src/render/mapmarks.ts).
//               (In Empire this line takes the place of the base game's "Raiders off the coast!" card.)
//               (Fighting 03b: the lines now stand on the guide's paper note, src/life/lights/raid/kept.ts; none here.)
//   the end     the rules' `raidEnded`: one line saying what happened ("Seen off." / "They burnt 2 buildings
//               and took 40 gold. Click them to mend them.").
//
// The guns' bubbles are the Defence owner's and left alone. Nothing here decides anything.

import type { Empire, EmpireEvents, RaidLoss, Town } from './api';

/** Who warned of this raid: the first friendly town the player has met, by name (null: none). */
export function warnerOf(towns: readonly Town[], states: ReturnType<Empire['towns']>): string | null {
  const s = states.find((x) => x.met && x.stance === 'friendly');
  return s ? (towns.find((x) => x.id === s.id)?.name ?? null) : null;
}

/** The rules' `raidEnded` as the end line reads it (seen off: nothing burnt). */
export const lossOf = (p: EmpireEvents['raidEnded']): RaidLoss => ({ stolen: p.gold, burnt: p.burnt, seenOff: p.burnt === 0 });

export interface RaidUi {
  /** Sails out of the mist (the rules' `raid` event). */
  sails(p: EmpireEvents['raid']): void;
  /** The raid is over: what it cost. */
  over(loss: RaidLoss): void;
  /** Where the raid under way came from (columns), for the map's longship; null when none is on. */
  from(): { x: number; z: number } | null;
  debug(): { from: { x: number; z: number } | null };
  dispose(): void;
}

export function createRaidUi(o: {
  empire: () => Empire;
  /** The world's survivor towns (for who warned), or none. */
  towns: () => readonly Town[];
  /** (Fighting 26b) The water off the beach a raid under way makes for (kept.ts `raidPlaceOf`): the map's mark once its bell has rung. */
  place?(): { x: number; z: number } | null;
  /** One plain line at the top (the count's passing line). */
  line(text: string): void;
}): RaidUi {
  let from: { x: number; z: number } | null = null;
  let id: number | null = null;
  const e = o.empire();
  const offs = [e.on('raid', (p) => api.sails(p)), e.on('raidEnded', (p) => api.over(lossOf(p)))];

  const api: RaidUi = {
    sails(p) {
      from = { x: p.from.x, z: p.from.z };
      id = p.id;
      // (Fighting 03b) Nothing in bare ink: the raid's lines are on the guide's paper note (src/life/lights/raid/kept.ts).
    },
    over(loss) {
      from = null;
      id = null;
      void loss;
    },
    from() {
      // The raid closed without a word (a page left mid-raid, closed by the rules): the mark goes quietly.
      if (id !== null && id >= 0 && o.empire().raiding !== id) from = null;
      return from && (o.place?.() ?? from);
    },
    debug: () => ({ from }),
    dispose() {
      for (const off of offs) off();
    },
  };
  return api;
}
