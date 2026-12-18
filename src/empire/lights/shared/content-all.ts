// (Platform 31, Derek's notes M1) Every content's rules (`*.rules.ts`), in one module the Empire's boot fetches with one
// dynamic import (./content.ts loadContentRules). A lazy glob made each file a request of its own. Free never loads it.
export default import.meta.glob('/src/**/*.rules.ts', { eager: true });
