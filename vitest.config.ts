import { defineConfig, mergeConfig } from 'vitest/config';
import { Even } from './tests/helpers/even.ts';
import viteConfig from './vite.config.ts';

// Two projects, one runner:
//   unit  every *.test.ts beside the code, in tests/ and in scenarios/ (Node, fast).
//   e2e   every *.e2e.test.ts: real headless Chromium against one shared dev server on
//         a free port (tests/helpers/browser.ts, tests/helpers/e2e-server.ts).
// `npm test` runs unit, `npm run e2e` runs e2e, `npm run check` runs both: unit first, then e2e, never
// at the same time (browsers starved by CPU-bound unit workers were most of the load timeouts).
//
// Two tiers (docs/swarm/test-diet.md): `npm run check` is the fast gate; `npm run check:full` sets
// LC_FULL=1, which turns on the big sweeps, long simulations and heavy scans (tests/helpers/tier.ts).
//
// Timeouts are honest ones for a busy shared machine: a fast-tier test that needs more than its
// project's timeout is a bug in the test (too big for the gate), not a reason to raise the timeout.
const FULL = process.env.LC_FULL === '1';
// The gate on GitHub (.github/workflows/gate.yml): its Mac has three slow cores, so two browsers at a time, and one more try.
const CI = process.env.CI === 'true';
// (Platform 34) The full run only: the world sweeps past their first ten seeds; every prepared scene opened; and the long proofs
// that a quicker way (kept, joined, a step at a time) gives just what the plain way gives. Run those after touching one:
// LC_FULL=1 npx vitest run --project unit <file>.
const FULL_ONLY = [
  'src/world/big/no-throw/!(001-010).test.ts',
  'src/life/lights/sea/berth/seeds-!(01-10).test.ts',
  'src/app/ready/scenes.test.ts',
  'src/empire/lights/shared/look.test.ts',
  'src/empire/voyage/solid-same.test.ts',
  'src/gen/floor/path-cache.test.ts',
  'src/gen/layout-again.test.ts',
  'src/render/card-pool.test.ts',
  'src/render/tiles/image-tiles.test.ts',
  'src/resolve/districts-delta.test.ts',
  'src/resolve/joined.test.ts',
];

export default mergeConfig(
  viteConfig,
  defineConfig({
    test: {
      sequence: { sequencer: Even },
      projects: [
        {
          extends: true,
          test: {
            name: 'unit',
            environment: 'node',
            sequence: { groupOrder: 0 },
            // GitHub's machines have four cores and nothing else to do; vitest keeps one back by itself.
            ...(CI ? { maxWorkers: 4 } : {}),
            // Several agents share this machine; the default 5 s is too tight under load.
            testTimeout: FULL ? 300_000 : 60_000,
            include: ['{src,server,tests,scenarios,gallery,tools}/**/*.test.ts'],
            exclude: ['**/*.e2e.test.ts', '**/node_modules/**', ...(FULL ? [] : FULL_ONLY)],
          },
        },
        {
          extends: true,
          test: {
            name: 'e2e',
            environment: 'node',
            sequence: { groupOrder: 1 },
            // (Platform 34) Three, and no more: the Free game, Empire, the helm. The rest is a unit test, or a look at the game.
            include: ['tests/e2e/*.e2e.test.ts'],
            exclude: ['**/node_modules/**'],
            globalSetup: ['tests/helpers/e2e-server.ts'],
            // Each worker drives its own Chromium with WebGL: a few at a time, not one per core.
            maxWorkers: CI ? 2 : 3,
            retry: CI ? 1 : 0,
            testTimeout: 120_000,
            hookTimeout: 120_000,
          },
        },
      ],
    },
  }),
);
