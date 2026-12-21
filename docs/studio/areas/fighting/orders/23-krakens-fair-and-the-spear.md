# Fighting 23 Krakens fair: never at home, rarer for a small fleet, and the kraken spear      (core)
Branch: your Conductor workspace's branch, reset to lights/main first.   Port 5430.
Model: Opus 5.5. No turn cap. Commit after each unit, no attribution lines.

## Derek, 2026-12-19 (his words)
"Decrease the frequency of kraken appearances. It should scale with the strength of your fleet, not just be constant.
Right now you can encounter krakens even in your own harbor. First off, your harbor should be a safe space. That sea area
shouldn't allow spawning krakens. Second, kraken spawn rates should scale with the strength of your fleet, like number of
ships. And add an item to the shop called kraken shot … a one-time use thing that can instantly kill a kraken. Maybe you
click F to use the kraken killer, or a kraken spear, to get rid of a kraken immediately, because right now they're a bit
annoying."

## Where it is
`src/life/lights/fighting/kraken/kraken.rules.ts`: the comment at the top and `KRAKEN`.
- **When it comes:** the sea's deck (`../../sea/met/deck/deck.rules.ts`) deals it when:
  - she has a gun aboard;
  - she has taken the helm at least `sails: 2` times;
  - she is at least `away: 45` columns from her home berth;
  - at least `rest: 300` s have passed since the last kraken.
- **The deep:** past `deep: 220` columns, and more so in rough water or a storm (`wild`), the rest is cut to as little as
  0.15× (45 s).
- **Why it reaches the harbour:** 45 columns from the berth is still inside the home harbour since World 12/15 made home
  a big harbour, and the first boat's fitted gun counts from the start.

## The work
1. **Home waters are safe.**
   - No kraken rises, and none follows her in, within the home harbour's water plus a margin past its mouth. Work the
     area out from the home harbour's real water body (World 12's harbour), not a radius from the berth; any friendly
     harbour she owns is safe too.
   - A kraken chasing her gives up at the line: its arms sink and its head turns away, with the line "It won't follow you
     into the harbour".
   - At the helm, crossing out of home waters says "Open sea" once a sail, and coming back says "Safe waters". Plain,
     short said-lines.
2. **Its rate follows her fleet's strength.**
   - **Strength:** the ships she owns, weighted by kind (first boat 1, skiff 1, cog 2, pathfinder 2, frigate 3,
     galleon 4) plus one for every two upgrade levels across them. Put it in one pure function with a test.
   - **The rest between krakens:**
     - strength 1–2: no kraken at all (her first boat and one small ship are never hunted);
     - strength 3: about 15 minutes of play;
     - shortening smoothly to about 5 minutes at strength 12 and above.
   - **The deep and the weather:** they still shorten it, but gently (×0.7 deep, ×0.6 rough, ×0.5 storm), never below
     2 minutes.
   - Size and toughness already grow with the fleet; keep that.
   - Tell the player once: when the first kraken can come (strength reaches 3), a Missions/hint line says "Bigger fleets
     draw krakens in open water".
3. **The kraken spear** (the Shop on a ship's card: Sea 29's shop, `src/empire/lights/sea/gear.ts`).
   - **Buying it:** a new item, the "Kraken spear". It is unlocked once and then bought per piece; a piece is used up
     when thrown. The rule for unlock prices is a few hundred gold; spears are cheap enough to carry two or three.
     Pieces sit on the ship as a count, not in an equipment slot, so they need no slot.
   - **Using it:** at the helm, while a kraken is up and she carries one, a clear prompt shows: "F Kraken spear (2)". If
     F is already taken at the helm, pick the nearest free key and say why in the Result.
   - **What happens:** the spear flies from her bow on a rope to the kraken's head, or to its middle if the head is under.
     It strikes and the kraken is driven off at once: every arm lets go and sinks, the head sinks, and the water churns.
     Reuse the "driven off" ending (`kraken-won`), shortened, with its hoard, so a spear is a real way to win.
   - **On deck:** the spear shows on her deck while she carries one.
   - **No spear:** if she has none and a kraken rises, the first time only, a line says "A kraken spear from the Shop
     drives one off at once".
   - **Fleet:** when her fleet is out, the spear is thrown from the ship she commands.
4. **Look and feel:** the throw and the kraken's end must read well at full size. Picture a frame sequence and open it
   beside the existing kraken fight frames. Reuse the kraken's own meshes and the game's rope and harpoon pieces where
   any exist; nothing reinvented.

## Scenes
- `ready=kraken-spear`: at the helm in open sea, a frigate with two spears, a kraken just risen.
- `ready=home-waters`: her ship just inside the harbour mouth with a kraken following, which gives up at the line.

## Hard requirements
- **Languages and saves:** every line goes through `t()` with all nine languages. Saves keep working; a save with no
  spears loads with zero.
- **Free build:** unchanged: `node tools/digest.mjs | grep -v '^empire\.' | shasum` stays `78d81893…`.
- **Tests:** targeted tests only, never the whole suite on this Mac (the director runs the gate on GitHub). Write tests
  for:
  - strength and the rest it gives;
  - no kraken in home waters;
  - the chase giving up at the line;
  - a spear used up and the kraken driven off;
  - the shop unlocking and buying spears.
  Typecheck through `tools/turn.sh heavy npm run -s typecheck`. Browser only through `tools/turn.sh gpu`, short runs.
- **Jobs:** no `sleep` or poll loops, and no single job longer than about 4 minutes. Never push, merge or deploy.
- **Result:** write it in this order: the numbers chosen, the key, the pictures and the tests run.

## 5. Added 2026-12-19: more to fit in the slots
Derek: "add more viable items you could buy, like streamlining, better speed, better whatever. Make the boat a little bit
more modifiable. Right now there's not really items you can equip in the slots besides the mortar."

The Shop has net, lamp, long guns, heavy shot, chain shot, fire shot and the mortar (`src/empire/lights/sea/gear.ts`), most
of them guns. Add fittings that change how she sails and lasts, so the slots become real choices:
- **Copper sheathing:** +15% speed. The first cheap item, so there is something to buy early.
- **Topsails:** +25% top speed, −10% turning.
- **Big rudder:** +35% turning.
- **Iron plating:** +40% hull hits, −10% speed.
- **Pumps:** out of a fight she mends one hull hit every 20 s at sea.
- **Swivel guns:** her guns reload 30% faster.
- **Spyglass:** foes, finds and towns show on the chart from twice as far.
- **Big hold:** +50% fish and trade gold she brings in.

Rules for every fitting:
- **Prices:** in the same ladder as the rest (unlock once, then per piece).
- **Shown on her:** each is visible on the ship, e.g. copper at the waterline, plates on her sides, a taller topsail, a
  bigger rudder, a swivel on the rail.
- **Stat bars:** her card's bars (Speed, Guns, Sight, Hull) show the change with the fitting in (a "+15%" beside the bar).
- **Cheap and early:** two or three can be bought before the first fight, so early ships can be built for speed or toughness.

Keep the effects plain: one number each, read where speed, turning, reload and hull are already read. Add a test per
effect and a picture of a ship carrying three fittings beside a bare one.
