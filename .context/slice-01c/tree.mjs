export default async ({ page, wait, shot, ev }) => {
  await wait(1500);
  await page.mouse.move(720, 450);
  for (let i = 0; i < 6; i++) { await page.mouse.move(720, 450 - (i + 1) * 25); await wait(40); }
  await wait(2500);
  console.log(JSON.stringify(await ev(() => { const e = window.__lc.lights; const b = window.__lc.sea?.boat?.(); return { gold: e.gold, l: e.lighthouses().find((l) => l.id === 'wonder-world-tree'), b: b && { x: b.x, z: b.z } }; })));
  await shot('tree-light');
  await page.keyboard.press('KeyE');
  await wait(5000);
  console.log(JSON.stringify(await ev(() => { const e = window.__lc.lights; return { gold: e.gold, l: e.lighthouses().find((l) => l.id === 'wonder-world-tree')?.state }; })));
  await shot('tree-lit');
};
