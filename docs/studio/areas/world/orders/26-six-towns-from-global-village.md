# World 26: six towns from Global Village, as ports of the sea

Derek, 2026-12-29: "can you add these buildings from creative data just across the map or along the continents? there's definitely empty space. you can give them interactables as well (like a town, just like Haverstock, with their own items)" "these would be great small towns. make em like Haverstock with custom items, traders, etc. also they're all roughly the same size but you can make them extend a bit larger, like the wheat field one the fields can extend to a whole hillside; the colosseum can have houses nearby, etc."

Derek's pictures: `/Users/yaoderek/conductor/workspaces/littlecity/prague/.context/wt-lights-preview/.context/director/towns/town1.png` to `town5.png` (the first shows two towns). All six are from our own showcase generator, so their recipes are here: `server/showcase*.ts` (ids below; kit: `showcase-kit.ts`). Start from the recipe itself, not from the picture. Pictures of each: `/Users/yaoderek/conductor/workspaces/littlecity/prague/.context/showcase/`.

## The six

| Recipe | Its name here | How it grows larger | One thing to do there | Its own item |
|---|---|---|---|---|
| `santorini` | Kalliste | The crescent goes on round the bay; islets, windmills, a lower harbour. | Sail into the bay and moor under the cliff; the whole town lights its lamps at dusk. | Blue sails: a new look, and ships turn faster. |
| `arena` | Marmora | Houses, a market street and a harbour round the colosseum. | The arena's challenge: three fights at sea off its harbour, one after another, each harder; the crowd cheers. | Champion's pennant: more gold for every ship sunk. |
| `wheat` | Goldacre | The fields run over a whole hillside of a continent, the town in their middle, barns and a mill. | A harvest run: carry its grain to a named port for good pay. | Golden seed: her own fields pay more. |
| `great-wall` | Longwatch | The wall runs on over a continent's ridge, tower after tower. | Light its first beacon: fire goes from tower to tower along the ridge, and the waters it can see are drawn on her map. | Signal fires: enemy ships show on the small map from further off. |
| `tidal-abbey` | Saint Maren | Sandbanks, a causeway, a fishers' hamlet across it. | Ring the abbey's bell: all her ships near it are mended. | Pilgrim's lantern: a sunk ship of hers costs less to raise. |
| `cunchao` | Drumhill | Terraces and villages on the hills round the pitch. | Watch the match: the village fills the stands, a goal, and coins are thrown to her. | War drum: ships that follow her load faster. |

The table is mine to be argued with: if an item repeats one there is, or a deed needs a system of its own, change it for something as good made from what the game has (races, cargoes, patrols, the stall, area marks), and say so.

## What makes each a town

Everything Haverstock has: a pier she can moor at, a name and its area's discovery with its reward, a voice and the townspeople, its own trader and stall (`src/life/lights/towns/stall`, `rounds`) with its own item always on the gold cloth till it is bought, joining her empire and paying her, missions that lead there, its picture on the map. Its item is sold nowhere else.
Everything is the game's own blocks, and breaks anywhere.

## Where

In the empty stretches Derek sees, spread from near home to far out, so that a player always has one not far ahead: two within reach of an early boat (Kalliste and Goldacre), two in the middle waters, two far out. Goldacre and Longwatch lie along the continents, on their slopes; the others may be islands of their own. Clear of guarded wonders, enemy waters and the ways between the lights. Each is seen from far off by one outline of its own.

Prices and gains by `docs/studio/economy/README.md`: the further out, the dearer and the better. No gold loop between ports.

## Saves

Derek plays an old save and must see these towns in it. Where the sea or the land is empty and holds nothing of hers, an old save gets them too; where she has built, her pieces win and that town is left out. Say how you do it before you build it if it needs a new landing number.

## Limits

Frames and memory as now, on Auto and on a phone's size: a far town must be cheap (they are 1,000 to 3,000 pieces each, so say what each costs). Making the world no more than a second slower. Free's digest unchanged. Nine languages. Few tests.

## In this order

1. **Kalliste, whole**: the town, its trader and item, its deed. Push it, with stills from the helm by day and at dusk and from above, and a scene `kalliste` sailing in. I publish it at once.
2. Then Marmora, Goldacre, Longwatch, Saint Maren, Drumhill, each pushed as it is done; do not wait for a word between them. A scene each, by its name.

## Results

All six stand, each with its post's own town code laid as it was built (`src/life/lights/towns/ports/<id>/town.ts`, codes in `codes.ts`), on empty water or slope; a save made before gets them where nothing of hers stands.

| Town | Where | Joins | Deed, gold | Item, gold | Blocks / floors | Scenes |
|---|---|---|---|---|---|---|
| Kalliste | 484,184 | 1,500 | the evening, 900 | Blue sails 1,200 | 427 / 169 | `kalliste`, `kalliste-evening` |
| Goldacre | 140,282 | 1,500 | the harvest run, 1,600 | Golden seed | 782 / 1,845 | `goldacre`, `goldacre-harvest` |
| Marmora | 722,580 | 6,000 | three fights, 800 + 1,600 + 3,500 | Champion's pennant 3,000 | 3,572 / 1,038 | `marmora`, `marmora-arena` |
| Longwatch | 132,536 | 3,000 | the beacons, 1,500 | Signal fires 1,200 | 1,434 / 73 | `longwatch`, `longwatch-beacons` |
| Saint Maren | 910,210 | 12,000 | the bell, 4,000 | Pilgrim's lantern 9,000 | 855 / 249 | `saint-maren`, `saint-maren-bell` |
| Drumhill | 210,786 | 6,000 | the match, 2,800 | War drum 2,800 | about 1,600 / 1,240 | `drumhill`, `drumhill-match` |

Moved to make room: the Sirens' `north-east` and `corner` spots, the Kettle (whirlpool), the north end of the Iron Fleet's `anchorage` patrol. No ice floes in a port's waters.
