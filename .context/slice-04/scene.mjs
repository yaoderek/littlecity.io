export default async ({ wait, shot, note, ev }) => {
  await wait(5000);
  console.log('note', await note());
  console.log(await ev(() => { const e = window.__lc.lights; return JSON.stringify({ ch: e.chapter, gold: e.gold, blocks: e.blocks, boat: e.boat, yards: e.yards().length, ghost: !!document.querySelector('[data-ui="tutor-ghost"]:not([style*="none"])') }); }));
  await shot(process.env.NAME ?? 'scene');
};
