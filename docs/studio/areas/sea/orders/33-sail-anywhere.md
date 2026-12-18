# Sea 33 Sail anywhere; sailing clears the way; a friendly town lit by talking to it      (core)
Branch: the Conductor workspace's own branch, reset to `studio/sea/33-anywhere` (from lights/main).
Model: Opus. No turn cap; commit after each unit, no attribution lines.

## Derek, 2026-12-18 (his words)
"I don't like how you get turned away from sailing and exploring the map if you haven't lit up an area. This really limits
the exploration and chokes off the flow. You should just be able to sail, honestly, infinitely. It shouldn't limit you
based on whether you've conquered an area. For some areas it's unclear how to even build there: for a friendly town,
unless you conquer it, you're not even able to have the area lit up; if you just talk to them it should auto-light that
friendly town. You should be able to sail anywhere: you just push into the mist, and the only areas you can't go are the
borders of the map. The fog may exist, which is fine, but you shouldn't be turned back by limitations, and you should
continuously clear ways of light as you explore."

## What the player gets
1. **No turn-back anywhere** but the chart's edge: remove the lamp-reach limit, the dark-water "turn back" note and arrow,
   the heavy sea that holds her, and any rule that stops a ship for unlit water (Sea 20 `turnback`, the voyage's reach,
   `horizon.ts`, the helm's limits; the fleet follows the same). At the chart's edge only, a soft stop with a plain line.
2. **Sailing clears a lasting lane of light**: as she sails, the mist round her track clears (Sea 25's explored lane, made
   stronger: the water and coasts within sight of her track show in colour, saved), so exploring visibly opens the map
   behind her. Building still needs her own lit land (unchanged).
3. **Hailing a friendly town lights its area**: talking to a friendly town (the existing hail, E) lights the town's island
   round it (a town light, as a lighthouse's), so its coast shows and she can build near it per the existing rules for lit
   land; say plainly what she can do there.
4. The guide's and the Missions' words that mention turning back or the lamp's reach are fixed in nine languages.
5. Danger stays: whirlpools, storms, patrols, towers and the kraken are what make far water risky, not an invisible wall.

## Hard requirements
Free build unchanged (`node tools/digest.mjs | grep -v '^empire\.' | shasum` → `78d81893f0ac28b8e2fbbaa8dc179c134e945fb1`),
`tools/free-graph.test.ts` passes. Scenes: `ready=open-sea`, a new `ready=far-sail` (her ship well out in unexplored mist,
sailing on), `ready=hail-lights` (a friendly town just hailed, lit). Pictures from the built game. Tests for: no turn-back
away from the edge, the lane saved, the hail lighting. Memory and frames no worse with a long explored track. Targeted tests;
typecheck via `tools/turn.sh heavy npm run -s typecheck`. World 15 (moving home toward the middle) runs beside you: keep
out of `src/world/big/`. Read `docs/studio/HOW-TO-WORK.md`, `STUDIO.md` §3, Sea 20, 25 and 26's Results first. Never push,
never deploy. Write the Result at the end of this file.
