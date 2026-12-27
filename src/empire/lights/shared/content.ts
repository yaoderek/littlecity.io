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
import { foesFarOff } from '../fighting/foes';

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

let found: readonly ContentRules[] = [];
let loading: Promise<readonly ContentRules[]> | null = null;

/** Finds every `*.rules.ts` (once; later calls wait on the first). createEmpire() installs what was found. */
export function loadContentRules(): Promise<readonly ContentRules[]> {
  return (loading ??= (async () => {
    // (Platform 31) All of them in one module, one fetch (./content-all.ts), not a file each.
    return (found = collectRules((await import('./content-all')).default));
  })());
}

/** The content found so far (none before loadContentRules() is done). */
export const foundRules = (): readonly ContentRules[] => found;

/**
 * (Platform 36) Where the page has little time, a fleet out of sight thinks and sails on every so many ticks, with all the
 * time since its last (a tick is as long as a frame in any case: on a slow machine they were always this far apart).
 */
let farEvery = 1;
export function thinkFarOff(every: number): void {
  farEvery = Math.max(1, Math.floor(every));
}
const FLEETS: ReadonlySet<string> = new Set(['grey-navy', 'hulk', 'iron-fleet', 'longship', 'red-pair', 'sloop', 'warship']);
/** Columns from every ship of hers past which a fleet is out of sight, how many ticks that holds, and the longest it waits (s). */
const FAR = { off: 110, ask: 20, most: 0.2 } as const;

const apis = new WeakMap<object, Map<string, unknown>>();

/**
 * Installs the content's rules on the context (after the areas), in their order: each bag read into
 * `state.content`, the ticks gathered into `ctx.contentTick`. Returns the APIs, by name.
 */
export function installContent(ctx: Ctx, content: readonly ContentRules[]): Map<string, unknown> {
  const s = ctx.s;
  const ticks: { name: string; tick: (dt: number) => boolean; far: boolean; owed: number }[] = [];
  const out = new Map<string, unknown>();
  for (const r of [...content].sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0))) {
    const bag = r.read(s.content[r.name]);
    s.content[r.name] = bag;
    const got = r.install({ ctx, bag, seed: s.seed });
    if (got.tick) ticks.push({ name: r.name, tick: got.tick, far: false, owed: 0 });
    out.set(r.name, got.api);
  }
  let round = 0;
  ctx.contentTick = (dt: number): boolean => {
    let changed = false, fault: unknown = null;
    // (Platform 36) A tool that asks what each content's part of the rules takes times it itself (window.__lcCensus).
    const timed = (globalThis as { __lcCensus?: { rule?(name: string, run: () => boolean): boolean } }).__lcCensus;
    round++;
    for (const [i, t] of ticks.entries()) {
      let due = dt;
      if (farEvery > 1 && FLEETS.has(t.name)) {
        if ((round + i) % FAR.ask === 0) t.far = foesFarOff(ctx, t.name, FAR.off);
        due += t.owed;
        t.owed = t.far && (round + i) % farEvery !== 0 && due < FAR.most ? due : 0;
        if (t.owed > 0) continue;
      } else if (t.owed > 0) [due, t.owed] = [dt + t.owed, 0];
      // (Platform 37) One that throws holds up none of the others: they have their tick, and it is thrown on after.
      try {
        if (timed?.rule ? timed.rule(t.name, () => t.tick(due)) : t.tick(due)) changed = true;
      } catch (e) {
        fault ??= e ?? new Error('a content threw');
      }
    }
    if (fault !== null) throw fault;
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
