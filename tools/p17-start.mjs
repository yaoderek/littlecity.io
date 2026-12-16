// node tools/p17-start.mjs [seed] [reps]: a new Empire's start in Node (tools/p17-start.main.ts).
import { loadModule } from './lib/vite.mjs';
const [seed, reps] = process.argv.slice(2).map(Number);
const { mod, close } = await loadModule('/tools/p17-start.main.ts');
try {
  mod.main(seed || 7, reps || 2);
} finally {
  await close();
}
