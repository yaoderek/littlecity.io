#!/usr/bin/env node
// node tools/digest.mjs [name filter] — prints a digest line per scenario and island (tools/digest.main.ts).
import { loadModule, parseArgs } from './lib/vite.mjs';

const { positional, flags } = parseArgs(process.argv.slice(2));
const { mod, close } = await loadModule('/tools/digest.main.ts');
let code = 0;
try {
  mod.main(positional[0], (l) => console.log(l), flags.part ? String(flags.part).split('/').map(Number) : undefined);
} catch (err) {
  console.error(err);
  code = 1;
} finally {
  await close();
}
process.stdout.write('', () => process.exit(code));
