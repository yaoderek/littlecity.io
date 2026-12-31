import { globSync, readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';
import { defineConfig, type Plugin } from 'vite';

const root = fileURLToPath(new URL('.', import.meta.url));

/**
 * (Platform 35) A built script with one letter outside ASCII is kept by Safari at two bytes a letter: 40 MB of an Empire's
 * page was its own source, for a few dashes and quotes. They are written as escapes (the same strings, once read), but not
 * in a language's own file, where most letters are such and the escapes would be longer.
 */
const ascii = (): Plugin => ({
  name: 'ascii',
  enforce: 'post',
  generateBundle(_, files) {
    for (const f of Object.values(files)) {
      if (f.type !== 'chunk') continue;
      const wide = f.code.match(/[^\0-\x7f]/g)?.length ?? 0;
      if (wide > 0 && wide * 5 < f.code.length) f.code = f.code.replace(/[^\0-\x7f]/g, (c) => `\\u${c.charCodeAt(0).toString(16).padStart(4, '0')}`);
    }
  },
});

/**
 * (Platform 44) A built page fetches the Empire's own lines in the player's language alone: every `*.lines.ts` (nine languages, a
 * megabyte in all) keeps its name and its keys' use, its words go to a module a language, and src/i18n/split.ts asks for one.
 */
const linesByLanguage = (): Plugin => {
  const words = 'virtual:lines/', langs = ['en', ...readdirSync(`${root}/src/i18n/locales`).flatMap((f) => (/^\w\w\.json$/.test(f) && f !== 'en.json' ? [f.slice(0, 2)] : []))];
  /** Each language's words in a file, and where: `defineLines('<name>', { en: {…}, … })`, plain strings only (src/i18n/content.test.ts). */
  const tables = (file: string, code: string): { lang: string; from: number; to: number }[] => {
    const source = ts.createSourceFile(file, code, ts.ScriptTarget.Latest, true), out: { lang: string; from: number; to: number }[] = [];
    const plain = (x: ts.Expression): boolean => (ts.isObjectLiteralExpression(x) ? x.properties.every((p) => ts.isPropertyAssignment(p) && !ts.isComputedPropertyName(p.name) && plain(p.initializer)) : ts.isStringLiteralLike(x));
    const look = (x: ts.Node): void => {
      const by = ts.isCallExpression(x) && x.expression.getText() === 'defineLines' ? x.arguments[1] : undefined;
      if (by) {
        if (!ts.isObjectLiteralExpression(by) || !plain(by)) throw new Error(`${file}: its lines are not plain words`);
        for (const p of by.properties) out.push({ lang: p.name!.getText(), from: (p as ts.PropertyAssignment).initializer.getStart(), to: (p as ts.PropertyAssignment).initializer.getEnd() });
      } else ts.forEachChild(x, look);
    };
    look(source);
    if (!out.length) throw new Error(`${file}: no lines in it`);
    return out;
  };
  return {
    name: 'lines-by-language',
    apply: 'build',
    enforce: 'pre',
    resolveId: (id) => (id.startsWith(words) ? `\0${id}` : null),
    load(id) {
      if (id.split('?')[0]!.endsWith('/src/i18n/split.ts')) return `const all = { ${langs.map((l) => `${l}: () => import('${words}${l}')`).join(', ')} };\nexport const linesOf = (l) => all[l]().then((m) => m.default);\n`;
      if (!id.startsWith(`\0${words}`)) return null;
      const lang = id.slice(words.length + 1), said: string[] = [];
      for (const f of globSync('src/**/*.lines.ts', { cwd: root }).sort()) {
        const code = readFileSync(`${root}/${f}`, 'utf8');
        for (const t of tables(f, code)) if (t.lang === lang) said.push(`...${code.slice(t.from, t.to)}`);
      }
      return `export default { ${said.join(',\n')} };\n`;
    },
    transform(code, id) {
      if (!id.split('?')[0]!.endsWith('.lines.ts')) return null;
      for (const { from, to } of tables(id, code).reverse()) code = `${code.slice(0, from)}{}${code.slice(to)}`;
      return { code, map: null };
    },
  };
};

// One config for the app, the gallery, the shot page, Vitest and the Node CLIs.
// Later agents should not need to edit this file: new pages are not expected,
// and everything else is discovered by file glob (docs/swarm/CONTRACTS.md).
export default defineConfig({
  root,
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  plugins: [ascii(), linesByLanguage()],
  worker: { plugins: () => [ascii(), linesByLanguage()] },
  server: { host: '127.0.0.1' },
  build: {
    target: 'es2022',
    rollupOptions: {
      input: {
        app: fileURLToPath(new URL('./index.html', import.meta.url)),
        gallery: fileURLToPath(new URL('./gallery/index.html', import.meta.url)),
        // Moving in from the old address, yaoderek.github.io/littlecity (src/app/move.ts).
        move: fileURLToPath(new URL('./move.html', import.meta.url)),
      },
    },
  },
});
