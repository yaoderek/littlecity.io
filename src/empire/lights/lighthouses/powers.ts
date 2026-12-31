// What each light gives (docs/studio/areas/lighthouses.md, "The powers"). Owner: Lighthouses. Pure.
//
// One table: a light's id, its power and that power's one number. Lit, she has it for good: whoever a power is for
// asks `powerOf(state, 'wind')` (the number, or null while its light is dark), the interface `empire.lightPower('wind')`.
// Nothing is saved: a power is hers because its light is lit. To deepen a power (Fighting 25), read it where it acts;
// to add one, a line here, its picture (src/life/lights/lighthouses/powers.art.ts) and its words
// (src/life/lights/lighthouses/powers.lines.ts).

export type PowerId =
  | 'chart' | 'travel' | 'watch'
  | 'mend' | 'calm' | 'sight' | 'wind' | 'range' | 'walls' | 'shot' | 'guard' | 'scout' | 'iron'
  | 'dawn';

export interface LightPower {
  power: PowerId;
  /** Its one number (see each line). */
  n: number;
}

export const POWERS: Readonly<Record<string, LightPower>> = {
  // ── the near sea ──
  /** Firstlight: the chart fills in as she sails; she explores so many times as wide a lane. */
  beacon: { power: 'chart', n: 1.6 },
  /** The Fallen Tower: she travels at once between lit lights, by a click on the map. */
  'beacon-3': { power: 'travel', n: 1 },
  /** Wreckers' Rock: enemies within so many columns show on the chart, seen or not. */
  'beacon-4': { power: 'watch', n: 150 },
  // ── the wonders ──
  /** The World Tree: her ships mend a hit every so many seconds at sea, out of a fight. */
  'wonder-world-tree': { power: 'mend', n: 12 },
  /** The Upside-Down City: rough water, storms' swell and whirlpools bite with so much of their strength. */
  'wonder-upside-down': { power: 'calm', n: 0.35 },
  /** The Drowned Cathedral: she sees so many times as far: the lane she explores, her helm's chart, the far shapes. */
  'wonder-cathedral': { power: 'sight', n: 1.7 },
  /** The Sky Village: a following wind; her ships' pace. */
  'wonder-sky-village': { power: 'wind', n: 1.2 },
  /** The Babel Spire: her guns reach so many columns further. */
  'wonder-babel': { power: 'range', n: 5 },
  /** The Sea Wall: her towns' cannons fire this share of the time between shots. */
  'wonder-sea-wall': { power: 'walls', n: 0.6 },
  /** The Star Fortress: each hit of her guns counts so many. */
  'wonder-star-fortress': { power: 'shot', n: 1.5 },
  /** The Colossus: it guards her home; raids come so many times as seldom. */
  'wonder-colossus': { power: 'guard', n: 2 },
  /** The Floating Isles: a glider scouts ahead; far shapes show from so many times as far. */
  'wonder-floating-isles': { power: 'scout', n: 1.8 },
  /** The Iron City: iron plates; her hulls take so many times the hits. */
  'wonder-iron-city': { power: 'iron', n: 1.35 },
  // ── the Great Lighthouse ──
  great: { power: 'dawn', n: 1 },
};

const lightOf = new Map<PowerId, string>(Object.entries(POWERS).map(([id, p]) => [p.power, id]));

/** What lighting this light gives, or null (a light that gives none: the mole, an old one). */
export const powerOfLight = (id: string): LightPower | null => POWERS[id] ?? null;

/** Which light gives this power. */
export const lightOfPower = (p: PowerId): string => lightOf.get(p)!;

/** Has she this power (its light is lit)? Its number, or null. */
export function powerOf(s: { readonly relit: readonly { readonly id: string }[] }, p: PowerId): number | null {
  const id = lightOf.get(p)!;
  for (const r of s.relit) if (r.id === id) return POWERS[id]!.n;
  return null;
}
