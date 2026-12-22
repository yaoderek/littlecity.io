// (Look 04) The gentle aim help of a phone's Fire button. Owner: Look. Pure.
//
// With no crosshair on a phone, holding Fire lays the circle on the nearest foe in reach, a little ahead of her as she
// sails (where she will be when the ball lands), and it rides with her while it is held; the thumb's own movement
// carries it off her (./controls.ts). A foe that turns while the ball flies is missed: the help is the lead a hand
// would give, no more.

/** A foe as the help reads it: where it is (columns), and from how far it may be fired at. */
export interface HelpFoe {
  id: string;
  x: number;
  z: number;
  reach: number;
}

export const HELP = {
  /** Columns past her reach a foe already aimed at is kept (it slips in and out as both sail). */
  slack: 1.5,
  /** Seconds a foe's way takes to be read (its speed is an average over about this long, so a turn is told late). */
  read: 0.45,
  /** Columns a second past which a jump is no sailing (a foe put elsewhere by a scene): its way starts again. */
  leap: 14,
} as const;

const far = (her: { x: number; z: number }, f: { x: number; z: number }): number => Math.hypot(f.x - her.x, f.z - her.z);

/**
 * The foe the help aims at: the one the player tapped (`asked`) while it is in reach, else the one it was on (`was`)
 * while a button is held, else the nearest in reach; null: none in reach.
 */
export function helpFoe(foes: readonly HelpFoe[], her: { x: number; z: number }, asked: string | null, was: string | null): string | null {
  const near = (f: HelpFoe, more = 0): boolean => far(her, f) <= f.reach + more;
  for (const id of [asked, was]) {
    const f = id === null ? undefined : foes.find((q) => q.id === id);
    if (f && near(f, HELP.slack)) return f.id;
  }
  let best: HelpFoe | null = null;
  for (const f of foes) if (near(f) && (!best || far(her, f) < far(her, best) || (far(her, f) === far(her, best) && f.id < best.id))) best = f;
  return best?.id ?? null;
}

export interface Lead {
  /** Once a frame: every foe where it is now. */
  step(dt: number, foes: readonly { id: string; x: number; z: number }[]): void;
  /** Where a foe will be in this many seconds if it sails on as it does (its place now if it is not known). */
  at(foe: { id: string; x: number; z: number }, seconds: number): { x: number; z: number };
}

export function createLead(): Lead {
  const ways = new Map<string, { x: number; z: number; vx: number; vz: number }>();
  return {
    step(dt, foes) {
      if (dt <= 0) return;
      const here = new Set(foes.map((f) => f.id));
      for (const id of [...ways.keys()]) if (!here.has(id)) ways.delete(id);
      const k = Math.min(1, dt / HELP.read);
      for (const f of foes) {
        const w = ways.get(f.id);
        const vx = w ? (f.x - w.x) / dt : 0, vz = w ? (f.z - w.z) / dt : 0;
        if (!w || Math.hypot(vx, vz) > HELP.leap) ways.set(f.id, { x: f.x, z: f.z, vx: 0, vz: 0 });
        else Object.assign(w, { x: f.x, z: f.z, vx: w.vx + (vx - w.vx) * k, vz: w.vz + (vz - w.vz) * k });
      }
    },
    at(foe, seconds) {
      const w = ways.get(foe.id);
      return w ? { x: foe.x + w.vx * seconds, z: foe.z + w.vz * seconds } : { x: foe.x, z: foe.z };
    },
  };
}

/** Words in a line as a reader counts them (a language written without spaces: by its own words), numbers left out. */
export function wordsIn(text: string): number {
  const Seg = (Intl as { Segmenter?: new (l: string | undefined, o: { granularity: 'word' }) => { segment(s: string): Iterable<{ segment: string; isWordLike?: boolean }> } }).Segmenter;
  const words = Seg ? [...new Seg(undefined, { granularity: 'word' }).segment(text)].filter((s) => s.isWordLike).map((s) => s.segment) : text.split(/\s+/);
  return words.filter((w) => /\p{L}/u.test(w)).length;
}
