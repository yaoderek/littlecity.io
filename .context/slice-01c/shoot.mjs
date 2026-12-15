#!/usr/bin/env node
/* global setTimeout */
// Slice 01c pictures: opens a ready scene in the BUILT game (vite preview on 5377) and runs a steps file.
//   tools/turn.sh gpu node .context/slice-01c/shoot.mjs <scene> <steps.mjs> [extra query]
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { launchBrowser, openPage } from '../../tools/lib/browser.mjs';

const [scene, stepsFile, extra = ''] = process.argv.slice(2);
const OUT = path.dirname(new URL(import.meta.url).pathname);
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const steps = (await import(pathToFileURL(path.resolve(stepsFile)).href)).default;
const browser = await launchBrowser();
try {
  const { page, errors } = await openPage(browser, `http://localhost:5377/?empire=new&ready=${scene}${extra}`, { width: 1440, height: 900, scale: 1 });
  await page.waitForFunction(() => window.__lc?.lights, null, { timeout: 120000 });
  await wait(4000);
  const shot = async (name) => {
    await page.screenshot({ path: path.join(OUT, `${name}.png`) });
    console.log('shot', name);
  };
  await steps({ page, wait, shot, ev: (fn, arg) => page.evaluate(fn, arg) });
  if (errors.length) console.log('PAGE ERRORS', errors.slice(0, 6).join('\n'));
} finally {
  await browser.close();
}
