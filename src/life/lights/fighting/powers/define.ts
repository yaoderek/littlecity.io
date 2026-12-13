// A power (Fighting, order 08a): one folder `powers/<name>/` whose `<name>.rules.ts` default-exports
// `definePower({...})`, found by its file name (nobody edits a list). Fighting's rules (src/empire/lights/fighting/
// rules.ts) price, sell and spend them all by name: each one bought makes the next of it 15% dearer. Pure: numbers
// and a name (a *.rules.ts that is not a content's: `collectRules` skips it).

/** Where it may be put down: a circle of `r` columns, or a line of at most `most` columns `width` either side. */
export type PowerMark = { kind: 'circle'; r: number; on: 'water' | 'any' } | { kind: 'line'; most: number; width: number; on: 'water' };

/** What it does to a vessel inside its mark. */
export interface PowerEffect {
  /** Hits a vessel takes (0: none). */
  hits: number;
  /** Columns a vessel is carried along its line (never onto land). */
  carry: number;
  /** No gun laid at a vessel inside draws tighter than wide. */
  wide: boolean;
  /** Seconds later a longship inside beaches (0: on time). */
  late: number;
}

export interface PowerDef {
  /** The folder's name: a-z, 0-9, -. Its lines are `<name>.<what>`. */
  name: string;
  /** Gold for the first; each one bought makes the next 15% dearer. */
  price: number;
  mark: PowerMark;
  /** Seconds its mark lasts on the water (0: at once and gone). */
  lasts: number;
  /** On a foe's vessel (raiders' longships, sloops, hulks). */
  foe: PowerEffect;
  /** On her own (her boat, her ships); `ruins`: where its line ends on her shore, her Docks and Stalls within so many columns are ruins (0: none). */
  own: PowerEffect & { ruins: number };
  /** Claimed stone (`ctx.claimStone`) within so many columns of where it falls is broken (0: it breaks none). */
  breaks: number;
  /** Its blast and fire are the raid's as before (src/life/lights/raid/): today's three. */
  raid?: boolean;
}

export interface PowerKind extends PowerDef {
  readonly $type: 'power';
}

/** Nothing done to a vessel. */
export const UNTOUCHED: PowerEffect = Object.freeze({ hits: 0, carry: 0, wide: false, late: 0 });

export function definePower(d: PowerDef): PowerKind {
  if (!/^[a-z][a-z0-9-]*$/.test(d.name)) throw new Error(`definePower: '${d.name}' is not a power's name (a-z, 0-9, -)`);
  const size = d.mark.kind === 'circle' ? d.mark.r : d.mark.most;
  if (![d.price, size].every((v) => Number.isFinite(v) && v > 0)) throw new Error(`definePower('${d.name}'): its price and mark must be above 0`);
  if (![d.lasts, d.breaks, d.foe.hits, d.foe.carry, d.foe.late, d.own.hits, d.own.carry, d.own.late, d.own.ruins].every((v) => Number.isFinite(v) && v >= 0)) {
    throw new Error(`definePower('${d.name}'): its numbers must be 0 or more`);
  }
  return Object.freeze({ ...d, $type: 'power' as const });
}

export function isPower(x: unknown): x is PowerKind {
  return typeof x === 'object' && x !== null && (x as { $type?: unknown }).$type === 'power';
}

/** Every power in a glob's modules, the cheapest first (then by name); two of one name are refused. */
export function collectPowers(modules: Record<string, unknown>): PowerKind[] {
  const out: PowerKind[] = [];
  for (const file of Object.keys(modules).sort()) for (const v of Object.values((modules[file] ?? {}) as Record<string, unknown>)) if (isPower(v)) out.push(v);
  out.sort((a, b) => a.price - b.price || (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
  for (let i = 1; i < out.length; i++) if (out.slice(0, i).some((p) => p.name === out[i]!.name)) throw new Error(`two powers are '${out[i]!.name}'`);
  return out;
}
