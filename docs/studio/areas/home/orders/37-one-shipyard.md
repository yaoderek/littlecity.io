# Home 37: one shipyard; unlock a ship, then build it
Derek, 2026-12-24: "I don't know why the submarine and the boatyard are different, because boatyard and shipyard should literally be the same thing … consolidate both, combine their shops. The boatyard as an individual building needs to be removed. Building a shipyard is cheap, but then it costs a lot of money to unlock the new ship. You have to first unlock a type of ship before building it. The cog can come unlocked first, but then you have to unlock the frigate, galleon, submarine, etc., with a good amount of gold."
1. **One building, the Shipyard**, one card, one shop. The Boatyard goes from the bar, the Almanac, the Missions, the guide, the translations. In an old save a Boatyard becomes a small shipyard where it stands, with every boat, fitting and build under way kept.
2. **One list of ships**, small to great: each a good picture of the hull, its name, and what it is FOR in five words ("Dives under, fires a missile"). Locked ones are shown as dark shapes with their price: the wish list is half the fun. Unlocking plays a proper moment: the drawing unrolls, the hull lights up.
3. **Unlock once with a lot of gold; then build as many as she likes, much cheaper, with some Blocks.** The cog comes unlocked. The yard itself is cheap. The numbers come from `docs/studio/economy/README.md` and Home 33: the price of the stage's FIRST ship stays what the model says, split about three quarters unlock and one quarter build, so a second frigate costs a quarter and fleets become natural. The ten light boats sit between the great ships by what they do, the submarine near the ironclad. Adjust `model.py` so that it still gives about 8 hours and the first two hours stay as approved; say what changed.
4. The yard need not be grown part by part to reach a ship: size of the yard may matter only for how big it looks. If a growth step still stands in the way of a ship, remove it: gold to unlock is the one gate. Say in the Result what the tiers did and what became of each thing.
5. Everything that sold or named boats in two places is one now: the B menu at the helm, a ship's card, the dock card, selling, the shop's items.
Nine languages, phone. Old saves tested: a yard at every tier, a Boatyard with a build under way, a fleet of light boats; nothing owned is lost or must be unlocked again (whatever she already has is unlocked). Scenes: `shipyard-shop`, `ship-unlock`; delete the Boatyard's. Rules: `docs/studio/WAVE-2026-12-22.md`, its last section on checks first.

## Result (2026-12-24)
**The one shop works.** One Shipyard, one card, 17 ships small to great. Each kind is unlocked once with gold, then built at any yard for about a quarter of the price and some Blocks. The skiff and the cog come unlocked. Scenes: `shipyard-shop`, `ship-unlock` (presses the frigate's button itself), `next-ship`.

**Prices, unlock + build (Blocks):** cog 0 + 600 (25), frigate 2,900 + 1,000 (85), galleon 14,250 + 4,750 (315), submersible 30,000 + 10,000 (500), ironclad 60,000 + 20,000 (1,200). The rest: `docs/studio/economy/README.md`. The galleon went up from 16,100 to 19,000, because the second frigate of its stage now costs 1,000, not 3,900: the stage stays at 20,000 gold and 400 Blocks. No stage's sum changed, so `model.py` still gives 8.3 h and the same first two hours.

**What the yard's tiers did, and what became of it**
| Tier | It gated | Now |
|---|---|---|
| 1 slip (4 Docks) | the skiff | builds every unlocked ship |
| 2 shed | the cog, upgrades level 2 | looks only |
| 3 long slip | pathfinder, upgrades level 3, the Dry Dock | looks only; the Dry Dock asks for a shipyard and two ships |
| 4 quay | the frigate | looks only |
| 5 sail loft | the galleon | looks only |
| 6 iron works (Iron City) | the ironclad | looks only; still asks for the Iron City |

Upgrades cost what they did; no yard level is asked. Missions no longer tell her to grow the yard, only to mend a slip that lost a Dock.

**Choices of mine to look at**
- The ironclad is on sale from the start for 60,000: with gold the one gate, winning the Iron City no longer opens it. The city still gives its treasury and its iron plate (+1 Hull, +1 Guns).
- The harbour charter's discount is on building, not on unlocking.
- A ship owned once, sunk ones too, stays unlocked.

**Old saves**, tested: a yard at each of the six tiers; a Boatyard with a build under way and a fleet of light boats. Every ship she has is unlocked, the build goes on, gold and Blocks are taken once. An old Boatyard works as a shipyard where it stands and keeps its boathouse look.

**Looked at:** the shop, the unlock and a frigate laid down, on desktop and phone.
**Polished since:** the ships in the shop and in the unlock are drawn from their real hulls (`node tools/ships/pictures.mjs`, no browser; `public/ships`, 0.8 MB, loaded when the shop opens). Run it again when a hull changes. Seen in English, German and French. A galleon and an ironclad were laid down on a slip of four Docks: it works, and the ironclad's keel reaches far out over the water.
**Not yet:** the other six languages in pictures; anyone playing it.

**Merging into `fix/next-check`:** one small conflict, the order of two import lines in `town-attack.rules.ts`.

**Checked on GitHub** (`try/tbilisi`): typecheck, lint and the Free game's digest pass. 244 of 254 tests pass. Nine of the ten failures are `tap-words.test.ts` (`firstboat.sail`, `missile.aboard`), already mended on `fix/next-check`. The tenth, `scenes.test.ts` "night opens and plays", ran past its 60 s; it passed in the check before, with only a type annotation between them. It was started again, and the answer is not read: GitHub refused all calls (hourly limit).
