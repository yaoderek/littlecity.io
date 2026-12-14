# 11 hands wanted, told            (core, by eye)
Model: Opus   Branch: studio/home/11-hands-wanted-told   From: lights/main with Home 09 merged
Cancelled 2026-12-13: Derek wants no worker mechanic at all (Home 12). Starts: never. About 90 turns: stop at 105
whatever is left, with the Result written.

## Why (Derek, 2026-12-13, playing)
"How does Hands wanted as a mechanic work? I don't even understand how this works. It just says hands
wanted. I don't know how to get people to go there. It's just not clear at all. I'm hella confused."

The rule today (`src/empire/lights/home/staff.ts`, `tuning.ts`): every 3 people living in her homes make 1
worker (`PEOPLE_PER_WORKER`). Workers go to her workplaces oldest first, each to the nearest by walk within
40 steps (`WORK_REACH`). A workplace left without one is shut and wears "Hands wanted". New people come
only to fill empty, reached homes. So the answer is "build a House", and nothing on the screen says so.

## What the player gets
She sees at a glance how many workers she has and how many her places want, and a shut place tells her
exactly what to do: build a House (or say why the one she has does not help), and it then opens by itself.

## Done when
Seen in the built game at 1440 × 900, each picture opened, in `.context/home-11/`. A commit after each line.

1. **Before any change, look.** `ready=works` and `ready=town`: find a Hands wanted board, tap it, read the
   count. `before-board.png`, `before-tap.png`, a line each on what a new player would understand.
2. **The workers counted.** Beside the people on the count: workers in use and wanted, "Workers 4/6", drawn as
   the people figure is drawn (match its size). Red-tinted while any place is shut. A tap on it rings every
   shut place for a few seconds. `workers.png`.
3. **The board says what to do.** The board's words name the fix: "Needs a worker: build a House" (the
   tray's House ringed when tapped, as a wish's tap rings its piece). Where homes have room but no one can
   reach them, or the place is beyond a worker's walk, it says that instead ("No home within reach: build a
   House nearby", "Your homes are empty: link them to the pier with a path"). One source: the rules say
   why a place is shut (add the smallest `why` to what the rules hand the view; tests for each reason).
   `board-house.png`, `board-far.png`.
4. **It opens, seen.** When a House fills and a worker goes to a shut place, the board comes down, a person
   walks there and the place opens with a small moment (the coin or a puff, not a card). `opens-1.png`,
   `opens-2.png`.
5. **The guide says it once.** The first time a place shuts, the guide's note explains it in one line (every
   3 people give a worker; build a House). In the logbook's To-do as a step while any place is shut.
6. Every new line in nine languages. Old saves load. Targeted tests (`src/empire/lights/home`,
   `src/ui/lights/guide`, files you touch), `src/ui/lights/lights.e2e.test.ts` once at the end, typecheck and
   eslint on your files, the Free build line unchanged.

Lines 2 to 4 are the order.

## Yours to touch
`src/ui/lights/{wanted,count,index}.ts` and css, `src/ui/lights/guide/**`, the logbook's files,
`src/life/lights/work/shut*.ts`, the smallest addition to `src/empire/lights/home/staff.ts` and
`lights-api.ts` (the reason only: never who is staffed or the numbers).

## Read
`docs/studio/HOW-TO-WORK.md`. `docs/studio/areas/home.md` (top). `src/empire/lights/home/staff.ts`,
`reach.ts`, `src/life/lights/work/shut.ts`. The Result of `09-the-logbook.md`.

## Not in this order
How many people make a worker. Placing workers by hand. The taught trades.

## Result   (the builder fills this in, then stops)
