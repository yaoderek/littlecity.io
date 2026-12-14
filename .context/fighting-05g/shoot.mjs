#!/usr/bin/env node
/* global setTimeout */
// Fighting 05b's pictures: opens a ready scene in the BUILT game on port 5342 and runs a steps file.
//   tools/turn.sh gpu node .context/fighting-05b/shoot.mjs <scene> <steps.mjs> [extra query]
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { launchBrowser, openPage } from '../../tools/lib/browser.mjs';

const [scene, stepsFile, extra = ''] = process.argv.slice(2);
const OUT = path.dirname(new URL(import.meta.url).pathname);
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const steps = (await import(pathToFileURL(path.resolve(stepsFile)).href)).default;
const browser = await launchBrowser();
try {
  const { page, errors } = await openPage(browser, `http://localhost:5342/?empire=new&ready=${scene}${extra}`, { width: 1440, height: 900, scale: 1 });
  await page.waitForFunction(() => window.__lc?.sea && window.__lc.lights, null, { timeout: 120000 });
  await wait(3000);
  const shot = async (name) => {
    await page.screenshot({ path: path.join(OUT, `${name}.png`) });
    console.log('shot', name);
  };
  await steps({ page, wait, shot, ev: (fn, arg) => page.evaluate(fn, arg) });
  if (errors.length) console.log('PAGE ERRORS', errors.slice(0, 6).join('\n'));
} finally {
  await browser.close();
}
