// Looks at the tags: logs every visible bubble's rect, then takes a picture named SHOT.
export const rects = (ev) => ev(() => [...document.querySelectorAll('.lc-sea-bubble')].filter((e) => !e.hidden && e.offsetParent && getComputedStyle(e).visibility !== 'hidden' && e.textContent.trim()).map((e) => { const r = e.getBoundingClientRect(); return `${e.classList.contains('lc-sea-tag') ? 'TAG' : 'bub'} ${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.width)}x${Math.round(r.height)} lift=${e.style.getPropertyValue('--lift')} fly=${e.style.getPropertyValue('--fly')}: ${e.textContent.trim().slice(0, 34)}`; }));
export default async ({ wait, shot, ev, page }) => {
  await wait(Number(process.env.WAIT ?? 3000));
  if (process.env.ZOOM) {
    await page.mouse.move(720, 450);
    for (let i = 0; i < Number(process.env.ZOOM); i++) { await page.mouse.wheel(0, Number(process.env.DY ?? -120)); await wait(120); }
    await wait(1500);
  }
  console.log((await rects(ev)).join('\n'));
  await shot(process.env.SHOT ?? 'look');
};
