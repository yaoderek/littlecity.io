import { fileURLToPath } from 'node:url';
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

// One config for the app, the gallery, the shot page, Vitest and the Node CLIs.
// Later agents should not need to edit this file: new pages are not expected,
// and everything else is discovered by file glob (docs/swarm/CONTRACTS.md).
export default defineConfig({
  root,
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  plugins: [ascii()],
  worker: { plugins: () => [ascii()] },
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
