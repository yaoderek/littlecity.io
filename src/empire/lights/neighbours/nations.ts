// The nation slot (Neighbours 06): one nation is one folder, src/life/lights/nations/<name>/, whose
// `<name>.rules.ts` `export default`s `defineNation({...})`. Owner: Neighbours.
//
// An entry says, and only says: her home (a plan of the parts' pieces, src/parts/lights/nations.ts NATION_PIECES,
// and the share of the way out where the world sets it, src/world/big/nations.ts); what she sends (Fighting's
// raider and foe by name: nothing here fights); what makes her notice you (a chapter and a reach of her waters);
// her notice line and the warning a town gives of her (keys); her colours; and how she falls (war, at a
// lighthouse: Fighting's) or is paid (tribute terms, or none).
//
// It is content rules (../shared/content.ts) named `nation-<id>` (the bare name is her raider's), with no bag of
// its own: her saved state stays where it always was (`state.nations[id]`, `state.forts`), so an old save reads
// as it left. With no entry installed (most tests), a hail warns of no one and nothing else changes.

import type { NationPart } from '@/parts/lights/nations';
import type { Empire, NationId } from '../../lights-api';
import { contentOf, defineRules, type ContentRules } from '../shared/content';
import type { Ctx } from '../shared/context';
import type { LightsState } from '../shared/state';
import { neighboursBag } from './bag';
import type { KindDef } from './slots';
import { stanceOf } from './towns';

export interface NationDef {
  /** Her id (the world's and the save's). */
  id: NationId;
  /** Her home: the pieces it is built of, and the share of the way out (from the player's cove) where the world sets her fort. */
  home: { parts: readonly NationPart[]; share: readonly [number, number] };
  /** What she sends, by Fighting's names: her assault's raider kind and the foe her ships fight as. */
  sends: { raider: string; foe: string };
  /** What makes her notice you: from this chapter, the player's light within `reach` columns of her waters' edge. */
  notices: { chapter: number; reach: number };
  /** Her lines (keys of her own `<name>.lines.ts`): told once, large, when she notices you. */
  lines: { noticed: string };
  /** The line of a town's hail that warns of her (a key of the town's kind's lines). */
  warns: Exclude<keyof KindDef['lines'], 'greet'>;
  /** Her colours: her sail's two, and the smudge she makes on the map before she is met. */
  colours: { sail: string; stripe: string; smudge: string };
  /** How she falls: by war, at this lighthouse (Fighting's). */
  falls: { by: 'war'; lighthouse: number };
  /** What she takes to leave you be, or null (she cannot be paid). */
  tribute: { gold: number; every: number } | null;
}

/** An entry's part of the Empire (`contentOf(empire, rules)`). */
export interface NationApi {
  readonly def: NationDef;
  /** Her fort is placed in this world, she has not noticed you, and she stands. */
  unseen(): boolean;
  /** Heard of: unseen, and a friendly or neutral town has been hailed (so she has been warned of). */
  heard(): boolean;
  /** Noticed and standing, her first assault not yet come: her watcher lies off your light. */
  watching(): boolean;
}

export type NationRules = ContentRules<object, NationApi> & { readonly nation: NationDef };

const installed = new WeakMap<object, NationDef[]>();
const of = (ctx: Ctx): NationDef[] => {
  let l = installed.get(ctx);
  if (!l) installed.set(ctx, (l = []));
  return l;
};

/** Every nation installed, by id. */
export const nationsOf = (ctx: Ctx): readonly NationDef[] => of(ctx);

/** Placed, not noticed, not beaten. */
export function unseenIn(s: LightsState, id: NationId): boolean {
  const n = s.nations[id];
  return s.forts.some((f) => f.id === id) && !n?.noticed && !n?.beaten;
}

/** Whether a town at this standing warns of a nation (friendly or neutral; a wary town keeps it to herself). */
export const warnsAt = (standing: number): boolean => stanceOf(standing) !== 'wary';

/** A nation: `export default defineNation({...})` in `nations/<name>/<name>.rules.ts`. */
export function defineNation(nation: NationDef): NationRules {
  const rules = defineRules<object, NationApi>({
    name: `nation-${nation.id}`,
    read: () => ({}),
    install({ ctx }) {
      const list = of(ctx);
      if (!list.some((d) => d.id === nation.id)) list.push(nation);
      list.sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
      const unseen = () => unseenIn(ctx.s, nation.id);
      return {
        api: {
          def: nation,
          unseen,
          heard: () => unseen() && Object.entries(ctx.s.towns).some(([id, t]) => warnsAt(t.standing) && (neighboursBag(ctx.s).towns[id]?.hailed ?? t.met === true)),
          watching() {
            const n = ctx.s.nations[nation.id];
            return !!n?.noticed && !n.beaten && n.count === 0;
          },
        },
      };
    },
  });
  return Object.freeze({ ...rules, nation });
}

/** An installed nation's part of the Empire, or null (not installed). */
export const nationOf = (e: Empire, rules: NationRules): NationApi | null => contentOf(e, rules) ?? null;

/** Whether a module's export is a nation's rules (`defineNation`). */
export const isNationRules = (x: unknown): x is NationRules => !!x && typeof x === 'object' && 'nation' in x && typeof (x as { nation?: { id?: unknown } }).nation?.id === 'string';
