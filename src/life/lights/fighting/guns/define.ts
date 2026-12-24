// A ship's weapon (Fighting, order 08a): one folder `guns/<name>/` whose `<name>.rules.ts` default-exports
// `defineGun({...})`, found by its file name (nobody edits a list). The gun's rules (src/life/lights/sea/acts/
// gun.rules.ts) find them all and fire, at the foe that wears the ring, the fitted gun that bears, the longest reach
// first. Under her hand (order 10a) a weapon fires at a point, not a foe: its `circle` is what the ball hits there, all
// round her (no bearing); `bears` is read only by guns nobody aims. Pure: numbers and a name, nothing else (a *.rules.ts that is not a content's: `collectRules` skips it).

/** The crafts a weapon may be fitted to (the dinghy, a skiff and the Boatyard's unarmed boats carry none). */
export type GunCraft = 'first' | 'cog' | 'galleon' | 'pathfinder' | 'frigate' | 'ironclad' | 'bellship' | 'greenship' | 'explorer' | 'steamer';

/** Where it bears: off her sides (more than `arc` degrees off her bow and stern), within `arc` of her bow, or all round. */
export type GunBearing = { kind: 'sides'; arc: number } | { kind: 'bow'; arc: number } | { kind: 'round' };

export interface GunDef {
  /** The folder's name: a-z, 0-9, -. Its lines are `<name>.<what>`. */
  name: string;
  /** Gold, paid once at her own pier. */
  price: number;
  /** The crafts it may be fitted to. */
  fits: readonly GunCraft[];
  /** Columns from her bow, middle or stern within which it reaches a foe. */
  reach: number;
  bears: GunBearing;
  /** Seconds of bearing to lay it (the ring from wide to tight). */
  lay: number;
  /** Seconds to load it again. */
  reload: number;
  /**
   * Under her hand (order 10a, the gun's `aim` and `fireAt`): the radius (columns) of the circle on the water where
   * she points; whatever hull touches it when the ball lands is hit.
   */
  circle: number;
  /**
   * Seconds to load it again after her hand fires it (order 10a, `fireAt`); left out: `reload`. Her hand's ball
   * lands where she points, so it loads slower than a gun nobody aims (whose ring the fleet and the Cannon share).
   */
  handReload?: number;
  /** What a hit does: the share of a hit it counts on a hull (two of a half make one), and whether it cuts grapnels at once. */
  hit: { hull: number; cuts: boolean };
  /** Built into a shipyard ship of her kind (the long gun: a cog's one, a galleon's six a side); else fitted. */
  built?: boolean;
}

export interface GunKind extends GunDef {
  readonly $type: 'gun';
}

export function defineGun(d: GunDef): GunKind {
  if (!/^[a-z][a-z0-9-]*$/.test(d.name)) throw new Error(`defineGun: '${d.name}' is not a weapon's name (a-z, 0-9, -)`);
  if (![d.price, d.reach, d.lay, d.reload, d.circle, d.handReload ?? d.reload].every((v) => Number.isFinite(v) && v > 0)) throw new Error(`defineGun('${d.name}'): its numbers must be above 0`);
  return Object.freeze({ ...d, fits: Object.freeze([...d.fits]), $type: 'gun' as const });
}

export function isGun(x: unknown): x is GunKind {
  return typeof x === 'object' && x !== null && (x as { $type?: unknown }).$type === 'gun';
}

/** Every weapon in a glob's modules, the longest reach first (then by name); two of one name are refused. */
export function collectGuns(modules: Record<string, unknown>): GunKind[] {
  const out: GunKind[] = [];
  for (const file of Object.keys(modules).sort()) for (const v of Object.values((modules[file] ?? {}) as Record<string, unknown>)) if (isGun(v)) out.push(v);
  out.sort((a, b) => b.reach - a.reach || (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
  for (let i = 1; i < out.length; i++) if (out.slice(0, i).some((g) => g.name === out[i]!.name)) throw new Error(`two weapons are '${out[i]!.name}'`);
  return out;
}

/** Guns of a craft, the long gun counted: the first boat the long gun and one other, a cog the same, a galleon all three. */
export const CARRIES: Readonly<Record<GunCraft, number>> = { first: 2, cog: 2, galleon: 3, pathfinder: 2, frigate: 3, ironclad: 3, bellship: 2, greenship: 2, explorer: 2, steamer: 2 };

/** Degrees the point (dx, dz) lies off a bow pointing (fx, fz): 0 dead ahead, 180 dead astern. */
export function offBowDeg(fx: number, fz: number, dx: number, dz: number): number {
  const d = Math.hypot(dx, dz) || 1;
  const cos = Math.max(-1, Math.min(1, (fx * dx + fz * dz) / d));
  return (Math.acos(cos) * 180) / Math.PI;
}

/** Whether a weapon bears on a foe `deg` off her bow. */
export function bearsAt(b: GunBearing, deg: number): boolean {
  if (b.kind === 'round') return true;
  if (b.kind === 'bow') return deg <= b.arc;
  return deg > b.arc && deg < 180 - b.arc;
}
