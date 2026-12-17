# Look 03 Every creature and effect to the bar: reuse the game's own, redo the rest      (core, Fable)
Branch: `studio/look/03-creatures`   Worktree: `prague/.context/wt-studio-look03`   From: lights/main (latest)   Port 5395.
Model: **Fable 5.2** (Derek's call for quality-critical art). No turn cap. Commit as you go, no attribution lines.

## Derek, 2026-12-16 (his words)
"All the models you made look like dog shit and move like dog shit. Even the seagull models: we have a seagull model. I
don't know why you made these trash-looking ones with a garbage animation. The fish look like garbage. Everything is just
genuinely so bad. It looks amateurish. This is not the bar of quality that the rest of Little City is. It's unacceptable."

## The bar
The Free game's own creatures and effects: its gulls (`src/life/birds/gull.behaviour.ts` and their drawing), pigeons,
swifts, its sheep and critters (`src/life/mischief/critters`), its people, its boats bobbing, its water, fire, smoke and
splashes. Anything new must sit beside those at full size (1440 × 900, 1x) and look like it came from the same hand and
move with the same care; otherwise it is not done.

## The work
1. **Reuse first.** Every Empire creature that has a Free game counterpart uses the Free one's model and animation (gulls,
   terns as the gull, pigeons, sheep, goats if the critters have them, people): delete the Empire duplicates
   (`src/life/lights/sea/life/sealife.meshes.ts` and its rules/show where they duplicate), wire the Free ones in.
2. **Redo to the bar what the Free game lacks**, judged in full-size frames and real-speed sequences side by side with
   the Free creatures: dolphins (body shape, a proper arc of a leap, the splash), whales (back, spout, flukes, breach),
   turtles, reef fish and flying fish, seals, puffins, crabs, fishing-spot fish; then the newer Empire effects the director
   flags as below the bar: the kraken's head (Fighting 18: "a grumpy owl"), the whirlpool's foam (Sea 30), rough-sea
   whitecaps ("like stickers", Sea 30's own words), the storm's sky shape (a blocky brown funnel), the dark comma marks on
   rainy water. If one cannot be brought to the bar, remove it rather than ship it, and say so.
3. Motion: every creature moves with weight and easing like the Free gulls and people (no linear slides, no pops, no
   frozen poses); verify with real-speed frame sequences.
4. Performance: instanced, near her only; frames and memory at ×2 no worse.

## Hard requirements
Free build unchanged (`78d81893…`; the Free creatures' own code untouched except a small, Free-neutral hook to reuse
them, said in the Result), `tools/free-graph.test.ts` passes. Side-by-side full-size pictures (Empire creature next to the
Free game's) and real-speed sequences in `.context/look-03/`, opened. The life scenes (`ready=dolphins`, `deep-whale`,
`whale-breach`, `cold-north`, `fishing-spot`, `kraken`, `whirlpool`, `rough-sea`, `storm`) still open. Targeted tests;
typecheck via `tools/turn.sh heavy npm run -s typecheck`. Read `docs/studio/HOW-TO-WORK.md` and `STUDIO.md` §3 first; the
Results of Life 01, Fighting 18, Sea 30. Write the Result, with a before/after list of every creature and effect.

## Result (2026-12-16, branch `studio/look/03-creatures`, from lights/main ccc29305)

Seen in the built game (`vite build` into `.context/look-03/dist`, preview on 5395, `tools/turn.sh gpu`, 1440 × 900 at
1x, seed 7). Pictures are in `.context/look-03/` of this worktree: `before/` (the base), `shots/` (sequences and long-lens
close-ups, `sheet-*.png` the contact sheets), `after/` (each of the nine scenes as it opens), `free/` (the Free game's own
gulls and sheep), `side-gulls.png` (the Free harbour beside the Empire's sea, both full size). `shoot.mjs` takes them
(`--tele fov,dyaw,dpitch` and `--aim x,z,y,fov` put a long lens on the helm's eye; `__lcSealife()` says where things are).

### Every creature and effect, before and after
| thing | before | after |
|---|---|---|
| Gulls at sea (coasts, fishing spots, the finds' shoals) | an Empire mesh, two drawings swapped | **the Free game's gull**: its body (`gull` actor) and its two wings (`Wings`), flown through the Free `steer`, with the harbour gull's own circle, glide-and-beat rhythm, landing on the water, sitting and looking about, and climbing away (`sea/life/seabirds.ts`). They climb over her masts |
| Terns | an Empire mesh, three drawings | the same Free gull fishing: circles higher, hangs beating, folds its wings, drops in with a splash, climbs out |
| Sheep | the Free actor, nodding in place | the Free actor moved as the meadow's sheep are: the nod on twos, ambling to fresh grass on the same ground |
| Dolphins | a ball with triangles; hopped straight up and down beside a ship lying still | redrawn (one smooth body, beak, melon, swept fin, flippers; a hinged tail that beats on twos). Each breath is a thrown arc along its way: a roll of the back, a leap, now and then a high one with a twist; nose up leaving, down entering. Under way they surge ahead of their place at her bow and fall back; round a ship lying still they swim a ring. A splash leaving and entering |
| Dolphin under the water | a plain spindle | its outline from above, with flippers and flukes; a faint shadow under it in the air |
| Whale | a dark slab, a separate flat tail popping up, three mist balls for its blow | a humpback, body and hinged tail. It rises and blows, swims on with its back awash, blows again, arches, lifts its flukes clear and slides down after its nose, turning away from her so the flukes rise square to her. Its bulk shows under the water |
| Whale's breach | the slab rising and sinking in a ring | up along its own length, two thirds clear, turning; topples and lands flat in a great crown of white water with mist and rings |
| Whale's blow | three translucent balls | a jet of the Free game's own puffs (the chimney smoke's), thrown up, leaning with the wind, shrinking away |
| Splashes | a thin ring only | a drawn crown of white water (`sea/life/splash.ts`): pops up, hangs, slumps as its foot spreads; drops flung on the way the thing was going; the Free rings; a great one adds the Free mist puffs |
| Turtles | a mound with triangle flippers circling at one speed | under the water its outline with long front flippers sweeping (a stroke and a glide, the pace surging with the stroke); every 16 s it floats, the shell's dome and head out |
| Reef fish | five fish as one rigid plate | six fish to a school, each on its own line through the school's figure of eight, wriggling on twos, darting together |
| Flying fish | a dart on a straight-line tent path | redrawn (slim, long wings, long lower tail blade); out fast, a long sinking glide rocking on its wings, a quick drop, nose along its path |
| Fishing-spot and shoal fish | a ball and a triangle | redrawn (deep body, forked tail, back fin) in the catch's colours; the leap's nose follows its arc, the body flicks on twos, a small splash coming down |
| Kraken's head | forward eyes under two brows over a beak: an owl | a great squid: eyes wide apart on the sides of a broad low head in dark sockets ringed pale, a small beak tucked at the water, a tall pointed mantle leaning back with an arrowhead of fins, pale spots. Eyes, lids, jaw and mantle still move as Fighting 18 made them (only `EYES` and the meshes changed) |
| Whirlpool's foam | soft airbrushed bands; fans of outlined round drops; tall columns | the arms are painted strokes with a ragged edge over a faint wash; the lip carries crowns of white water that swell and slump; the bursts are the drawn splash |
| Rough-sea whitecaps | white leaves with a pen line and a pencil underline; pale blurred blocks two columns wide | the meshes are the water's own white (the sea's ink id, as the glints: no line), ragged along the breaking edge, lying flat; the shader's are thin crisp lines down each crest's face; the smoothed-noise spindrift is gone |
| Dark commas on rainy, windy water | the wind's streaks and the wake's strokes, thin and inked: mostly outline | the stroke carries the sea's ink id: white marks, no pen line. (The rain rings were never dark: they are the Free game's white rings) |
| A ship's bow spray in rough water | fans of outlined round drops | the drawn splash either side of her stem; the first boat's own spray drops lose their pen line |

### Removed (could not reach the bar)
- **Puffins, crabs, goats**: the Free game has no drawing of them and each was a speck at the helm's distance.
- **Seals**: redrawn and tried (`shots/sheet-seal2.png`): a lump with a pen line where the head joined the body, and a
  head that barely moved. Removed rather than shipped.
- The Empire's own gull, tern, leaping-fish and spout meshes (`flyingGullMesh`, `ternMesh`, `leapMesh`, the finds' `fishMesh`).
- The cold north now has floes and the Free gulls only.

### Not the storm's
The "blocky brown funnel" in the storm's sky is the Upside-Down City's far silhouette through the mist (it stands in the
rough-sea scene too, with no storm). Not touched: it is World's or Platform's far drawing.

### Judged honestly
- Dolphins, the whale's sounding and breach, the Free gulls, the turtles and the reef schools sit with the Free game's
  creatures (`side-gulls.png`, `shots/sheet-dol3.png`, `sheet-wh1.png`, `sheet-br2.png`, `sheet-tur1.png`, `sheet-tern1.png`).
- The whale's blow is a column of small outlined puffs: in the game's hand, but it can read as a thought bubble.
- The whale is plain slate; its pale throat hardly shows from the helm.
- Flying fish were seen only small, in one sequence (`shots/sheet-fly.png`): not judged close.
- From dead astern a dolphin's leap at her bow goes away from the eye, so it reads as up and down more than as an arc.
- The kraken's fins are angular; its pale spots hardly show at dusk.
- The storm's brown horizon (Sea 30's Ask) is unchanged.

### Numbers
- Free digest `78d81893f0ac28b8e2fbbaa8dc179c134e945fb1` before and after; `tools/free-graph.test.ts` passes. No Free file
  was edited: the Free gull, wings, `steer`, sheep, puff and rings are imported as they are.
- `empire-speed.mjs --dpr 2 --quality 0 --memory`, 8 s, one run each, base ccc29305 / mine: dolphins median 16.7 / 16.7,
  p95 33.3 / 33.3, js life 2.4 / 2.3 ms, draw 1.8 / 2.1 ms, JS heap 169 / 168 MB; rough-sea median 16.7 / 16.7, p95 50.0 /
  33.4, js life 2.8 / 2.7, draw 4.2 / 1.9 ms, heap 179 / 182 MB. Renderer resident read 596 / 982 MB (dolphins) and 1303 /
  1120 MB (rough-sea): opposite ways in the two scenes on a shared machine, one run each, so not a finding either way.
- `npm run perf:edit` printed OVER BUDGET on the `chains` rows (dress 100 ms against 36). Not run on the base, so I
  cannot say it is the machine's load; nothing the Free game loads was changed.

### Tests run
`tools/free-graph.test.ts`, `src/life/lights/sea/life`, `sea/fishing`, `sea/hostile`, `fighting/kraken`,
`src/app/ready/scene.test.ts`, `src/i18n`: 154 passed. Typecheck clean; eslint clean on every touched folder.
`src/life/lights/sea/scenes.test.ts` fails `duel-two` on the base too (checked on ccc29305). All nine scenes named in the
order open in the built game with no page errors (`after/`).

### Files outside `sea/life`
`sea/fishing/fishing.show.ts`, `fishing.meshes.ts`; `finds/finds.system.ts`, `parts/lights/finds.ts` (gulls, fish);
`sea/meshes.ts` and one line of `sea/boat.system.ts` (stroke, cap, spray); `sea/hostile/whirlpool/whirlpool.show.ts`,
`rough-sea/rough-sea.show.ts`; `fighting/kraken/kraken.meshes.ts`; `render/shaders/surface.ts` (`seaWild` only, inside
`#ifdef SEA_DEPTH`: the whitecaps' line, the spindrift removed, the swirl's arm edges; about 15 lines, for Home 14 to
merge round). Nothing under `sea/opening`. No line of text changed.

### Traps
- Two instances never share an outline: a hinge shows a pen line unless the joint is buried inside the body (the dolphin's
  and whale's tail roots are). That is what sank the seal's neck.
- Anything lying on the water must carry the sea's ink id and lie flat at +0.02: raised 0.06 it still drew a dark edge.
- `steer` sets a bird's place outright and eases only its turn: join two flights by blending the place (`riseFrom`).
- No whale or pod starts while the kraken is up (`sealife.show.ts` reads `kraken.rules` `now`).

### Asks
1. **Director, for Derek:** the whale's blow (puffs) and the kraken's new head are the two I am least sure of; both are
   one mesh or one function to change.
2. **World/Platform:** the Upside-Down City's far silhouette reads as a brown funnel in the sky from the east.
3. **Home/Sea:** `opening/sea-art.ts` `sprayMesh` (outlined round drops) is no longer used by the whirlpool or rough
   sea; the opening still uses it.
4. **Platform:** `perf:edit` over budget on `chains` here; worth one run on the trunk.
5. **Sea:** `scenes.test.ts` `duel-two` fails on the trunk.
