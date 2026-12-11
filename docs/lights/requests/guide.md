# The guide (branch `lights/x-guide`)

Owner of `src/ui/lights/guide/**`: a gentle hand that teaches Empire by doing, one thing at a time.

## Running note

**Done (2026-12-11)**

- `src/ui/lights/guide/steps.ts`: the steps as data, pure and tested (`steps.test.ts`, 18 tests):
  `{ id, chapter, kind, goal?, aboard?, when(facts), done?(facts), text(facts), point?(facts), look?, card? }`,
  `advance()` (what to show now), `firstThing()` (the single next thing toward the goal), `taughtBefore()`.
  Kinds: `do` (waits, passes the moment it is done by any route), `read` (a small "Next"; passes by itself
  after 9 s only if another step waits), `standing` (the first step toward a goal that cannot be acted on
  yet: stays while nothing else is to be said).
- `src/ui/lights/guide/index.ts` + `guide.css`: one paper note just above the tray (the goal pill's border,
  type and width; above the length stepper on a phone), and the pointer: a soft ring on a thing of the
  interface, a small ink arrow over a thing in the town, a marked square of ground for a House block
  (`spot.ts`, tested). No dimming, no modal; only "Next" takes a click. Put away with the interface (a job,
  the flag's moment) and on the map; at the helm only the steps marked `aboard`.
- Remembered in the empire's save: `state.guide = { v: 1, taught: [...], off }` (written through
  `LightsRun.keep()`). A save without it (or a prepared scene) counts every earlier chapter as taught and
  says this chapter's steps as they are needed. Empire's menu: "Show the guide again" (from the chapter
  being played), "Hide tips" / "Show tips".
- The goal pill (`count.ts`, marked) is always there in every chapter (it used to peek for 6 s from chapter
  2), has a small chevron and a hover, steps aside while a card is open under the count, and leaves no focus
  ring after a click. The town asks (`cards.ts`, marked) leads with "First:" and the single next thing.
- All 55 lines in nine languages (`npm run translate`: 0 missing, 0 stale).

**Hooks in other owners' files (each marked "Guide")**

- `src/empire/jobs/hand.ts`: a job's hand says which job it offers (`data-job`).
- `src/ui/lights/index.ts`: makes the guide, `LightsHost.guide`, `LightsUi.guide`, the `lc-lights-carded` class.
- `src/ui/lights/cards.ts`, `count.ts`, `lights.css`: as above.
- `src/ui/menu.ts`, `src/ui/interface.ts`: the two menu rows (`empire.tips`).
- `src/app/main.ts`: `guideSource()` (the save's state, the job being played, the fire, the wreck).
- Existing names it points at, which must keep their `data-ui`: `blocks-open`, `goal-line`, `asks-open`,
  `guide-button` (the almanac), `rate`, `spar-hand`, `pencil`, `sea-repair`, `sea-helm`, `gun-bubble`,
  `length`, `.lc-item[data-item]`, `[data-drawer="tools"]`.

**Numbers**: targeted tests 197 pass (`src/ui/lights src/app tools/translate`); typecheck and lint clean;
digest without `empire.` lines unchanged (`78d81893…`); `perf:edit` within budget.

**Browser runs (five, all used)**: scripts and pictures in `.context/guide/` (`cold.mjs`, `guided.mjs`,
`play.mjs`; logs `g1.log` … `g4.log`). Own vite on 5247.

**Not done / next**

- The last fixes were made after the fifth run and are proved by unit tests only: the pencil step points at
  the goal alone; the Stall and the Flag have no marked square (the Flag's square was tapped seven times in
  the town scene and no flag was planted: cause not found); the stall's standing note rings the goal.
- No scripted run reached the flag from a fresh start in ten minutes: following the pointers alone earns
  about 70 gold by then (the fisher's hand first shows three minutes into chapter 2; the Stall is 170).
  The stall, fire and flag steps were seen only in the `town` scene. This is pacing, the Rules owner's.
- The settlers' sail has no arrow (its note is said at the rules' `boat` event; the skiff was never found on
  screen at that moment).
- Chapters 6 and 7 have only their chapter marks; The town asks has no "First:" line there.
- Steps never seen in a browser: `no-blocks` after the change, `stall-buy`, `stall-place`, `shut`, `repair`,
  `raid`, `mend`, `cart`, `yard`, `cog` (unit-tested only).
- `src/ui/lights/lights.e2e.test.ts` still says "no tutorial hand" in its comment; not run here.
- The guide's own DOM (`index.ts`) has no unit test; only the pure parts do.
