// Every film, found by its file's name (./film.ts). Owner: Slice.
import { collectFilms, type Film } from './film';

export const FILM_LIST: readonly Film[] = collectFilms({
  ...import.meta.glob('./*/*.film.ts', { eager: true }),
  ...import.meta.glob('../towns/ports/*/*.film.ts', { eager: true }),
});
