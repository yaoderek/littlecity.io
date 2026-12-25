# Home 36: a start that teaches three things, then leaves her alone
Derek, 2026-12-24, having played the start: "after the orchard build, that's all fine and dandy. Give the player a little bit of a break, let them fuck around for a bit before hitting them with 'you need to do now, build this windmill, build this bakery'. Feels like I'm getting ordered around at that point and that's the part where I start getting a little pissed off … I don't care to know that a loaf pays more than an apple."
"First start with the tree chop to get more blocks, and emphasize to the player that the areas outside of your territory … tell the player to build a house to light up an area and claim it. Make it clear that you can't build in these areas because you don't have a house, and you have to expand your territory through building on land."
"Chill out on the windmill. Don't have them build the bakery, just windmill and wheat field is enough, make that mission later too, it's not immediately necessary."
"Trigger the mission only when the mission is clicked. After the mandatory market stall it shouldn't automatically move into the next. Also the Almanac position is kind of weird, it blocks the middle. You click it, it brings it up, and if you don't do anything, the mission shouldn't automatically come up."

Builds on Home 32 items 1 to 4. This replaces what the guide does after the orchard, everywhere the older orders say otherwise.
1. **The guided part, short, in this order:** a house; another house; **chop a tree** (click one: Blocks, seen flying to the count); **claim ground**: the land she cannot build on is plainly darker and different to look at, and one line says "You can only build on lit land. Put a house at the edge to claim more", with the edge itself glowing; she does it and the light sweeps outward over the new ground, a moment worth watching (sound, a ripple through grass, the border moving out). Then the market stall and the orchard as today. That is all.
2. **Always, not only then:** holding a piece over unlit land shows the border, the piece refused in red and why, in a few words at the cursor ("Too dark. Put a house nearer"). Never a silent no. A house in hand shows how far its light would reach.
3. **Then silence.** Once the orchard sells, the guide says nothing by itself. No note, no hand, no ring, no card, no next step. She plays. The Missions list on the right holds what she could do, quietly: Mend your boat first. **A mission starts only when she clicks it**; then its hints come, one at a time, and it can be let go of with a click. Finishing one says "done" with its reward and stops: the next is only a new line in the list, with a small dot. When the mend's gold is there, its line glows softly; nothing more. This holds for the whole game after it: go through every step in `src/ui/lights/guide` and `src/life/lights` that raises a note by itself, and list in the Result which still may (danger: a raid, a storm, her ship sinking) and which now wait for a click.
4. **Wheat much later, and smaller:** field and windmill only, no bakery step; offered in the list no sooner than she has come home from her first voyage. Make field and windmill earn by themselves without a bakery (Home 33 in `tbilisi` holds the prices). A bakery stays something she may find. The lines about loaves and apples go, and so does every other line that tells her which goods pay a little more. Home 30's offers (shop, second stall, second bakery) never raise a note either.
5. **The Almanac:** opened only by her click, at the right-hand side beside its button, clear of the middle of the town, never by the guide. It is a line in the Missions, not a step that must be done. At 1280x720 and on a phone as well.
6. **Measure:** seeds 7 and 12, by the guide and by a player who clicks nothing she is not told to: when the silence begins (aim under 2.5 min), and the first sail if she clicks "Mend your boat" at once (still under 5 min). Count the lines shown before the silence: 8 at the most, each under 12 words.
Rules: `docs/studio/WAVE-2026-12-22.md`; nine languages, phone words. Old saves in the middle of a dropped step simply have it no more. A strip of the whole start at full size; scenes `claim-land`, `quiet-start`.

## Result (2026-12-24)
- **1, 2.** The start is a house, another, a tree, new ground, a stall, an orchard: six lines, none over 11 words. Land no light reaches lies in
  dusk; while ground is claimed, and whenever a piece is held near or over it, the light's edge glows gold. A House in hand shows how far its light would
  reach. Held in the dark it is red with "Too dark. Put a house nearer." at the cursor. New light rolls out over about 1.7 s with a run of notes and
  tufts thrown up along its front (`src/render/claim.ts`, `src/life/lights/home/claim/`). The square asked for lies well inside the view and never
  under the Missions. The line is shorter than the order's ("You can only build on lit land. A house claims more."): the pale square shows where.
- **3.** After the orchard only two kinds of step speak by themselves (`Step.says`): the start's own, and a danger. A mission starts on her click,
  its hints one at a time, a second click or the note's cross lets it go; done, it says "Done" and the next is a new line with a small dot. The mend's line
  glows when its gold is there. Not kept in the save: a mission begun is only for the sitting.
  - **Still speaks by itself:** the raid. At the helm, the sea's own short lines, each an answer to what she did or a danger there (aground, a tower
    that has seen her, a fight's signs, a beaten foe, what she fished up), and a price she cannot pay; a town that has joined or been lost.
  - **Waits for a click now:** the mend, set sail, bring something home, her dock, the shipyard's parts, her ship, its helm, the yard's next tiers, the
    iron works, the ironclad, sailing out, the trader, the first cannon, more homes, the wheat field, the windmill, a shop, a second stall, a second
    bakery, the Almanac.
- **4.** Wheat is offered once she is home from her first voyage: a field and a windmill, which pay by themselves. The bakery step is gone, a second
  bakery is offered only to her who has found one. The lines on loaves and apples are gone.
- **5.** The Almanac opens only by her click. It lies at the right under its button on any screen; where there is no room under the Missions it lies over them
  (before, it stood beside the column, over the middle).
- **6.** The robot (`play-start.mjs --first`), which clicks only what it is told, from opening the page, the opening film watched to its end:
  seed 7 silent from 1:39 (six lines), first sail at 4:20 with "Mend your boat" clicked at once (134 s of it the wait for the gold). Seed 12:
  silent from 1:15 (six lines, the longest 11 words), first sail at 3:59 (138 s of it the wait for the gold). Both before `fix/next-check` was merged in;
  after it, seed 7 is under sail at 3:49. The hand "Take the helm" comes by itself once she is mended. Her small card had come up over the first boat and taken
  the click on her helm: it stands beside her now.
  **The mend is 50 gold, was 150** (`BOAT_REPAIR`): bread, a shop and a second stall used to earn it; the first stall alone brings about 0.35 a second,
  which is seven minutes for 150. Home 33's model should take this in.
- Tests that pinned the old guide are deleted; `quiet-start.test.ts` and `claim-spot.test.ts` hold the new rules.
