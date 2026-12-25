/* global document, getComputedStyle, DOMPoint, window */
// (Home 30) What the players of ./play-start.mjs and ./play-on.mjs read, run in the page: only what is drawn on the screen.

/** What is drawn on the screen now. */
export const seen = () => {
  const shown = (e) => { if (!e || e.closest('[hidden]')) return false; const r = e.getBoundingClientRect(), s = getComputedStyle(e); return r.width > 1 && r.height > 1 && s.visibility !== 'hidden' && Number(s.opacity) > 0.05; };
  const mid = (e) => { const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };
  const q = (s) => [...document.querySelectorAll(s)].filter(shown);
  const text = (s) => q(s).map((e) => e.textContent.trim().replace(/\s+/g, ' '));
  const hand = q('.lc-tutor-hand')[0], ring = q('.lc-tutor-ring')[0], point = null;
  const next = q('[data-ui="tutor-next"]')[0], build = q('[data-ui^="build-"]').filter((e) => e.getAttribute('aria-disabled') !== 'true')[0];
  return {
    note: text('.lc-tutor-text')[0] ?? null, over: text('[data-ui="tutor-say"]')[0] ?? null,
    missions: q('[data-ui="missions"] [data-todo]').map((e) => e.textContent.trim().replace(/\s+/g, ' ')),
    gold: text('[data-ui="gold-open"]')[0] ?? '', blocks: text('.lc-blocks-n')[0] ?? '',
    held: q('.lc-tray .lc-item[aria-pressed="true"]').map((e) => e.dataset.item)[0] ?? null,
    bar: q('.lc-tray .lc-item').map((e) => e.dataset.item), tabs: q('.lc-tray [role="tab"]').map((e) => e.dataset.drawer),
    squares: q('.lc-tutor-ghost').flatMap((g) => [...g.querySelectorAll('polygon')]).filter((p) => getComputedStyle(p).display !== 'none' && p.points.numberOfItems > 2).map((p) => {
      const m = p.getScreenCTM(), pts = [...p.points].map((a) => new DOMPoint(a.x, a.y).matrixTransform(m));
      return { kind: p.dataset.square, at: [pts.reduce((a, b) => a + b.x, 0) / pts.length, pts.reduce((a, b) => a + b.y, 0) / pts.length] };
    }),
    ring: ring ? mid(ring) : null, hand: hand ? [hand.getBoundingClientRect().left, hand.getBoundingClientRect().top, hand.getBoundingClientRect().width] : null, point: point ? mid(point) : null,
    next: next ? mid(next) : null, build: build ? { ui: build.dataset.ui, at: mid(build) } : null,
    way: q('[data-ui="phone-away"]').map(mid)[0] ?? null,
    hammer: q('[data-ui="sea-repair"]').map(mid)[0] ?? null, tags: text('.lc-sea-bubble'), cards: text('.lc-lights-card').map((x) => x.slice(0, 90)),
    recipes: text('.lc-card').some((x) => x.startsWith('To try next')),
    rows: q('[data-ui="missions"] [data-todo]').map((e) => ({ id: e.dataset.todo, at: mid(e) })), helmRows: text('[data-ui="helm-missions"] [data-todo]'), hint: text('.lc-job-hint, .lc-sea-pass, .lc-passing')[0] ?? null,
    said: text('.lc-toast, .lc-refuse, .lc-works-tag'), helm: q('[data-ui="helm-chart"]').length > 0,
  };
};

/**
 * The way over the water from her to a place, as a player reads it off the chart: columns, two clear of any shore, every
 * sixth. Run in the page with { x, z, reach }.
 */
export const wayTo = (to) => {
  const L = window.__lc, h = L.terrain().height, n = Math.round(Math.sqrt(h.length)), b = L.sea.voyage.boat;
  const wet = (x, z) => x >= 0 && z >= 0 && x < n && z < n && h[x + z * n] === 0;
  const near = new Uint8Array(n * n);
  for (let z = 0; z < n; z++) for (let x = 0; x < n; x++) if (!wet(x, z)) for (let q = -2; q <= 2; q++) for (let p = -2; p <= 2; p++) if (x + p >= 0 && z + q >= 0 && x + p < n && z + q < n) near[x + p + (z + q) * n] = 1;
  const start = Math.floor(b.x) + Math.floor(b.z) * n, from = new Int32Array(n * n).fill(-1), queue = [start];
  from[start] = start;
  for (let i = 0; i < queue.length; i++) {
    const c = queue[i], x = c % n, z = (c - x) / n;
    if (Math.hypot(x + 0.5 - to.x, z + 0.5 - to.z) <= to.reach) {
      const out = [];
      for (let q = c; q !== start; q = from[q]) out.push([(q % n) + 0.5, Math.floor(q / n) + 0.5]);
      return out.reverse().filter((_, k, all) => k % 6 === 5 || k === all.length - 1);
    }
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
      const u = x + dx, v = z + dz, d = u + v * n;
      if (!wet(u, v) || from[d] !== -1 || (near[d] && Math.hypot(u - b.x, v - b.z) > 5)) continue;
      from[d] = c;
      queue.push(d);
    }
  }
  return null;
};
