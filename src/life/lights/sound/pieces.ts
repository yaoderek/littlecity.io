// The Empire's music, piece by piece (Look 05). Owner: Look.
//
// The files are made by tools/empire-music.mjs from tools/music/empire (every score's source is noted there); the three
// of home are the Free game's own (tools/music.mjs). A calm piece is one file, played as it streams. A fight is three:
// `-a` its loop, `-b` the second layer of the same loop, `-end` its close.

export type Place = 'home' | 'sail' | 'deep' | 'night';
export type CalmId = 'little-city-piano' | 'little-city-piano-2' | 'little-city-piano-3' | 'sail-1' | 'sail-2' | 'deep' | 'night';
export type FightId = 'fight-1' | 'fight-2' | 'boss';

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

/** Of a fight's loop, before its first beat (seconds); its close begins as far into its own file. */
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
  'fight-1': { key: { tonic: 0, minor: true }, bpm: 116, bars: 27, title: 'Bach, Prelude in C minor BWV 847' },
  'fight-2': { key: { tonic: 5, minor: true }, bpm: 172, bars: 48, title: 'Beethoven, Sonata op. 2 no. 1, finale' },
  boss: { key: { tonic: 7, minor: true }, bpm: 146, bars: 32, title: 'Schubert, Erlkönig' },
};

/** What plays where; the first of a place is the first heard there. */
export const PLACES: Readonly<Record<Place, readonly CalmId[]>> = {
  home: ['little-city-piano', 'little-city-piano-2', 'little-city-piano-3'],
  sail: ['sail-1', 'sail-2'],
  deep: ['deep'],
  night: ['night'],
};

/** A loop's length, seconds. */
export const loopOf = (id: FightId): number => (FIGHTS[id].bars * BAR * 60) / FIGHTS[id].bpm;
/** A bar's length, seconds. */
export const barOf = (id: FightId): number => (BAR * 60) / FIGHTS[id].bpm;
export const fightFile = (id: FightId, part: 'a' | 'b' | 'end'): string => `music/empire/${id}-${part}.mp3`;
