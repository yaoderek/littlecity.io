# Home 40: good hands

Derek, 2026-12-25: "Undoing a build should give you the block back, especially on a house Or on a special building, like right-clicking on the right special building should give you the block […] Remove statues from the game, they look pretty ass […] You should be able to rotate buildings after placing them by hovering them and clicking R and also
make it more obvious that R to rotate is like a mechanic. Like there doesn't appear to be a hint to do this anywhere. […] it shouldn't just drop one coin, it should drop like many coins, like proportional to the amount. Like for example, if I place the 100k block, I should get like a giant stack of coins that all like
stat and like go to my inventory like one after the other And same with like a bigger Wii field."

Empire only. Four parts, sent one by one as each is ready, in this order.

1. **Whatever she takes back, she gets back.** Undo (Ctrl/Cmd+Z), the eraser and a right-click on something she built: the whole of it comes back at once, visibly: Blocks to the count, a special building to the bar in her hand's reach, ready to be put down again. A right-click on a special building lifts
   the whole building, wherever on it she clicks. By the code this should largely work (`src/empire/lights/shared/blocks.ts`: what is spent is read from the world; `src/ui/lights/blocks-shown.ts`, `gate.ts`), yet he saw it fail: first play it as he does and find where it does not. Try: a house of several Blocks, a house grown by a neighbour, one
   bought with gold, each special building, one just placed and one from an old save, undo after more building, undo after reload, the last one held. Fix the cause, for all of them. A thing that comes back flies to the bar as a small piece, with a sound.
   No free gold: what comes back is the thing, never more than it cost; the 100k block, once opened, does not come back. A drag of the right button that moves the view must not lift anything.
2. **R turns what stands.** Point at any building she placed (house, stall, windmill, a building laid whole, a dock, steps, a cannon) and press R: it turns a quarter, in place, with a small hop. Where a building laid whole does not fit turned, it says so (a shake and a short line) and stays. It is one undo step, costs nothing, and loses
   nothing (levels, stores, ships at the pier).
   **And she can see that she can.** With something that turns in her hand, a small key "R turn" sits by the pointer; pointing at one that stands, the same with "right-click take back". "R turn" joins the keys at the bottom left. On a phone, the turn button there is. Same look as the game's other key hints (`Moor [E]`). At a helm R stays "next ship".
3. **No statues.** Every carved figure and beast that turns up on her plinths, columns, squares, gates and roofs in an Empire (`D19.statue`, `guardian`, the column with a statue, what else you find) goes, in her towns and in the others', in old saves too. A plinth carries its flowers instead; nothing is left as an empty stump. Their guide entries and
   Almanac lines go or are reworded, in nine languages. The wonders (the Colossus) stay. The Free game stays as it is, digest and all.
4. **Money you can feel.** Wherever gold comes in at once (a ripe field, the 100k block, a cargo, a bounty, a find, a raider's hoard, a sale) coins pour out where it was earned, as many as it is worth: a few gold two or three, a big field a good handful, 100,000 a giant heap that spills out, piles up in stacks on the ground, then
   goes to her count one after another in a stream, faster and faster, the count climbing with every coin and each a small clink, rising in pitch, a chord as the last lands. About half a second for a little, three seconds for 100,000; the number of coins grows with the amount but stays drawable (say 3 to 150, bigger coins and bars for a fortune).
   Beautiful in the game's own style: drawn, inked coins with weight, a bounce, a shadow. She can go on playing meanwhile, the gold is hers from the start, many at once join one stream. One pool, nothing made per coin per frame, no frame over 25 ms with the largest heap; still on reduced motion. Steady income still shows no coin.
   One maker for all of them, so nothing keeps a coin of its own. Sounds: ask the sound agent's bank (`src/life/lights/sound/`) for what is there; make the clink if it lacks one.

Free game unchanged (its digest). Old saves lose nothing. Few tests: what comes back for each kind, a turn that does not fit. Words in nine languages. Scenes: `take-back` (a small town with each special building, to click and undo), `turn-it`, `coin-heap` (the 100k block in her hand, a ripe big field beside it).
Home 39 works at the same time on pay, roads, field size and "per minute": not yours.
