# Fighting 42: raids when you are home

Derek, 2026-12-26: "it's annoying to get raided while your fleet is gone. So, like, ideally, make it so raids only happen when your fleet is in the harbor and you can actually defend. […] or like less likely. […] it's important, imperative that the user has some defenses and they can go back and like monitor it".

- **No raid, shelling, siege or revenge sets out while her fighting ships are away**, wherever she herself is (at the helm, on the map, looking at the town). Away: most of her fleet's strength is further from home than it could sail back in about half a minute; ships on a trade route or at a mooring elsewhere do not count for or against. Today `seaAttacksOf` lets sea attacks come while she is "only elsewhere" (`src/empire/lights/fighting/rules.ts` `raidTick`, Fighting 30): that goes.
- While the fleet is away the clock stands still; it does not save up. Back home, the next comes no sooner than about three minutes later, so coming home is a rest first, time to mend, sell and build.
- One already on its way as she leaves: it turns back.
- If all her ships are lost or she has none that fight, small raids still come: only what her town's guns can meet, or one longship.
- Said once, the first time the fleet comes home and a raid is due in the next minutes: a single plain line, with the time the bell gives now. So the guard-your-harbour mission still makes sense: guns make a raid at home easy.
- Raids at home may then come a little more surely (so an evening at home is not empty), never more often than now by the clock. Print the raid table again with the new rule: gold lost per hour for one who sails 60%.
Empire only; nine languages; old saves with a raid due simply follow the rule. Few tests: fleet away, clock stands; home, it runs; no fleet, small ones. Scene: `raid-waits` (fleet out, a raid due, sail home).

## Result

- **Away**: more than half of her guns afloat lie further from her home pier than they sail in 30 seconds (a cog 66 columns, a frigate 72), or the ship in her own hand does. Ships on a route or moored at another pier are left out. Then nothing sets out, revenge neither, and the clock stands. The view on another island stops it too.
- **Home again**: the next raid is at least 3 minutes off. The first time one is due within 5 minutes, one line at the top: "Your fleet is home. Raiders may come in about 3 minutes". Once in a game.
- **On its way as she leaves**: ships from the sea turn back if they have not fired, and the same raid comes again later. Not if she sails out to meet them. A longship already making for the beach (its men land within a minute) still lands.
- **No ship that fights**: one ship only: a light brig or a longship by day, a sloop by night. With no gun in her town always the longship, by day. Never a siege.
- **More surely at home**: nothing had to change. A raid that falls due at home already sets out at once; only a landing due by night waits for morning.

A middle town with a frigate and a cog, 60 hours of play each, 12 minutes out and 8 home (60 % sailing). Landings are counted as raids but not as losses, for the rules alone cannot play them out:

| guns | before: raids, gold lost, broken an hour | now | no ship at all, now |
|---|---|---|---|
| none | 1.8, 10 %, 4.1 | 0.6, 7 %, 1.2 | 1.9, longships only |
| 1 Cannon | 1.8, 13 %, 3.6 | 0.6, 5 %, 0.9 | 1.8, 0, 0.4 |
| 1 Long gun | 1.8, 5 %, 3.6 | 0.6, 3 %, 0.9 | 1.8, 0, 0.2 |
| 3 Long guns | 1.8, 0, 2.4 | 0.6, 0, 0.6 | 1.8, 0, 0 |

Scene: `raid-waits`. Tests: two in `town-attack.test.ts`.
