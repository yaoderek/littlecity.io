#!/usr/bin/env node
// The opening film's beats as JSON (its own code asked: src/life/lights/opening/trailer), for tools/music/opening.py; `ending`: the
// ending's (src/life/lights/films/ending/beats.ts), for ending.py.
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { rolldown } from 'rolldown';

const at = path.resolve(fileURLToPath(new URL('../../src/life/lights/opening/trailer', import.meta.url)));
const ending = process.argv[2] === 'ending', end = path.resolve(at, '../../films/ending/beats.ts');
const bundle = await rolldown({
  input: 'beats-of-the-film',
  platform: 'node',
  tsconfig: path.resolve(at, '../../../../../tsconfig.json'),
  plugins: [{
    name: 'beats',
    resolveId: (id) => (id === 'beats-of-the-film' ? id : null),
    load: (id) => (id === 'beats-of-the-film' ? ending ? `export { END } from '${end}';` : `export { AT } from '${at}/way.ts'; export { FILM, TITLE } from '${at}/beats.ts';` : null),
  }],
});
const { output } = await bundle.generate({ format: 'esm' });
const m = await import(`data:text/javascript;base64,${globalThis.Buffer.from(output[0].code).toString('base64')}`);
console.log(JSON.stringify(ending ? { END: m.END } : { AT: m.AT, FILM: m.FILM, TITLE: m.TITLE }));
