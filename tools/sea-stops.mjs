#!/usr/bin/env node
// (Sea 25) The helm's invisible stops (src/life/lights/sea/stops.ts): she is sailed as the game sails her from open water all round
// home and into the first region, W held, straight on and turning, and each stop is logged with what held her and how
// much water lies between her drawn hull and the nearest thing drawn. No browser.
//
//   node tools/sea-stops.mjs [--scene voyage] [--seed 7] [--kinds first,cog] [--reach 100] [--every 8] [--straight] [--all]
import { loadModule, parseArgs } from './lib/vite.mjs';

const { flags } = parseArgs(process.argv.slice(2));
const { mod, close } = await loadModule('/tools/sea-stops.main.ts');
let code = 0;
try {
  mod.main(
    { scene: String(flags.scene ?? 'voyage'), seed: Number(flags.seed ?? 7), kinds: String(flags.kinds ?? 'first,cog'), reach: Number(flags.reach ?? 100), every: Number(flags.every ?? 8), turning: !flags.straight, all: !!flags.all },
    (l) => console.log(l),
  );
} catch (err) {
  console.error(err);
  code = 1;
} finally {
  await close();
}
process.stdout.write('', () => process.exit(code));
