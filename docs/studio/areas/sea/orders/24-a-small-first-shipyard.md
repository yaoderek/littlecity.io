# Sea 24 A small first shipyard, grown by upgrades      (core)
Branch: `studio/sea/24-small-yard`   Worktree: `prague/.context/wt-studio-sea24`   From: lights/main (`54e1a8aa` or later)   Port 5392.

## Derek, 2026-12-16 (his words)
"It's super hard and annoying to build this initial shipyard. I should be able to build a really basic shipyard out of
just a couple small dock pieces. I shouldn't have to do this giant thing. If you want to upgrade your shipyard to get
new ships, new stuff, that should come from upgrades to your shipyard that you have to build out: you literally build an
upgrade to your shipyard, and if you build it then you have access to more [ships and upgrades]. This initial [four-part]
shipyard is really something you would only use for building bigger ships, and we'll have a lot more ships in this game.
Shipyard building and complexity should correlate to the boat complexity."

## What the player gets
1. **A first shipyard of a few small dock pieces**: e.g. a short slip of Docks out from her shore (your design: as few
   as 3 to 4 Docks, recognised like today's pieces in `src/empire/lights/sea/yard.ts`), which builds the small ships
   (skiff, the small fighting sloop or cog: you choose what the first tier builds). Built next to her first dock or
   anywhere on her shore.
2. **Grown by building onto it.** Each tier is a visible addition to that same yard: e.g. a quay along it → a timber shed →
   a longer slip and a sail loft (today's four parts become the top tier). Each tier unlocks bigger ships in the yard's
   card and higher upgrade levels on the dock card (Slice 05's Hull/Guns/Sails: level 2 and 3 need a bigger yard). The
   shipyard's card shows plainly what the next tier needs ("Add a timber shed beside it: unlocks the cog and level 2
   upgrades"), with a pale ghost of where it goes, the way the guide's ghosts already work.
3. The guide's shipyard mission teaches the small yard (one step: "Build a shipyard: three Docks out from the shore",
   ghost squares, the hand at the Dock) and, once ships are out, a later mission "Grow your shipyard" for the next tier.
   You own the yard steps in `src/ui/lights/guide/half-hour.ts` / `yard-plan.ts` / `todo.ts` (Slice 04d owns the
   rest of the guide; keep your edits to the yard's steps).

## Yours to touch
`src/empire/lights/sea/yard.ts` and the yard's rules, `src/life/lights/ships/yard.system.ts` and its drawing,
`src/ui/lights/shipyard.ts`, `src/empire/lights/sea/upgrades.ts` (levels gated by tier), the yard's guide steps.

## Every order of this batch
Model: Opus 5.5. About 150 turns, stop at 180. Read `docs/studio/HOW-TO-WORK.md` and `STUDIO.md` §3 first. Browser only
through `tools/turn.sh gpu` (two at a time across agents: wait your turn), one short run at 1440 × 900. Free build
unchanged: `node tools/digest.mjs | grep -v '^empire\.' | shasum` prints `78d81893f0ac28b8e2fbbaa8dc179c134e945fb1`,
and `tools/free-graph.test.ts` passes (no Empire code in the Free game). Every player line through `t()` / `*.lines.ts`
in nine languages, same change. Empire old saves need not be kept (must open without throwing). Targeted tests only;
typecheck via `tools/turn.sh heavy npm run -s typecheck`. Prepared `ready=` scenes for what you change, pictures from the
built game in `.context/<order>/`, opened before saying a thing is in. Commit after each unit, no attribution lines.
Four other agents run beside you (Slice 04d, Sea 24, Sea 25, Look 01, Platform 19, each in `prague/.context/wt-studio-*`);
never touch their worktrees. If you must edit a file the order gives another, keep it small and say so in the Result.
Write the Result at the end of the order: what changed, scenes, pictures, what is not done, tests, Asks.
