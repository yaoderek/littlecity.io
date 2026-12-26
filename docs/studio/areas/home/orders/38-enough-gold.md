# Home 38: enough gold

Derek, 2026-12-25: "add more ways to make money. The early game things like orchards and fields are like extremely ineffective at late game prices. Like, there's no point in building an orchard if it costs 30k to buy a submarine. […] We'll have to add like
scaling, but overall, there just needs to be better buildings and like things that are capable of making money because, like, there's just not enough gold now. The prices are good, but we need to add now corresponding building and exploring
rewards and mechanics to get you the gold to get like upgrades. Because right now, like, players are really broke and it's frustrating"

This wins over the part of the approved economy (`docs/studio/economy/README.md`, Home 33) that kept the town at 1 to 3 gold a second. **Prices do not change.** Raids still take 20 to 30 %. Blocks still come mostly from works.

## Where it stands

`src/empire/lights/home/tuning.ts` RATE: an orchard 0.06 a second (under 4 gold a minute), a theatre 0.22, a whole late town about 3 a second. A submersible is 30,000 + 10,000, an ironclad 60,000 + 20,000. The sea's numbers
(`src/empire/lights/sea/pay.ts` TRIP: 350, 1,500, 4,500, 12,000, 30,000 a trip) assume a full trip of finds, most of them once only; players do not reach them.

## The design (mine; better it where the numbers say so, keep it plain)

1. **What she sells is worth more the more of the world she reaches.** One rule, told in one line on the building's card: every town that joins her (kindly or by force) and every lighthouse lit buys what her town makes, so EVERY building pays more. An orchard placed in the
   first minute is worth keeping at the end, and exploring pays the town for good.
2. **A bigger earner for each stage.** Four or five new buildings, each opened with the next class of ship, each paying itself back in about 12 to 15 minutes of play, each a real gain in its stage. From things she already knows (a fish market on the pier, a counting house, a
   glassworks, a great exchange, a mint): made of the game's own pieces, placed the way every building is, and beautiful. Not bonuses in a list. A further one of a kind pays less, but never nothing.
3. **Idle ships earn.** A ship she is not sailing can trade between her harbours from her card in one click, and by the class of the ship it is good money: buying ships pays back. (Routes are there: `home/realm.ts`, `towns/trader`; see what they pay, and why nobody uses them.)
4. **The sea always has something worth sailing for.** Repeatable, at each stage's water: a merchant's cargo to carry, a bounty on a named raider, wrecks that wash in anew. Use what is there (finds, saved merchants, foes, races) before making anything new. A trip should bring what
   TRIP says, without needing first-time finds.

No new money, no ranks, no hidden numbers. A coin only for one-time things; steady income is seen in gold per second.

## How

First the model (`docs/studio/economy/model.py`): measure what a player really gets on a trip in each stage today (count what lies in each water, once-only against repeated), put that in, and show how broke he is. Then the numbers that fix it. Aim: the town at about half of the
sea's gold in every stage (about 1, 3, 8, 20, 40 a second as each class of ship comes); never more than about ten minutes without being able to buy something worth having; each class of ship at least as early as the approved table says; the campaign still
several hours. Commit the table and send it to me in ten plain lines, then build on without waiting.
Old saves open and never lose gold; what stands pays by the new rule at once. Time away pays as slowly as now. Free game unchanged. Words in nine languages. Ready scenes: a middle town with its new earners; a late one; a ship sent trading.
Send in parts: 1 with the numbers first (it helps every player at once), then 3, 4, and 2's buildings with full-size pictures.
Sea 47 changes piers and the maps at the same time: not yours.

## Result (2026-12-25)
1. **Every building pays a fifth of its first pay more** for each town that joined and each lighthouse lit, what stands in an old save at once. A late town brings about 12 gold a second where it brought 3.
2. **Five buildings that earn**, each opened with the next ship: Fish market (pier or shipyard, 120 gold), Counting house (first ship launched, 200), Glassworks (frigate, 480), Great exchange (galleon, 1,000), Mint (ironclad, 2,700). Each has its price back in 12 to 15 minutes. A second of a kind pays less, never nothing. The Missions name the next one once she has its price. Scenes: `earning-town`, `golden-town`.
3. **An idle ship trades in one click** on her card.
4. **The sea always has work**: a merchant's cargo, a raider with a price on it, rafts of wreckage, each again some minutes later. Scene: `sea-work`.

No price that stood was raised. The numbers and the model: `docs/studio/economy/README.md`.

**Where it misses the aim.** The model's planner, who wastes no minute, has the ironclad at 3.5 h and the last voyage at 6.2 h (aim 4 to 5, 7 to 8); one who sails a third of the time, 4.4 and 7.8 h. Home brings 42, 47, 45, 51 and 56% by stage (aim 35 to 45): the later earners were made big enough to be felt as they stand.
