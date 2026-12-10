// node tools/ow-gen.mjs [size] [towns] [edits]: one world's Node numbers (tools/ow-gen.main.ts).
import { loadModule } from './lib/vite.mjs';
const [size, towns, n] = process.argv.slice(2).map(Number);
const { mod, close } = await loadModule('/tools/ow-gen.main.ts');
try {
  mod.main(size || 256, Number.isNaN(towns) || towns === undefined ? 4 : towns, n || 20);
} finally {
  await close();
}
