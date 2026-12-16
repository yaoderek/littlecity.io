#!/usr/bin/env node
/* global setTimeout */
// Slice 04: opens the game (port from PORT, default 5391) at a query and runs a steps file.
//   tools/turn.sh gpu node .context/slice-04/shoot.mjs '<query>' <steps.mjs>
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { launchBrowser, openPage } from '../../tools/lib/browser.mjs';

const [query, stepsFile] = process.argv.slice(2);
const OUT = path.dirname(new URL(import.meta.url).pathname);
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const steps = (await import(pathToFileURL(path.resolve(stepsFile)).href)).default;
const browser = await launchBrowser();
try {
  const { page, errors } = await openPage(browser, `http://localhost:${process.env.PORT ?? 5391}/?${query}`, { width: 1440, height: 900, scale: 1 });
  page.on('console', (m) => { if (m.type() === 'error') console.log('console:', m.text().slice(0, 300)); });
  await page.waitForFunction(() => window.__lc?.lights, null, { timeout: 120000 });
  await wait(3000);
  const shot = async (name) => {
    await page.screenshot({ path: path.join(OUT, `${name}.png`) });
    console.log('shot', name);
  };
  const note = () => page.evaluate(() => document.querySelector('[data-ui="tutor-note"]:not([hidden]) .lc-tutor-text')?.textContent ?? null);
  await steps({ page, wait, shot, note, ev: (fn, arg) => page.evaluate(fn, arg) });
  if (errors.length) console.log('PAGE ERRORS', errors.slice(0, 6).join('\n'));
} finally {
  await browser.close();
}
