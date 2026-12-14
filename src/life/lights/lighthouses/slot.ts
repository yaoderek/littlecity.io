// The slot's screen half (Lighthouses 05): a lighthouse's own way of being seen.
//
// A number of the chain that nobody speaks for is drawn the plain way: the finds' tower (dead dark, lit warm),
// and while its price is being paid ./plain.show.ts's lanterns, thin smoke and the things carried up standing
// at its foot. A lighthouse's `<name>.show.ts` may speak for its number instead:
//
//   const off = drawLighthouse({ n: 4, tower: true, show(seen, stage) { … } });   // in its system's `create`
//   off();                                                                        // in its `dispose`
//
// From then on the plain drawing steps aside for that number and no other: ./plain.show.ts draws nothing of the
// price at its foot, and (with `tower: true`) the finds' own tower is not drawn there. Its `show` is told what
// to draw each time anything of it changes: its state, what has been set down, what is still owed (and once
// when it first comes in sight; `null` when it is out of sight or the game is put away). Two drawings for one
// number is a mistake and throws, as two claims on a number do in the rules.
import type { LifeStage } from '@/life/api';
import type { Paid } from './price';

/** A lighthouse as its drawing is told it. */
export interface LighthouseSeen {
  n: number;
  id: string;
  /** dead: nothing set down yet. contested: its price is being paid. lit. */
  state: 'dead' | 'contested' | 'lit';
  /** What has been carried up and set down so far. */
  given: Paid;
  /** What it still wants carried out (nothing left: only its gold stands between it and its light). */
  owed: Paid;
  /** Its tower's foot, and the yaw from there toward its landing (the side she lies off, where things are set down). */
  foot: { x: number; y: number; z: number };
  front: number;
}

export interface LighthouseDrawing {
  /** The number of the chain it draws. */
  n: number;
  /** It draws its own tower: the finds' plain tower is not drawn for this number. */
  tower?: boolean;
  /**
   * (Lighthouses 06) With `tower`: its own lamp's height over its foot. `bowl`: where the finds' fire burns;
   * `top`: the top of its lamp, where their smoke rises from and their pennant flies, and over which the gift's
   * pill stands clear. Without it the plain tower's are taken.
   */
  lamp?: { bowl: number; top: number };
  /** Draw it so (called when it first comes in sight and each time its state, what is given or what is owed changes); null: take it away. */
  show(seen: LighthouseSeen | null, stage: LifeStage): void;
}

const drawings = new Map<number, LighthouseDrawing>();

/** Speak for a number's drawing. Returned: gives it back (the plain drawing takes it up again). */
export function drawLighthouse(d: LighthouseDrawing): () => void {
  if (drawings.has(d.n)) throw new Error(`drawLighthouse: number ${d.n} is already drawn by another show`);
  drawings.set(d.n, d);
  return () => {
    if (drawings.get(d.n) === d) drawings.delete(d.n);
  };
}

/** The drawing that speaks for this number, or null (it is drawn the plain way). */
export function drawingOf(n: number): LighthouseDrawing | null {
  return drawings.get(n) ?? null;
}

/**
 * One lighthouse told to whoever draws it, when anything of it has changed since it was last told (`told`: what
 * each number was last told as). Its own drawing when one speaks for its number, and the plain one is taken away
 * there (`plain(null)`); else the plain one, for that number and no other. Returned: whether anything was told.
 */
export function tell(told: Map<number, string>, n: number, seen: LighthouseSeen | null, stage: LifeStage, plain: (seen: LighthouseSeen | null) => void): boolean {
  const claim = drawingOf(n);
  const key = `${claim ? 'own' : 'plain'}|${seen ? `${seen.state}|${JSON.stringify(seen.given)}|${JSON.stringify(seen.owed)}|${seen.front.toFixed(2)}` : 'unseen'}`;
  if (told.get(n) === key) return false;
  told.set(n, key);
  if (claim) {
    plain(null);
    claim.show(seen, stage);
  } else plain(seen);
  return true;
}

/** The lamp's height its own drawing says for this number (with `tower`), else null: the plain tower's. */
export function lampOf(n: number): { bowl: number; top: number } | null {
  const d = drawings.get(n);
  return d?.tower === true && d.lamp ? d.lamp : null;
}

/** Does this number's own drawing draw its tower (the finds' plain one steps aside)? */
export function ownTower(n: number): boolean {
  return drawings.get(n)?.tower === true;
}
