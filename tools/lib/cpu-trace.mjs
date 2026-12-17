// (Platform 28) Each thread's own processor time in a window, from a Chrome trace: the page's main thread, the graphics
// process's (where WebGL's commands are carried out for the card), the compositor's. Thread time is what the thread
// itself ran, not the time it waited for the processor, so on a loaded Mac it moves far less than frame gaps do (a
// shared Mac made frame gaps of the same build differ by half from one run to the next). A wait on the graphics
// process (a read back) is not thread time: the CPU profile shows those.
//
//   const cpu = await startCpuTrace(cdp);   // a CDP session on the page
//   … the window to measure …
//   console.log(cpuSummary(await cpu.stop()));

const CATEGORIES = ['toplevel', 'disabled-by-default-devtools.timeline', '__metadata'];
const TASKS = new Set(['ThreadControllerImpl::RunTask', 'RunTask', 'ThreadPool_RunTask']);

export async function startCpuTrace(cdp) {
  const threads = new Map();
  const procs = new Map();
  const by = new Map();
  let first = Infinity, last = -Infinity;
  cdp.on('Tracing.dataCollected', (e) => {
    for (const ev of e.value) {
      const key = `${ev.pid}:${ev.tid}`;
      if (ev.ph === 'M' && ev.name === 'thread_name') threads.set(key, ev.args?.name);
      if (ev.ph === 'M' && ev.name === 'process_name') procs.set(ev.pid, ev.args?.name);
      if (ev.ph === 'X' && TASKS.has(ev.name)) {
        const l = by.get(key) ?? [];
        l.push(ev);
        by.set(key, l);
        first = Math.min(first, ev.ts);
        last = Math.max(last, ev.ts + (ev.dur ?? 0));
      }
    }
  });
  await cdp.send('Tracing.start', { traceConfig: { includedCategories: CATEGORIES, recordMode: 'recordContinuously' }, transferMode: 'ReportEvents' });
  return {
    async stop() {
      const done = new Promise((resolve) => cdp.once('Tracing.tracingComplete', resolve));
      await cdp.send('Tracing.end');
      await done;
      const span = (last - first) / 1e6;
      // A task inside another (a nested run loop) is counted once, by the outer one.
      const rows = [...by].map(([k, evs]) => {
        const b = { tdur: 0, dur: 0, n: 0, long: [] };
        let end = -1;
        for (const ev of evs.sort((a, c) => a.ts - c.ts)) {
          if (ev.ts < end) continue;
          end = ev.ts + (ev.dur ?? 0);
          b.tdur += (ev.tdur ?? 0) / 1000;
          b.dur += (ev.dur ?? 0) / 1000;
          b.n++;
          if ((ev.tdur ?? 0) > 25000) b.long.push((ev.tdur ?? 0) / 1000);
        }
        return { thread: threads.get(k) ?? '?', proc: procs.get(Number(k.split(':')[0])) ?? '?', ...b, span };
      });
      return rows.sort((a, b) => b.tdur - a.tdur);
    },
  };
}

/** One line: the busiest threads' own time a second (ms/s), and the main thread's tasks over 25 ms of its own time. */
export function cpuSummary(rows, top = 5) {
  const main = rows.find((r) => r.thread === 'CrRendererMain');
  const gpu = rows.filter((r) => r.thread === 'CrGpuMain').reduce((a, r) => a + r.tdur, 0);
  const s = rows[0]?.span || 1;
  return (
    `cpu (ms of the thread's own time a second): main ${main ? (main.tdur / s).toFixed(0) : '?'} (wall ${main ? (main.dur / s).toFixed(0) : '?'}), gpu process ${(gpu / s).toFixed(0)}` +
    ` | main tasks over 25 ms own time: ${main ? main.long.length : '?'}` +
    ` | busiest: ${rows.slice(0, top).map((r) => `${r.thread} ${(r.tdur / s).toFixed(0)}`).join(', ')}`
  );
}
