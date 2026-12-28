# Fighting 49: guns worth fearing

Derek has flown. Their words: "In flying: allow zoom out. Slow the blimp down, it's way too fast. Biplane is too fast too, and glider and firework rocket." "Right now the red line aiming is TERRIBLE and none of the shots are even remotely threatening, the aiming algorithm is way too bad. Not saying make it an aimbot, but make it vaguely threatening. The red line stops at the world border at the ceiling, which looks bad. Also the red line just looks bad. Make it threatening. I don't know how flying games usually do it, but make it look better."

Merge site/fix/next-orders first.

1. Speeds (sky/fly.ts, firework/tune.ts), pushed first with the zoom. Begin from: glider 15 to 10, biplane 23 and 31 pushed to 15 and 22, blimp 9.5 to 5.5, rocket 20 and 29 to 14 and 20, dives and slow speeds with them. Scale turn, gather and answer so each still feels alive and not like treacle; at a lower speed the same turn is a tighter circle, so look at it. Lengthen the times so that each reaches about as far as now. The missile keeps its speed: it is loved.
2. Zoom: the wheel (and pinch) draws the eye back in flight, from today's distance to about three times it, smoothly, remembered for the next flight; for planes, rocket and missile alike. From further back the plane must still read and nothing at the edges be missing.
3. The warning. Drop the line that runs on through the sky. What good flying games do is show WHERE the danger will be, and let the shots themselves frighten. I propose, and you improve on it: a gun that has her in sight glints and tracks her, barrel truly turning; ahead of her, on the way she is flying, a red ring closes at the point where the shell will burst, drawn in our hand like the rings at sea, tightening and beating as it nears; from the gun to that ring at most a short tapered glow that is strongest at the muzzle and fades long before it ends, never a hard bar, never cut off at a ceiling. Then the shot: a glowing shell with a trail that she sees coming up at her, a crack as it passes, and a dark flak burst with splinters, light and a shove of the plane when it goes off near. A burst near does harm by nearness, not only a direct hit. A marker at the screen's edge for a shot from behind. Try two or three versions on film, choose the one that makes you want to turn away, and send me the strip.
4. The aim. Work out why they miss now (the lead for her speed, climb and turn; the shell's own flight time; shots at where she was). They should lead her truly for a steady course: whoever flies straight for two seconds is hit or badly shaken; whoever turns or changes height once the ring shows gets away. Some error, less from forts and warships, more from small craft; several guns take turns as a rhythm, and big ships and forts lay a curtain of small bursts one flies between. Speeds are lower now, so fit range and rate again. Numbers for a glider, a biplane and a blimp over one frigate, three frigates and the Star Fortress, by script: seconds alive flying straight, circling, and weaving. Aim for straight 6 to 10 s, weaving half a minute or more; the blimp takes more hits but can't dodge well, so its bombs must do their work from high up.

Smooth: no frame over 33 ms with twenty bursts in the air. Push 1 and 2 as soon as right, then 3 and 4 together with pictures. One GitHub check each. Look 08 (thimphu) draws a new missile at the same time: its art.ts is theirs.

## Result

### 1 and 2: slower, and the eye drawn back (Flight 01, 2026-12-28)

| | Pace | Pushed | Dive | Climbing | Turn (degrees a second) | Time (s) | A cloud gives (s) |
|---|---|---|---|---|---|---|---|
| Glider | 15 → 10 | | 27 → 18 | 9.5 → 6.4 | 86 → 80 | 45 → 68 | 12 → 18 |
| Biplane | 23 → 15 | 31 → 22 | 37 → 26 | 15 → 10 | 78 → 74 | 75 → 112 | 15 → 23 |
| Blimp | 9.5 → 5.5 | | 11.5 → 6.8 | 7.5 → 4.4 | 36 → 30 | 150 → 255 | 25 → 42 |
| Rocket | 20 → 14 | 29 → 20 | | | 150 → 135 | 5.6 → 8 | |

- Each answers the hand as quickly as before and turns nearly as fast, so its circle is about two thirds as wide.
- **Zoom** (`sky/zoom.ts`): the wheel, a trackpad's pinch, or two fingers off the stick; from today's place to 3.1 times it. Kept in the
  browser for planes, rocket and missile each. Drawn back, the eye stays on her side of walls and hills. What she flies is drawn up to
  half as large again from afar, so that it still reads over a town. A trackpad's pinch now also counts for more at the helm.
- The pin home stood on the plane itself with the runway straight behind her: it keeps to one side.

### 3 and 4: the warning and the aim (Flight 01, 2026-12-28)

**Why they missed.** A shot was laid 1.35 s ahead on her straight way, with no allowance for a turn or a climb, and about a column off
at random. Only a hit within 0.62 of a column counted, and nothing nearer or farther was felt. Each gun fired one shot every 3 s. So a shot
at a steady plane mostly passed by, and it passed without a sign.

**Now** (`sky/guns.ts`, pure, its numbers in `GUNNERY`):
- A gun lays on where she will be when the shell is there: her pace, her climb, and a part of her turn. A turn held over a second begins to
  be read, and after three it is known: circling is no way out. The first salvo at her is wide.
- From the ring to the burst at least 1.2 s. Whoever turns or changes height then is out of it.
- One gun after another, never two at once: a rhythm. A small craft fires one shell, a frigate three, a fort five, spread for flying between.
- A burst harms by nearness, from a whole piece to nothing at two columns, and shoves and shakes to five. One salvo is one hit at most.
- Over 24 columns up the aim loosens. A blimp takes a little over half the harm of a plane.

**Seconds alive** (the game's own flight and guns, 60 flights each, the middle one; 120 is the longest flown; the fortress's 15 real guns):

| At 11 to 16 up | Glider: straight / circling / weaving | Biplane | Blimp |
|---|---|---|---|
| One frigate | 7 / 12 / 120 | 10 / 21 / 120 | 32 / 33 / 35 |
| Three frigates | 7 / 10 / 55 | 9 / 19 / 120 | 20 / 23 / 25 |
| Star Fortress | 10 / 11 / 47 | 10 / 14 / 72 | 15 / 15 / 22 |
| **At 24 up, where a flight begins** | | | |
| One frigate | 7 / 14 / 120 | 12 / 28 / 120 | 32 / 48 / 41 |
| Three frigates | 8 / 13 / 48 | 10 / 25 / 108 | 22 / 29 / 30 |
| Star Fortress | 9 / 10 / 40 | 10 / 13 / 72 | 16 / 16 / 22 |
| **Blimp near its ceiling, 33 up** | | | |
| One / three frigates / fortress | | | 120 / 69 / 16 (straight) |

- At 33 up a frigate reaches the blimp only when nearly under it, so its bombs do their work there. Over the fortress it has about one
  crossing (16 s, some 85 columns): enough to drop its twelve bombs, not to come back.

**What she sees.** The line is gone. The gun turns to her and glints, with a short glow at its muzzle; a deck gun is run out on ships. Ahead of
her a red ring closes and beats where the shell will burst, small ones round it for a curtain. The shell comes up as a slim hot streak,
cracks as it passes, and bursts dark with fire in its folds, splinters, light and a shove. A red point at the picture's edge shows a gun behind.

**Three rings on film:** a plain round one, a spiky one and one of four jaws. The round one looks like a place to fly to, the spiky one like
a prize. The jaws' teeth close on her and say get out: chosen.

**Scenes:** `plane-guns` (three frigates), `plane-fortress` (new: the carrier off the Star Fortress).

**Smooth** (this Mac, one browser): with 18 and more bursts in the air (22 set off at once, again and again) no frame over 17 ms at 1440 × 900.
As a phone (844 × 390 at 2x, emulated) every frame was 17 to 33 ms but for one of 117 to 200 ms at each picture my script took. Not tried on a real
phone. The game's own flights: desktop 17 ms, the longest 33, once 50 (the blimp over the fortress).

**Seen in the game, over three frigates, held mostly straight:** first hit at 6 to 9 s of the flight, 1 to 2 of its three pieces left at 14 s. The blimp
crossed the fortress at 26 to 31 up with 2.2 of its 6 left. The planes' script hit the fortress's towers when flown straight at it at 15 up.

**Also mended:** a burst's and a wounded plane's smoke looked like boulders (finer, burning in its folds, torn sooner). On a phone the pin home and
the edge's red point stood on the bombs' button.

### Afterwards: the harm eased (Flight 01, 2026-12-28)

The table above killed a glider flying straight over one frigate in 7 s: too hard for "vaguely threatening". Bursts take less (one table by plane
and gun, `GUNNERY.takes`), salvos come a little slower, and a held circle is read later and never wholly. The lead, the scatter, the shove and the
smoke are as they were. These numbers replace those above (straight / circling / weaving; 120 is the longest flown):

| At 11 to 16 up | Glider | Biplane | Blimp |
|---|---|---|---|
| One sloop | 19 / 54 / 120 | 20 / 120 / 120 | 82 / 120 / 94 |
| One frigate | 14 / 29 / 120 | 20 / 50 / 120 | 55 / 58 / 59 |
| Three frigates | 12 / 23 / 120 | 15 / 48 / 120 | 33 / 38 / 40 |
| Star Fortress | 12 / 16 / 120 | 15 / 23 / 120 | 32 / 33 / 47 |

- At 24 up nearly the same; at 33 up frigates are hardly a danger, and the fortress is as below (blimp 35 / 37 / 47).
- The blimp crosses the fortress in about 17 s, so it has two crossings. It is too slow for a circle to help it much.

**Look's missile and the carrier's end, seen after the merge.** The merge broke nothing. The carrier's six seconds are as Look drew them: blast, broken
back, planes sliding off, the stern last, the blimp adrift. The missile hid behind its own smoke for its first moments (from before the merge: at
launch the eye drops back further than where the puffs are laid). Its smoke is now not drawn close before the eye.

