#!/usr/bin/env node
// Runs tools/ruin-look/sketch.ts: a ruin's shape, found and mended, to .context/ruins/<kind>-sketch.png. No browser.
import { createServer } from 'vite';
process.env.RUIN = process.argv.slice(2).join(' ');
const s = await createServer({ configFile: 'vite.config.ts', server: { middlewareMode: true, hmr: false, watch: null }, appType: 'custom', logLevel: 'error', optimizeDeps: { noDiscovery: true, include: [] } });
await s.ssrLoadModule('/tools/ruin-look/sketch.ts');
await s.close();
