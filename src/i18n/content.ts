// A piece of content's own lines, found by file name. Owner: Platform.
//
// A file `<name>.lines.ts` beside a piece of content `export default`s `defineLines('<name>', { en, zh, … })`:
// one object by language (all nine: the type and src/i18n/content.test.ts say so), its keys the content's
// own, `<name>.<what>` ('crab.met'). The Empire's boot (src/app/lights.ts) loads them all
// (`loadContentLines`) and adds them to what `t()` reads; Free build never loads one.
//
// The content says its line with `lines.line('crab.met', { n })` (the key is checked by the type).
// A counted line is `{ one, other }` in English and the language's own forms elsewhere, as in the shared
// files. `npm run translate` and src/i18n/locales/*.json know nothing of these: a content's lines travel
// with it, and a key here never stands for a line of the shared files (the shared files are read first).

import { addLines, currentLang, LANGS, t, type Entry, type Lang, type Vars } from './index';
import { linesOf } from './split';

export type LinesByLang<K extends string> = { readonly [L in Lang]: Readonly<Record<K, Entry>> };

export interface ContentLines<K extends string = string> {
  readonly $type: 'lines';
  /** The content's name: every key begins `<name>.`. */
  readonly name: string;
  readonly byLang: LinesByLang<K>;
  /** The line in the player's language, its details filled in (`t()`, once the lines are added). */
  line(key: K, vars?: Vars): string;
}

export function defineLines<K extends string>(name: string, byLang: LinesByLang<K>): ContentLines<K> {
  for (const k of Object.keys(byLang.en)) if (!k.startsWith(`${name}.`)) throw new Error(`defineLines('${name}'): the key '${k}' should begin '${name}.'`);
  return Object.freeze({ $type: 'lines' as const, name, byLang, line: (key: K, vars?: Vars) => t(key, vars) });
}

export function isContentLines(x: unknown): x is ContentLines {
  return typeof x === 'object' && x !== null && (x as { $type?: unknown }).$type === 'lines';
}

/** The `{names}` in a line, sorted. */
const details = (s: string): string => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]!).sort().join(',');
const forms = (e: Entry): string[] => (typeof e === 'string' ? [e] : Object.values(e).filter((v): v is string => typeof v === 'string'));

/**
 * What is wrong with a content's lines (none: []): a language or a key missing, a key not its own, a key of
 * the shared files (`shared`: every key of src/i18n/locales/*.json), an empty line, details that differ
 * from English's, a counted line without its `other` form.
 */
export function checkLines(c: ContentLines, shared: ReadonlySet<string>): string[] {
  const wrong: string[] = [];
  const en = c.byLang.en as Record<string, Entry> | undefined;
  if (!en) return [`${c.name}: no English`];
  const keys = Object.keys(en);
  for (const k of keys) {
    if (!k.startsWith(`${c.name}.`)) wrong.push(`${k}: not ${c.name}'s own (it should begin '${c.name}.')`);
    if (shared.has(k)) wrong.push(`${k}: a line of the shared files`);
  }
  for (const lang of LANGS) {
    const table = c.byLang[lang] as Record<string, Entry> | undefined;
    if (!table) {
      wrong.push(`${c.name}: no ${lang}`);
      continue;
    }
    for (const k of Object.keys(table)) if (!(k in en)) wrong.push(`${k} [${lang}]: not in English`);
    for (const k of keys) {
      const v = table[k];
      if (v === undefined) {
        wrong.push(`${k} [${lang}]: missing`);
        continue;
      }
      if (typeof en[k] === 'object' && (typeof v !== 'object' || !v.other)) wrong.push(`${k} [${lang}]: a counted line needs its 'other' form`);
      const want = forms(en[k]!).map(details)[0] ?? '';
      for (const f of forms(v)) {
        if (f.trim() === '') wrong.push(`${k} [${lang}]: empty`);
        // A form other than `other` may leave the count out ("a minute ago").
        else if (details(f) !== want && details(f) !== want.split(',').filter((d) => d !== 'n').join(',')) wrong.push(`${k} [${lang}]: its details differ: ${f}`);
      }
    }
  }
  return wrong;
}

/** Every content's lines in a glob's modules, sorted by file; two of one name are refused. */
export function collectLines(modules: Record<string, unknown>): ContentLines[] {
  const out: ContentLines[] = [];
  for (const file of Object.keys(modules).sort()) {
    const mod = modules[file] as Record<string, unknown> | undefined;
    for (const v of Object.values(mod ?? {})) if (isContentLines(v)) out.push(v);
  }
  const names = new Set<string>();
  for (const c of out) {
    if (names.has(c.name)) throw new Error(`two *.lines.ts are '${c.name}'`);
    names.add(c.name);
  }
  return out;
}

/** (Look 04) The lines said for a finger (src/life/lights/tap-words.lines.ts), each under the key of the line it stands for. */
export function tapped(c: ContentLines): LinesByLang<string> {
  const own = (tb: Readonly<Record<string, Entry>>): Record<string, Entry> => Object.fromEntries(Object.entries(tb).map(([k, v]) => [k.slice(c.name.length + 1), v]));
  return Object.fromEntries(LANGS.map((l) => [l, own(c.byLang[l])])) as unknown as LinesByLang<string>;
}

const NONE = Object.fromEntries(LANGS.map((l) => [l, {}])) as unknown as LinesByLang<string>;
let loaded: Promise<ContentLines[]> | null = null;

/** Finds every `*.lines.ts` and adds its lines to what `t()` reads (once; later calls wait on the first). */
export function loadContentLines(): Promise<ContentLines[]> {
  return (loaded ??= (async () => {
    // (Platform 31) All of them in one module, one fetch (./content-all.ts), not a file each.
    const [all, own] = await Promise.all([import('./content-all'), linesOf?.(currentLang())]);
    const found = collectLines(all.default), finger = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
    if (own) {
      // (Platform 44) A built page: the files hold none of their words, which came in her language alone (./split.ts).
      const only = (table: Record<string, Entry>): LinesByLang<string> => ({ ...NONE, [currentLang()]: table });
      addLines(only(own));
      if (finger) addLines(only(Object.fromEntries(Object.entries(own).flatMap(([k, v]) => (k.startsWith('tap.') ? [[k.slice(4), v]] : [])))));
      return found;
    }
    for (const c of found) addLines(c.byLang);
    const tap = found.find((c) => c.name === 'tap');
    if (tap && finger) addLines(tapped(tap));
    return found;
  })());
}
