# Platform

The engine, speed, saves, the shell, the tools. A shared crew led by the director. This
top section is what every Platform agent reads.

## Direction

- Derek, 2026-12-13: work "efficiently divided among agents"; small content must be "easy things to add for
  a single sub-agent". Platform's job is to make that true: one piece of content is one folder of new files.
- Derek reviews by playing. A frozen frame, a lost save or a link that opens on the wrong thing costs more
  than a missing feature.
- Free build never changes, and nothing here reaches the live site.

## What exists

- Rules, pure and deterministic: `src/empire/lights/**` behind `src/empire/lights-api.ts`.
- Shell: `src/app/main.ts`, `src/app/lights.ts`, prepared scenes `src/app/lights-ready.ts`, `src/app/ready/*.ts`.
- Systems and parts are found by file name (`*.system.ts`, `*.part.ts`; see `src/life/discover.ts`).
- Checks: `npm run typecheck`, `npx eslint <paths>`, `npx vitest run --project unit <paths>`,
  `node tools/digest.mjs`, `npm run perf:edit`.
- A built copy: `npx vite build`, then `npx vite preview --port <your port> --strictPort --host 127.0.0.1`.
- The first director's browser scripts (untracked, read-only for you):
  `/Users/yaoderek/conductor/workspaces/littlecity/prague/.context/wt-lights/.context/join-a/*.mjs`.

## Ground work (Phase 0)

1. (The robot player: dropped, Derek is the playtester.) 2. The freeze. 3. The rules split by area. 4. The shell and the words untangled, the
slot rules written. 5. Agent files and context windows (the director).

---

## Log

- 2026-12-13: orders 01–03 started. 01 (the robot player) stopped within minutes at Derek's word: "that
  could just be me… build first, and I'll test and refine". Nothing of it was written.
