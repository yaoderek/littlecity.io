# Fighting 34: raiders steal your gold and run, and you can get it back
Derek, 2026-12-24, on how much it should hurt: "a real threat. between 20-30% of your gold. this is a good idea."
1. **The theft.** A raid or attack that gets through takes 25% of the gold she holds (20% from a small town, 30% in a siege). Today it is 10%, 50 at most (`src/empire/lights/fighting/{tuning,raids}.ts`), and attacks from the sea take none (`town-attack`). No cap in gold. The first raid ever stays gentle.
2. **Seen.** They carry it off in sight: sacks to the boat, a chest on the deck of the ship that has it, a gold mark over her and the sum. One line: "They took 1,240 gold! Sink them to get it back."
3. **The chase.** That ship runs for the edge of her waters for 90 seconds or more, slower than a cog, marked on the map; sunk, all of it floats and is hers again. Her fleet may do it. Away at sea she is told at once, as now, with "Sail home".
4. **Defences stop it.** By the model: with none, about 85% of attacks get through; a town defended as its stage can afford, about 25%. Walls, Towers, Cannons, moored ships: each visibly helps, and hovering her treasury (or the gold's card) says how safe the gold is in plain words.
5. **How often.** About one every 30 minutes of play in all (landings, shelling, night, siege together; now 8 to 12 minutes each). None in the first 20 minutes after she first sails; none while she is idle, reading a card, away or in a boss fight. Owning a first cannon or tower no longer brings them sooner.
6. Nothing else is taken: buildings break and are mended as now, no town is lost.
**Check**: runs of small, middle, great by none, fair, strong defences (as Fighting 30's table), with the share that get through, gold taken, gold won back; old saves; nine languages. Scenes `raid-steals`, `raid-chase`. Fighting 32 (fights without a helm, reach) and Home 33 (prices, pay) work beside you: keep to raids, town attacks and defences.

## Result

Branch `yaoderek/raiders-steal-and-run`.

**The theft.** One ship that has lain off long enough puts a boat ashore (shelling 55 s, night 30 s, siege 55 s; 6 s sooner for each gun of the town's). Four men
run for what earns, fill their sacks and row back. The chest aboard, a quarter of her gold is gone (20% under 16 buildings, 30% in a siege; no cap), and the rest
turn away. Sink the ship first and nothing is taken. A landing's men take the same share. The first raid ever still takes 15 at most and has no chase.

**The chase.** That ship runs for the open sea for 100 s, and longer while a ship of hers is within 18 columns (210 s at most), at 1.1 to 1.6 columns a second
(a cog: 2.2). A chest on its deck, the sum over it, a mark on the map, and the mist parted round it, so "See" always shows it. Sunk by her, her fleet, her
guns or on the beach: every coin is hers again. Far off at a helm, "Sail home" lays her 20 columns behind it. A save made in a chase goes on with it.

**Defences.** Cannons, Towers, keeps and moored ships sink it before the boat is back; each Wall in the men's way holds them 7 s (two at most); in 15% of
attacks the townsfolk drive them off. The hulls that come against more than 3 guns are heavier (5% a gun, 40% at most). The gold's card says how safe her gold
is, what guards it and what would help most; the same line shows on hovering the gold itself.

**When.** One clock for every kind of attack: 25 to 35 minutes of play from the end of one to the next. None in the first 20 minutes after she first sails, none
in a boss fight or with a card open. While she is idle it stands still, and none comes in the first moments she is back. A first gun brings none sooner. The
nations' assaults wait for the same clock.

**Table** (left to itself; TABLE_NOTE):

TABLE

Uneven by town size: TABLE_WORDS
