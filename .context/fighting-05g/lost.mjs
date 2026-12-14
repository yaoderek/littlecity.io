// 05g: duel-lost as Sea 11 drove it, then each gate of the mend pill logged after Leave.
import { read, line } from './lib.mjs';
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
  for (let i = 0; i < 4; i++) {
    await wait(1500);
    const r = await read(ev);
    console.log('left', i, `far ${Math.hypot(berth.x - r.her.x, berth.z - r.her.z).toFixed(2)}`, line(await gates(ev)), await pills(ev));
  }
  await shot(process.env.SHOT ?? 'before');
};
