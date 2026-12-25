# Slice 10: the kraken takes her, the wave takes her

Derek watched the opening film (v=157) and gave these notes, 2026-12-25. Same agent and files as Slice 07 and 09
(`src/life/lights/opening/`, `src/life/lights/films/ink/`).

## Derek's words

"The first shot where you have like the tentacles coming out of the water is great, but it low-key needs to happen sooner because
you're kind of wading through it. It flashes once and it gets like halfway up and it flashes again, it's all the way up. These could
be shots that are pretty quick, as in the lighthouse's turn can be much faster and you can put these shots quicker back to back. […]
the kraken flies under, and then you see the kraken's eye in the water. This is super great and super exciting. Then, when the actual
tentacles start coming down, it just looks like random movement. It's very clunky. It doesn't look like a structured actual tentacle.
I like the collision where the big tentacle hits the boat. That one's okay, but then there's weird white fluff particles instead of an
actual impact frame. […] the other tentacles' movement looks very random and haphazard, and it doesn't look like it's a cohesive scene.
It just looks like random 3D objects that are basically barely hitting the thing. And then from there, it should literally pick up the
boat and throw it into the tsunami wave, which it doesn't do right now. And then […] the big tsunami comes up, and the whole scene
freezes for a second. And then the boat is at the bottom of the tsunami wave, but really should get carried up into the middle. It
should shift your POV. There should be shaking and frames. You should feel like you're in the boat almost, not literally in the POV of
the boat, but like just being swept up by the wave as well. Except right now, you're kind of a faceless character, and you don't
really feel like you're in the boat. And then the tsunami wave just kind of appears, and then it transitions to the boat being washed
ashore, but it doesn't actually show how the boat gets washed ashore, which is really bad. […] make the first set of scenes, the
flash, a bit quicker, and then redo the squid tentacles. I really love the squid eye, the squid eye is really beautiful. If you can
keep that kind of aesthetic and art style while also maintaining continuity and flow, like in a Fortiche style animation, that'd be great."

## Keep

The night's look and the arms rising in the lamp's beam; the beast going by under her; the eye in the wave, untouched: it is the
measure for everything else here; the big arm's collision with the mast; the title; no text; one unbroken way of the eye.

## What to make

1. **The night, quicker.** 14.7 s now, the lamp passing at 4.3, 7.9 and 11.5. Bring it to about 8 s: the lamp turns much faster, its
   passes close together. First pass: nothing but sea. Second: the arms halfway up. Third, at once after it: all the way up, over her.
   Then dark.
2. **Arms that are arms.** Read in `way.ts` `limbs()`: an arm is one stiff drawing, moved by a place, a turn and a lean, and stirred by
   `wander`. That is why it reads as objects sliding about. Give an arm a spine that bends along its whole length (a curve through
   a few points, the skin and its cups following it), and pose it by hand: gathering, the whip running from root to tip, contact, the
   coil closing, the follow-through of the tip. No `wander` on an arm that is doing something. Every arm in the picture has one thing to do,
   and they belong to one beast: they come from one place, under the eye.
3. **One action, read at once.** The big arm comes down and takes the mast. A second comes over the rail and coils round the hull,
   seen to tighten. She is lifted clear of the sea, water pouring off her, the two holding on; for a moment she hangs before the
   eye. Then it draws back and hurls her into the great wave. The arms' tips stay on her till she is let go: nothing passes
   through her, nothing nearly touches. Drop the arms that only decorate.
4. **Impact frames.** No white fluff at the blow. A real impact frame: two or three drawings held 1 to 3 frames each (the picture gone to
   hard dark and light, the shape of the blow in thick ink and speed lines, a smear on the arm), then planks and rope flung from
   where it struck. The same at the snatch and where she hits the wave, each its own drawing. Not a full-white flash of
   the whole picture, and never more than three flashes in a second.
5. **The great wave: no freeze.** `AT.still` to `AT.falls` holds the wave still and the shake at nothing. Take that out. The
   wave must be seen coming before she is thrown (growing behind the beast), so it never just appears. She lands on its face, and it
   carries her UP to its middle, then toward its lip.
6. **We are with her.** From the throw on the eye is swept up too: low by her rail, close enough to see the two hold on, rising and
   tipping with her, the horizon falling away under us, spray over the lens, a shake that has weight. Not the view from her deck.
7. **The way ashore is shown.** The lip goes over, she rides down inside the falling water, the white water runs in over the shallows
   carrying her, slows, sets her on the sand, draws back off her. One movement with no cut and no fade; the beach is seen coming before
   she touches it. The landing's own code (`landing.ts`) already brings the game's beach under the film: start it sooner and let us see it.

Style: Fortiche: painted light and hard ink, strong poses held, fast moves on few drawings (twos and threes for the arms and the
splashes while the eye itself moves smoothly), anticipation, overshoot. About 36 s in all is fine; shorter is better than padded.

## How

- First send me one sheet of stills for the storm's new shots (the coil, the lift, the hang before the eye, the hurl, on the wave's face,
  the top, the run in, on the sand) made in the film's own drawing. I will answer quickly; keep working on 1 and 2 meanwhile.
- Then the whole film in motion. Judge it from frames a twelfth of a second apart through every blow and every hand-over.
- Keep what the memory order won (Platform 35): while the film plays about 806 page + 476 graphics on a phone, no step at the landing. Measure
  once at the end. No long frames at the blows: everything they draw is ready beforehand.
- Skip, reduced motion (the calm way: no impact frames) and the upright phone still work.
- Tests: only what guards a real break. Checks on GitHub. No browser windows; one or two renders at a time.
