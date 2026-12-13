// A piece of content's rules, found by file name. Owner: Platform.
//
// A file `<name>.rules.ts` beside a piece of content `export default`s `defineRules({...})`. It is pure by its
// name (eslint.config.js: no clock, no chance but rand(seed, …), no DOM; it imports nothing from life,
// render, fly, ui, app or three). Its numbers live in it, not in a tuning.ts.
//
// createEmpire() (empire.ts) installs every content after the areas, sorted by name. Each gets the shared
// context (context.ts: `ctx.s`, `ctx.addBlocks`, `ctx.isWater`, …), a tick run by the clock with the other
// rules (clock.ts), and its own saved bag, `state.content[<name>]`: `read` makes it from what was saved
// (undefined in a save from before it), and the rules change that object in place. A bag whose content is
// gone stays in the save untouched.
//
// What the content offers the town (its drawing, its scene) is its `api`: `contentOf(empire, rules)`.
// The Empire's boot (src/app/lights.ts) loads the files (`loadContentRules`); Free build never loads one.

import type { Empire } from '../../lights-api';
import type { Ctx } from './context';

export interface ContentKit<B> {
  /** The rules' shared context (context.ts). */
  ctx: Ctx;
  /** This content's saved bag, `state.content[<name>]`: change it in place. */
  bag: B;
  /** The empire's seed, for rand(seed, '<name>', …). */
  seed: number;
}

export interface ContentInstall<A> {
  /** Run each tick with play time going (seconds of play since the last); true: something changed. */
  tick?(dt: number): boolean;
  /** What the content offers the town: `contentOf(empire, rules)`. */
  api?: A;
}

export interface RulesDef<B extends object, A> {
  /** The content's name, its folder's: a-z, 0-9, -. Its bag is `state.content[<name>]`. */
  name: string;
  /** The bag from what was saved (undefined: none yet). Never throws: anything broken takes its new value. */
  read(saved: unknown): B;
  install(kit: ContentKit<B>): ContentInstall<A>;
}

export interface ContentRules<B extends object = object, A = unknown> extends RulesDef<B, A> {
  readonly $type: 'rules';
}

export function defineRules<B extends object, A = undefined>(r: RulesDef<B, A>): ContentRules<B, A> {
  if (!/^[a-z][a-z0-9-]*$/.test(r.name)) throw new Error(`defineRules: '${r.name}' is not a content name (a-z, 0-9, -)`);
  return Object.freeze({ ...r, $type: 'rules' as const });
}

export function isContentRules(x: unknown): x is ContentRules {
  return typeof x === 'object' && x !== null && (x as { $type?: unknown }).$type === 'rules';
}

/** Every content's rules in a glob's modules, sorted by name; two of one name are refused. */
export function collectRules(modules: Record<string, unknown>): ContentRules[] {
  const out: ContentRules[] = [];
  for (const file of Object.keys(modules).sort()) for (const v of Object.values((modules[file] ?? {}) as Record<string, unknown>)) if (isContentRules(v)) out.push(v);
  out.sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
  for (let i = 1; i < out.length; i++) if (out[i]!.name === out[i - 1]!.name) throw new Error(`two *.rules.ts are '${out[i]!.name}'`);
  return out;
}

// Lazy: each file is its own chunk, fetched only when the Empire boots.
const ruleModules = import.meta.glob('/src/**/*.rules.ts');
let found: readonly ContentRules[] = [];
let loading: Promise<readonly ContentRules[]> | null = null;

/** Finds every `*.rules.ts` (once; later calls wait on the first). createEmpire() installs what was found. */
export function loadContentRules(): Promise<readonly ContentRules[]> {
  return (loading ??= (async () => {
    const files = Object.keys(ruleModules).sort();
    const mods = await Promise.all(files.map((f) => ruleModules[f]!()));
    return (found = collectRules(Object.fromEntries(files.map((f, i) => [f, mods[i]]))));
  })());
}

/** The content found so far (none before loadContentRules() is done). */
export const foundRules = (): readonly ContentRules[] => found;

const apis = new WeakMap<object, Map<string, unknown>>();

/**
 * Installs the content's rules on the context (after the areas), in their order: each bag read into
 * `state.content`, the ticks gathered into `ctx.contentTick`. Returns the APIs, by name.
 */
export function installContent(ctx: Ctx, content: readonly ContentRules[]): Map<string, unknown> {
  const s = ctx.s;
  const ticks: ((dt: number) => boolean)[] = [];
  const out = new Map<string, unknown>();
  for (const r of [...content].sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0))) {
    const bag = r.read(s.content[r.name]);
    s.content[r.name] = bag;
    const got = r.install({ ctx, bag, seed: s.seed });
    if (got.tick) ticks.push(got.tick);
    out.set(r.name, got.api);
  }
  ctx.contentTick = (dt: number): boolean => {
    let changed = false;
    for (const t of ticks) if (t(dt)) changed = true;
    return changed;
  };
  return out;
}

/** Ties an assembled empire to its content's APIs (empire.ts). */
export function keepApis(e: Empire, byName: Map<string, unknown>): void {
  apis.set(e, byName);
}

/** What a content offers the town, in this empire (the town's `empireOf(stage)`; null: the content is not in it). */
export function contentOf<A>(e: object, rules: ContentRules<object, A>): A | null {
  const byName = apis.get(e);
  return byName?.has(rules.name) ? (byName.get(rules.name) as A) : null;
}
