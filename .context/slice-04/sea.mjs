export default async ({ page, wait, shot, ev }) => {
  await wait(4000);
  // Under way: W held a while, her ships following.
  await page.keyboard.down('w');
  await wait(9000);
  await page.keyboard.up('w');
  await wait(1500);
  console.log(await ev(() => JSON.stringify({ ships: window.__lc.lights.ships().length })));
  await shot('fleet-at-sea');
};
