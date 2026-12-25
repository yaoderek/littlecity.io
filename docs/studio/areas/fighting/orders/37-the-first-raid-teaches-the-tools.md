# Fighting 37: the first raid teaches the tools
Derek, 2026-12-24: "on the first raid, have a tutorial that introduces the player to tools. The one-use lightning, bomb and nuke, and you can use them to stop a raider's ship as well."
1. **A gift, there and then.** As the first raid's film glides back (`film-raid`, one unbroken shot), she is given one lightning, one bomb and one Big One, held up once as other new things are ("New: Lightning"), and the raid is far enough out to leave her time: the ships slow in their approach until the first lightning is thrown or 20 s are gone.
2. **Taught by doing, three short lines at most.** The pointing hand on the Tools tab, then on Lightning: "Strike their ship". The lead ship glows under the cursor; click: a bolt comes down on it, mast split, sails burning. Then the bomb: "Drop it on the next one", with the place it falls shown on the water, a big soft help in aiming for a moving hull this first time. The Big One is only named: "Save this for when it's bad." She may use anything in any order, or nothing: the hand goes the moment she acts, and nothing waits on her. It is danger, so this lesson may speak up by itself (Home 36 allows that); it is said once.
3. **They work on ships, always.** Any raider or enemy afloat or on the beach, in every raid from now on and at sea in the town's view: lightning takes about a third of an ordinary raider and sets it burning; the bomb sinks a small one and cripples a big one; the Big One clears the bay. Fair by the ship's size, bosses barely scratched by the first two. Not her own ships' guns' equal: scarce, so they matter. Thieves with her gold can be stopped so too, and a sunk one gives the gold back, on land or water. Her own houses can be hit by a careless bomb: that is her fault, and funny.
4. **One use each, and she sees how many.** The count stands on the tool. More come from: the shop or a works for gold (numbers from `docs/studio/economy/README.md`, dear enough that ships and guns stay the real defence), treasure, and a raid beaten. None left: the tool says where to get more in a few words. Look first at how powers are earned today (chapter, lighthouse powers, `powers`): one system, not two; keep what an old save has.
5. After the first raid is over, won or robbed: one line that points to the lasting answer, a Missions entry she may click ("Guard your harbour"), nothing more.
Scenes: `first-raid-tools` (the gift, ships coming in), `bolt-on-ship`. Nine languages, phone. Check with `tools/check.sh`. Rules: `docs/studio/WAVE-2026-12-22.md`, its last section first.

## Result

**What she sees.** As the first raid's film glides back (a landing has no film: 4 s after its sails are in sight), a Lightning, a Bomb and a Big One
fly to the bar, "New: Lightning". The ships come on slowly till she throws the first, or for 20 s. The hand goes to Tools, to Lightning, to the lead ship:
"Strike their ship". A bolt splits its mast and it burns. Then "Drop it on the next one", with the ring where the bomb falls on the water and a wide help in
aiming. The Big One is only named: "Save this for when it's bad." Any order, or nothing. Said once; if her Cannon beats a landing before she threw anything, the
next raid shows her. After the raid, won or robbed, "Guard your harbour" stands in the Missions till a Cannon or an armed ship of hers does; a click
puts the Cannon in her hand.

**On ships, in every raid and at sea in the town's view**

| | small raider (8 hits or fewer) | bigger | a boss |
|---|---|---|---|
| Lightning | a third, 4 hits at most; mast gone, burning, half its pace for 20 s | the same | 1 hit |
| Bomb, 3 columns round | sunk | 60%, 14 hits at most | 2 hits |
| Big One, 26 columns round | sunk | sunk | a quarter |

None of them ever finishes a boss. A thief sunk this way gives the gold back once. Her own houses can be hit by the bomb; her own ships are not.

**One system.** They are the powers she already had (`powers`): old saves keep what they hold, and the count stands on the tool. More: gold, on the tool itself
(100, 500 and 4,000, each 15% dearer than the last, Home 33's numbers); a raid beaten gives a Lightning, a siege a Bomb; each treasure dug up gives a Bomb.
None left: "None left. More for 100 gold, or beat a raid".

**Scenes**: `first-raid-tools`, `bolt-on-ship`. Nine languages.

**Shared files changed**: `src/life/mischief/director.ts` and `src/ui/mischief.ts` (an `aim` hook, null in the Free game), `src/empire/lights/fighting/rules.ts`
and `shared/context.ts` (`closeRaid` takes `prize`), `src/life/lights/sea/treasure/treasure.rules.ts`, `src/ui/lights/{index,tray,new-block}.ts`.

**Checked** on GitHub with `tools/check.sh`: typecheck, lint, the Free game's digest, and the tests of the tools, powers, town attack, raids, treasure and lines.
New tests: `tools.test.ts` (gift once and kept in a save, a boss never finished, a sunk thief pays back once).

**Pictures looked at**, 1440x900: the whole lesson at sea, the bomb sinking a brig, the Big One clearing three.

**Mended after the director's look**: as she takes the Lightning with none of their ships in view, the view glides once to the lead ship; ground markers
lie under the bottom bar and every card (all such markers, not this scene's only); the hand waits till the last tool's name is gone.

**Then looked at**, 1280x720 and a phone's 390x844: the glide, the flames on a struck ship, the lesson at a landing (scene `raid`), the phone. A landing of one
ship already hurt by a Cannon can sink from the first bolt: then the bomb's line is skipped and the Big One is named.

**Not seen**: the phone note's even margins, set after those pictures.
