import { pills, her } from './pills.mjs';
// Line 4: the relight pill over the light it relights, and still there once the view has moved.
export default async ({ page, wait, shot, ev }) => {
  await wait(2000);
  console.log('her', JSON.stringify(await her(ev)), 'reached', JSON.stringify(await ev(() => window.__lc.sea.voyage.reached)), 'offers', await ev(() => window.__lc.sea.voyage.offersRelight()));
  console.log(JSON.stringify(await pills(ev)));
  await shot(process.env.SHOT ?? 'relight-pill');
  await page.mouse.move(720, 450);
  for (let i = 0; i < 3; i++) { await page.mouse.wheel(0, 240); await wait(150); }
  await page.mouse.move(400, 450);
  await wait(1500);
  console.log(JSON.stringify(await pills(ev)));
  await shot((process.env.SHOT ?? 'relight-pill') + '-out');
  await page.mouse.move(720, 450);
  for (let i = 0; i < 7; i++) { await page.mouse.wheel(0, -240); await wait(150); }
  await page.mouse.move(400, 450);
  await wait(1500);
  console.log(JSON.stringify(await pills(ev)));
  await shot((process.env.SHOT ?? 'relight-pill') + '-moved');
};
