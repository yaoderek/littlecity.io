// 05g: duel-lost as Sea 11 drove it, then each gate of the mend pill logged after Leave.
import { read, line } from './lib.mjs';
import { pills as all, her } from './pills.mjs';
const headingOf = (dx, dz) => (((Math.atan2(-dx, -dz) * 180) / Math.PI) % 360 + 360) % 360;
const turnFrom = (from, to) => ((((to - from) % 360) + 540) % 360) - 180;
const pills = (ev) => ev(() => [...document.querySelectorAll('[data-ui^="sea-"]')].filter((e) => !e.hidden && e.offsetParent).map((e) => { const r = e.getBoundingClientRect(); return `${e.dataset.ui}@${Math.round(r.x)},${Math.round(r.y)}:${e.textContent.trim().slice(0, 40)}`; }));
const gates = (ev) => ev(() => {
  const lc = window.__lc, v = lc.sea.voyage, cam = lc.view.getCamera();
  const b = v.berth, f = v.craft?.first ?? v.first ?? null;
  const tag = document.querySelector('[data-ui="sea-mend"]');
  return {
    helm: v.helm, repaired: v.repaired, mooring: !!v.mooring, relighting: !!v.relighting, launching: v.launching,
    job: !!lc.jobs?.frame?.active, eye: !!lc.view.getEyeCamera?.(), zoom: +cam.zoom.toFixed(3),
    flat: +((24 * Math.max(1, innerWidth / innerHeight)) / 72).toFixed(3),
    boat: lc.sea.boat?.() ? { x: +lc.sea.boat().x?.toFixed?.(2), z: +lc.sea.boat().z?.toFixed?.(2) } : null, berth: b,
    tag: tag ? { hidden: tag.hidden, style: tag.getAttribute('style')?.slice(0, 80) } : null,
    coming: v.coming, landing: v.landing?.() ?? null, kind: v.craft?.kind, speed: +v.boat.speed.toFixed(3),
  };
});
export default async ({ page, wait, shot, ev }) => {
  const berth = await ev(() => ({ ...window.__lc.sea.voyage.berth }));
  await ev(() => window.__lc.sea.takeHelm());
  await wait(2500);
  let s = await read(ev);
  await page.keyboard.down('w');
  const w0 = Date.now();
  while (Date.now() - w0 < 40000 && s.hits < 4) { await wait(150); s = await read(ev); }
  console.log('crippled', line(s));
  const keys = { a: false, d: false };
  const steer = async (k) => { for (const q of ['a', 'd']) { const on = q === k; if (keys[q] !== on) { keys[q] = on; await (on ? page.keyboard.down(q) : page.keyboard.up(q)); } } };
  const w1 = Date.now();
  const stopAt = Number(process.env.STOP_AT ?? 2.2);
  while (Date.now() - w1 < 120000) {
    await wait(170);
    s = await read(ev);
    const far = Math.hypot(berth.x - s.her.x, berth.z - s.her.z);
    const turn = turnFrom(s.her.h, headingOf(berth.x - s.her.x, berth.z - s.her.z));
    await steer(turn > 8 ? 'a' : turn < -8 ? 'd' : null);
    if (far < stopAt) { console.log('home', far.toFixed(2)); break; }
  }
  await steer(null);
  await page.keyboard.up('w');
  await wait(600);
  console.log('before leave', line(await gates(ev)));
  await page.click('[data-ui="job-leave"]');
  for (let i = 0; i < 14; i++) {
    await wait(1500);
    const r = await read(ev);
    const g = await gates(ev);
    console.log('left', i, JSON.stringify(await her(ev)), `far ${Math.hypot(berth.x - r.her.x, berth.z - r.her.z).toFixed(2)}`, `mooring=${g.mooring} coming=${g.coming}`, await pills(ev));
    if (i > 1 && !g.mooring && !g.coming) break;
  }
  console.log((await all(ev)).join('\n'));
  await shot(process.env.SHOT ?? 'before');
  if (process.env.MEND !== '1') return;
  // 05g lines 2 and 3: the zoom the game left, then out by the wheel to the usual one; clicked; her sail set.
  const mendSeen = () => ev(() => { const el = [...document.querySelectorAll('[data-ui="sea-mend"]')].find((e) => !e.hidden && e.offsetParent); return el ? el.textContent.trim() : null; });
  console.log('zoom left', (await gates(ev)).zoom, 'pill', await mendSeen());
  await page.mouse.move(720, 450);
  if (process.env.NOTCHES) for (let i = 0; i < Number(process.env.NOTCHES); i++) { await page.mouse.wheel(0, 240); await wait(250); }
  else await page.keyboard.press('Escape'); // the hint row's "Esc reset view": the usual zoom
  await wait(1500);
  console.log('zoom usual', (await gates(ev)).zoom, 'pill', await mendSeen(), await pills(ev));
  await shot('pill-usual');
  const box = await ev(() => { const el = [...document.querySelectorAll('[data-ui="sea-mend"]')].find((e) => !e.hidden && e.offsetParent); if (!el) return null; const r = el.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; });
  if (box) await page.mouse.click(box.x, box.y);
  await wait(1500);
  console.log('mend', box ? 'clicked' : 'no pill', line(await read(ev)), await pills(ev));
  await ev(() => window.__lc.sea.takeHelm());
  await wait(2000);
  await page.keyboard.down('w');
  await wait(4500);
  console.log('mended under way', line(await read(ev)));
  await shot('mended');
  await page.keyboard.up('w');
};
