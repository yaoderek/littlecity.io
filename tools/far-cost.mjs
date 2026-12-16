// node tools/far-cost.mjs [seed]: the far land's vertices and time on a new Empire's chart (tools/far-cost.main.ts).
import { loadModule } from './lib/vite.mjs';
const [seed] = process.argv.slice(2).map(Number);
const { mod, close } = await loadModule('/tools/far-cost.main.ts');
try {
  mod.main(seed || 7);
} finally {
  await close();
}
