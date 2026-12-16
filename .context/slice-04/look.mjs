export default async ({ wait, shot, note, ev }) => {
  console.log('note', await note());
  console.log(await ev(() => { const e = window.__lc.lights; return JSON.stringify({ ch: e.chapter, gold: e.gold, blocks: e.blocks, people: e.people, goal: e.goal, specials: e.specials() }); }));
  await shot(process.env.NAME ?? 'look');
};
