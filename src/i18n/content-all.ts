// (Platform 31, Derek's notes M1) Every `*.lines.ts`, in one module the Empire's boot fetches with one dynamic import
// (./content.ts loadContentLines). A lazy glob made each file a request of its own. Free never loads it.
export default import.meta.glob('/src/**/*.lines.ts', { eager: true });
