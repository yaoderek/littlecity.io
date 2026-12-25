# Neighbours 10: towns that talk like people, and remember what you did
Derek, 2026-12-24: "a lot of the dialogue is kind of weird. It's like, hail this … it'll say like, oh, we make red". "it should be more obvious when you're antagonizing. When you first fire on a town that's friendly, they'll be like, We'll remember this, buddy. And then later on … a callback … Haverstock is back for their revenge. That way you can actually have consequences to your actions in the world."
1. **Say it like a person.** Go through every line spoken to the player in Little Empire (towns, traders, crew, raiders, guide; `*.lines.ts` under `src/life/lights`, `src/ui/lights`, `src/empire/lights`). List each with where it shows, then rewrite the stiff ones: short, warm, plain, a bit of humour, one idea a line. No "hail", no "We make red". A line tells her something she can use ("We've got more wool than we know what to do with. Trade you?"). Button words are plain verbs ("Talk", "Trade", "Ask them to join"). Each town has a voice of its own: give the towns 5 or 6 temperaments (gruff, chatty, nervous, proud, dry, sweet), picked by the town's name so it always speaks alike. All nine languages, written naturally in each, not word for word.
2. **The first shot is noticed.** A shot that comes down on or beside a town (not merely fired somewhere near) is an act against it. First: people run, a bell, and the town says it to her there and then ("Hey! We'll remember that."). Its mood drops plainly: its flag and its name on the map change. Second: it shoots back and will not trade. A shot meant for an enemy ship near a town must not count: measure where it lands.
3. **And comes back for it.** A town she wronged and did not make up with sends its own ships against her home some 10 to 25 minutes of play later, under its own colours, with its name: "Haverstock is back for revenge". This is a raid like any other: use Fighting 34's raiders who steal and run (`davis`, read its order and code), never a second raid system, never two raids at once, sized to her stage. Beaten, it is over and the town is wary but quits; left alone, it comes back once more. Conquered towns' neighbours may speak of it.
4. **Making up.** A gift of gold or a good it wants, by its own button, says plainly what it does ("Say sorry: 200 gold"). It answers in its voice, the raid is called off.
5. **Remembered kindly too.** A town she helped (sank its raiders, mended it, traded long) says so when she next comes by, and once sends a ship to help when her home is raided.
Saved; old saves load with every town as it stood. No new meter on the screen. Scenes: `town-first-shot`, `town-revenge`, `town-sorry`. Economy numbers: `docs/studio/economy/README.md`. Rules: `docs/studio/WAVE-2026-12-22.md`.

## Result (2026-12-25, branch `yaoderek/towns-talk-and-remember`)
**What changed**
- **Lines.** All 138 line files read; every line and where it shows is in [`../10-lines.md`](../10-lines.md), the rewritten ones with their old words. 158 English lines are new or rewritten, each in nine languages, with phone wording where a key is named. No "hail" and no "We make red" is left on the screen. Lines that already said something useful were kept, so was the guide's opening, which is in Derek's words.
- **Voices.** Six (gruff, chatty, nervous, proud, dry, sweet), picked by the town's name: `src/life/lights/towns/voices`, `src/empire/lights/neighbours/voices.ts`.
- **First shot.** Counted where it lands. The people run, a bell rings, the town says so, its flag goes grey and the map says "(upset)". Second: red flag, "(angry)", no trade, and a cannon run out on the pier that fires back.
- **Revenge.** Its own ships in its own sails, by name, through Fighting 34's raiders. Beaten, it is over; left alone, it comes once more.
- **Sorry.** "Say sorry: 200 gold" at its pier. On a phone the button shows the price. The raid is called off.
- **Kindness.** It thanks her when she next comes by, and once sends a ship when her home is raided.

**Numbers.** Sorry costs 200 / 700 / 2,200 / 6,000 / 15,000 gold by stage (`pay.ts`). Revenge comes 10 to 25 minutes of play later, at least 10 minutes from any other raid. A shot counts on the town or within 2 columns of it, unless an enemy is within 5 columns of where it fell. All in `neighbours/tuning.ts` `MEMORY`.

**Fixed on the way.** A trader's load still paid three minutes of gold; the economy order says one, so a load now pays about a third of what it did. Two tests still held old economy numbers (the Wave's price, what thieves take).

**Scenes.** `town-first-shot`, `town-revenge`, `town-sorry`, and two more: `town-thanks`, `town-ally`.

**Seen in headless pictures.** All five scenes on a computer; the sorry button on a phone in German; `town-sorry` in Japanese. **Not seen:** the revenge raid's two endings (rules tests only), the other languages on screen, the sounds.

**Not done.** Conquered towns' neighbours do not speak of it (the order made it optional). The gift is gold only, not a good the town wants.
