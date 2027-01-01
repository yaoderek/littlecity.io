// Lint (Stage 0, frozen). Two jobs beyond the usual:
//
//  1. THE PURITY BAN. Town logic is a pure function of the saved world, so
//     under src/core, src/terrain, src/resolve, src/rules, src/gen, src/parts
//     and src/scenario there is no Math.random, no clock, no DOM. Chance
//     comes from rand(seed, ...) in src/core/rand.ts.
//  2. THE LAYERS. core, vocab, i18n ← style ← world, terrain ← resolve, rules, townmaker ←
//     scenario, guide ← gen, parts ← life, render, empire ← ui, app. A module may import
//     from its own layer and the ones before it, never from a later one.
//     (Checked on '@/...' imports: use the alias to import across modules.)

import js from '@eslint/js';
import tseslint from 'typescript-eslint';

const LAYERS = [
  ['core', 'vocab', 'i18n'],
  ['style'],
  ['world', 'terrain'],
  ['resolve', 'rules', 'townmaker'],
  ['scenario', 'guide'],
  ['gen', 'parts'],
  ['life', 'render', 'fly', 'empire'],
  ['ui', 'app'],
];

const PURE = ['core', 'terrain', 'resolve', 'rules', 'townmaker', 'gen', 'parts', 'scenario', 'guide'];
/** Pure code that may not use Three.js at all (gen and parts may use its maths). */
const NO_THREE = ['core', 'vocab', 'style', 'world', 'terrain', 'resolve', 'rules', 'townmaker', 'scenario', 'fly'];

const purityRules = {
  'no-restricted-properties': [
    'error',
    { object: 'Math', property: 'random', message: 'Town logic is deterministic: use rand(seed, ...) from @/core/rand.' },
    { object: 'crypto', property: 'getRandomValues', message: 'Town logic is deterministic: use rand(seed, ...) from @/core/rand.' },
  ],
  'no-restricted-globals': [
    'error',
    ...['Date', 'performance'].map((name) => ({ name, message: 'Town logic never reads the clock. Only src/life does, through Signals.' })),
    ...['window', 'document', 'navigator', 'localStorage', 'sessionStorage', 'requestAnimationFrame', 'setTimeout', 'setInterval', 'fetch'].map(
      (name) => ({ name, message: 'Town logic is plain data in, plain data out: no DOM, no timers, no network.' }),
    ),
  ],
};

function importRules(dir) {
  const index = LAYERS.findIndex((layer) => layer.includes(dir));
  const later = LAYERS.slice(index + 1).flat();
  const patterns = [];
  if (later.length > 0) {
    patterns.push({
      regex: `^@/(${later.join('|')})(/|$)`,
      message: `src/${dir} is in an earlier layer and may not import from: ${later.join(', ')}. See eslint.config.js.`,
    });
  }
  if (NO_THREE.includes(dir)) {
    patterns.push({ regex: '^three(/|$)', message: `src/${dir} is pure data and logic: no Three.js here.` });
  } else if (PURE.includes(dir)) {
    patterns.push({
      regex: '^three/(addons|examples)/',
      message: `src/${dir} may use Three.js maths and BufferGeometry helpers only, not scene or DOM code.`,
    });
  }
  return patterns.length > 0 ? { 'no-restricted-imports': ['error', { patterns }] } : {};
}

export default tseslint.config(
  { ignores: ['dist/**', 'server/dist/**', 'node_modules/**', 'spike/**', '.context/**', '.gstack/**', 'docs/**', 'coverage/**'] },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    rules: {
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_', varsIgnorePattern: '^_', caughtErrors: 'none' }],
      '@typescript-eslint/consistent-type-imports': ['error', { fixStyle: 'inline-type-imports' }],
      'no-constant-condition': ['error', { checkLoops: false }],
      'prefer-const': ['error', { destructuring: 'all' }],
    },
  },
  ...LAYERS.flat().map((dir) => ({
    files: [`src/${dir}/**/*.ts`],
    ignores: ['**/*.test.ts'],
    rules: { ...(PURE.includes(dir) ? purityRules : {}), ...importRules(dir) },
  })),
  {
    // Content found by file name (docs/studio/HOW-TO-WORK.md, "Adding one piece of content"). A prepared
    // scene, `*.scene.ts`, is shell code by its name wherever it lies: it may import what src/app may.
    files: ['src/**/*.scene.ts'],
    rules: { 'no-restricted-imports': 'off' },
  },
  {
    // A content's rules, `*.rules.ts` (src/empire/lights/shared/content.ts), are pure by their name wherever
    // they lie: no clock, no chance but rand(), no DOM, and nothing from the town's drawing or the shell.
    files: ['src/**/*.rules.ts'],
    ignores: ['**/*.test.ts'],
    rules: {
      ...purityRules,
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            { regex: '^@/(life|render|fly|ui|app)(/|$)', message: 'A *.rules.ts is pure rules: it may import core to empire, never life, render, fly, ui or app.' },
            { regex: '^three(/|$)', message: 'A *.rules.ts is pure rules: no Three.js.' },
            { regex: '^\\.\\.?/.*\\.(show|scene)(\\.ts)?$', message: 'A *.rules.ts never imports its drawing or its scene.' },
          ],
        },
      ],
    },
  },
  {
    // The world module may use timers and storage (autosave) but never chance.
    files: ['src/world/**/*.ts'],
    ignores: ['**/*.test.ts'],
    rules: { 'no-restricted-properties': purityRules['no-restricted-properties'] },
  },
  {
    files: ['tools/**/*.mjs', '*.js', '*.mjs'],
    languageOptions: {
      globals: { process: 'readonly', console: 'readonly', URL: 'readonly', window: 'readonly', document: 'readonly' },
    },
  },
  {
    // The Empire beta's two page scripts and the browser test of it (part of which runs in the page).
    files: ['tools/empire-beta/*'],
    languageOptions: {
      globals: { lcParts: 'readonly', caches: 'readonly', AbortController: 'readonly', clearTimeout: 'readonly', sessionStorage: 'readonly', TextDecoder: 'readonly', Navigator: 'readonly', setTimeout: 'readonly', setInterval: 'readonly', clearInterval: 'readonly', performance: 'readonly', fetch: 'readonly', requestAnimationFrame: 'readonly', window: 'readonly', document: 'readonly', location: 'readonly', history: 'readonly', navigator: 'readonly', localStorage: 'readonly', indexedDB: 'readonly', Storage: 'readonly', IDBFactory: 'readonly', URLSearchParams: 'readonly' },
    },
  },
);
