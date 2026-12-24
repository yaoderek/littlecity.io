#!/usr/bin/env node
// node tools/ridge-cost.mjs: what the ridged land costs beside the old (tools/ridge-cost.main.ts).
import { loadModule } from './lib/vite.mjs';

const { mod, close } = await loadModule('/tools/ridge-cost.main.ts');
let code = 0;
try {
  mod.main();
} catch (err) {
  console.error(err);
  code = 1;
} finally {
  await close();
}
process.stdout.write('', () => process.exit(code));
