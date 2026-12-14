import { pills } from './pills.mjs';
// Line 5: the price tags at her pier, clear of her hull and sail, in one row.
export default async ({ wait, shot, ev }) => {
  await wait(3000);
  console.log(JSON.stringify(await pills(ev)));
  console.log('tags', JSON.stringify(await ev(() => [...document.querySelectorAll('.lc-sea-tag, [class*="tag"]')].filter((e) => !e.hidden && e.offsetParent && e.textContent.trim()).map((e) => { const r = e.getBoundingClientRect(); return `${e.className}@${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.width)}:${e.textContent.trim().slice(0, 30)}`; }))));
  await shot(process.env.SHOT ?? 'price-tags');
};
