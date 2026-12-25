# Home 34: learn the fleet by one small fight
Derek, 2026-12-24: "a tutorial for the fleet mechanics. Once you build your first boat, you should be like, add to your fleet like this … go fight a scripted enemy, like a little long ship, and T to target, and then switch between ships in your command, and then when you die … you'll switch back to your other fleet."
Plays once, when the first ship she BUILDS slides into the water (her mended boat makes it two). No windows of text: one short line at a time with the key drawn in it, the thing itself lit up, and the next line only when she has done it.
(Derek, later the same evening: nothing after the start may order her around; a mission starts only when she clicks it: Home 36. So: when the ship is launched only step 1's one line shows. The rest is a Mission, "Learn to lead your fleet", and starts when she clicks it.)
1. **Join.** The new ship at her berth glows: "Add her to your fleet", a hand on the very button or hover. Done: she casts off and falls in astern.
2. **The target.** Not far off the harbour a small longship is robbing a fishing boat. "Aim at the longship, press T": her fleet goes for it (Fighting 35 gives the target a red crosshair).
3. **Change ships.** In the fight: "Press R to take the other ship's helm", the eye gliding over (R is the key today; not S, which backs her). The chart shows which is which.
4. **What if she sinks.** She must learn it without losing a real ship: the longship is scripted to hurt the ship she steers down to its last bit, and when it would sink, the helm passes to the other by itself, "Your ship is out of the fight. You have the next one", and the first limps home and mends for free. The same passing of the helm must be the rule everywhere from now on: whenever the ship she steers is sunk, a short beat on the sinking, then the helm of the next ship of her fleet, with that line the first times; with none left, home as now.
5. **Won**: the longship breaks up, its chest floats (a real first reward by `docs/studio/economy/README.md`), the fishing boat cheers.
It can be skipped at once ("I know this"), is never asked again, waits if a storm, raid or boss is on, and never starts in an old save that already has a fleet that fought. Under 90 seconds for a new player. On a phone the same with its buttons: there is no switch-ship button there yet, make it. Nine languages. Scene `fleet-lesson`, and played whole headless, also doing everything wrong (sailing away, leaving the helm, sinking the longship before the lesson is over). Rules: `docs/studio/WAVE-2026-12-22.md`.

## Result (2026-12-25)

Built, and played from the click to the win. Scene: `?empire=new&ready=fleet-lesson` (from her first ship's launch).

- **At launch** one line only: "Add her to your fleet" over the ship, glowing, with the hand. Left alone it goes. "Learn to lead your fleet" then waits in the Missions and starts only when clicked.
- **The fight**: take the helm, T (the longship anywhere in sight is enough), R, her ship is out of the fight and the helm passes on, won. About 40 to 60 s by a headless player that knows what to do; no person has timed it.
- **No ship is lost**: at the hit that would sink her she is out of it, sails home and is mended free, and comes back if the fight is still on. Outside the lesson the next ship's helm comes after the same short beat, with the plain line the first two times.
- **"I know this"** at each step that asks something (X at the helm) ends it for good. An old save whose fleet has fired never sees it.
- **Phone**: a button for the next ship, and the hand goes on to "Take the helm" on her card.
- Rules and scene `src/life/lights/fighting/fleet-lesson`, words and hand `src/ui/lights/fleet-lesson.ts`. Played by `fleet-lesson/play.mjs` (`--how leave|away|early|phone|skip`).

Played: right, phone, leaving the helm and coming back, "I know this", never pressing R. (Phone, leaving and "I know this" were played before the last changes to how the hurt ship goes home and comes back.) Sailing off: the player never got far enough, the longship put her out and it was won without R; the rule itself is in a test, as is sinking the longship early.

Weak: the thanks are not seen if the fishing boat is off the screen at the win (so it was on the phone). The hand is missing when the ship it means is off the screen; the line still says the key. Only English was looked at on screen. The longship's place was only seen in this one harbour. Waiting for a storm, raid or boss is built but was not played.
