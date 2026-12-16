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

## Result (2026-12-16)

**Done.** The first shipyard is four Docks, two by two, out from the shore. It grows by building onto it, one piece a
tier, each tier building a bigger ship and opening higher upgrade levels:

| Tier | Built onto it | Pieces | Builds | Upgrades |
|---|---|---|---|---|
| 1 | the slip: Docks two wide, two out, nothing beside it | 4 Docks | skiff | level 1 (needs no yard, as before) |
| 2 | a small house (timber shed) behind the slip's head, House 2 × 2 | 4 Houses | cog | level 2 |
| 3 | the slip run out to six | 8 Docks | pathfinder | level 3 |
| 4 | a dock along the shore beside the slip's head (quay) | 8 Docks | frigate | |
| 5 | a tall house (sail loft) behind the quay, beside the shed | 8 Houses | galleon | |

Each tier needs the one before (a loft with no shed is still tier 1). Today's four-part yard is tier 5. The yard's
key is its slip's land end, so it never moves as the slip is run out and ships keep their yard. A short slip with any
dock beside it (her pier, a quay's end) is never a slip.

- Rules (`src/empire/lights/sea/yard.ts`): tiers, `yardLayout` (where every part goes from the slip), `growOf` (the
  next tier's columns). `SHIPS[kind].slip` in `sea/tuning.ts` is now the tier she needs (1–5); a yard's `slip` is its
  tier, so the rules' offers, `buildShip`, the duel's "cheapest ship" and the card all read it unchanged. The base
  game's old yard counts as tier 2. `Yard` gains `tier` and `grow`.
- Upgrades (`sea/upgrades.ts`): `UPGRADE_TIER` [0, 2, 3]; `upgrade()` answers `'yard'` when her best yard is too small.
  The dock card says "Level 2 needs a small house at your shipyard" in place of the price.
- The yard's card: a ship it cannot build yet is her name, price and what it needs ("Needs a small house at the yard",
  or "Needs a bigger shipyard"); at its foot "Grow your shipyard" and what the next tier is made of and opens; that
  tier's squares lie pale on the ground (the guide's ghost) while the card is open, and the card stands on the side
  away from them.
- The guide: "Build a shipyard: four Docks, two by two, out from the shore", four pale squares where every later tier
  fits too, the Dock ringed. Once a ship is out and her helm taken, "Grow your shipyard: a small house behind its slip…",
  its squares on the ground (the rules' `grow`), the House ringed; a Missions line "Grow your shipyard · 4 Blocks". The
  tiers after that are the card's to tell. Missions' "Build a shipyard" now costs 4 Blocks and 40 gold.
- The yard's two wrights stay on a short slip (they walked past its end).
- Lines: `src/ui/lights/yard.lines.ts`, nine languages, the pieces said as what they are made of (glossary).

**Scenes** (`src/life/lights/ships/scenes/`, test `tiers.test.ts`): `yard-small` (four Docks, card open, small house's
ghost), `yard-grow` (the guide's Grow your shipyard), `yard-grown` (tier 4, galleon pencilled, tall house's ghost),
`dock-needs-yard` (Hull level 2 waits for a yard). `yard-guide` (Slice's) now shows the four Docks.

**Pictures** (built game, `vite build` + `vite preview` on 5392, 1440 × 900, script `.context/sea-24/shoot.mjs`), in
`prague/.context/sea-24/`: `yard-guide.png`, `yard-small.png`, `yard-small-close.png` (the slip and the ghost close),
`skiff-on-slip.png` (a skiff building on the four Docks), `yard-grow.png`, `yard-grown.png`, `dock-needs-yard.png`.
All read clearly at the usual zoom.

**Tests run** (targeted): `sea/yard.test.ts` (tiers in four facings, key stable, pier and quay never a slip, growOf),
`sea/upgrades.test.ts` (tier gating through the rules with a seen yard), `ui/lights/shipyard.test.ts`,
`ui/lights/guide/` (yard-plan, half-hour, todo, steps), `ships/scenes/tiers.test.ts`, `duel.test.ts`, `stage4.test.ts`,
`ships/yard.test.ts`, `ships/dock.test.ts`, `tools/free-graph.test.ts`, `i18n/content.test.ts`; typecheck and lint clean.
Free digest `78d81893…` unchanged. `src/app/ready/ships.test.ts` "shipyard: chapter 5" fails (chapter 3 not 5) on
`3f97ee64` before this work too: not mine. `perf:edit` is over budget in every part on this busy machine, `resolve`
(untouched) included; what this adds to a look is one more pass over her Docks and a few columns per yard.

**Files outside the order's list, kept small:** `src/empire/lights/shared/context.ts` (yardList `grow?`),
`shared/look.ts` (grow per yard; old yard = tier 2), `lights-api.ts` (Yard `tier`/`grow`, `'yard'` why),
`sea/tuning.ts` (ship tiers), `sea/rules.ts` (tier passed to the upgrade), `life/lights/ships/start.ts` (card's slip
source = tier), `ui/lights/dock.ts` + `dock.css` (the waiting level), `ui/lights/guide/index.ts` (Slice 04d's:
`yardNow` reads the rules' `grow` once a yard stands, ~15 lines), `duel.test.ts` (yard 0 → 1).

**Not done:** no new drawing per tier beyond the pieces themselves (the quay's crane, timber and sail come with the
quay as before). The 'shipyard' listed scene still builds the four-part yard (tier 5), fine as the top tier.

**Asks**
1. Chapter 5's goal line (`src/empire/lights/shared/chapters.ts` and the nine locale files) still says "a long dock
   into the water, a dock along the shore, a small house and a tall one, set touching": any yard counts now; it should
   say "launch a ship from a shipyard" (owner of chapters / i18n).
2. The kit's crates (the "Gun · 250 gold" pill) stand on the free Docks nearest her berth, so they land on the
   shipyard's slip when it is beside her pier (`src/life/lights/sea/start.ts` `byBerth`): seen in `yard-small.png`.
   They should keep to her pier's own Docks.
3. `half.slip`, `half.quay`, `half.shed`, `half.loft` in `half-hour.lines.ts` are no longer said; Slice 04d may drop them.
4. Building the quay before the slip is run out to six makes the four Docks part of a longer quay (the yard is lost
   until it is taken up). The guide and the card never ask for that order; a later pass could hold the short slip.
