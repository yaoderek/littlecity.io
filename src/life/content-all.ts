// (Platform 31, Derek's notes M1) The Empire's systems (src/life/lights/**/*.system.ts) and every content's drawing
// (`*.show.ts`), in one module the Empire's boot fetches with one dynamic import (./discover.ts loadContentShows). Lazy
// globs made each file a request of its own. Free never loads it.
export default {
  ...import.meta.glob('/src/life/lights/**/*.system.ts', { eager: true }),
  ...import.meta.glob('/src/life/**/*.show.ts', { eager: true }),
} as Record<string, unknown>;
