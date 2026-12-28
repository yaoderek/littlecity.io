// Paints the Empire's small pictures into public/ui/<name>.webp (./icons.main.ts), 96 px. Needs python3 with Pillow. Seconds.
//   node tools/ui-icons/icons.mjs [name ...]
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { loadModule, ROOT } from '../lib/vite.mjs';

const { mod, close } = await loadModule('/tools/ui-icons/icons.main.ts');
const out = path.join(ROOT, 'public/ui'), tmp = mkdtempSync(path.join(tmpdir(), 'ui-icons-'));
mkdirSync(out, { recursive: true });
const names = process.argv.length > 2 ? process.argv.slice(2) : Object.keys(mod.ICONS);
for (const n of names) writeFileSync(path.join(tmp, n), mod.ICONS[n]().colour);
execFileSync('python3', ['-c', `import sys
from PIL import Image
for n in sys.argv[3:]: Image.frombytes('RGBA', (96, 96), open(sys.argv[1] + '/' + n, 'rb').read()).save(sys.argv[2] + '/' + n + '.webp', quality=90, method=6)`, tmp, out, ...names], { stdio: 'inherit' });
rmSync(tmp, { recursive: true });
await close();
console.log(names.join(' '));
