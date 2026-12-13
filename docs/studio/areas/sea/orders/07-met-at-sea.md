# 07 the slot "a thing met at sea", proved by a squall and by castaways         (core)
Model: Fable   Branch: studio/sea/07-met-at-sea   From: lights/main once 05 and platform 04 have merged
Starts: after 05 and after platform 04. May run beside 08. Browser: yes.

## What the player gets
Things happen on the way. A squall comes across the dark sea, to be run through or steered round; a raft
with a lantern drifts out of the mist, and the people on it come home to the town. After this order a new
thing met at sea is one small folder that a single builder adds.

## Done when
- **The slot.** One entry is one folder `src/life/lights/sea/met/<name>/`, found by file name, never
  listed anywhere else: `<name>.met.ts` (the entry), `<name>.rules.ts` (pure; where and when it may
  appear, its course, what it does to a ship, how it ends, what it leaves; no import from life or render),
  `<name>.draw.ts`, `<name>.lines.ts` (nine languages), `<name>.test.ts`, `<name>.scene.ts` (its prepared
  scene, `ready=met-<name>`). Follow the slot rules platform 04 wrote into `HOW-TO-WORK.md`; where they
  name files differently, theirs win. A `README.md` (at most 40 lines, ten of them "how to add one") and a
  `_template/` folder to copy.
- **The deck.** `met.system.ts` deals the entries. While a boat is at the helm it deals at most one thing
  at a time, chosen by the save's seed and the count of voyages (the same save on the same course meets the
  same things), never the same entry twice running, with at least 25 seconds of sailing between one ending
  and the next appearing, and nothing within 12 columns of a pier or a lighthouse's landing. A thing first
  shows at 20 columns or more, inside her view, as a shape through the mist, and can always be steered
  round. It may add a rough patch (02), offer acts (04; a target marked a foe is where Fighting's gun
  fires, and nothing marks one yet), and add a sea light. Only what it leaves is saved: one cut short when
  the game closes is simply gone on load.
- **A squall** (`ready=met-squall`: the fitted boat in dark water, the squall 22 columns off her bow and
  closing). Only in dark water. A bank of plum and umber cloud 18 columns wide with a torn, lit edge and
  slanting pencilled rain, crossing her course at 1.2 columns a second. Under it: a rough patch that adds
  20 columns of dark, sight closed to 8 columns, gusts that set her sideways up to 0.4 columns a second,
  rain rings on the water. The patch deepens from its edge to its middle over 6 columns, so she is seen
  to ride low before anything worse. A cog rides it. The first boat labours, and near her lamp's end she ships water
  and may founder (05 plays it). It ends 25 columns astern; one time in two it leaves a drifting spar to
  salvage. Pictures: `07-squall-coming.png` (seen from 20 columns), `07-under.png`, `07-astern.png`.
- **Castaways** (`ready=met-castaways`: a raft 20 columns ahead, its lantern showing through the mist). A
  raft, a rag on an oar, two or three people, one swinging a lantern: a small warm light to steer for.
  Drifts with the wind at 0.3 columns a second. In reach: "Take them aboard", free. They climb over the
  side and sit on deck. At her next berth at home they walk ashore and join the town as settlers, and one
  points: the nearest find or dead lighthouse not yet seen is marked on the map and pencils in on the
  horizon. Sailed past, the raft drifts off and is met again on a later voyage: nobody is lost. Pictures:
  `07-raft-light.png`, `07-aboard.png`, `07-ashore.png`.
- Tests: each entry's rules; the deck (the same seed deals the same things, the spacings hold); one that
  opens each scene as the shell does. `__lc.costs()` under the squall: life p95 at most 2 ms, no frame over
  16 ms. Glossary: "squall", "castaways", "raft". Free build's digest unchanged. Pictures in `.context/sea-07/`.

## Director's notes (2026-12-13, after 07a merged)
The rules are built and merged (order 07a, read its Result): the deck, the squall and the castaways, scenes
`ready=squall` and `ready=castaways` (they open with nothing drawn but her). This order is now the drawing,
the pictures and the frame costs only, in `squall.show.ts` and `castaways.show.ts`. From 07a's Asks: when
the castaways point out a dead lighthouse that is not a find, show its spot on the map as seen; people
stepping off her own boat at the pier need drawing (no settlers' boat comes in for them).

## Yours to touch
`src/life/lights/sea/met/**` (all new). The call that lets settlers arrive, through `src/empire/lights-api.ts`
as it stands: if it needs a change, that is an Ask for Home. Nothing else.

## Read
`docs/studio/areas/sea.md` (top). `docs/studio/HOW-TO-WORK.md` (the slot rules). Order 04's Result (acts).

## Not in this order
Waiting for Fighting's gun: the bandit sloop and the sea serpent (their folders go here, once a foe can be
fired on). Cards for the Cut: waterspout, fog bank with a bell, whales, becalmed, a ghost light. Sound.

## Result   (the builder fills this in, then stops)
