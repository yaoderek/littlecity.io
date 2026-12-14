// The towns' three slots (Neighbours 02), found by file name under src/life/lights/towns/: a town's want
// (`wants/<name>/`), a trader's cargo (`cargo/<name>/`) and a kind of town (`kinds/<name>/`). Owner: Neighbours.
//
// Each folder's `<name>.rules.ts` `export default`s `defineWant`, `defineCargo` or `defineKind`: content rules
// (../shared/content.ts) that tell the neighbours' rules of the entry when installed, as a raider's folder does
// (../fighting/raids.ts). Nothing here names an entry. With none installed (an empire made without its content,
// as most tests make one), the rules are as they were before: her want is none, her trader brings today's two
// deals (towns.ts `drawDeals`), and a hail says nothing.
//
// What an entry says lives in its own `<name>.lines.ts`; the entry names its lines by key.

import type { Character } from '@/world/big/towns';
import type { Deal, Good, Stance } from '../../lights-api';
import type { Ctx } from '../shared/context';
import { defineRules, type ContentRules } from '../shared/content';
import type { Seller } from './towns';

export type { Character };
/** The town-maker's characters (src/world/big/towns.ts `Character`): a kind of town covers some of them. */
export const CHARACTERS: readonly Character[] = ['harbour', 'marble', 'castle', 'market', 'river', 'farming', 'hill', 'gardens'];

// ── a town's want ───────────────────────────────────────────────────────

export interface WantDef {
  /** Its folder's name. */
  name: string;
  /** The good she wants carried to her. */
  good: Good;
  /** Loads carried to her pier to meet it (the boat's hold takes one at a time). */
  loads: number;
  /** Standing when it is met (STANDING.want, 8, unless it says). */
  standing: number;
  /** Its lines (keys of its own `<name>.lines.ts`): her asking, said in her hail; her thanks, when it is met. */
  lines: { asks: string; thanks: string };
  /** What she sets on her pier once it is met, for good (drawn by the towns' show, order 04). */
  sets: string;
}

// ── a trader's cargo ────────────────────────────────────────────────────

/** What a cargo's price rule is told: her town's seed, the call's number, what she wants, the player's sellers and block price. */
export interface CargoKit {
  seed: number;
  call: number;
  wants: Good;
  sellers: readonly Seller[];
  blockPrice(n: number): number;
}

export interface CargoDef {
  /** Its folder's name. */
  name: string;
  /** She brings it to sell (the deal's first row), or takes it away (after). */
  way: 'brings' | 'takes';
  /** Which good: blocks, or a load of a good the player makes (what she wants first). */
  good: 'blocks' | 'a-load';
  /** Its price rule: the deal of this call (null: none this call). */
  deal(kit: CargoKit): Deal | null;
  /** Its crate's look (drawn by order 04): the crate's wood (a colour of the palette's wood ramp, RAMPS.wood) and what is stencilled on it. */
  crate: { wood: string; mark: 'block' | 'good' };
}

// ── a kind of town ──────────────────────────────────────────────────────

/** Who comes from her, by her stance: her trader (seldom, or on her calls), her crew, her boats fishing off the player's shore, her people ashore. */
export interface PierLife {
  trader: 'seldom' | 'calls';
  crew: boolean;
  fishers: boolean;
  ashore: boolean;
}

export interface KindDef {
  /** Its folder's name. */
  name: string;
  /** The town-maker's characters it covers (two kinds covering one character is a mistake and throws). */
  covers: readonly Character[];
  /** What she makes, by character (the town-maker's MAKES: one of these is drawn for each town). */
  makes: Partial<Record<Character, readonly Good[]>>;
  /** Her wants in order (want folders' names): the first she has is the one of her own good, if listed, else the first. */
  wants: readonly string[];
  /** Her hail's lines (keys of its own `<name>.lines.ts`): a greeting by stance, her make ({good}), her terms ({gold}), a warning of red sails. */
  lines: { greet: Record<Stance, string>; makes: string; terms: string; redSails: string };
  /** Her pier life by stance. */
  pier: Record<Stance, PierLife>;
}

// ── what is installed, by empire ────────────────────────────────────────

interface Installed {
  wants: WantDef[];
  cargo: CargoDef[];
  kinds: KindDef[];
}
const installed = new WeakMap<object, Installed>();
function of(ctx: Ctx): Installed {
  let i = installed.get(ctx);
  if (!i) installed.set(ctx, (i = { wants: [], cargo: [], kinds: [] }));
  return i;
}
const byName = <T extends { name: string }>(a: T, b: T) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0);

/** Every want installed, by name. */
export const wantsOf = (ctx: Ctx): readonly WantDef[] => of(ctx).wants;
/** Every cargo installed: what she brings first, then what she takes, each by name. */
export const cargoOf = (ctx: Ctx): readonly CargoDef[] => of(ctx).cargo;
/** Every kind installed, by name. */
export const kindsOf = (ctx: Ctx): readonly KindDef[] => of(ctx).kinds;

export type WantRules = ContentRules<object, WantDef> & { readonly want: WantDef };
export type CargoRules = ContentRules<object, CargoDef> & { readonly cargo: CargoDef };
export type KindRules = ContentRules<object, KindDef> & { readonly kind: KindDef };

/** A town's want: `export default defineWant({...})` in `wants/<name>/<name>.rules.ts`. */
export function defineWant(want: WantDef): WantRules {
  const rules = defineRules<object, WantDef>({
    name: want.name,
    read: () => ({}),
    install({ ctx }) {
      const list = of(ctx).wants;
      if (!list.some((w) => w.name === want.name)) list.push(want);
      list.sort(byName);
      return { api: want };
    },
  });
  return Object.freeze({ ...rules, want });
}

/** A trader's cargo: `export default defineCargo({...})` in `cargo/<name>/<name>.rules.ts`. */
export function defineCargo(cargo: CargoDef): CargoRules {
  const rules = defineRules<object, CargoDef>({
    name: cargo.name,
    read: () => ({}),
    install({ ctx }) {
      const list = of(ctx).cargo;
      if (!list.some((c) => c.name === cargo.name)) list.push(cargo);
      list.sort((a, b) => (a.way === b.way ? byName(a, b) : a.way === 'brings' ? -1 : 1));
      return { api: cargo };
    },
  });
  return Object.freeze({ ...rules, cargo });
}

/** A kind of town: `export default defineKind({...})` in `kinds/<name>/<name>.rules.ts`. */
export function defineKind(kind: KindDef): KindRules {
  const rules = defineRules<object, KindDef>({
    name: kind.name,
    read: () => ({}),
    install({ ctx }) {
      const list = of(ctx).kinds;
      if (list.some((k) => k.name === kind.name)) return { api: kind };
      for (const k of list) for (const c of kind.covers) if (k.covers.includes(c)) throw new Error(`defineKind: '${c}' is covered by '${k.name}' and '${kind.name}'`);
      list.push(kind);
      list.sort(byName);
      return { api: kind };
    },
  });
  return Object.freeze({ ...rules, kind });
}

/** The kind of town covering `character` (a town with none, or a character no kind covers: the first kind), or null (none installed). */
export function kindFor(ctx: Ctx, character: string | undefined): KindDef | null {
  const list = kindsOf(ctx);
  return list.find((k) => (k.covers as readonly string[]).includes(character ?? '')) ?? list[0] ?? null;
}
