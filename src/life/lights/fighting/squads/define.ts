// A squad (Fighting, order 09a): one folder `squads/<name>/` whose `<name>.rules.ts` default-exports
// `defineSquad({...})`, found by its file name (nobody edits a list). Fighting's rules (src/empire/lights/fighting/
// rules.ts, through ./squads.ts) price, train and keep them all by name. Pure: numbers and a name (a *.rules.ts that
// is not a content's: `collectRules` skips it).

/** What a squad does landed (the ground fight, ./ground.rules.ts, reads it). */
export interface SquadAshore {
  /** Men it lands with. */
  men: number;
  /** Over a timber wall in `over` seconds; the gate open from inside `opens` seconds after. */
  ladders?: { over: number; opens: number };
  /** It fells from `reach` columns off, and is not felled while another squad of hers stands between (nearer the foe). */
  shoots?: { reach: number };
}

export interface SquadDef {
  /** The folder's name: a-z, 0-9, -. Its lines are `<name>.<what>`. */
  name: string;
  /** Gold, people of its town, and seconds (of the clock) to train. */
  price: number;
  people: number;
  seconds: number;
  /**
   * At home (ready at its barracks, not aboard): the kind of piece it is to the defences' slot
   * (src/life/lights/fighting/defences/: the defence that `rides` this kind acts for it), or null: nothing.
   */
  home: string | null;
  ashore: SquadAshore;
  /** The kind trained when none is asked for (the Empire's `train(key)`, an old save's squads). One squad has it. */
  first?: boolean;
}

export interface SquadKind extends SquadDef {
  readonly $type: 'squad';
}

export function defineSquad(d: SquadDef): SquadKind {
  if (!/^[a-z][a-z0-9-]*$/.test(d.name)) throw new Error(`defineSquad: '${d.name}' is not a squad's name (a-z, 0-9, -)`);
  if (![d.price, d.people, d.seconds, d.ashore.men].every((v) => Number.isFinite(v) && v > 0)) throw new Error(`defineSquad('${d.name}'): its price, people, seconds and men must be above 0`);
  if (d.ashore.ladders && ![d.ashore.ladders.over, d.ashore.ladders.opens].every((v) => Number.isFinite(v) && v >= 0)) throw new Error(`defineSquad('${d.name}'): its ladders' seconds must be 0 or more`);
  if (d.ashore.shoots && !(Number.isFinite(d.ashore.shoots.reach) && d.ashore.shoots.reach > 0)) throw new Error(`defineSquad('${d.name}'): its reach must be above 0`);
  return Object.freeze({ ...d, $type: 'squad' as const });
}

export function isSquad(x: unknown): x is SquadKind {
  return typeof x === 'object' && x !== null && (x as { $type?: unknown }).$type === 'squad';
}

/** Every squad in a glob's modules, the first (`first: true`) first, then the cheapest (then by name); two of one name, or two firsts, are refused. */
export function collectSquads(modules: Record<string, unknown>): SquadKind[] {
  const out: SquadKind[] = [];
  for (const file of Object.keys(modules).sort()) for (const v of Object.values((modules[file] ?? {}) as Record<string, unknown>)) if (isSquad(v)) out.push(v);
  out.sort((a, b) => Number(!!b.first) - Number(!!a.first) || a.price - b.price || (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
  for (let i = 1; i < out.length; i++) if (out.slice(0, i).some((p) => p.name === out[i]!.name)) throw new Error(`two squads are '${out[i]!.name}'`);
  if (out.filter((q) => q.first).length > 1) throw new Error('two squads are first');
  return out;
}
