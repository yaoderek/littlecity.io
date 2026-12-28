// What the Angler is heard to do (Fighting 50): first nothing at all; then a groan from under everything, the snap, and the bank's
// great blows, all low, for there is nothing in the sea as large.
import type { LifeStage } from '@/life/api';
import { bossAt, hushAt, soundAt } from '../../sound/hooks';
import { HOLD, type Hold } from './angler.hold';
import type { AnglerNow, AnglerTold } from './angler.rules';

/** What is heard as it comes, by how it is held: the same in the film as in play, each once. */
const COMES: readonly (readonly [string, number, string, number, number])[] = [
  ['out', HOLD.gutters, 'shut', 0.6, 1.4],
  // (Not a sound more till the rock stirs.)
  ['loom', 0.3, 'creak', 0.45, 1.4],
  ['loom', 1.6, 'kraken-call', 0.42, 1.2],
  ['loom', 4.4, 'splash-big', 0.5, 1.7],
  ['loom', 4.8, 'whale', 0.38, 1.7],
  ['loom', 7.2, 'splash-big', 0.55, 1.1],
  ['roar', 0.3, 'kraken-up', 0.5, 2.2],
  ['roar', 0.45, 'thunder', 0.55, 1.5],
  ['roar', 0.6, 'whale', 0.55, 2],
  ['rage', 0.1, 'whale', 0.4, 1.8],
  ['rear', 0.4, 'whale', 0.45, 1.2],
];
export function heldSounds(stage: LifeStage, k: Readonly<Hold>, was: { phase: string; pt: number }): void {
  const from = was.phase === k.phase && was.pt <= k.pt ? was.pt : -1;
  for (const [phase, at, name, rate, gain] of COMES) if (phase === k.phase && at > from && at <= k.pt) soundAt(stage, name as Parameters<typeof soundAt>[1], { x: k.x, z: k.z }, { rate, gain });
  [was.phase, was.pt] = [k.phase, k.pt];
}

export function toldSounds(stage: LifeStage, tl: Readonly<AnglerTold>): void {
  const at = { x: tl.x, z: tl.z };
  switch (tl.what) {
    case 'roar':
      break;
    case 'sign':
      soundAt(stage, 'kraken-warn', at, { rate: tl.attack === 'charge' ? 0.8 : 0.62, gain: 1.2 });
      break;
    case 'snap':
      soundAt(stage, 'snap', at, { rate: 0.55, gain: 2 });
      soundAt(stage, 'serpent-strike', at, { rate: 0.55, gain: 1.4 });
      soundAt(stage, 'splash-big', at, { rate: 0.7, gain: 1.5 });
      break;
    case 'bite':
      soundAt(stage, 'her-hit', at, { gain: 1.2 });
      break;
    case 'spat':
      soundAt(stage, 'spout', at, { rate: 0.5, gain: 1.8 });
      soundAt(stage, 'splash-big', at, { rate: 0.9, gain: 1.2 });
      break;
    case 'dark':
      soundAt(stage, 'kraken-call', at, { rate: 0.42, gain: 1.1 });
      break;
    case 'found':
      soundAt(stage, 'kraken-blow', at, { rate: 0.7, gain: 1.4 });
      break;
    case 'suck':
      soundAt(stage, 'whale', at, { rate: 0.42, gain: 2 });
      soundAt(stage, 'thunder', at, { rate: 0.5, gain: 0.8 });
      break;
    case 'gag':
      soundAt(stage, 'blast', at, { rate: 0.6, gain: 1.2 });
      soundAt(stage, 'spout', at, { rate: 0.45, gain: 1.8, wait: 0.5 });
      break;
    case 'charge':
      soundAt(stage, 'kraken-blow', at, { rate: 0.6, gain: 1.6 });
      break;
    case 'half':
      soundAt(stage, 'kraken-up', at, { rate: 0.55, gain: 1.8 });
      soundAt(stage, 'splash-big', at, { rate: 0.6, gain: 1.6, wait: 0.6 });
      break;
    case 'sink':
      soundAt(stage, 'serpent-dive', at, { rate: 0.65 });
      break;
    case 'won':
      soundAt(stage, 'kraken-call', at, { rate: 0.45, gain: 1.6 });
      soundAt(stage, 'crumble', at, { rate: 0.8, gain: 0.9, wait: 1 });
      soundAt(stage, 'serpent-dive', at, { rate: 0.55, gain: 1.4, wait: 2 });
      break;
    default:
      break;
  }
}

/** Silence from the moment its lamp goes out till the first bite; then the boss's music. Gives what the next call is told. */
export function music(stage: LifeStage, k: Readonly<AnglerNow> | null, turning: boolean, last: number): number {
  const quiet = turning || (!!k && (k.phase === 'out' || k.phase === 'loom')), now = quiet ? -2 : k && !k.ending ? k.taken : -1;
  if (now === last) return now;
  hushAt(stage, 'angler', quiet);
  if (k && now >= 0) bossAt(stage, 'angler', { nearly: k.taken / k.of });
  else if (last >= 0) bossAt(stage, 'angler', null, k?.ending === 'won');
  return now;
}
