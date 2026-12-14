// The playtest mode's address switches (Platform 10), kept apart from the panel (src/ui/lights/debug.ts) so the
// shell can read them without loading the panel's chunk. Owner: Platform.

/** The storm film skipped (`opening=0`, read by src/life/lights/opening/film.ts when it plays) or played (`opening=1`). */
export function stormSearch(search: string, skip: boolean): string {
  const p = new URLSearchParams(search);
  p.set('opening', skip ? '0' : '1');
  return `?${p.toString()}`;
}
export function stormSkipped(search: string): boolean {
  return new URLSearchParams(search).get('opening') === '0';
}
