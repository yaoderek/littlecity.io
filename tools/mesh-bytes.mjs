#!/usr/bin/env node
// node tools/mesh-bytes.mjs [filter]: every byte of every mesh (tools/mesh-bytes.main.ts).
import { loadModule, parseArgs } from './lib/vite.mjs';

const { positional } = parseArgs(process.argv.slice(2));
const { mod, close } = await loadModule('/tools/mesh-bytes.main.ts');
let code = 0;
try {
  mod.main(positional[0], (l) => console.log(l));
} catch (err) {
  console.error(err);
  code = 1;
} finally {
  await close();
}
process.stdout.write('', () => process.exit(code));
