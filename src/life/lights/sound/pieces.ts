// The Empire's music, piece by piece (Look 05). Owner: Look.
//
// The calm pieces are made by tools/empire-music.mjs from tools/music/empire (every score's source is noted there); the
// three of home are the Free game's own (tools/music.mjs). A calm piece is one file, played as it streams.
// The fights are the Empire's own (Look 06, tools/music/battle.py): `-a` its loop, `-b` what is laid over the same loop
// in danger, `-won` and `-lost` its two ends; and before any of them, one loop of `tension`.

export type Place = 'home' | 'sail' | 'deep' | 'night';
export type CalmId = 'little-city-piano' | 'little-city-piano-2' | 'little-city-piano-3' | 'sail-1' | 'sail-2' | 'deep' | 'night';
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
  'sail-1': { file: 'music/empire/sail-1.mp3', key: { tonic: 6, minor: true }, title: 'Mendelssohn, Gondola Song op. 30 no. 6' },
  'sail-2': { file: 'music/empire/sail-2.mp3', key: { tonic: 4, minor: false }, title: 'Debussy, Arabesque no. 1' },
  deep: { file: 'music/empire/deep.mp3', key: { tonic: 2, minor: true }, title: 'Under the Keel' },
  night: { file: 'music/empire/night.mp3', key: { tonic: 5, minor: false }, title: 'Schumann, Träumerei' },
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
  home: ['little-city-piano', 'little-city-piano-2', 'little-city-piano-3'],
  sail: ['sail-1', 'sail-2'],
  deep: ['deep'],
  night: ['night'],
};

/** A loop's length, seconds. */
export const loopOf = (id: LoopedId): number => (loopedOf(id).bars * BAR * 60) / loopedOf(id).bpm;
/** A bar's length, seconds. */
export const barOf = (id: LoopedId): number => (BAR * 60) / loopedOf(id).bpm;
export const fightFile = (id: LoopedId, part: FightPart): string => (id === 'tension' ? 'music/empire/tension.mp3' : `music/empire/${id}-${part}.mp3`);
