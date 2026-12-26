// The Empire's events, each with its sound (Look 06, part 5): who comes, what is found, what is won, what the fleets
// and forts do. Owner: Look.
//
//   the Empire's own events    `hearEvents`, once each
//   what the rules tell of     `toldNow`, read off their lists as the guns are (./sound.show.ts)
//
// Quiet on purpose: steady income, a shop's till filling, the mist going back, anything told by the music itself.

import { keyX, keyZ, type CellKey } from '@/core/grid';
import type { Empire } from '@/empire/lights-api';
import { contentOf } from '@/empire/lights/shared/content';
import conquest from '../fighting/conquest/conquest.rules';
import fleet from '../fighting/fleet/fleet.rules';
import greyNavy from '../fighting/foes/grey-navy/grey-navy.rules';
import ironFleet from '../fighting/foes/iron-fleet/iron-fleet.rules';
import redPair from '../fighting/foes/red-pair/red-pair.rules';
import ironCity from '../fighting/iron-city/iron-city.rules';
import towers from '../fighting/towers/towers.rules';
import townShips from '../fighting/town-ships/town-ships.rules';
import raise from '../sea/boatyard/salvager/raise.rules';
import belt from '../sea/shop/belt/belt.rules';
import type { Group, SoundId } from './bank';
import type { Asked, At } from './hooks';

export type Say = (id: SoundId, at: At | null, o?: Asked) => void;
/** Sounds one after another, all from one place. */
type Row = readonly (readonly [SoundId, Asked?])[];

const cellAt = (c: CellKey): At => ({ x: keyX(c) + 0.5, z: keyZ(c) + 0.5 });

/** The events' sounds. `pier`: where boats come in; `want`: a file that will be needed soon. */
export function hearEvents(e: Empire, say: Say, o: { pier(): At | null; want(g: Group): void }): (() => void)[] {
  const row = (r: Row, at: At | null): void => {
    for (const [id, how] of r) say(id, at, how);
  };
  return [
    // ── who comes and goes ──
    e.on('boat', () => row([['bell', { gain: 0.6 }], ['bell', { gain: 0.45, wait: 0.9 }]], o.pier())),
    e.on('settlers', () => row([['hit-wood', { gain: 0.2, rate: 0.7 }], ...(e.raiding === null ? [['cheer', { gain: 0.7, wait: 0.5 }] as const] : [])], o.pier())),
    e.on('met', () => row([['bell', { gain: 0.7 }], ['cheer', { gain: 0.6, wait: 0.7 }]], null)),
    e.on('trader', () => row([['bell', { gain: 0.8 }], ['rope', { wait: 1, gain: 1.2 }]], o.pier())),
    e.on('traderLeft', () => row([['rope', { gain: 1.2 }], ['sail', { wait: 0.4 }]], o.pier())),
    // ── what is found and won ──
    e.on('found', ({ x, z }) => row([['bell', { gain: 0.45, rate: 1.2 }]], { x, z })),
    e.on('discovered', ({ at }) => row([['raise', { gain: 1.1 }], ['page', { wait: 0.7 }], ['cheer', { gain: 0.5, wait: 0.9 }]], cellAt(at))),
    e.on('joined', () => say('cheer', null, { wait: 0.8, gain: 0.9 })),
    e.on('beaten', () => say('cheer', null, { wait: 1.4 })),
    e.on('chapter', () => say('cheer', null, { wait: 1.2, gain: 0.7 })),
    e.on('raidEnded', ({ repelled }) => void (repelled && say('cheer', null, { wait: 0.6 }))),
    e.on('launched', ({ at }) => row([['chain', { gain: 1.2 }], ['cheer', { wait: 2.6 }]], cellAt(at))),
    // ── blocks ── (Steady ones come in silence, as gold does.)
    e.on('blocks', ({ at, why }) => {
      const p = at === null ? null : cellAt(at);
      if (why === 'bought') row([['cart', { gain: 1.3 }], ['set', { wait: 0.5 }]], p);
      else if (why === 'salvage' || why === 'wreck') row([['set', { gain: 1.2 }], ['set', { wait: 0.22 }]], p);
      else if (why === 'ruin') row([['dig'], ['set', { wait: 0.4 }]], p);
    }),
    e.on('away', ({ gold }) => void (gold > 0 && row([['coin'], ['coin', { wait: 0.16, gain: 0.8 }], ['coin', { wait: 0.3, gain: 0.6 }]], null))),
    // ── war ──
    e.on('raid', () => o.want('war')),
    e.on('assault', ({ from }) => {
      o.want('war');
      say('war-horn', from, { gain: 0.8 });
    }),
    e.on('fleetSailed', () => row([['horn', { gain: 0.7 }], ['sail', { wait: 0.8, gain: 1.3 }], ['sail', { wait: 1.5, gain: 1.1 }]], null)),
  ];
}

const SAIL_HO: Row = [['bell', { gain: 0.8 }], ['bell', { gain: 0.8, wait: 0.45 }]];
const CALLED: Row = [['war-horn', { gain: 0.8 }]];
const CALLED_OFF: Row = [['war-horn-away', { gain: 0.7 }]];
const MENDED: Row = [['hammer'], ['hammer', { wait: 0.4 }], ['hammer', { wait: 0.85 }]];

/** A foe's own fleet (the red pair, the Iron Fleet, the grey navy). Their guns, hits and wrecks are heard already. */
export const FLEETS: Readonly<Record<string, Row>> = {
  'first-seen': SAIL_HO, called: CALLED, runs: CALLED_OFF, withdraws: CALLED_OFF, mended: MENDED, gunnery: [['war-drum']], canvas: [['sail', { gain: 1.6 }]], beaten: [['cheer', { wait: 1 }]],
};
const TOWERS: Readonly<Record<string, Row>> = { seen: [['alarm', { gain: 0.6 }]], taken: [['cheer', { wait: 0.8 }]], chest: [['lock', { gain: 1.3 }], ['coin', { wait: 0.7 }], ['coin', { wait: 0.9 }]] };
const CITY: Readonly<Record<string, Row>> = { seen: [['alarm']], called: CALLED, boom: [['chain', { gain: 1.8, rate: 0.7 }], ['splash-big', { wait: 1 }]], won: [['cheer', { wait: 1.5 }]] };
/** Her own belt of things (../sea/shop/belt). */
export const BELT: Readonly<Record<string, Row>> = {
  kite: [['sail', { gain: 1.3, rate: 1.3 }], ['rope', { wait: 0.2 }]], anchor: [['chain', { gain: 1.4 }], ['splash-big', { wait: 0.5, gain: 0.6 }]], smoke: [['swivel', { gain: 0.35, rate: 0.7 }]],
  rocket: [['ball-past', { gain: 1.6, rate: 0.7 }], ['swivel', { wait: 0.9, gain: 0.6, rate: 1.2 }]], dive: [['chain'], ['splash', { wait: 0.8 }]], mine: [['splash'], ['ready', { wait: 0.2 }]], 'raft-gone': [['rope']],
  ram: [['ship-break', { gain: 0.7 }], ['hit-wood', { gain: 1.3 }]], plunder: [['loot'], ['coin', { wait: 0.6 }], ['coin', { wait: 0.8 }]], bell: [['splash'], ['coin', { wait: 0.6 }], ['coin', { wait: 0.8 }]], saved: [['rope'], ['cheer', { wait: 0.6, gain: 0.5 }]],
};

/** What the rules have told since last asked: `fresh` gives each thing once, `blast` is a blast (once, whoever tells of it). */
export function toldNow(e: Empire, her: At | null, say: Say, fresh: <T extends object>(list: readonly T[], fn: (x: T) => void) => void, blast: (at: At) => void): void {
  const row = (r: Row | undefined, at: At | null): void => {
    for (const [id, how] of r ?? []) say(id, at, how);
  };
  // (Their places are not told: the bell is her own lookout's, the horn comes over the water.)
  for (const f of [redPair, ironFleet, greyNavy] as const) fresh<{ what: string }>(contentOf(e, f as typeof redPair)?.told ?? [], (o) => row(FLEETS[o.what], o.what === 'mended' ? her : null));
  fresh(contentOf(e, towers)?.news ?? [], (o) => row(TOWERS[o.what], null));
  fresh(contentOf(e, ironCity)?.told ?? [], (o) => row(CITY[o.what], null));
  fresh(contentOf(e, townShips)?.told ?? [], (o) => void (o.what === 'hit' && row([['bell', { gain: 1.2 }], ['bell', { wait: 0.4 }]], o)));
  fresh(contentOf(e, conquest)?.fresh ?? [], () => row([['cheer', { wait: 1.2 }]], null));
  fresh(contentOf(e, fleet)?.told ?? [], (o) => row(o.what === 'home' ? [['bell', { gain: 0.6 }]] : [['page']], null));
  fresh(contentOf(e, raise)?.told ?? [], (o) => row([['spout', { gain: 1.6, rate: 0.6 }], ['splash-big', { gain: 1.4, rate: 0.7 }], ['creak', { wait: 0.8, gain: 2 }], ['cheer', { wait: 1.8, gain: 0.8 }]], o));
  fresh(contentOf(e, belt)?.told ?? [], (o) => (o.what === 'blast' ? blast(o) : row(BELT[o.what], o)));
}
