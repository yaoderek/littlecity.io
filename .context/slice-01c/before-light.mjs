export default async ({ wait, shot, ev }) => {
  await wait(3000);
  await shot(process.env.NAME ?? 'before-light-e');
  console.log(JSON.stringify(await ev(() => {
    const lc = window.__lc;
    return { keys: Object.keys(lc ?? {}), sea: lc?.sea ? Object.keys(lc.sea).slice(0, 40) : null };
  })));
};
