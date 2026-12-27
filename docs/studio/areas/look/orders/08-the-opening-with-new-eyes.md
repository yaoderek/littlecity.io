# Look 08: the opening film, with new eyes

You did not make this film, and that is why it is yours. Derek, 2026-12-26: "fix the jitter problems and the sharp cuts […] it keeps making the same mistakes. I want a new set of eyes on this problem and do a new pass and like new review, make sure it's really like studio quality with some of the original notes that I gave".

The bar: a trailer by Fortiche or Studio Trigger, that happens to run in a browser. It is the first thing every player sees.

## What Derek has said, in Derek's own words, oldest first
- **2026-12-17 00:48** I'm another agent go and fix the intro. Like the intro cutscene, it's like very abrupt where like you're like sailing and then suddenly just like jumps up and like falls like and like just like falls onto the shore and it's kind of like bad. Maybe like have like a wave or something push it onto shore like just make it more natural, make it look better. The lightning doesn't look very good either. It's not like actually lightning or anything. It's genuinely just like a red and white flash. It just like doesn't look that good. So like if you could polish it up and make it look better, it'd be much nicer. Because this is like kind of the visual hook to the game, right?
- **2026-12-25 04:39** Yeah, one thing I want you to do is maybe like redo the like the opening. Like right now it's like not majestic. It's not like awe-inspiring. It's just kind of like oh like okay this is just what it is. It's not like holy shit like this is like fucking insane, you know? Like I want like the intro to be like what really lures you into like little city like like it's gonna be like super cinematic. It's gotta be like fucking like mind-blowing. I don't know like part of me wants to maybe do like a like a like a sort of view of the whole map so they get a sense of how massive everything is and it's like like a sense of the world and maybe like an intro cutscene and the storm should be like ridiculously dynamic. The right now is just kind of like okay like a wave a wave whatever like it should be insanely dynamic, insanely fast-paced super crazy like alluring almost like a fucking cinematic trailer but like animated in the current style like it should be really beautiful almost have like artistic elements like it shouldn't look like just gameplay it should have like like literal art like an animation kind of think like the like flotish or like studio trigger type shit like like some just crazy beautiful stuff that really allures like I think the intro is like really important
- **2026-12-25 08:57** intro frames are good but they feel very disconneted like an indvidual thing rather than a cohesive animation. i like the storyboarding make it more cohesive and unified. add some text
- **2026-12-25 08:59** wait i liked the shots like i like all 12, i jsut think they should be conitnuous and connected and not cut so strongly
- **2026-12-25 09:02** and also make sure from final shot to it washing ashore i want this to be cointnious
- **2026-12-25 09:59** remove all text cards except for the little empire at the end. make the wave crashing final scene a bit faster its a bit sketchy still how it ends up into the gameplay area maybe smoother transition instea of just fogging the lens.
- **2026-12-25 10:01** theres a weird freeze from the eye disappearing to the wave.
- **2026-12-25 10:25** chanfge the little empire text i dont like current font.
- **2026-12-25 21:39** Another piece of note for like the intro agent. The big thing that I don't like is like, okay, so from the scene where you see the kraken, like. Like the first shot where you have like the tentacles coming out of the water is great, but it low-key needs to happen sooner because you're like kind of wading through it. It's like, okay, it like flashes once and it gets like halfway up and it flashes again, it's all the way up. These could be like shots that are like pretty quick, like as in the lighthouse's turn can be like much faster and you can put these shots kind of quicker back to back. And then from there, like the movement of the wave, okay, the kraken flies under, and then you see the kraken's eye in the water. This is super great and super excitingThen, when the actual tentacles start coming down, it just looks like random movement. It's very clunky. It doesn't look like a structured like actual tentacle. I like the collision where the big tentacle hits the boat. That one's like okay, but then there's like weird white fluff particles instead of like an actual impact frame, which doesn't look as good. And then the other tentacles movement just like it looks very random and haphazard, and it doesn't look like it's a cohesive scene. It just looks like random, like 3D objects that are just like basically barely hitting the thing. And then from there, it should like literally pick up the boat and like throw it into the tsunami wave, which it doesn't do right now. And then when the boat is like at the tsunami, like the big tsunami comes up, and the whole scene freezes for a second. And then the boat is at the bottom of the tsunami wave, but really should get carried up into the middle. It should shift your POV. There should be like shaking and frames. You should feel like you're in the boat almost, not like literally in the POV of the boat, but like just being swept up by the wave as well. Except right now, you're kind of like a kind of faceless character, and you don't really feel like you're in the boat. And then, also, like, still, like, the tsunami wave just like kind of appears, and then like it transitions to the boat being washed ashore, but it doesn't actually show how the boat gets washed ashore, which is like really badSo, send these notes to the agent. Just like make like make the first set first set of scenes, like the flash, make that a bit quicker, and then redo like the kind of like squid tentacles. I really love the squid eye, the squid eye is really beautiful. And then, like, if you can kind of keep that kind of aesthetic and art style while also maintaining continuity and flow, like in a Fortiche style animation, that'd be great
- **2026-12-25 23:22** the intro is a bit better But it's still very janky, especially at the top of the wave. It's like you can see behind the map and it's like just very obvious that it's straight. I like it a little bit better. When the Tentos are being picked up, it's only one technical, so it looks a bit out of place. It'd be nice if there were more other writhing tentacles and a lot of motion going on on screen, but it's slightly better. The jump cuts are a little bit abrupt, make them a little like softer in the middle of the animation, like when we're going to like the wave with the eye, and then when it gets thrown up in the top, it's really good, but it's not really smooth, it's not like cohesive. Like, I like the individual frames now, like, I like it, but she needs to string it all together much better. But overall, it's good.
- **2026-12-26 09:51** [Image: original 2880x1800, displayed at 2420x1512. Multiply coordinates by 1.19 to map to original image.]

Kept, because he said so: all twelve pictures as moments; the arms rising round the lit tower; the shadow under the boat; **the eye**, above all; the arm striking the boat; the throw to the top of the wave; "Little Empire" in its lettering, the only words; the score.

## 1. Review it before you change it
Play it as he does (`?empire=new&ready=opening-film`), then frame by frame, before reading the code or any earlier agent's report. Write one page into this order: second by second, what a stranger would find fake, jerky, unclear or cut, worst first, with frames. Then find the cause of each in numbers, not by feel:
- **Jitter that is not slow frames.** I played v171 at 1280x720 on this Mac: after it had loaded, no frame over 34 ms in the whole film. So look at the movement itself: put the eye's place, turn and lens, the boat's place and lean, each arm's tip and the wave's crest on a graph over time from the film's own clock, with speed and change of speed; every stop, jump and kink there is something he feels.
  A lead, not proven: `track()` in `src/life/lights/opening/trailer/way.ts` eases from each point to the next, so all that uses it comes to rest at every key and starts again. Look also at what is drawn on twos or threes while the eye moves at sixty, at noise with sharp corners, at shake, at things that hold still on the page while the world turns, and at the game's own beach coming in under the drawing.
- **Cuts.** The difference between each frame and the next, drawn over time: every spike is a cut he sees, whatever it is called in the code. In v171 I count about ten: white foam filling the page (before the eye's wave, before the top), whole-page black-and-white and orange flashes, the dark before the storm, the boat's place and size leaping from one to the next (sheet of v171: `../pictures/08-film-v171.jpg`, two a second).

## 2. Then make it one shot
You may throw away any of the way it is staged and how it moves; keep the art. What I think it takes (yours to better):
- **One eye, one path, one boat.** A single smooth path for the eye from the lantern to the beach, that speeds up and slows down but never stops or jumps; near the boat, low, swept along with it, as if held by someone aboard. The boat is always in the picture or just left it and comes back where it must be; its place, lean and size run on through every moment.
- **Each moment grows out of the last**: the beam's sweep uncovers the arms; the wake leads to the shadow; the shadow rises and is the eye; the arm that strikes is the arm that lifts; the throw's arc runs into the wave's climb; the crest opens on the land; the wave that breaks is the wave that carries the boat up the sand. Where the picture must change its look, something in the world passes and does it (an arm, a sheet of water, the beam), in the direction all is moving, over a quarter to half a second, never the whole page at once.
- An impact frame is one or two frames, and what is before and after it matches; two in the film at most.
- **Weight**: arms that gather, strike, follow through and drag, root first and tip last; many of them, all busy, none in the same time; water with a direction; the boat heavy.
- No edge of the world, no straight horizon, nothing that stands still for more than a breath except on purpose (the hush before the throw).
- About 30 to 38 seconds. The beats of the score (`score.ts`, `src/life/lights/sound/`) move with the picture; tell me if music must be cut anew.

## Rules
Empire only, the Free digest unchanged. Loading may not grow, nor memory on phones; reduced motion and skipping go on working; no frame over 25 ms at 2560x1440 after the first. No tests of looks.
**First** send me: your page of review, the graphs before, and a rough of the whole film as one shot (plain shapes will do, right movement, 12 frames a second as a film file and a sheet), before finishing any of it. When it is finished, the same graphs after, beside the ones before: no stop, no kink, no spike left that you did not mean.

# The review (written from watching alone, before any code or report was read)

Played at `?empire=new&ready=opening-film`, 1280x720, headless, dev server; every painted frame kept (3352 in 58 s).
Times are the film's own clock. Stills: `../pictures/08-review-stills.jpg`; the joins, frame by frame:
`../pictures/08-review-joins.jpg`.

**In one line:** the pictures are beautiful and the film between them is missing. It is twelve posters, each with a
different camera, a different size of boat and a different sea, and something white thrown over the page while they change.

Worst first:

1. **The boat is not one boat (whole film).** 17.3 → 17.6, 19.0 → 19.3 and 22.65 → 22.93 each hide a leap behind a full-page
   flash: across the second she halves in size, across the third she doubles, turns over to show us her deck and is
   elsewhere. A stranger cannot say where she is or which way she is going, so nothing that happens to her has weight.
2. **From 10.0 to 14.6 there is no boat at all**, only an orange scribble seen from straight above. The two shots that
   should make you afraid for her (the first big wave, the shadow under her) have nobody in them. The scribble does not
   read as a lantern's light on water either; it reads as a glitch.
3. **The wave is a backdrop.** 14.7 to 17.3: the greatest wave in the film stands behind her for two and a half seconds and
   neither comes nor grows; she bobs at the same spot. Then she is in front of its eye, then on its face, and I never see
   her go up. The climb, the reason for the wave, is the bit left out.
4. **The storm is wiped off like a sticker (25.0 to 25.5).** Dawn arrives as a hard-edged patch spreading from the right over a
   night that is still raining. Behind the crest at 24.75 lies a flat dark sheet to a ruler-straight horizon, tilted. This is
   Derek's "you can see behind the map".
5. **The landing is a dissolve (30.2 to 30.7).** Two frames after a white hill of water taller than the boat, the crew are gone,
   the sail is a different sail, the hull is translucent; then the hill fades to a flat sea. Water that size must run up the
   sand, drop her, and drag back. We see none of it: his "doesn't show how it gets washed ashore" is still true.
6. **The page goes white four times.** 14.3 to 14.6 and 21.4 to 21.9 (foam on the lens), 17.4, 19.1 and 22.75 (ink stars, each
   three to five frames long), 11.86 (the lightning, the whole page). The foam is drawn on the glass, not in the sea: it has no source and no
   direction and lands on top of the best picture in the film, the eye. The second ink frame shows a ring that is not in the shots
   on either side of it.
7. **The arms are props.** 18.0 to 19.6: they stand as posts, and at 19.3 to 19.7 the left ones end in a flat sawn-off foot in the
   air above the water. The arm that strikes (17.6) passes over her and is gone; another is round her at 18.75 with no
   frame of it closing; a third holds her at 19.4. Three arms for one action. The rest neither gather nor follow through.
8. **The dark before the storm (6.25 to 7.0).** After the best reveal of the opening the page is nearly black for three quarters of a
   second and then the storm fades up in place. The lamp going out should be the event; it plays as a loading gap.
9. **27.00 → 27.05: the drawn wave becomes another water** (ink strokes, then smooth marble) in one frame, under a boat that hangs
   in the air clear of it. From 27 to 30 nothing happens: she slides, square to us, toward a beach that does not get nearer.
10. **30.7 to 33.6 is a still.** Beach, boat, clouds all hold for three seconds, then the eye springs up and over in one. At
    35.9 the last frame steps into the game's view (a small jump, and the mist's ring lands with a hard rim).
11. **The camera starts and stops.** It pushes in, rests, pushes in again: 2.0 to 3.0, 8.0, 11.5, 13.5, 16.0 to 17.0, 20.75, 28 are all rests.
    Each new picture is arrived at. Nobody is holding this camera and it is never late, surprised or pulled along.
12. **Three speeds of drawing at once.** Water lines and arms step, the eye glides, the rain is a flat overlay on the glass that never
    turns with the view even when the sea is on its side (24.0). Together they shimmer: I think this is most of what he calls jitter.
13. **Small:** 2.5 the beam's flash comes from everywhere at once, not from the beam passing; 8.75 an empty blue slope fills the page
    for half a second and hides her; the arm at 22.0 flies off as a loose cut-out.

**What is right and stays:** the first beam and the arms round the lit tower (5.0 to 5.9, the one true reveal); the palette's
turn from teal to violet to orange to rose; the shadow at 13.5 as a design; the eye, open under the lip at 15.75 and filling
the page at 21.0; the engraved lines of the wave's face, best at 23 to 24.5, where eye, boat and water at last move together;
the crest opening on the island at 26.5; the lettering.

## The causes, in numbers

`node tools/film/graph.mjs` reckons the film's own functions 120 times a second (no browser); `../pictures/08-graphs-before.png`.
A kink is a change of speed in 1/60 s out of all proportion to the movement round it.

- **The eye makes about a dozen separate pans, not one move** (your lead, proven, but the cause is wider than `track()`). Its turn climbs to
  45 to 130 degrees a second and comes back to about zero at 7.8, 8.8, 10.5, 11.8, 13.4, 15.0, 16.5, 18.7, 20.9, 21.8 and 26.0. `track()` rests at
  every point by its formula; `through()`, which the eye uses, has slope 0 wherever a number turns back, and the keys are written in pairs (arrive, hold).
  It is cut-and-hold editing with the cuts interpolated.
- **It also goes back on itself**: round her it stands at 10, 13, 10, 41, 24, -24, 13, -22, -9, -37, -138 degrees. Her length on the page
  goes from 0.08 to 0.2, 0.08, 0.5, 0.04, 0.14, 0.06, 0.55, 0.14, 0.5 of its height. Nobody can hold on to a boat that does that.
- **She teleports at 7.88: up 1.1 columns in 1/120 s**, close to the lens (8 page heights a second for that frame). Not seen before
  by anyone. The great swell's height goes from 0 to a little, and the sea sum flattens the other waves by 65% the moment it is not 0.
- **Eleven kinks in her own way** (7.88, 9.44, 10.51, 11.44, 17.13, 18.68, 21.16, 21.64, 22.44, 26.82, 28.63): every one is a seam between two formulas for
  where she is (sea, leap, held, thrown, ridden, landing). At 26.3 the landing takes the eye standing still from a film that was moving it.
- **Two clocks**: arms, claws, spray and sail step 12 times a second (24 near the blow) under an eye at 60; there is a clear 12 Hz comb in the picture's
  change all through 15 to 21 s. The striking arm's tip leaps up to 20 columns at one step.
- **Cuts**: median change 7 of 255 a frame. Spikes: 176 at 11.86 (lightning), 71 at 17.44, 126 at 19.16, 95 at 22.84 (ink), 49 at 14.39, 82 at 21.59
  (foam), 67 at 25.04 (dawn).
- **Not the cause**: the evening of the eye's way over a 1/40 s grid leaves a tremor of 0.1 to 0.5 of a pixel at 1080 lines. It can be measured
  and not seen. The shake is loud (12 to 15 a second, sharp noise) but is under a tenth of what the pans do.

## The rough (one shot, lantern to beach; the town at 34.9 s)

`../pictures/08-rough-sheet.jpg` (two a second), `../pictures/08-graphs-rough.png`; the film: `tools/turn.sh gpu node tools/film/reel.mjs --label rough`.
Drawn with the real art, because the engine gives it for nothing; what is judged here is the movement and the staging.

- **The idea: the eye goes round her once, always the same way**, 165 degrees from before her to behind her (before: 447 degrees of going
  back and forth to get 160). `eye.ts` is told where it stands about her and where on the page she is; the turn is reckoned from that, so
  she cannot leave the picture or leap in it. It follows where she was a tenth of a second ago.
- `flow.ts` replaces `track()` and `through()`: straight lines with every corner rounded by a bell, exactly; nothing rests at a key.
- Her way is one line, evened over the seams (sea, arm, throw, wave, sand). The teleport is gone.
- Moved: the lightning comes as she leaves the swell's top; the eye, flung up, sees the speck and at once the shadow (before: up, down, up, down).
  The shadow leads to the wave, which now comes. The arm that strikes is the arm that lifts. Dawn has opened before the eye comes round to it.
- Gone: both sheets of foam, the page-wide lightning, the ink frame at the grip, the arms that crossed the lens, the second arm on her stern.

**Not finished, worst first:** the landing is still the old dissolve (crew and hull swap in it) and the still under the title; the sea behind the crest
is still a flat dark sheet with a straight edge (23.3 to 24.5); small foam claws cross the lens at 23.5; the eye's turn still sinks under
3 degrees a second at 8.2, 11.6, 15.4, 16.8, 18.2, 19.3 and 26.6 (its place keeps moving); arms have no follow-through yet; claws, sail and spray still step at 12;
the drawn wave still turns into the other water in one frame (25.7); small kinks from the water pushing the eye at 8.2, 23.6 and 24.1.
**Not measured yet:** frame times at 2560x1440, phones, loading, the picture's change at 60. **The music does not fit**: every beat from 1.0 on has moved.

## The finished film

36.3 s, one shot from the lantern to the town, no cut and no dissolve. `../pictures/08-final-sheet.jpg` (two a second),
`../pictures/08-graphs-after.png`. As it plays, with sound: `tools/turn.sh gpu node tools/film/take.mjs --label final --dist <build> --sound <mix>`.

- **The landing:** the game's beach stands under the drawing from the crest on. The drawn wave carries her in over it and drains off her;
  her drawn hull is changed for the game's own under the spray as she strikes (29.1). Under the title the two carry crates up to the fire,
  the sea laps, birds pass, the eye drifts. The fire is lit as the title goes (34.0), so its smoke is seen after the title, not under it.
- **The crest:** the storm's sea goes into the morning's mist from the top down; no dark sheet, no ruled edge. She is never hidden.
- **The eye:** every kink left is a blow that is meant (6.9, 9.4, 16.1, 17.2, 20.3, 21.2, 26.5, 27.8). Slowest in its turn: 2.4 degrees a second.
- **Found and mended in the game's own picture, for the helm and flying too:** a seam down the day's mist due one way; the sky's haze and the clouds' shadows
  went by how far back a narrow lens stands, so the land no light reaches went white and jumped as the eye came down to the town.
- **Speed** (built game, this Mac): 2560x1440 median 16.7 ms, one start of 117 ms at 0.2 s as in the game before, none late after 0.3 s; the
  150 ms at 31.5 s is gone. Processor four times slower, and a phone's page: as the game before. The film begins 3.5 s in
  against 3.4 (twelve starts each; no difference in the last ten). Skipping from anywhere and reduced motion: no frame over 19 ms.
