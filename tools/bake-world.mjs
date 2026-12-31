#!/usr/bin/env node
// node tools/bake-world.mjs <file>: writes down the world every new Empire opens in (tools/bake-world.main.ts). Owner: Platform.
import fs from 'node:fs';
import { loadModule } from './lib/vite.mjs';

const { mod, close } = await loadModule('/tools/bake-world.main.ts');
fs.writeFileSync(process.argv[2], await mod.bake());
await close();
process.exit(0);
