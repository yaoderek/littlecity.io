import look from './look.mjs';
export default async (a) => {
  console.log(JSON.stringify(await a.ev(() => { const s = window.__lc?.sea; const e = window.__lc?.lights?.empire ?? window.__lc?.empire; return { seaKeys: s ? Object.keys(s).slice(0, 30) : null, ships: e?.ships?.().map((x) => x.kind + ':' + x.state) ?? null }; })));
  await look(a);
};
