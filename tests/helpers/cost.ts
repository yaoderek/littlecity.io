// What a piece of work costs, for budget tests on a shared machine (Perf owner, Lights).
//
// Wall time measures the machine: on a Mac that several agents and the author's own game share, a run of
// see() descheduled for another job's turn took 3.9 ms where the work itself takes under 1. The time this
// thread spent on the CPU (process.threadCpuUsage, Node 23.9 and later) leaves the waiting out and keeps the
// work, its garbage collection on this thread included. Where Node has no thread clock, wall time.

const thread = (process as { threadCpuUsage?: () => { user: number; system: number } }).threadCpuUsage?.bind(process);

/** Milliseconds of this thread's CPU (or of the wall, without a thread clock) that `fn` takes. */
export function cpuMs(fn: () => void): number {
  if (!thread) {
    const t = performance.now();
    fn();
    return performance.now() - t;
  }
  const a = thread();
  fn();
  const b = thread();
  return (b.user - a.user + (b.system - a.system)) / 1000;
}

/** The median of `n` single runs' cost (cpuMs). */
export function medianCost(fn: () => void, n = 15): number {
  const times: number[] = [];
  for (let i = 0; i < n; i++) times.push(cpuMs(fn));
  times.sort((a, b) => a - b);
  return times[Math.floor(n / 2)]!;
}

/** True when the cost is of this thread's CPU (false: wall time). */
export const threadClock = thread !== undefined;
