/* global setTimeout, requestAnimationFrame, PointerEvent */
// (Fighting 50) A captain for tools/angler-play.mjs `--captain 0.9`: her ship sailed and her gun aimed by the real keys and mouse. She
// sees each of the Angler's signs so many seconds late, sails out of it, and else circles it and fires at its mouth, eyes or lamp.
// Every few seconds what is left of each hull and of the Angler is kept (`window.__hulls`).
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

/** Before the page opens: the rules' own context within reach. */
export async function openCtx(page) {
  await page.route('**/src/empire/lights/shared/content.ts*', async (r) => {
    const got = await r.fetch(), was = await got.text();
    await r.fulfill({ response: got, body: was.replace(/(function installContent\([^)]*\)\s*\{)/, '$1 globalThis.__ctx = ctx;') });
  });
}

export async function captain(page, late, more) {
  const mid = await page.evaluate(async (late) => {
    const get = (p) => import(/* @vite-ignore */ p);
    const [foes, hold, sail, duel, gunM, eyeM, helmM, shared] = await Promise.all(['/src/empire/lights/fighting/foes.ts', '/src/life/lights/films/hold.ts', '/src/empire/voyage/sailing.ts', '/src/life/lights/fighting/duel/duel.rules.ts', '/src/life/lights/sea/acts/gun.rules.ts', '/src/life/lights/sea/eye.ts', '/src/empire/jobs/helm.ts', '/src/empire/lights/shared/content.ts'].map(get));
    const ctx = window.__ctx, lc = window.__lc, du = shared.contentOf(lc.lights, duel.default), W = window.innerWidth / 2, H0 = window.innerHeight / 2;
    let id = '', away = null;
    window.__hulls = [];
    window.__look = () => {
      const k = lc.angler?.now, me = foes.atHelmOf(ctx), out = { film: hold.filmHolds(), helm: !!me, on: !!k, off: 0, go: false, aim: null };
      if (!me || !k) return out;
      const mark = `${k.attacks}${k.phase === 'charge' ? 'aimc' : k.phase === 'suck' ? 'rear' : k.phase}`;
      if (mark !== id) [id, away] = [mark, null];
      const [fx, fz] = sail.directionOf(me.heading), far = Math.hypot(me.x - k.x, me.z - k.z);
      const danger = ['bite', 'aim', 'rear', 'suck', 'aimc', 'charge'].includes(k.phase) && (k.pt > late || k.phase === 'suck' || k.phase === 'charge');
      let a;
      if (danger) {
        if (away === null) {
          if (k.phase === 'bite') { const s = Math.sin(k.yaw), c = Math.cos(k.yaw), side = fx * s + fz * c < 0 ? -1 : 1; away = Math.atan2(c * side, s * side); }
          else if (k.lane && (k.phase === 'aimc' || k.phase === 'charge')) { const l = k.lane, dx = l.x1 - l.x0, dz = l.z1 - l.z0, side = fx * dz - fz * dx < 0 ? -1 : 1; away = Math.atan2(-dx * side, dz * side); }
          else away = Math.atan2(me.z - k.z, me.x - k.x);
        }
        a = away;
      } else if (Math.hypot(me.x - k.home.x, me.z - k.home.z) > 45) a = Math.atan2(k.home.z - me.z, k.home.x - me.x);
      else a = Math.atan2(k.z - me.z, k.x - me.x) + (Math.PI / 2) * (far < 24 ? 1.3 : far > 30 ? 0.4 : 0.9);
      const dx = Math.cos(a), dz = Math.sin(a);
      out.off = (Math.atan2(fx * dz - fz * dx, fx * dx + fz * dz) * 180) / Math.PI;
      out.go = true;
      const all = foes.foesOf(ctx).filter((f) => f.owner === 'angler'), own = k.lamps.find((l) => l.own), f = (k.phase === 'dark' ? (k.pt > 2.5 ? all.find((q) => q.id.endsWith(`lamp-${own?.n}`)) : null) : all.find((q) => /maw|eye/.test(q.id)) ?? all.find((q) => q.id.endsWith('hide'))) ?? all.find((q) => q.id.includes('fry'));
      if (f) {
        out.d = Math.hypot(f.x - me.x, f.z - me.z);
        out.aim = eyeM.seenOnScreen(lc.view, [f.x, f.muzzle ?? 1.5, f.z]);
        void gunM.flightOf;
      }
      const t = Math.floor(ctx.s.played / 4);
      if (window.__hulls.at(-1)?.t !== t) window.__hulls.push({ t, at: Math.round(ctx.s.played), angler: Math.round((100 * (k.of - k.taken)) / k.of), of: k.of, ships: foes.shipsSeen(ctx).map((s) => { const q = du.hull(s.craft); return `${s.key}${s.helm ? '*' : ''} ${q.of - q.hits}/${q.of}`; }).join(' ') });
      return out;
    };
    const hand = () => {
      requestAnimationFrame(hand);
      const q = window.__look();
      window.__err = 999;
      if (!q.aim || q.film) return;
      const [x, y] = Array.isArray(q.aim) ? q.aim : [q.aim.x, q.aim.y], tilt = lc.sea.debug().look.tilt ?? 0, T = helmM.TILT, H = helmM.HIGH_AIM, down = tilt < 0 ? Math.min(1, -tilt / T.down) : 0, high = tilt > T.up ? (tilt - T.up) / H.more : 0;
      const cy = H0 * (1 + helmM.FRAME.low * helmM.NEAR_AIM * down - H.share * high), dx = x - W, dy = y - cy, c = (v) => Math.max(-40, Math.min(40, v * 0.12));
      window.__err = Math.hypot(dx, dy);
      window.__cy = cy;
      document.elementFromPoint(W, H0)?.dispatchEvent(new PointerEvent('pointermove', { bubbles: true, pointerType: 'mouse', movementX: c(dx), movementY: c(dy), clientX: W, clientY: H0 }));
    };
    requestAnimationFrame(hand);
    return W;
  }, late);
  const keys = new Set(), put = async (k, on) => {
    if (on === keys.has(k)) return;
    await page.keyboard[on ? 'down' : 'up'](k);
    if (on) keys.add(k);
    else keys.delete(k);
  };
  let clicked = 0;
  while (more()) {
    const q = await page.evaluate(() => ({ ...window.__look(), err: window.__err, cy: window.__cy }));
    const free = q.go && !q.film;
    await put('w', free);
    await put('a', free && q.off < -5);
    await put('d', free && q.off > 5);
    if (free && q.err < 40 && q.d < 34 && Date.now() - clicked > 300) {
      clicked = Date.now();
      await page.mouse.click(mid, q.cy);
    }
    await wait(60);
  }
  for (const k of [...keys]) await put(k, false);
}
