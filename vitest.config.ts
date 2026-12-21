import { defineConfig, mergeConfig } from 'vitest/config';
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
// The gate on GitHub (.github/workflows/gate.yml): its Mac has three slow cores, and a few browser tests
// that depend on timing (the first visit, touch drags, a town's growth) miss by a frame there, a
// different one or two each run. Two browsers at a time and two more tries; a test that needed one is
// reported as retried.
const CI = process.env.CI === 'true';
// (Platform 32) The browser tests the gate runs: a smoke set, each a promise only a real page can show. The rest of the
// browser files (the Free game's screens by mouse and finger, the forum, fly mode, the tools' CLIs) run in the full
// run only. A rule, a state or a card's builder is tested in the unit project, in milliseconds.
//   the Free game boots and builds; a share link and autosave bring a town back   tests/e2e/interface.e2e.test.ts
//   a town this version cannot read is never written over (never lose towns)       tests/e2e/my-towns.e2e.test.ts
//   the renderer draws what it should (WebGL)                                     src/render/view.e2e.test.ts
//   Empire boots to the first house, and a reload keeps it                        src/ui/lights/lights.e2e.test.ts
//   the prepared scenes list loads; the helm sails; one fight                     tests/e2e/smoke-empire.e2e.test.ts
// (Platform 32) Unit files the gate leaves to the full run: each opens prepared scenes the way the shell does (a whole
// world made, dressed and played for seconds) or plays the game through by a seeded hand, at a minute or more a file on
// a busy machine. What each scene is built on is tested by its own rules' file in the gate; every scene still opening
// at all is the full run's every-scene sweep, and the browser smoke test opens the list. A file here can go back alone.
const FULL_ONLY = [
  'src/app/lights-ready.test.ts',
  'src/app/ready/nations.test.ts',
  'src/app/ready/battle.test.ts',
  'src/app/ready/ships.test.ts',
  'src/app/ready/pieces5.test.ts',
  'src/app/ready/half-hour/start-fixed.test.ts',
  'src/app/ready/start/start.test.ts',
  'src/app/ready/town.test.ts',
  'src/app/ready/work.test.ts',
  'src/app/ready/first-dawn.test.ts',
  'src/life/lights/home/scenes/plot.test.ts',
  'src/life/lights/home/scenes/ripe.test.ts',
  'src/life/lights/home/scenes/first-sale.test.ts',
  'src/life/lights/home/scenes/second-block.test.ts',
  'src/life/lights/home/scenes/town.test.ts',
  'src/life/lights/home/scenes/waits.test.ts',
  'src/life/lights/home/scenes/over-the-water.test.ts',
  'src/life/lights/home/first-shape/first-roof.test.ts',
  'src/life/lights/home/bread/bread-chain.test.ts',
  'src/empire/lights/home/first-block.test.ts',
  'src/life/lights/ships/scenes/tiers.test.ts',
  'src/life/lights/ships/scenes/orders.test.ts',
  'src/life/lights/fighting/defences/buckets/buckets.scene.test.ts',
  'src/life/lights/fighting/defences/watch/watch.scene.test.ts',
  'src/life/lights/fighting/raiders/gold-thieves/gold-thieves.scene.test.ts',
  'src/life/lights/fighting/raiders/red-sails/red-sails.scene.test.ts',
  'src/life/lights/fighting/guns/scenes.test.ts',
  'src/life/lights/fighting/fleet/fleet.scene.test.ts',
  'src/life/lights/fighting/fleet/fort-play.test.ts',
  'src/life/lights/fighting/fleet/fort-hulls.test.ts',
  'src/life/lights/fighting/foes-same.test.ts',
  'src/life/lights/places/scenes.test.ts',
  'src/life/lights/places/stack/stack-scenes.test.ts',
  'src/life/lights/places/regions/stilt-shallows.test.ts',
  'src/life/lights/shore/dusk.test.ts',
  'src/life/lights/sea/moor/moor.test.ts',
  'src/life/lights/sea/moor/scenes.test.ts',
  'src/life/lights/sea/shop/scenes.test.ts',
  'src/life/lights/sea/scenes.test.ts',
  'src/life/lights/sea/first-sight/scenes.test.ts',
  'src/life/lights/sea/berth/scenes.test.ts',
  'src/life/lights/sea/stops.test.ts',
  'src/life/lights/sea/her-pier.test.ts',
  'src/life/lights/towns/join.scene.test.ts',
  'src/life/lights/towns/hail.test.ts',
  'src/life/lights/towns/hail-join-chain.test.ts',
  'src/life/lights/towns/hail-light/hail-lights.scene.test.ts',
  'src/life/lights/lighthouses/red-fort/red-fort.scene.test.ts',
  'src/life/lights/lighthouses/sealed-light/sealed-light.scene.test.ts',
  'src/life/lights/lighthouses/chain.scene.test.ts',
  'src/life/lights/lighthouses/next-light-mission.scene.test.ts',
  'src/life/lights/lighthouses/light-it/light-it.test.ts',
  'src/life/lights/lands/lands.test.ts',
  'src/life/lights/lands/harbour-full.test.ts',
  'src/life/lights/look/lineup/lineup.test.ts',
  'src/empire/lights/room.test.ts',
  'src/life/lights/sea/helm-entry.test.ts',
  // The sweeps' other files (their own switches run nothing in the gate; left out, they are not even loaded).
  'src/app/ready/every-scene/*.test.ts',
  'src/world/big/no-throw/!(001-010).test.ts',
  'src/life/lights/sea/berth/seeds-!(01-10).test.ts',
];
const SMOKE = ['tests/e2e/interface.e2e.test.ts', 'tests/e2e/my-towns.e2e.test.ts', 'src/render/view.e2e.test.ts', 'src/ui/lights/lights.e2e.test.ts', 'tests/e2e/smoke-empire.e2e.test.ts'];

export default mergeConfig(
  viteConfig,
  defineConfig({
    test: {
      projects: [
        {
          extends: true,
          test: {
            name: 'unit',
            environment: 'node',
            sequence: { groupOrder: 0 },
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
            include: FULL ? ['{src,tests,scenarios,gallery,tools}/**/*.e2e.test.ts'] : SMOKE,
            exclude: ['**/node_modules/**'],
            globalSetup: ['tests/helpers/e2e-server.ts'],
            // Each worker drives its own Chromium with WebGL: a few at a time, not one per core.
            maxWorkers: CI ? 2 : 3,
            retry: CI ? 2 : 0,
            testTimeout: 120_000,
            hookTimeout: 120_000,
          },
        },
      ],
    },
  }),
);
