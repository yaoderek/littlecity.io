// A content's own lines (./content.ts): every *.lines.ts has every language and every key in each, keys of
// its own that never stand for a shared line; once added, t() reads them.
import { afterEach, describe, expect, test } from 'vitest';
import { checkLines, collectLines, defineLines, type ContentLines, type LinesByLang } from './content';
import { addLines, LANGS, setLanguage, t, type Table } from './index';

const locales = import.meta.glob<Table>('./locales/*.json', { eager: true, import: 'default' });
const SHARED = new Set(Object.values(locales).flatMap((tb) => Object.keys(tb)));
const found = collectLines(import.meta.glob('/src/**/*.lines.ts', { eager: true }));

afterEach(() => setLanguage('en'));

const all = <K extends string>(en: Record<K, string | { one?: string; other: string }>, over: Partial<LinesByLang<K>> = {}): LinesByLang<K> =>
  ({ ...Object.fromEntries(LANGS.map((l) => [l, en])), ...over }) as LinesByLang<K>;

describe('lines found by file name', () => {
  test.each(found.map((c) => [c.name, c] as const))('%s has every language, every key, its own keys only', (_name, c) => {
    expect(checkLines(c, SHARED)).toEqual([]);
  });

  test('a language or a key missing, a key not its own or a shared one, details that differ: each is caught', () => {
    const shared = [...SHARED][0]!;
    const bad = { $type: 'lines', name: 'bad', byLang: { ...all({ 'bad.a': 'A {who}', 'bad.b': 'B' }), fr: { 'bad.a': 'A {n}' }, tr: undefined }, line: () => '' } as unknown as ContentLines;
    const wrong = checkLines(bad, SHARED);
    expect(wrong).toContain('bad: no tr');
    expect(wrong).toContain('bad.b [fr]: missing');
    expect(wrong.some((w) => w.startsWith('bad.a [fr]: its details differ'))).toBe(true);
    const own = { ...bad, byLang: all({ [shared]: 'x', 'other.c': 'y' }) } as unknown as ContentLines;
    expect(checkLines(own, SHARED)).toEqual(expect.arrayContaining([`${shared}: a line of the shared files`, expect.stringMatching(/^other\.c: not bad's own/)]));
    expect(() => defineLines('good', all({ 'bad.x': 'x' }) as never)).toThrow();
  });

  test('added, t() reads them: the player\'s language, its counts, English where one lacks', () => {
    const c = defineLines('trial', all({ 'trial.found': { one: 'Found: {n} block', other: 'Found: {n} blocks' }, 'trial.plain': 'Plain' }, {
      fr: { 'trial.found': { one: 'Trouvé : {n} bloc', other: 'Trouvé : {n} blocs' }, 'trial.plain': 'Simple' },
    }));
    addLines(c.byLang);
    expect(c.line('trial.found', { n: 1 })).toBe('Found: 1 block');
    expect(t('trial.found', { n: 3 })).toBe('Found: 3 blocks');
    setLanguage('fr', { 'Grow a town': 'Faire pousser une ville' });
    expect(c.line('trial.found', { n: 2 })).toBe('Trouvé : 2 blocs');
    expect(c.line('trial.plain')).toBe('Simple');
    // The shared table first: a content's lines never change a shared line.
    expect(t('Grow a town')).toBe('Faire pousser une ville');
    expect(t('Not a line anywhere')).toBe('Not a line anywhere');
  });
});
