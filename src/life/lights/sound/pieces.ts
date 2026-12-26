// The Empire's music, piece by piece (Look 05). Owner: Look.
//
// All but home's three of the piano, which are the Free game's (tools/music.mjs), are the Empire's own, on its one tune
// (Look 06). A calm piece (tools/music/calm.py) is one file, played as it streams. The fights (tools/music/battle.py): `-a` its loop, `-b` what is laid over the same loop
// in danger, `-won` and `-lost` its two ends; and before any of them, one loop of `tension`.

export type Place = 'home' | 'sail' | 'deep' | 'night' | 'stars';
export type CalmId = 'home-1' | 'home-2' | 'little-city-piano' | 'little-city-piano-2' | 'little-city-piano-3' | 'home-night' | 'sail-1' | 'sail-2' | 'stars' | 'deep';
export type FightId = 'fight-1' | 'fight-2' | 'boss';
/** What plays as a loop on the beat: a fight, or what is before one. */
export type LoopedId = FightId | 'tension';
export type FightPart = 'a' | 'b' | 'won' | 'lost';

/** A key: its tonic (0 C … 11 B), and whether it is a minor one. */
export interface Key {
  tonic: number;
  minor: boolean;
}

export interface CalmPiece {
  file: string;
  key: Key;
  /** What it is, as the sound room names it (a name: the same in every language). */
  title: string;
}

export interface FightPiece {
  key: Key;
  bpm: number;
  bars: number;
  title: string;
}

/** Of a fight's loop, before its first beat (seconds); its ends begin as far into their own files. */
export const LEAD = 0.3;
/** Beats to a bar, in every fight. */
export const BAR = 4;

export const CALM: Readonly<Record<CalmId, CalmPiece>> = {
  'little-city-piano': { file: 'music/little-city-piano.mp3', key: { tonic: 0, minor: false }, title: 'Little City 1' },
  'little-city-piano-2': { file: 'music/little-city-piano-2.mp3', key: { tonic: 0, minor: false }, title: 'Little City 2' },
  'little-city-piano-3': { file: 'music/little-city-piano-3.mp3', key: { tonic: 0, minor: false }, title: 'Little City 3' },
  'home-1': { file: 'music/empire/home-1.mp3', key: { tonic: 0, minor: false }, title: 'Lamps Along the Shore' },
  'home-2': { file: 'music/empire/home-2.mp3', key: { tonic: 5, minor: false }, title: "The Masons' Waltz" },
  'home-night': { file: 'music/empire/home-night.mp3', key: { tonic: 9, minor: true }, title: 'Banked Fires' },
  'sail-1': { file: 'music/empire/sail-1.mp3', key: { tonic: 2, minor: false }, title: 'Fair Wind' },
  'sail-2': { file: 'music/empire/sail-2.mp3', key: { tonic: 7, minor: false }, title: 'Long Water' },
  stars: { file: 'music/empire/stars.mp3', key: { tonic: 3, minor: false }, title: 'By the Stars' },
  deep: { file: 'music/empire/deep.mp3', key: { tonic: 0, minor: true }, title: 'Under the Keel' },
};

export const FIGHTS: Readonly<Record<FightId, FightPiece>> = {
  'fight-1': { key: { tonic: 0, minor: true }, bpm: 132, bars: 24, title: 'Broadsides' },
  'fight-2': { key: { tonic: 2, minor: true }, bpm: 148, bars: 24, title: 'Boarders' },
  boss: { key: { tonic: 0, minor: true }, bpm: 100, bars: 20, title: 'What Stands in the Water' },
};
/** A gun is laid on her, and nobody has fired. */
export const TENSION: FightPiece = { key: { tonic: 0, minor: true }, bpm: 132, bars: 8, title: 'A Gun Is Laid' };
export const loopedOf = (id: LoopedId): FightPiece => (id === 'tension' ? TENSION : FIGHTS[id]);

/** What plays where; the first of a place is the first heard there. */
export const PLACES: Readonly<Record<Place, readonly CalmId[]>> = {
  home: ['home-1', 'home-2', 'little-city-piano', 'little-city-piano-2', 'little-city-piano-3'],
  sail: ['sail-1', 'sail-2'],
  deep: ['deep'],
  night: ['home-night'],
  stars: ['stars'],
};

/** A loop's length, seconds. */
export const loopOf = (id: LoopedId): number => (loopedOf(id).bars * BAR * 60) / loopedOf(id).bpm;
/** A bar's length, seconds. */
export const barOf = (id: LoopedId): number => (BAR * 60) / loopedOf(id).bpm;
export function fightFile(id: LoopedId, part: FightPart): string {
  if (id === 'tension') return 'music/empire/tension.mp3';
  // (Lost to a great foe or a lesser one: one music.)
  return `music/empire/${id === 'boss' && part === 'lost' ? 'fight-1' : id}-${part}.mp3`;
}
