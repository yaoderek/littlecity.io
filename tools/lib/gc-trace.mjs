// (Platform 25) The page's garbage collections on its main thread, from a Chrome trace: every pause V8 made the page
// wait for (a young-generation scavenge, a full collection's atomic pause, an incremental marking step run inside a
// task), each with how long it held the thread. The CPU profile's `(garbage collector)` samples show the same time but
// cannot tell one pause from the next; the trace can.
//
//   const gc = await startGcTrace(cdp);   // a CDP session on the page
//   … the window to measure …
//   const events = await gc.stop();      // [{ name, at (ms, trace clock), ms }]
//   console.log(gcSummary(events));

const CATEGORIES = ['devtools.timeline', 'v8', 'disabled-by-default-v8.gc', 'blink.gc'];
// The pauses on the main thread. MinorGC / MajorGC enclose the scavenger and the mark-compact's atomic pause; the
// incremental marking steps and the sweeper's main-thread steps run inside tasks and stall them as well.
const PAUSES = new Set(['MinorGC', 'MajorGC', 'V8.GCIncrementalMarking', 'V8.GCIncrementalMarkingStart', 'V8.GCIncrementalMarkingFinalize', 'V8.GCFinalizeMC', 'V8.GCScavenger', 'V8.GC_MC_COMPLETE_SWEEPING', 'V8.GCCompactor', 'BlinkGC.AtomicPhase', 'V8.GC_MINOR_MC']);
const OUTER = new Set(['MinorGC', 'MajorGC']);

/** The trace categories the pauses come in (for a caller that runs its own trace: frame-stutter's --gc). */
export const GC_CATEGORIES = CATEGORIES;
/** Whether a trace event is one of the main thread's pauses (complete events only). */
export const isGcPause = (ev) => ev.ph === 'X' && PAUSES.has(ev.name);

/**
 * The pauses on the page's main thread from collected pause events, `threads` the trace's thread names
 * ("pid:tid" → name): [{ name, at (ms, trace clock), ms }], a pause nested in another counted once.
 */
export function mainThreadPauses(events, threads) {
  const byThread = new Map();
  for (const ev of events) byThread.set(`${ev.pid}:${ev.tid}`, (byThread.get(`${ev.pid}:${ev.tid}`) ?? 0) + 1);
  // The page's main thread is the renderer's CrRendererMain (workers collect on their own threads).
  const named = [...threads].filter(([, n]) => n === 'CrRendererMain').map(([k]) => k);
  const main = named.sort((a, b) => (byThread.get(b) ?? 0) - (byThread.get(a) ?? 0))[0] ?? [...byThread].sort((a, b) => b[1] - a[1])[0]?.[0];
  if (process.env.GC_DEBUG) console.log('gc threads:', [...byThread].map(([k, n]) => `${threads.get(k) ?? '?'} ${k} ${n}`).join(', '), 'main', main);
  const mine = events.filter((ev) => `${ev.pid}:${ev.tid}` === main).sort((a, b) => a.ts - b.ts);
  // A pause nested inside another (the scavenger inside MinorGC) is counted once, by the outer event.
  const out = [];
  let end = -1;
  for (const ev of mine) {
    if (ev.ts < end) continue;
    out.push({ name: ev.name, at: ev.ts / 1000, ms: (ev.dur ?? 0) / 1000 });
    end = ev.ts + (ev.dur ?? 0);
  }
  return out;
}

export async function startGcTrace(cdp) {
  const events = [];
  const threads = new Map();
  const names = new Map();
  cdp.on('Tracing.dataCollected', (e) => {
    for (const ev of e.value) {
      if (ev.ph === 'M' && ev.name === 'thread_name') threads.set(`${ev.pid}:${ev.tid}`, ev.args?.name);
      if (isGcPause(ev)) events.push(ev);
      if (process.env.GC_DEBUG && /GC/.test(ev.name)) names.set(`${ev.name} ${ev.ph}`, (names.get(`${ev.name} ${ev.ph}`) ?? 0) + 1);
    }
  });
  await cdp.send('Tracing.start', { traceConfig: { includedCategories: CATEGORIES, recordMode: 'recordContinuously' }, transferMode: 'ReportEvents' });
  return {
    async stop() {
      const done = new Promise((resolve) => cdp.once('Tracing.tracingComplete', resolve));
      await cdp.send('Tracing.end');
      await done;
      if (process.env.GC_DEBUG) console.log('gc events:', [...names].join(' '));
      return mainThreadPauses(events, threads);
    },
  };
}

const pct = (xs, p) => (xs.length ? [...xs].sort((a, b) => a - b)[Math.min(xs.length - 1, Math.floor(xs.length * p))] : 0);

/** One line: how many pauses, their total, the worst, and how many over 10 and 20 ms, by kind; the worst eight with when. */
export function gcSummary(events, from = events[0]?.at ?? 0) {
  const ms = events.map((e) => e.ms);
  const kind = (e) => (e.name === 'MinorGC' || e.name === 'V8.GCScavenger' || e.name === 'V8.GC_MINOR_MC' ? 'young' : OUTER.has(e.name) || e.name === 'V8.GCFinalizeMC' || e.name === 'V8.GCCompactor' ? 'full' : 'step');
  const by = new Map();
  for (const e of events) {
    const k = kind(e);
    const b = by.get(k) ?? { n: 0, ms: 0, worst: 0 };
    b.n++;
    b.ms += e.ms;
    b.worst = Math.max(b.worst, e.ms);
    by.set(k, b);
  }
  const worst = [...events].sort((a, b) => b.ms - a.ms).slice(0, 8);
  return (
    `gc: ${events.length} pauses, ${ms.reduce((a, b) => a + b, 0).toFixed(0)} ms in all, p95 ${pct(ms, 0.95).toFixed(1)}, worst ${Math.max(0, ...ms).toFixed(1)} ms, over 10: ${ms.filter((x) => x > 10).length}, over 20: ${ms.filter((x) => x > 20).length}` +
    ` | ${[...by].map(([k, b]) => `${k} ${b.n} (${b.ms.toFixed(0)} ms, worst ${b.worst.toFixed(1)})`).join(', ')}` +
    ` | worst: ${worst.map((e) => `${e.ms.toFixed(0)} ${kind(e)}@${((e.at - from) / 1000).toFixed(1)}s`).join(' ')}`
  );
}
