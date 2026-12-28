// The towns' slot (Neighbours 02), found by file name under src/life/lights/towns/: a kind of town (`kinds/<name>/`).
// Owner: Neighbours.
//
// Each folder's `<name>.rules.ts` `export default`s `defineKind`: content rules (../shared/content.ts) that tell the
// neighbours' rules of the entry when installed, as a raider's folder does (../fighting/raids.ts). Nothing here names an
// entry. With none installed (an empire made without its content, as most tests make one), a hail says nothing.
//
// What a town says is its voice's (./voices.ts), whatever its kind.

import type { Character } from '@/world/big/towns';
import type { Good, Stance } from '../../lights-api';
import type { Ctx } from '../shared/context';
import { defineRules, type ContentRules } from '../shared/content';

export type { Character };
/** The town-maker's characters (src/world/big/towns.ts `Character`): a kind of town covers some of them. */
export const CHARACTERS: readonly Character[] = ['harbour', 'marble', 'castle', 'market', 'river', 'farming', 'hill', 'gardens'];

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
  /** Her pier life by stance. */
  pier: Record<Stance, PierLife>;
}

// ── what is installed, by empire ────────────────────────────────────────

interface Installed {
  kinds: KindDef[];
}
const installed = new WeakMap<object, Installed>();
function of(ctx: Ctx): Installed {
  let i = installed.get(ctx);
  if (!i) installed.set(ctx, (i = { kinds: [] }));
  return i;
}
const byName = <T extends { name: string }>(a: T, b: T) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0);

/** Every kind installed, by name. */
export const kindsOf = (ctx: Ctx): readonly KindDef[] => of(ctx).kinds;

export type KindRules = ContentRules<object, KindDef> & { readonly kind: KindDef };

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
