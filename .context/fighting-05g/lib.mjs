// What the page says of the fight (for the scripts' logs and timing; a player reads the screen).
export const read = (ev) =>
  ev(() => {
    const lc = window.__lc, s = lc.lights.snapshot(), d = lc.sea.debug(), b = lc.sea.boat();
    const sl = s.content?.sloop?.ships?.scene;
    return {
      t: +s.played.toFixed(2), her: b && { x: +b.x.toFixed(1), z: +b.z.toFixed(1), h: Math.round(lc.sea.voyage.boat.heading), v: +lc.sea.voyage.boat.speed.toFixed(1) }, sloop: sl && { x: +sl.x.toFixed(1), z: +sl.z.toFixed(1), taken: sl.taken, struck: sl.struck, won: sl.won, h: Math.round(sl.heading) },
      hits: s.content?.duel?.hits?.first ?? 0, grap: !!s.content?.duel?.grapnels, act: d.act && `${d.act.name}:${d.act.word}:${d.act.can ? 1 : 0}`, firing: d.fight?.firing?.length ?? 0, gold: s.gold,
      far: b && sl ? +Math.hypot(b.x - sl.x, b.z - sl.z).toFixed(1) : null,
    };
  });
export const line = (s) => JSON.stringify(s);
