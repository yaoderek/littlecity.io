# Defence: running note

## Stage 3 (chapter 4, "Not alone"), branch `lights/3-defence`

**Done**
1. **Raiders out of the mist** (`src/life/lights/raid/raid.system.ts`, `voyage.ts`, `ledger.ts`). On the rules' `raid`
   event the base game's raid plays: one longship per `ships` (one sent a frame, planned inside a scan box 44
   columns round the treasury: about 15 ms a ship on the 256 map, not 400), the band shared out (`bandOf`), each
   coming from the open water nearest `from` (the fleet 5 columns apart), its way cut to what can be sailed in
   `landsIn` and the rest held on the horizon (`Raid.holdFor`), leaving the way it came. Warned: the bell at once,
   with the first horn. They land for the treasury (the biggest earner's `at`, else the flag; else the raid's own
   town hall / biggest house), torches out; the people, the guns and the brigade answer as in the base game. Each
   longship carries a `RaidGold` (hull 3: scorched, burning, sunk; a ball or a bolt one hit, a bomb two).
   A raider thrown by the Hand, blown off his feet or struck is out: once up he runs for the sea and swims off
   (14 columns out, then gone). When the last ship's raid ends, `raidOver(id, { repelled, burnt, stolen })` once:
   `burnt` = buildings (not trees) ruined or burning that were not at the start; `stolen` = a ship got away with
   gold aboard (looters reached the treasury and were not sunk or driven off); `repelled` = every ship sunk or
   driven off with nothing. No beach reachable, or the town never ready within 20 s: reported at once, nothing lost.
   Nothing is saved: a reload mid-raid leaves the rules to close it (their 300 s).
2. **Nothing rebuilds by itself** (`defence.system.ts`, `Director.paidMending`). The town never begins a mend;
   what was paid for (scaffolding up) the builders see through; trees still grow back. The brigade is unchanged
   (well, fountain, or the shore, as the base game has it).
3. **Mend costs** (`pay.ts`, `Director.gate`). A Mend click: the building's damaged squares → `mendPrice` →
   `payMend(…, 'blocks')`, else `'gold'` → the repair edits → the shell's `see()`. Refused with
   "Not enough blocks or gold to mend this: {gold} gold". Already paid (scaffolding up): free.
4. **The Cannon** (`defence.system.ts` runs the base battery `src/life/cannon/guns.ts` in Empire; sounds lifted to
   `cannon-sound.system.ts`). Crewed within 5 s, fires on longships in range 16. **Manning a gun**
   (`src/empire/jobs/gun.ts`): a paper bubble with a sight over each gun while a raid's longship is about (or a tap on
   the gun) → the jobs' frame glides down behind the breech; pointer aims, a press fires (3 s reload), the ring on
   the water shows where it lands (lead the ship), a miss throws a spout and says Short / Over / Wide, a hit shakes
   the view and says "A hit!", the last hit "Sunk!". Esc / Leave, or 2.5 s after the raid, steps back.
5. **Powers spent** (`pay.ts`): Lightning, the Bomb and the Big One go through `usePower` before they act; refused
   with "No lightning held: buy a strike first" (bomb, Big One likewise). In Empire a bought bolt comes down where
   it is sent (the street, the shore: it throws whoever is beside it), and is never refused after it is paid.
   The Hand and the Mallet are free.
6. **The shell** (`src/app/lights.ts`, marked blocks): `touched(play)` on pointerdown / keydown / wheel (in
   `runLights`); `startLightsDefence` registers the gun job and the bubbles (called from `main.ts` beside
   `startLightsJobs`, `defence?.frame()` after `jobs?.step`, `window.__lc.defence`).
7. **Tests**: `src/life/lights/raid/{ledger,defence,voyage,cannon-sound}.test.ts`, `src/empire/jobs/gun.test.ts`
   (21 tests): a raid reported once (two ships, one sunk, a thrown raider routed, a later reset), no rebuilding in
   Empire and Free build's unchanged, Mend paid before repair and refused, powers not held not used, the gun's aim
   (elevation for a distance, the lead on a moving ship, the miss words).

**Seams in base files** (each inert in Free build; `node tools/digest.mjs` identical before and after)
- `src/life/raid/raids.ts` `Summon`: optional `band`, `reachable`, `route(site)`, `made(raid)`.
- `src/life/raid/raid.system.ts` `start()`: applies them (three lines).
- `src/life/raid/site.ts`: `PlanOptions.reachable` / `landingsOf(…, reachable)`: land on the part with the most doors
  that has a shore (Empire's terraces). The all-parts scan keeps to the scan box.
- `src/life/raid/raid.ts`: `swimOut` (Infinity in Free build); the 48s in `wayOut` and a swimmer's cut read the map's size.
- `src/life/cannon/guns.ts` `groundAt`: the map's size, not 48.
- `src/life/mischief/director.ts`: `paidMending = false`, `gate = null`, one line in `mendTick`.
- `src/ui/mischief.ts`: asks `director.gate` before Lightning, Bomb, Big One and Mend act; Empire's bolt on open ground.

**For Interface** (`src/ui/lights/**`)
- Put Mend and the powers on the tray in Empire: the tools are the Mischief tools `mend`, `torch`, `bomb`, `nuke`
  used through the usual `mischief.use` (the gate does the paying). When a power is refused, offer to buy
  (`buyPower`) there.
- Mend's price at the cursor: `mendQuote(stage, cell)` from `src/life/lights/raid/defence.system.ts` →
  `{ squares, blocks, gold, paid, with: 'blocks' | 'gold' | null }` or null (nothing damaged). Also
  `window.__lc.defence.mendQuote(cell)`.
- The menu's Rebuild switch means nothing in Empire (paid mending always runs): hide it there.
- The base raid's scene card "Raiders off the coast! Watch / Not now" shows in Empire: keep it as the raid's
  warning or replace it (it is the raid chain's `scenes` note).

**For World / Town / the orchestrator**
- **Raids reach only what can be walked to from a beach.** On seeds 7 and 3 the fire's terrace (height 2) has no
  walking link to any beach (height 1): a town built only there is never landed on (the raid is reported at once,
  nothing lost). Raiders landed in the browser check only because houses were put on the beach level. Needs a way
  up from the landing beach to the fire's terrace (carved steps, J17, or a path the town lays), or the
  first raid never shows Gate 3's "raiders ashore with torches".
- Longships come from `from` and go back into the mist; whether they are drawn under the mist is Look's.

**Numbers**: hull 3 hits; swim out 14; fleet 5 apart; plan box ±44; give up on an unready town after 20 s;
the shortest way in 10 columns.

**Checks**: the tests above; `npm run typecheck`; eslint on every file touched; `node tools/digest.mjs` the same
402 lines before and after (`.context/defence/digest-*.txt`); two browser runs (`.context/defence/raid.mjs`,
seed 7, 1440×900): two longships in, one burnt and sunk by the crews and the player's gun ("Sunk!"), one beached
and its band ashore; the worst life frame after a raid began 32 ms.

**Not done**
- `tools/translate/lines.test.ts` fails on two Rules lines (chapter 4 and 5 goals) with no translations: the Rules
  owner's to add.
- Sacks dropped by beaten looters are kept (`sacksOf`) but nothing draws them in Empire (gold is the rules').
- A building mended by the player and then undone keeps the payment.
