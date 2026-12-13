# Fighting
Raids, cannon, ship guns, boarding, landings, squads, Mend, powers. Every Fighting agent reads down to the rule: 60 lines at most. Orders: `fighting/orders/`.

## Direction (Derek's words; newest first)

- 2026-12-13, after fighting the sloop on the dev site: "I enjoyed the combat, but I'd rather have it be
  click-based combat. You have a circular crosshair of the cannon impact radius, and you can look around
  the ship… limited in how far it could go on your screen, but you could turn your cursor all around to
  shoot." Orders 10a and 10b: her gun is aimed by her cursor; the ring below is then only for guns nobody aims.
- 2026-12-13, the campaign: "Random raids from the ocean… you have to fight them off. You can help fight
  them off playing god with the mischief power-ups, or you can literally man the cannons and shoot them
  off, maybe in third person too, but they will automatically defend as well if you have cannons built, or
  if you build a castle your guards will help defend you."
- 2026-12-13, the fleet: "You can command a fleet as in you just click a spot and your fleet goes there, or
  you click the boats you want to control and click a spot and they'll sail there, and then you click
  shoot and they'll all shoot that one thing… very simple fleet command."
- 2026-12-13, the lighthouses: "Sometimes the lighthouses will be guarded by enemies… different types of
  enemies, and some of them should be actually kind of hard, that will require significant investment into
  shipyards." "It shouldn't be the same type of gameplay every time: some lighthouses could be heavily
  walled off so you can't just use traditional tactics… or it's just a lot of enemies… or requires
  intervention from you with nukes or whatever." The Great Lighthouse "is kind of your boss fight".
- 2026-12-13: "The fighting mechanic: first off those mechanics [have to be] really good, so you have
  probably a whole team working on that stuff. But not only that, there's a lot of nuance to it": at sea,
  random bandits, sea monsters.
- 2026-12-09: "Eventually we will have boats with cannons." Clicks at the helm must act.
- 2026-12-09, his decisions for the design: fights are hands-on; the worst an enemy does is burn the town;
  nothing rebuilds by itself; Mend costs blocks or gold; powers (lightning, bomb, nuke) are bought with gold
  as one-time things; "cannons: yes".
- 2026-12-09: barracks and an armoury "train troops who go out and conquer for you, passively: you're the
  active one in creating the buildings that lead to them being spawned"; "war runs by itself and you can
  join"; "you build your empire either through peace or through war".
- Earlier: "Viking raids that take your gold"; the town's mischief tools as defence "that still wreck your
  own town".

From the design (section 11): enemies attack only while the player is playing; an assault is sized so the
town's own defences save about half and the player's hands save the rest; nothing is destroyed for good.

## The core (decided by the Survey, 2026-12-13; every number and the detail are in `fighting/orders/02` to `09`)
- **One gun, one way to aim, third person always.** The nearest foe in reach wears a ring; a click on another foe moves it. The ring is wide when the gun first bears and draws tight in two seconds as the crew lays the gun; a hard
  turn, hers or the foe's, opens it. A click, E or Enter fires; the ball lands inside the ring: tight hits, wide gambles. The same on a town's Cannon and at a helm, where guns bear only off her sides. The view is behind and above
  the gun or ship, with gun, crew, water and foe in one picture: never along a barrel.
- **The raid.** Only on the town she is looking at, in daylight; never while she is at a helm or in another fight. A bell 60 s before they beach (a friendly town's warning 30 s before the bell), striped sails off the shore they
  will land on, and one paper line naming that shore by her nearest building. Raiders carry torches, go in pairs, are ashore 60 s at most and fire one building a pair (the first raid: three raiders, one building); gold taken is 50 at most.
- **The town defends itself; her hands save the rest.** A Cannon in reach fires by itself over her own roofs: one ball in two hits, three sink a longship. A castle's troop (Free build's keep or walled yard) and a squad at home each
  drive one party back to its ship. What is built saves about half. She adds a manned gun (tap the Cannon, pick the foe, wait for the tight ring) or a power from Tools, which still wrecks what of hers it lands on.
- **The end, and losing.** Within 5 s of the last raider aboard, sunk or thrown in the sea, one paper line stays 8 s: what was saved, then what was lost. Bell to end line: two minutes, never over 2.5. Only buildings burn; a ruin
  keeps its shape, its people sleep by the fire, its gold stops. Nothing mends by itself, nothing is gone for good. Mend once they are gone (Tools, Mend, tap the ruin): 1 block for 3 burnt squares, or gold at 80% of those blocks. A
  first raid lost outright is 2 blocks and 15 gold: under two minutes of the town's gold.
- **One ship against one ship** (how Wreckers' Rock is won). Her gun against the sloop's, four hits each. The sloop's ring is drawn round her ship too: she sees the shot coming and spoils it with a hard turn. A boarder shows
  grapnels for 6 s: turn away or hit her. Twenty columns off, the fight is over. At her fourth hit she does not sink: no sail, no gun, home to be mended. A beaten sloop strikes her flag and, taken alongside, is the player's.
- **Fleet command, from the view above, no panel.** A click on her ship picks it, on another adds it; the flag pill at the pier, or A, takes all; Esc drops all. Then a click on water: they sail there; on a foe: all close and fire
  until it is beaten; on a foe's shore: the squads aboard land. Squads ashore are sent the same way, by ground and bridges. Unordered ships fire at what comes in reach. One helm may still be taken.
- **The lighthouses' guards, by order.** 4 Wreckers' Rock: 02, 05 (gun, duel). 6 Red Fort: 06, 09 (fleet, squads landed). 7 Iron Wall: 09 (squads over a bridge). 8 Anchorage: 06 (many foes). 9 Sealed Light: 08 (the Big One breaks
  stone).

## Slots (one entry = one new folder under `src/life/lights/fighting/` of `<name>.rules.ts`, `.show.ts`, `.lines.ts`, `.test.ts`, `.scene.ts`, found by file name as in `sea/met/driftwood/`; its scene opens on it in use against a foe)
- **A raider** `raiders/<name>/`: their ship, their 60 s ashore, their bill. **A defence piece** `defences/<name>/`: price, what it does at the bell by itself and in her hands, reach drawn. **A ship's weapon** `guns/<name>/`: reach,
  bearing, reload, what a hit does. **A power** `powers/<name>/`: price in minutes of her gold, one use, what it does to a foe and to her town. **A squad** `squads/<name>/`: price, people, what it does at home and landed.

## Known faults (seen 2026-12-13 in the built game at 12073e0f; times and pictures in order 01's Result)
- **Raid**: the Cannon never fired; the manned gun looks along its barrel at houses and never saw the ship (12 shots, no hit); the bubble slid and the missed tap built a block; a 7 s warning in small ink; the end line came 206 s
  after it, bare ink for 5 s; Mend is sold while fires still start; a raid runs unseen at home during a sea fight. ~~Raiders cannot land at a terraced town.~~ Not re-checked: Mend charged under cloud; the frozen frame.
- **Sea and war**: "click the water" shows no reach and no fall of shot (44 clicks sank one of five; two cogs of three lost in 117 s); boarded with no word and no way out; taken ships not kept; an assault is not told from a raid;
  `ready=fleet` is two cogs overlapping; the barracks is a pin with no word or price; a placeholder fort. ~~No way to send the fleet.~~

---

## What exists (the first build; replaced piece by piece by orders 02 to 09)

- Raids: `src/life/lights/raid/`, `src/life/raid/`, `src/life/cannon/guns.ts`; rules `raids.ts`.
- The fleet, the sea fight, the landing: `src/life/lights/battle/` (`battle.system.ts`, `fight.ts`);
  rules `war.ts`. Barracks and squads: `src/life/lights/pieces/barracks.system.ts`.
- Scenes: `ready=raid`, `barracks`, `assault`, `fleet`, `seafight`, `landing`, `relight`.
- The art review that failed the raid: `docs/lights/art-3.md`.

## Card ideas (seeds only)

Torch-bearers; a ram; fire ships; a raider chief who must be thrown; a chain across the harbour mouth; a
watchtower that sees sails sooner; grapeshot; a bell that calls the town to arms; a rescue of a neighbour's
town under raid.

## Share of the campaign

About three hours of play, most of it against the three nations.

## Log

- 2026-12-13: brief written from the first build's notes. No survey yet.
- 2026-12-13, Survey (order 01, at 12073e0f): every fight played in the built game; times and pictures in the order's Result.
- Seen: a raid that ran 206 s from warning to end line with its Cannon silent; a manned gun that looks along its barrel at houses;
  a sea fight of blind clicks; a landing that plays itself for 110 s; raids running unseen at home during both.
- Decided: one ring that draws tight for every gun, third person; the raid as a plan of times the rules make before anything is
  drawn (bell 60 s out, ashore 60 s at most, end line within 5 s); built defence saves about half; beaten ships are crippled, never sunk;
  fleet command as pick, then click water, foe or shore; five slots under `src/life/lights/fighting/`.
- Orders written: 02 the ship's gun, 03 the raid, 04 the town's defence, 05 the duel, 06 fleet command, 07 raiders and
  defences, 08 weapons and powers, 09 squads; each an `a` (rules, Opus, no browser) and a `b` (seen, Fable, browser).
  02a and 03a start at once, side by side.
