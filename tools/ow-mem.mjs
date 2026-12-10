import { loadModule } from './lib/vite.mjs';
const { mod, close } = await loadModule('/tools/ow-gen.main.ts');
try { mod.memory(); } finally { await close(); }
