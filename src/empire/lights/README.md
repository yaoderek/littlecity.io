# The empire's rules, by area

`createEmpire()` (empire.ts) builds the `Empire` of `../lights-api.ts`. empire.ts only assembles. The rules live by area:

| Folder | What | Owner |
|---|---|---|
| `shared/` | the save (`state.ts`), the context (`context.ts`), gold and blocks (`ledger.ts`), chapters and goals (`progress.ts`), the great lights (`light.ts`), the look (`look.ts`: `see()`), the clock (`clock.ts`: `tick()`) | Platform |
| `home/` | landfall, settlers, jobs, work and chains, happiness, days and nights | Home |
| `sea/` | sailing, finds, salvage, beacons, bridges, ships and the shipyard | Sea |
| `fighting/` | raids, cannon, battles, squads, Mend, powers | Fighting |
| `neighbours/` | towns, traders, standing, nations and their forts | Neighbours |
| `lighthouses/` | the chain of lighthouses: which is lit, contested or dark, the next and the far one, each one's price, the Great one last (installed after neighbours; its tests in its own folder) | Lighthouses |

Each area has a `rules.ts`: `installX(ctx)` puts the rules other areas call onto the shared context, and `xApi(ctx)` returns that area's members of the `Empire`.

Each area also has a `tuning.ts` for its numbers. `../tuning.ts` re-exports them all, so code outside this folder keeps importing from it.

## The contracts: calls between areas

Every call from one area to another goes through `ctx.<rule>()`, declared in `shared/context.ts`.

- The clock calls these, in this order: home's `ripen`, `woodcutter`, `bigTick` and `cutTick`; fighting's `warTick`; neighbours' `traderTick`; fighting's `raidTick`; home's `boatDue`. Sea's `shipTick` runs before them.
- The look calls home's `discover` and `restaff`, sea's `colOf` and `bridgeGold`, and neighbours' `townOf`.
- The ledger's `allows` calls sea's `bridgeExtra`.
- Home calls neighbours' `dealDone`, `landingAt` and `townOf`.
- Sea calls home's `restaff` and neighbours' `townOf`, and lighthouses' `lighthouseNext`, `lighthouseGold`, `lighthouseRefuses`, `lighthouseReach`, `lighthouseList`, `relightBlock` and `lighthouseRelit`.
- The lights call lighthouses' `lighthouseReach`. A lighthouse's own folder calls `claimLighthouse` from its `<name>.rules.ts`. Any content rule may give a one-time piece with the ledger's `ctx.givePiece(p, n)` (it does not raise the next one's price).
- Any rules may put foes in the world with fighting's `claimFoes(name, list, struck)` (`fighting/foes.ts`) and are told when one is hit; `Empire.foes()` lists them all. The ship's gun (`src/life/lights/sea/acts/gun.rules.ts`) knows where she is only while something tells it each tick: the act does at the helm; a fleet order or a test must.
- Any rules may show her ships to foes with fighting's `claimShips(ctx, name, list)` (`fighting/foes.ts`); the duel and the fleet both ask `shipsSeen(ctx)` for who a foe sees: her ship at the helm first, then each claimed ship once.
- Any rules may ask fighting's `atHelmOf(ctx)` (`fighting/foes.ts`) where her ship at the helm is; null when nobody is at a helm (told within half a second).
- Any rules may hear when the fleet sets a squad ashore with `landed(ctx, fn)` (`src/life/lights/fighting/fleet/fleet.rules.ts`); `fn` is told the squad, its ship, where and when.
- A lighthouse's rules place a band of longships with `placeLongships(ctx, band, n, at, radius)` (`src/life/lights/fighting/foes/longship/longship.rules.ts`) and ask `beaten(ctx, band)` in their claim's `ready()`.
- The gun's `fit` and the duel's `mendHull` answer only at her own pier: the shell says where she lies (`Lying`), and fighting's `offPier` (`fighting/pier.ts`) is the one rule for it.
- Fighting calls home's `awake` and `restaff`, and neighbours' `townOf`, `nation` and `fortOf`.
- `defend(plan, defences, seed)` (fighting/defence.ts) answers a raid plan with the town's own defence.
- Neighbours calls home's `restaff`.
- Progress calls home's `awake`.
- Every area calls the shared ledger (`pay`, `payGold`, `addBlocks`, `blocksLeft`, `held`, `blockPrice`, `givePiece`), `checkChapter` and the lights.

Plain imports between areas: `stanceOf` (`neighbours/towns.ts`) in home, sea and fighting; `fortNow` (`fighting/war.ts`) in neighbours; the look's finders in `home/` (chains, gold, happiness, staff).

## Rules for changing this

- Install order is fixed: shared, home, sea, fighting, neighbours, lighthouses. Installing only defines functions, so no rule runs while the empire is being assembled.
- A rule used only inside an area touches only that area's `rules.ts` and `tuning.ts`. A rule another area calls also needs its line in `Ctx` (`shared/context.ts`) and its name in the area's `Object.assign`. A new `Empire` member goes in the area's `xApi`.
- `gold.ts` at this folder's top level is a one-line re-export. Code outside `src/empire` imports it.
- Tests stay at this folder's top level.
