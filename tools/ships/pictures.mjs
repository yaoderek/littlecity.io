// Draws every ship's two pictures for the shipyard's shop into public/guide/ships: <kind>.webp in colour, <kind>-lines.webp
// as the drawing that unrolls when she is unlocked. Needs python3 with Pillow for the webp. About half a minute.
//   node tools/ships/pictures.mjs [kind ...]
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { loadModule, ROOT } from '../lib/vite.mjs';

const { mod, close } = await loadModule('/tools/ships/pictures.main.ts');
const out = path.join(ROOT, 'public/guide/ships'), tmp = mkdtempSync(path.join(tmpdir(), 'ships-'));
mkdirSync(out, { recursive: true });
const jobs = [];
for (const kind of process.argv.length > 2 ? process.argv.slice(2) : mod.KINDS) {
  const p = mod.draw(kind);
  for (const [name, px] of [[kind, p.colour], [`${kind}-lines`, p.lines]]) {
    writeFileSync(path.join(tmp, name), px);
    jobs.push(name);
  }
  console.log(kind);
}
execFileSync('python3', ['-c', `import sys
from PIL import Image
for n in sys.argv[3:]: Image.frombytes('RGBA', (640, 480), open(sys.argv[1] + '/' + n, 'rb').read()).save(sys.argv[2] + '/' + n + '.webp', quality=82, method=4)`, tmp, out, ...jobs], { stdio: 'inherit' });
rmSync(tmp, { recursive: true });
await close();
