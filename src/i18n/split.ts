// (Platform 44) The Empire's own lines in one language. A build puts each language's lines of every `*.lines.ts` in a file of its
// own (vite.config.ts `linesByLanguage`, which writes this module anew): the nine were a megabyte of a first visit, and she reads
// one. Null where nothing is built (a dev server, a test): every file holds all nine, as it is written.
import type { Entry, Lang } from './index';

export const linesOf: ((lang: Lang) => Promise<Record<string, Entry>>) | null = null;
