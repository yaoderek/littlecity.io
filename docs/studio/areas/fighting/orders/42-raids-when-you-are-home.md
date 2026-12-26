# Fighting 42: raids when you are home

Derek, 2026-12-26: "it's annoying to get raided while your fleet is gone. So, like, ideally, make it so raids only happen when your fleet is in the harbor and you can actually defend. […] or like less likely. […] it's important, imperative that the user has some defenses and they can go back and like monitor it".

- **No raid, shelling, siege or revenge sets out while her fighting ships are away**, wherever she herself is (at the helm, on the map, looking at the town). Away: most of her fleet's strength is further from home than it could sail back in about half a minute; ships on a trade route or at a mooring elsewhere do not count for or against. Today `seaAttacksOf` lets sea attacks come while she is "only elsewhere" (`src/empire/lights/fighting/rules.ts` `raidTick`, Fighting 30): that goes.
- While the fleet is away the clock stands still; it does not save up. Back home, the next comes no sooner than about three minutes later, so coming home is a rest first, time to mend, sell and build.
- One already on its way as she leaves: it turns back.
- If all her ships are lost or she has none that fight, small raids still come: only what her town's guns can meet, or one longship.
- Said once, the first time the fleet comes home and a raid is due in the next minutes: a single plain line, with the time the bell gives now. So the guard-your-harbour mission still makes sense: guns make a raid at home easy.
- Raids at home may then come a little more surely (so an evening at home is not empty), never more often than now by the clock. Print the raid table again with the new rule: gold lost per hour for one who sails 60%.
Empire only; nine languages; old saves with a raid due simply follow the rule. Few tests: fleet away, clock stands; home, it runs; no fleet, small ones. Scene: `raid-waits` (fleet out, a raid due, sail home).
